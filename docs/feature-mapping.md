# Feature Mapping Matrix: Web → Mobile

## Component Architecture Overview

This document maps web application features to their mobile implementations, defining component structure, API integration points, and navigation patterns.

---

## Navigation Structure

### Web vs Mobile Navigation

| Web Route | Mobile Screen | Navigation Pattern |
|-----------|---------------|-------------------|
| `/` | `app/index.tsx` | Auth gate → redirect |
| `/landing` | `app/landing.tsx` | Marketing screen |
| `/login` | `app/(auth)/login.tsx` | Modal stack |
| `/dashboard` | `app/(tenant-tabs)/overview.tsx` | Bottom tab |
| `/requests` | `app/(tenant-tabs)/requests.tsx` | Bottom tab |
| `/requests/:id` | `app/request/[id].tsx` | Push navigation |
| `/requests/new` | `app/request/new.tsx` | Modal stack |
| `/rooms` | `app/(tenant-tabs)/rooms.tsx` | Bottom tab |
| `/rooms/:id` | ❌ Not implemented | Push navigation (TODO) |
| `/rooms/book` | Inline in rooms.tsx | Bottom sheet |
| `/profile` | `app/(tenant-tabs)/profile.tsx` | Bottom tab |
| `/profile/edit` | ❌ Not implemented | Modal (TODO) |
| `/notifications` | ❌ Not implemented | Modal (TODO) |
| `/documents` | ❌ Not implemented | New tab (TODO) |
| `/billing` | ❌ Not implemented | New tab (TODO) |

---

## Screen-by-Screen Mapping

### 1. Landing Screen

| Web Element | Mobile Component | Implementation |
|-------------|------------------|----------------|
| Hero Section | `LandingScreen` | Full-screen image background |
| Brand Logo | Animated logo | Reanimated scale + opacity |
| Headline | `Animated.Text` | Staggered entrance |
| CTA Button | `Pressable` with spring | Scale on press |
| Login Link | Top-right button | Router push to login |

**Animation Specs:**
```typescript
// Staggered entrance sequence
logo: 0ms delay, 400ms duration
login button: 300ms delay, 400ms duration  
heading: 400ms delay, 500ms duration
subtitle: 550ms delay, 400ms duration
CTA: 650ms delay, spring physics
```

---

### 2. Authentication

| Web Element | Mobile Component | Notes |
|-------------|------------------|-------|
| Login Form | `LoginScreen` | Keyboard avoiding view |
| Email Input | `TextInput` | Email keyboard type |
| Password Input | `TextInput` | Secure text entry |
| Submit Button | Animated button | Scale feedback |
| Error Banner | Error toast/banner | Inline display |
| Forgot Password | Text link | ⚠️ Placeholder only |
| Social Login | ❌ Missing | Google/Apple Sign-In (TODO) |

**State Management:**
```typescript
// useAuth hook provides:
- user: User | null
- signIn(email, password): Promise<void>
- signOut(): Promise<void>
- membership: UserMembership | null
```

---

### 3. Overview / Dashboard

| Web Widget | Mobile Component | Data Source |
|------------|------------------|-------------|
| Welcome Banner | `Header` section | `useAuth().user` |
| Property Selector | Property badge | `useAuth().membership` |
| Quick Stats | `AnimatedStatCard` x3 | `useTickets()` + `useRooms()` |
| Active Requests Count | Stat card | `activeTickets.length` |
| Completed Count | Stat card | `completedTickets.length` |
| Upcoming Bookings | Stat card | `upcomingBookings.length` |
| Quick Actions | `AnimatedQuickAction` x3 | Static navigation |
| Activity Feed | ❌ Missing | `notifications` table (TODO) |
| Announcements | ❌ Missing | `announcements` table (TODO) |

**Component Hierarchy:**
```
OverviewScreen
├── Header (greeting, name, property badge)
├── StatsRow (3 stat cards)
│   └── AnimatedStatCard (icon, value, label)
├── SectionTitle ("Quick Actions")
└── QuickActionsList
    └── AnimatedQuickAction (icon, label, onPress)
```

**Data Flow:**
```
Supabase → useAuth() → membership
Supabase → useTickets() → activeTickets/completedTickets
Supabase → useRooms() → upcomingBookings
```

---

### 4. Requests List

| Web Feature | Mobile Implementation | Notes |
|-------------|----------------------|-------|
| List View | `FlatList` | Optimized for long lists |
| Grid View | ❌ Not applicable | Mobile uses list only |
| Filter Tabs | `AnimatedFilterChip` | All/Active/Completed |
| Search | ❌ Missing | Search bar (TODO) |
| Sort Options | ❌ Missing | Sort dropdown (TODO) |
| Bulk Actions | ❌ Not applicable | Mobile single-select |
| New Request Button | FAB-style button | Router push to /request/new |

**Ticket Card Components:**
```
AnimatedTicketCard
├── Header
│   ├── Ticket Number
│   ├── Status Badge (colored)
│   └── Priority Badge (border)
├── Title
├── Category
├── SLA Progress (if active)
│   └── Progress bar with %
└── Footer
    ├── Date
    └── Assignee name
```

**Status Colors:**
| Status | Color | Mobile Implementation |
|--------|-------|----------------------|
| open | `#F59E0B` (warning) | `Colors.warning` |
| in_progress | `#3B82F6` (info) | `Colors.info` |
| assigned | `#8B5CF6` (purple) | Hardcoded |
| completed | `#10B981` (success) | `Colors.success` |
| cancelled | `#EF4444` (error) | `Colors.error` |

**Priority Colors:**
| Priority | Color |
|----------|-------|
| low | `#3B82F6` |
| medium | `#F59E0B` |
| high | `#F97316` |
| critical | `#EF4444` |

---

### 5. Request Detail

| Web Section | Mobile Component | Notes |
|-------------|------------------|-------|
| Header | Navigation header | Back button + ticket # |
| Status Badge | Status indicator | Animated entrance |
| Priority Badge | Priority indicator | Border style |
| Title | Display text | Large typography |
| Description | Scrollable text | Expandable (TODO) |
| Info Grid | `InfoCard` | Key-value pairs |
| SLA Progress | Progress bar | Animated fill |
| Photos | Image gallery | Before/After grid |
| Resolution Card | Success card | Green themed |
| Rating | Star rating | Interactive 5-star |
| Comments | Comment list | Read-only view |
| Add Comment | ❌ Missing | Input field (TODO) |
| Action Buttons | ❌ Missing | Edit/Cancel buttons (TODO) |

**Info Row Mapping:**
| Label | Field | Icon |
|-------|-------|------|
| Category | `ticket.category` | `pricetag-outline` |
| Created | `ticket.created_at` | `calendar-outline` |
| Assigned To | `ticket.assigned_to_name` | `person-outline` |
| Location | `ticket.location` | `location-outline` |
| Floor | `ticket.floor_number` | `layers-outline` |
| Resolved | `ticket.resolved_at` | `checkmark-done-outline` |

**Photo Display:**
```
PhotoSection (conditional render)
├── Before Photo (if photo_before_url)
└── After Photo (if photo_after_url && completed)
```

---

### 6. New Request Form

| Web Field | Mobile Input | Implementation |
|-----------|--------------|----------------|
| Title | `TextInput` | Required, single line |
| Description | `TextInput` multiline | Auto-resizing, AI trigger |
| Category | Chip grid | 9 categories |
| Priority | Segmented control | 4 priority levels |
| Location | ❌ Missing | Location picker (TODO) |
| Floor | ❌ Missing | Floor selector (TODO) |
| Photos | Image picker | Camera + Gallery |
| Attachments | ❌ Missing | File picker (TODO) |
| Submit Button | Primary CTA | Loading state |

**AI Classification Flow:**
```
Description Change
    ↓
Debounce 800ms
    ↓
resolveClassification(text, title)
    ↓
Auto-populate Category (if empty)
Auto-populate Priority
    ↓
Show AI thinking indicator (pulse animation)
```

**Category Mapping (AI → UI):**
| AI Category | UI Category |
|-------------|-------------|
| plumbing | Plumbing |
| technical | Electrical |
| vendor | General |
| soft_services | Cleaning |
| fire_safety | Security |
| elevator_emergency | Elevator |
| hvac | HVAC |
| it_support | General |
| access_control | Security |
| cleaning | Cleaning |
| maintenance | General |

**Photo Handling:**
```
PhotoRow
├── Photo Thumbnails (up to 4)
│   └── Remove button (X)
└── Add Actions (if < 4 photos)
    ├── Gallery picker
    └── Camera capture
```

---

### 7. Meeting Rooms

| Web Feature | Mobile Implementation | Notes |
|-------------|----------------------|-------|
| Room Grid | `FlatList` (cards) | Vertical scroll |
| Room Filters | ❌ Missing | Capacity/amenity filters (TODO) |
| Room Detail Modal | ❌ Missing | Full room view (TODO) |
| Booking Modal | Bottom sheet modal | Date + time slots |
| Calendar View | ❌ Missing | Monthly calendar (TODO) |
| My Bookings | Tab switcher | List with cancel |

**Room Card Structure:**
```
RoomCard
├── Header
│   ├── Room Icon
│   ├── Name
│   └── Location
├── Details
│   ├── Capacity chip
│   └── Size chip (if available)
├── Amenities
│   └── Tag chips (max 4)
└── Book Button
```

**Booking Flow:**
```
Tap "Book Now"
    ↓
Open BookingModal (bottom sheet)
    ↓
Select Date (7-day horizontal strip)
    ↓
Select Start Time (time slot grid)
    ↓
Auto-select End Time (+30min)
    ↓
Tap Confirm
    ↓
Conflict Check → Create Booking → Success Alert
```

**Time Slots (30-min intervals):**
```
09:00 - 17:30 (18 slots)
```

---

### 8. User Profile

| Web Section | Mobile Implementation | Notes |
|-------------|----------------------|-------|
| Avatar | Circle with initial | Large (80px) |
| Name | Display text | From user metadata |
| Email | Secondary text | Verified badge (TODO) |
| Organization | Info row | From membership |
| Property | Info row | From membership |
| Role | Info row | From membership |
| Theme Toggle | Action row | Dark/Light switch |
| Edit Profile | ❌ Missing | Navigate to form (TODO) |
| Notifications | ❌ Missing | Settings screen (TODO) |
| Security | ❌ Missing | Password/2FA (TODO) |
| Sign Out | Destructive button | Confirmation alert |

---

## Shared Components Library

### HeroUI Native Components (`/components/heroui/`)

| Component | Props | Usage |
|-----------|-------|-------|
| `Button` | variant, size, loading | Actions, CTAs |
| `Input` | label, error, icon | Form fields |
| `Card` | elevation, padding | Content containers |
| `Badge` | variant, color | Status indicators |
| `Avatar` | source, size | User avatars |
| `Modal` | visible, onClose | Dialogs, sheets |

### Animation Components (`/animations/`)

| Component | Purpose |
|-----------|---------|
| `Animated.View` | Layout animations |
| `Animated.Text` | Text transitions |
| `useSharedValue` | Reanimated state |
| `useAnimatedStyle` | Dynamic styles |

### Custom Hooks (`/hooks/`)

| Hook | Returns | Purpose |
|------|---------|---------|
| `useAuth()` | User, session, membership | Authentication state |
| `useTickets()` | Tickets, loading, actions | Ticket management |
| `useRooms()` | Rooms, bookings, actions | Room booking |
| `useTheme()` | Colors, theme, toggle | Theme management |
| `useNotifications()` | ❌ Incomplete | Push notifications (TODO) |

---

## API Integration Map

### Supabase Tables → Hooks → Screens

```
┌─────────────────────────────────────────────────────────┐
│  SUPABASE TABLES                                        │
├─────────────────────────────────────────────────────────┤
│  users              →  Supabase Auth                    │
│  organization_memberships  →  useAuth()                 │
│  property_memberships      →  useAuth()                 │
│  properties         →  useAuth()                        │
│  tickets            →  useTickets()                     │
│  ticket_comments    →  useTickets() (partial)           │
│  meeting_rooms      →  useRooms()                       │
│  meeting_room_bookings  →  useRooms()                   │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│  HOOKS                                                  │
├─────────────────────────────────────────────────────────┤
│  useAuth()          →  AuthContext                      │
│  useTickets()       →  TicketsContext (inline)          │
│  useRooms()         →  RoomsContext (inline)            │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│  SCREENS                                                │
├─────────────────────────────────────────────────────────┤
│  overview.tsx       →  useAuth + useTickets + useRooms  │
│  requests.tsx       →  useTickets                       │
│  request/[id].tsx   →  Direct Supabase query            │
│  request/new.tsx    →  Direct Supabase insert           │
│  rooms.tsx          →  useRooms                         │
│  profile.tsx        →  useAuth                          │
└─────────────────────────────────────────────────────────┘
```

---

## State Management Strategy

### Current Approach: React Context + Hooks

| State Type | Solution | Location |
|------------|----------|----------|
| Auth State | Context API | `AuthProvider` in `_layout.tsx` |
| Theme State | Context API | `ThemeProvider` in `_layout.tsx` |
| Ticket Data | Hook-level | `useTickets()` per screen |
| Room Data | Hook-level | `useRooms()` per screen |
| Form State | Local state | `useState` in component |
| Navigation | Expo Router | File-based routing |

### Recommended for Scale: Zustand or Redux Toolkit

```typescript
// Proposed store structure
interface AppState {
  auth: AuthSlice;
  tickets: TicketsSlice;
  rooms: RoomsSlice;
  notifications: NotificationsSlice;
  ui: UISlice;
}
```

---

## Responsive Design Strategy

### Breakpoints (Mobile-First)

| Breakpoint | Width | Usage |
|------------|-------|-------|
| Base | < 375px | Small phones (iPhone SE) |
| sm | ≥ 375px | Standard phones |
| md | ≥ 414px | Large phones |
| lg | ≥ 768px | Tablets |

### Layout Patterns

| Pattern | Implementation |
|---------|----------------|
| Stack Layout | Default, vertical scroll |
| Card Grid | 2-column on tablet |
| Split View | Master-detail on tablet |
| Modal Sheets | Bottom sheets on phone, centered on tablet |

---

## Theming System

### Color Tokens

```typescript
// Always use theme-aware colors
const { colors } = useTheme();

// Light/Dark automatic
background: colors.background
text: colors.textPrimary
border: colors.border
```

### Typography Scale

| Token | Size | Weight | Usage |
|-------|------|--------|-------|
| `displayMedium` | 28px | 600 | Page titles |
| `headlineMedium` | 20px | 500 | Section headers |
| `titleMedium` | 16px | 500 | Card titles |
| `bodyMedium` | 14px | 400 | Body text |
| `labelMedium` | 12px | 500 | Labels, badges |

---

## Data Fetching Patterns

### Real-time Updates (Supabase)

```typescript
// Current: Polling via refreshControl
// Recommended: Realtime subscriptions

const subscription = supabase
  .channel('tickets')
  .on('postgres_changes', { 
    event: '*', 
    schema: 'public', 
    table: 'tickets' 
  }, callback)
  .subscribe();
```

### Optimistic Updates

```typescript
// For better UX on mutations
const handleSubmit = async () => {
  // Optimistically update UI
  setLocalState(newState);
  
  try {
    await apiCall();
  } catch (error) {
    // Revert on error
    setLocalState(previousState);
  }
};
```

---

*Document Version: 1.0*  
*Last Updated: March 31, 2026*
