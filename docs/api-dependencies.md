# API Dependencies & Data Flows

## Backend Architecture Overview

The mobile app connects to a **Supabase** backend with the following architecture:

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Mobile App     │────▶│  Supabase        │────▶│  PostgreSQL     │
│  (React Native) │     │  (Auth + REST)   │     │  (Database)     │
└─────────────────┘     └──────────────────┘     └─────────────────┘
         │                       │
         │              ┌────────┴────────┐
         │              │  Edge Functions │
         │              │  (Serverless)   │
         │              └─────────────────┘
         │
         ▼
┌─────────────────┐
│  External APIs  │
│  - AI/Groq      │
│  - Push Notif   │
│  - File Storage │
└─────────────────┘
```

---

## Database Schema

### Core Tables

#### 1. Users (Supabase Auth)
```sql
-- Managed by Supabase Auth
users (
  id: uuid PRIMARY KEY,
  email: string,
  user_metadata: jsonb,  -- { full_name, avatar_url }
  created_at: timestamp
)
```

**Mobile Usage:**
```typescript
const { user } = useAuth();
// user.id, user.email, user.user_metadata.full_name
```

---

#### 2. Organization Memberships
```sql
organization_memberships (
  id: uuid PRIMARY KEY,
  user_id: uuid REFERENCES users(id),
  organization_id: uuid REFERENCES organizations(id),
  role: enum('org_admin', 'property_admin', 'mst', 'tenant'),
  is_active: boolean,
  created_at: timestamp
)
```

**Mobile Query:**
```typescript
const { data: orgData } = await supabase
  .from('organization_memberships')
  .select(`
    role,
    organization:organizations (id, name)
  `)
  .eq('user_id', userId)
  .eq('is_active', true)
  .limit(1)
  .maybeSingle();
```

---

#### 3. Property Memberships
```sql
property_memberships (
  id: uuid PRIMARY KEY,
  user_id: uuid REFERENCES users(id),
  property_id: uuid REFERENCES properties(id),
  role: enum('org_admin', 'property_admin', 'mst', 'tenant'),
  is_active: boolean,
  created_at: timestamp
)
```

**Mobile Query:**
```typescript
const { data: propData } = await supabase
  .from('property_memberships')
  .select(`
    role,
    property:properties (id, name, code)
  `)
  .eq('user_id', userId)
  .eq('is_active', true);
```

---

#### 4. Tickets (Service Requests)
```sql
tickets (
  id: uuid PRIMARY KEY,
  title: string NOT NULL,
  description: text,
  status: enum('open', 'in_progress', 'assigned', 'completed', 'resolved', 'cancelled', 'on_hold'),
  priority: enum('low', 'medium', 'high', 'critical'),
  category: string,
  
  -- Relationships
  property_id: uuid REFERENCES properties(id),
  organization_id: uuid REFERENCES organizations(id),
  raised_by: uuid REFERENCES users(id),
  raised_by_name: string,
  assigned_to: uuid REFERENCES users(id),
  assigned_to_name: string,
  
  -- Location
  floor_number: integer,
  location: string,
  
  -- Media
  photo_before_url: string,
  photo_after_url: string,
  
  -- SLA
  sla_deadline: timestamp,
  sla_breached: boolean,
  
  -- Resolution
  resolution_notes: text,
  rating: integer,  -- 1-5
  
  -- Timestamps
  created_at: timestamp,
  updated_at: timestamp,
  accepted_at: timestamp,
  work_started_at: timestamp,
  resolved_at: timestamp,
  
  -- Ticket numbering
  ticket_number: string  -- e.g., "TKT-2024-0001"
)
```

**Mobile Queries:**

```typescript
// List user's tickets
const { data } = await supabase
  .from('tickets')
  .select('*')
  .eq('raised_by', user.id)
  .eq('property_id', propertyId)
  .order('created_at', { ascending: false });

// Create ticket
const { data: ticket } = await supabase
  .from('tickets')
  .insert({
    title,
    description,
    category,
    priority,
    photo_before_url,
    raised_by: user.id,
    raised_by_name: user.user_metadata?.full_name,
    property_id: propertyId,
    organization_id: orgId,
    status: 'open',
  })
  .select()
  .single();

// Update status (cancel)
const { error } = await supabase
  .from('tickets')
  .update({ status: 'cancelled' })
  .eq('id', ticketId);

// Rate ticket
const { error } = await supabase
  .from('tickets')
  .update({ rating })
  .eq('id', ticketId);
```

---

#### 5. Ticket Comments
```sql
ticket_comments (
  id: uuid PRIMARY KEY,
  ticket_id: uuid REFERENCES tickets(id),
  user_id: uuid REFERENCES users(id),
  comment: text NOT NULL,
  is_internal: boolean DEFAULT false,  -- true = staff only
  created_at: timestamp
)
```

**Mobile Queries:**

```typescript
// Get public comments
const { data: comments } = await supabase
  .from('ticket_comments')
  .select('*')
  .eq('ticket_id', ticketId)
  .eq('is_internal', false)
  .order('created_at', { ascending: true });

// Add comment (NEW - needs implementation)
const { data } = await supabase
  .from('ticket_comments')
  .insert({
    ticket_id: ticketId,
    user_id: user.id,
    comment,
    is_internal: false,
  });
```

---

#### 6. Meeting Rooms
```sql
meeting_rooms (
  id: uuid PRIMARY KEY,
  property_id: uuid REFERENCES properties(id),
  name: string NOT NULL,
  location: string,
  capacity: integer,
  size: integer,  -- square feet
  amenities: string[],  -- ['projector', 'whiteboard', 'video_conf']
  photo_url: string,
  status: enum('active', 'inactive', 'maintenance'),
  deleted_at: timestamp  -- soft delete
)
```

**Mobile Queries:**

```typescript
// List active rooms
const { data } = await supabase
  .from('meeting_rooms')
  .select('*')
  .eq('property_id', propertyId)
  .eq('status', 'active')
  .is('deleted_at', null);
```

---

#### 7. Meeting Room Bookings
```sql
meeting_room_bookings (
  id: uuid PRIMARY KEY,
  meeting_room_id: uuid REFERENCES meeting_rooms(id),
  property_id: uuid REFERENCES properties(id),
  user_id: uuid REFERENCES users(id),
  booking_date: date,
  start_time: time,
  end_time: time,
  status: enum('confirmed', 'cancelled', 'completed'),
  created_at: timestamp
)
```

**Mobile Queries:**

```typescript
// Get user's bookings
const { data } = await supabase
  .from('meeting_room_bookings')
  .select('*, meeting_rooms(*)')
  .eq('user_id', user.id)
  .eq('property_id', propertyId)
  .neq('status', 'cancelled')
  .order('booking_date', { ascending: true })
  .order('start_time', { ascending: true });

// Check conflicts before booking
const { data: conflicts } = await supabase
  .from('meeting_room_bookings')
  .select('id')
  .eq('meeting_room_id', roomId)
  .eq('booking_date', date)
  .neq('status', 'cancelled')
  .lt('start_time', endTime)
  .gt('end_time', startTime);

// Create booking
const { data: booking } = await supabase
  .from('meeting_room_bookings')
  .insert({
    meeting_room_id: roomId,
    property_id: propertyId,
    user_id: user.id,
    booking_date: date,
    start_time: startTime,
    end_time: endTime,
    status: 'confirmed',
  })
  .select()
  .single();

// Cancel booking
const { error } = await supabase
  .from('meeting_room_bookings')
  .update({ status: 'cancelled' })
  .eq('id', bookingId);
```

---

## External API Integrations

### 1. AI Classification (Groq)

**Endpoint:** Internal Edge Function

```typescript
// lib/ai/resolver.ts
export async function resolveClassification(
  description: string,
  title?: string
): Promise<ResolutionResult> {
  // Calls Groq API via Supabase Edge Function
  const result = await classifyWithGroq({ description, title });
  
  return {
    category: result.category,
    priority: result.priority,
    confidence: result.confidence,
  };
}
```

**Usage in Mobile:**
```typescript
// Auto-classify on description change
useEffect(() => {
  const timer = setTimeout(() => {
    if (description.length >= 10) {
      classifyDescription(description);
    }
  }, 800);
  
  return () => clearTimeout(timer);
}, [description]);
```

---

### 2. File Storage (Supabase Storage)

**Buckets:**
- `ticket-photos` - Before/after photos
- `room-photos` - Meeting room images
- `documents` - Property documents (TODO)

**Upload Flow:**
```typescript
// lib/storage.ts
export async function uploadImage(
  uri: string,
  bucket: string,
  folder: string
): Promise<string> {
  const fileName = `${folder}/${nanoid()}.jpg`;
  const file = await fetch(uri).then(r => r.blob());
  
  const { data, error } = await supabase
    .storage
    .from(bucket)
    .upload(fileName, file);
  
  if (error) throw error;
  
  const { data: { publicUrl } } = supabase
    .storage
    .from(bucket)
    .getPublicUrl(fileName);
  
  return publicUrl;
}
```

---

### 3. Push Notifications (Expo + Supabase)

**Architecture:**
```
Database Event → Supabase Trigger → Edge Function → Expo Push API
```

**Implementation Plan:**
```typescript
// TODO: Implement

// 1. Get push token
const token = await Notifications.getExpoPushTokenAsync({
  projectId: Constants.expoConfig.extra.eas.projectId,
});

// 2. Save to database
await supabase
  .from('push_tokens')
  .upsert({ user_id: user.id, token: token.data });

// 3. Listen for notifications
Notifications.addNotificationReceivedListener(handleNotification);

// 4. Handle deep linking
Notifications.addNotificationResponseReceivedListener(response => {
  const { ticketId } = response.notification.request.content.data;
  router.push(`/request/${ticketId}`);
});
```

---

## Data Flow Diagrams

### 1. Authentication Flow

```
┌─────────────┐
│  App Launch │
└──────┬──────┘
       │
       ▼
┌──────────────────┐
│  supabase.auth   │
│  .getSession()   │
└──────┬───────────┘
       │
   ┌───┴───┐
   │       │
No │       │ Yes
   │       │
   ▼       ▼
┌──────┐ ┌──────────────┐
│Login │ │Fetch         │
│Screen│ │Membership    │
└──┬───┘ └──────┬───────┘
   │            │
   │     ┌──────┴──────┐
   │     │             │
   │     ▼             ▼
   │  ┌────────┐  ┌──────────┐
   │  │Has     │  │No        │
   │  │Property│  │Properties│
   │  └───┬────┘  └────┬─────┘
   │      │            │
   │      ▼            ▼
   │  ┌─────────┐  ┌─────────┐
   │  │Overview │  │No Access│
   │  │Screen   │  │Screen   │
   │  └─────────┘  └─────────┘
   │
   │ User logs in
   ▼
┌─────────────────┐
│ signIn(email,   │
│ password)       │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│Fetch Membership │
│(5 min cache)    │
└─────────────────┘
```

---

### 2. Ticket Creation Flow

```
┌─────────────────┐
│ Tap "Raise      │
│ Request"        │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ NewRequestScreen│
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌────────┐ ┌────────────┐
│Type    │ │Upload      │
│Title/  │ │Photos      │
│Desc    │ │(optional)  │
└───┬────┘ └─────┬──────┘
    │            │
    │  ┌─────────┘
    │  │ (Async)
    │  ▼
    │ ┌──────────────┐
    │ │uploadImage() │
    │ │→ Supabase    │
    │ │   Storage    │
    │ └──────────────┘
    │
    ▼
┌─────────────────┐
│AI Classification│
│(800ms debounce) │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│resolveClassifi- │
│cation() → Groq  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│Auto-populate:   │
│- Category       │
│- Priority       │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│User Reviews &   │
│Taps Submit      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│supabase         │
│.from('tickets') │
│.insert()        │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
Success     Error
    │         │
    ▼         ▼
┌────────┐ ┌────────┐
│Success │ │Error   │
│Alert   │ │Banner  │
│→ Go Back│ │→ Retry │
└────────┘ └────────┘
```

---

### 3. Real-time Updates (Proposed)

```
┌─────────────────────────────────────────┐
│           Supabase Database             │
│  (tickets, bookings, notifications)     │
└─────────────────┬───────────────────────┘
                  │
                  │ Postgres Changes
                  │
                  ▼
┌─────────────────────────────────────────┐
│      Supabase Realtime Channel          │
│  (Broadcasts changes to subscribers)    │
└─────────────────┬───────────────────────┘
                  │
      ┌───────────┼───────────┐
      │           │           │
      ▼           ▼           ▼
┌─────────┐ ┌─────────┐ ┌─────────┐
│ Mobile  │ │ Web App │ │Admin    │
│ App     │ │         │ │Panel    │
└────┬────┘ └─────────┘ └─────────┘
     │
     │ Subscription
     │
     ▼
┌─────────────────┐
│ Update Local    │
│ State (Optimistic│
│ or Refresh)     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Re-render UI    │
│ with New Data   │
└─────────────────┘
```

**Implementation:**
```typescript
// TODO: Add to useTickets hook
useEffect(() => {
  const subscription = supabase
    .channel(`tickets:${user.id}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'tickets',
      filter: `raised_by=eq.${user.id}`,
    }, (payload) => {
      // Refresh tickets on any change
      fetchTickets();
    })
    .subscribe();
  
  return () => subscription.unsubscribe();
}, [user.id]);
```

---

## Caching Strategy

### Current Implementation

| Data | Cache Location | TTL | Invalidation |
|------|----------------|-----|--------------|
| Auth Session | AsyncStorage | Persistent | Sign out |
| Membership | In-memory Map | 5 minutes | Manual refresh |
| Tickets | React State | None | Pull-to-refresh |
| Rooms | React State | None | Pull-to-refresh |
| Bookings | React State | None | Pull-to-refresh |

### Recommended Improvements

| Data | Cache Strategy | Library |
|------|----------------|---------|
| Tickets | Stale-while-revalidate | React Query |
| User Profile | Persistent | AsyncStorage |
| Documents | LRU Cache | expo-file-system |
| Images | HTTP Cache | Image component |

---

## Security Considerations

### Row Level Security (RLS) Policies

**Tickets Table:**
```sql
-- Users can view their own tickets
CREATE POLICY "Users can view own tickets"
  ON tickets FOR SELECT
  USING (raised_by = auth.uid());

-- Users can create tickets for their properties
CREATE POLICY "Users can create tickets"
  ON tickets FOR INSERT
  WITH CHECK (
    raised_by = auth.uid() AND
    property_id IN (
      SELECT property_id FROM property_memberships
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- Users can update their own open tickets
CREATE POLICY "Users can update own open tickets"
  ON tickets FOR UPDATE
  USING (raised_by = auth.uid() AND status = 'open');
```

**Meeting Room Bookings:**
```sql
-- Users can view their own bookings
CREATE POLICY "Users can view own bookings"
  ON meeting_room_bookings FOR SELECT
  USING (user_id = auth.uid());

-- Users can create bookings for their properties
CREATE POLICY "Users can create bookings"
  ON meeting_room_bookings FOR INSERT
  WITH CHECK (
    user_id = auth.uid() AND
    property_id IN (
      SELECT property_id FROM property_memberships
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- Users can cancel their own bookings
CREATE POLICY "Users can cancel own bookings"
  ON meeting_room_bookings FOR UPDATE
  USING (user_id = auth.uid());
```

---

## API Rate Limits

| Endpoint | Limit | Strategy |
|----------|-------|----------|
| Auth | 10 req/min | Exponential backoff |
| Tickets List | 100 req/min | Pagination + cache |
| Ticket Create | 30 req/min | Debounce submit button |
| File Upload | 50 MB/file | Compress before upload |
| AI Classification | 20 req/min | Debounce 800ms |

---

*Document Version: 1.0*  
*Last Updated: March 31, 2026*
