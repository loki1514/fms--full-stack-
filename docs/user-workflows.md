# Mobile UX Workflows

## User Personas

### Primary: Sarah - Office Tenant
- **Role:** Marketing Manager at a mid-size company
- **Goals:** Quickly report issues, book meeting rooms, stay informed
- **Tech Comfort:** High - uses apps extensively
- **Device:** iPhone 15 Pro

### Secondary: Marcus - Facilities Coordinator
- **Role:** Oversees multiple properties
- **Goals:** Monitor requests, respond quickly, manage bookings
- **Tech Comfort:** Medium - prefers simple workflows
- **Device:** Samsung Galaxy S24

### Tertiary: Elena - Remote Worker
- **Role:** Consultant, in office 2-3 days/week
- **Goals:** Book rooms in advance, minimal app usage
- **Tech Comfort:** High - expects modern UX
- **Device:** iPhone 14

---

## Workflow 1: Report a Maintenance Issue

### Goal
Submit a service request in under 60 seconds.

### Entry Points
1. **Quick Action** from Overview screen
2. **+ Button** from Requests list
3. **Deep Link** from push notification (future)

### Happy Path Flow

```
┌─────────────────────────────────────────────────────────────┐
│  STEP 1: INITIATE                                           │
│  Time: ~2s                                                  │
├─────────────────────────────────────────────────────────────┤
│  User taps "Raise a Request" quick action                   │
│                                                             │
│  Animation: Button scale spring → navigate to form          │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│  STEP 2: DESCRIBE ISSUE                                     │
│  Time: ~20s                                                 │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Title Input                                         │   │
│  │ [Leaky faucet in kitchen          ]                 │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Description                                         │   │
│  │ [The kitchen sink faucet has been dripping...       │   │
│  │  ...constantly for the past two days.]              │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 🤖 AI is analyzing your request... (pulse)          │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Result: Auto-populated Category = "Plumbing"               │
│          Auto-populated Priority = "Medium"                 │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│  STEP 3: ADD CONTEXT (Optional)                             │
│  Time: ~15s                                                 │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐                          │
│  │ 📷  │ │     │ │     │ │     │                          │
│  │photo│ │ +   │ │     │ │     │                          │
│  └─────┘ └─────┘ └─────┘ └─────┘                          │
│                                                             │
│  User taps camera icon → Takes photo of leak                │
│  Photo appears in thumbnail grid                            │
│                                                             │
│  Category: Plumbing  [change]                               │
│  Priority:  ● Medium  ○ High  ○ Critical                   │
│                                                             │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│  STEP 4: SUBMIT                                             │
│  Time: ~3s                                                  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │       📤 Submit Request (loading spinner)           │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Success Animation:                                         │
│  • Button transforms to checkmark                           │
│  • Haptic feedback (success)                                │
│  • Auto-navigate back to Requests list                      │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  ✅ Success!                                        │   │
│  │  Your request has been submitted.                   │
│  │           [OK]                                      │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Edge Cases

| Scenario | Behavior |
|----------|----------|
| No internet | Queue request, show "Will submit when online" |
| Photo upload fails | Submit without photo, show warning |
| AI classification fails | Leave fields empty, user selects manually |
| Required fields missing | Shake animation on empty fields |
| Session expired | Redirect to login, preserve form data |

### Accessibility Considerations
- All inputs have clear labels
- Error messages announced via screen reader
- Photo capture has alternative (gallery)
- High contrast mode supported

---

## Workflow 2: Book a Meeting Room

### Goal
Reserve a room in under 30 seconds.

### Entry Points
1. **Quick Action** from Overview
2. **Rooms tab** → Browse → Book
3. **My Bookings** tab → New Booking

### Happy Path Flow

```
┌─────────────────────────────────────────────────────────────┐
│  STEP 1: BROWSE ROOMS                                       │
│  Time: ~5s                                                  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Meeting Rooms           [Browse] [My Bookings (2)]  │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 🏢 Conference Room A                                │   │
│  │ 3rd Floor, West Wing                                │   │
│  │ 👥 12 people  📐 450 sq ft                          │   │
│  │ [Projector] [Whiteboard] [Video Conf]               │   │
│  │                                                     │   │
│  │ ┌─────────────────────────────────────────────┐    │   │
│  │ │           📅 Book Now                       │    │   │
│  │ └─────────────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  (Scroll to see more rooms)                                 │
│                                                             │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│  STEP 2: SELECT TIME                                        │
│  Time: ~10s                                                 │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ═══════════════════════════════════════════════════════   │
│           Book Conference Room A                            │
│  ═══════════════════════════════════════════════════════   │
│                                                             │
│  Select Date:                                               │
│  ┌────┐┌────┐┌────┐┌────┐┌────┐┌────┐┌────┐               │
│  │Mon ││Tue ││Wed ││Thu ││Fri ││Sat ││Sun │               │
│  │ 15 ││ 16 ││✅17 ││ 18 ││ 19 ││ 20 ││ 21 │               │
│  └────┘└────┘└────┘└────┘└────┘└────┘└────┘               │
│                                                             │
│  Start Time:                                                │
│  ┌────┐┌────┐┌────┐┌────┐┌────┐┌────┐                     │
│  │9:00││9:30││10:0││10:3││✅11:││11:3│ ...                │
│  └────┘└────┘└────┘└────┘└────┘└────┘                     │
│                                                             │
│  End Time:                                                  │
│  ┌────┐┌────┐┌────┐                                         │
│  │11:3││✅12:││12:3│ ... (only after start)                │
│  └────┘└────┘└────┘                                         │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │           Confirm Booking                           │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Conflict Resolution

```
If time slot is taken:

┌─────────────────────────────────────────────────────┐
│  ⚠️ Time Slot Unavailable                           │
│                                                     │
│  Conference Room A is already booked:               │
│  11:00 AM - 12:00 PM by John Smith                  │
│                                                     │
│  [Choose Different Time]  [Find Another Room]       │
└─────────────────────────────────────────────────────┘
```

---

## Workflow 3: Track Request Status

### Goal
Check status and history with minimal effort.

### Flow

```
┌─────────────────────────────────────────────────────────────┐
│  OVERVIEW SCREEN                                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Good Morning,                                              │
│  Sarah 👋                                                   │
│  🏢 The Tower - Floor 12                                    │
│                                                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐                    │
│  │   ⚠️     │ │   ✅     │ │   📅     │                    │
│  │    2     │ │    5     │ │    3     │                    │
│  │  Active  │ │ Completed│ │ Bookings │                    │
│  └──────────┘ └──────────┘ └──────────┘                    │
│                                                             │
│  Tap any stat card → Navigate to filtered list              │
│                                                             │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│  REQUESTS LIST                                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  [All] [Active (2)] [Completed (5)]  ┌────────┐            │
│                                      │+ New   │            │
│                                      └────────┘            │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ #TKT-2024-0042          🟡 open        🔴 high     │   │
│  │ Leaky faucet in kitchen                             │   │
│  │ Plumbing                                            │   │
│  │ ⏱️ 45% elapsed ────────────────○                   │   │
│  │ Mar 15 → Mike Johnson                               │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ #TKT-2024-0038          🔵 in_progress  🟡 medium  │   │
│  │ HVAC not working in meeting room                    │   │
│  │ HVAC                                                │   │
│  │ ⏱️ 78% elapsed ───────────────────○                │   │
│  │ Mar 12 → Sarah Chen                                 │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Pull down → Refresh list                                   │
│  Tap card → View details                                    │
│                                                             │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│  REQUEST DETAIL                                             │
├─────────────────────────────────────────────────────────────┤
│  ← #TKT-2024-0042                                           │
│                                                             │
│  🟡 open          🔴 high                                   │
│                                                             │
│  Leaky faucet in kitchen                                    │
│                                                             │
│  The kitchen sink faucet has been dripping constantly...    │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 📎 Category: Plumbing                               │   │
│  │ 📅 Created: Mar 15, 2024 9:30 AM                    │   │
│  │ 👤 Assigned To: Mike Johnson                        │   │
│  │ 📍 Location: Kitchen - Floor 12                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  SLA Progress:                                              │
│  ━━━━━━━━━━━━━━━━━━━━━━━━╺━━━━━━━━━━━━ 45% elapsed         │
│  Due: Mar 16, 2024 9:30 AM                                  │
│                                                             │
│  ┌─────────────────────┐  ┌─────────────────────┐          │
│  │    📷 Before        │  │    📷 After         │          │
│  │    [Photo]          │  │    Pending...       │          │
│  └─────────────────────┘  └─────────────────────┘          │
│                                                             │
│  ─────── Updates ───────                                   │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Technician assigned: Mike Johnson                   │   │
│  │ Mar 15, 2024 10:15 AM                               │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 💬 Mike Johnson: I'll be there this afternoon...    │   │
│  │ Mar 15, 2024 11:00 AM                               │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  [Add Comment]  [Cancel Request]  (if open)                │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Workflow 4: Rate Completed Service

### Goal
Provide feedback on resolved requests.

### Flow

```
When ticket status changes to "completed":

1. Push notification arrives:
   "Your request #TKT-0042 has been resolved"

2. User taps notification → Opens detail

3. Rating section appears:
   ┌─────────────────────────────────────────────────────┐
   │                                                     │
   │   Rate this resolution                              │
   │                                                     │
   │   ⭐ ⭐ ⭐ ⭐ ⭐                                     │
   │   Tap a star to rate                                │
   │                                                     │
   │   ┌─────────────────────────────────────────────┐   │
   │   │  💬 Add a comment (optional)                │   │
   │   │  [Great service, fixed quickly!           ] │   │
   │   └─────────────────────────────────────────────┘   │
   │                                                     │
   │           [Submit Rating]                           │
   │                                                     │
   └─────────────────────────────────────────────────────┘

4. After rating:
   - Stars fill with animation
   - Haptic feedback
   - "Thank you for your feedback!" toast
   - Rating locked (can't change)
```

---

## Workflow 5: Manage Profile & Settings

### Current Flow

```
┌─────────────────────────────────────────────────────────────┐
│  PROFILE SCREEN                                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│                    ┌─────────┐                              │
│                    │    S    │                              │
│                    │ (avatar)│                              │
│                    └─────────┘                              │
│                    Sarah Miller                             │
│                    sarah@company.com                        │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 🏢 Organization    Acme Corp                      │   │
│  └─────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 📍 Property        The Tower                      │   │
│  └─────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 🎭 Role            Tenant                         │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 🌙 Switch to Dark Mode              ▶             │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 🚪 Sign Out                                         │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Future Enhanced Flow

```
Add to Profile screen:

┌─────────────────────────────────────────────────────┐
│  Edit Profile                              ▶        │
├─────────────────────────────────────────────────────┤
│  Notification Settings                     ▶        │
├─────────────────────────────────────────────────────┤
│  Security (Password/2FA)                   ▶        │
├─────────────────────────────────────────────────────┤
│  Language                                  ▶  English│
├─────────────────────────────────────────────────────┤
│  Help & Support                            ▶        │
└─────────────────────────────────────────────────────┘
```

---

## Gesture & Interaction Patterns

### Standard Gestures

| Gesture | Action | Screen |
|---------|--------|--------|
| Pull Down | Refresh list | Lists |
| Swipe Left | Quick actions (future) | Request cards |
| Long Press | Peek preview (future) | Room cards |
| Pinch | Zoom photo | Photo viewer |
| Double Tap | Like/upvote (future) | Comments |

### Button Interactions

| Type | Feedback |
|------|----------|
| Primary CTA | Scale 0.97 on press, spring back |
| Destructive | Scale 0.97 + color shift |
| Icon Button | Opacity 0.7 on press |
| List Item | Background highlight |

### Animation Timing

| Animation | Duration | Easing |
|-----------|----------|--------|
| Screen transition | 300ms | ease-in-out |
| Button press | 100ms | spring |
| Card entrance | 400ms | spring |
| Modal open | 250ms | ease-out |
| List item add | 300ms | spring |
| Skeleton shimmer | 1500ms | linear loop |

---

## Navigation Patterns

### Tab Bar Behavior

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                  [Content Area]                             │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│  🏠        📋        📅        👤                           │
│  Home    Requests   Rooms   Profile                         │
│                                                             │
│  • Active tab: Primary color + filled icon                  │
│  • Inactive: Gray + outline icon                            │
│  • Badge on Requests: Number of active tickets              │
│  • Badge on Rooms: Upcoming bookings today                  │
└─────────────────────────────────────────────────────────────┘
```

### Navigation Stack

```
Root Stack
├── (auth) - Authentication flow
│   └── login.tsx
├── (tenant-tabs) - Main app
│   ├── overview.tsx
│   ├── requests.tsx
│   ├── rooms.tsx
│   └── profile.tsx
├── request/ - Request detail flow
│   ├── [id].tsx (detail)
│   └── new.tsx (create)
└── room/ - Room detail (future)
    └── [id].tsx
```

### Modal Presentation

| Content | Presentation | Dismiss |
|---------|--------------|---------|
| New Request | Full screen modal | Slide down |
| Booking Modal | Bottom sheet | Slide down |
| Image Viewer | Full screen | Tap to close |
| Confirmation | Alert | Tap outside |

---

## Empty States

### No Requests

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                                                             │
│                    ┌─────────────┐                          │
│                    │   📋        │                          │
│                    │  (icon)     │                          │
│                    └─────────────┘                          │
│                                                             │
│                 No requests yet                             │
│                                                             │
│     Tap the + button to raise your first                   │
│     service request                                         │
│                                                             │
│              ┌─────────────────────┐                       │
│              │    + New Request    │                       │
│              └─────────────────────┘                       │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### No Bookings

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                    ┌─────────────┐                          │
│                    │   📅        │                          │
│                    │  (icon)     │                          │
│                    └─────────────┘                          │
│                                                             │
│              No upcoming bookings                           │
│                                                             │
│         Book a room for your next meeting                  │
│                                                             │
│              ┌─────────────────────┐                       │
│              │    Browse Rooms     │                       │
│              └─────────────────────┘                       │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Error State

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                    ┌─────────────┐                          │
│                    │   ⚠️        │                          │
│                    │  (icon)     │                          │
│                    └─────────────┘                          │
│                                                             │
│              Something went wrong                           │
│                                                             │
│         We couldn't load your requests.                    │
│         Please check your connection.                      │
│                                                             │
│              ┌─────────────────────┐                       │
│              │     Try Again       │                       │
│              └─────────────────────┘                       │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Responsive Behavior

### Phone (Base)
- Single column layouts
- Full-screen modals
- Bottom tab navigation
- Touch targets: 44x44pt minimum

### Tablet (iPad/Android Tablet)
- Split view: Master-detail
- Side-by-side forms
- Floating modals
- Grid layouts (2 columns)

### Foldable (Future)
- Adaptive layouts based on fold state
- Continuity between folded/unfolded

---

## Accessibility Patterns

### Screen Reader Labels

```tsx
// Good
<TouchableOpacity 
  accessibilityLabel="Submit service request"
  accessibilityHint="Creates a new maintenance ticket"
  accessibilityRole="button"
>
  <Text>Submit</Text>
</TouchableOpacity>

// Status updates
<View accessibilityLiveRegion="polite">
  <Text>Request submitted successfully</Text>
</View>
```

### Focus Management

```
Modal opens → Focus moves to modal title
Form submits → Focus moves to success message
Error occurs → Focus moves to error banner
```

### Dynamic Type Support

```tsx
// Use system font sizes
<Text style={{ fontSize: 16 }}>  // Fixed - bad
<Text style={Typography.bodyMedium}>  // Scales - good
```

---

*Document Version: 1.0*  
*Last Updated: March 31, 2026*
