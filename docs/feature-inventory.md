# Foundever Tenant Portal - Feature Inventory

## Executive Summary

This document provides a complete feature inventory for achieving **100% web-to-mobile parity** in the Foundever Tenant Portal mobile application.

**Current State:** MVP with core tenant features  
**Target:** Full feature parity with web platform  
**Platform:** React Native (Expo SDK 54) + Supabase Backend

---

## Current Mobile Implementation

### ✅ Implemented Features

#### Authentication & Onboarding
| Feature | Status | Notes |
|---------|--------|-------|
| Landing Page | ✅ Complete | Animated marketing screen with brand messaging |
| Email/Password Login | ✅ Complete | Supabase auth integration |
| Session Persistence | ✅ Complete | AsyncStorage with auto-refresh |
| Biometric Login | ❌ Missing | Face ID / Touch ID authentication |
| Password Reset | ⚠️ Partial | UI placeholder only |
| Account Verification | ❌ Missing | Email verification flow |

#### Dashboard / Overview
| Feature | Status | Notes |
|---------|--------|-------|
| Greeting Header | ✅ Complete | Dynamic time-based greeting |
| Property Badge | ✅ Complete | Shows current property context |
| Statistics Cards | ✅ Complete | Active/Completed/Bookings counts |
| Quick Actions | ✅ Complete | Raise request, View requests, Book room |
| Activity Feed | ❌ Missing | Recent activity timeline |
| Announcements | ❌ Missing | Property announcements/notices |
| Weather Widget | ❌ Missing | Local weather for property |

#### Service Requests (Tickets)
| Feature | Status | Notes |
|---------|--------|-------|
| Request List | ✅ Complete | Filterable list with status chips |
| Request Detail | ✅ Complete | Full ticket details, SLA progress |
| Create Request | ✅ Complete | AI-powered classification |
| Photo Upload | ✅ Complete | Camera + Gallery (up to 4 photos) |
| Status Tracking | ✅ Complete | Real-time status updates |
| Rating System | ✅ Complete | 5-star rating on completion |
| Comments/Updates | ✅ Partial | Read-only view of comments |
| Add Comments | ❌ Missing | Cannot add replies from mobile |
| Request Cancellation | ❌ Missing | Cancel pending requests |
| Request Editing | ❌ Missing | Edit before assignment |
| Duplicate Request | ❌ Missing | Clone existing request |
| Offline Support | ❌ Missing | Queue requests when offline |

#### Meeting Rooms
| Feature | Status | Notes |
|---------|--------|-------|
| Room Listing | ✅ Complete | Browse available rooms |
| Room Detail | ⚠️ Partial | Basic info, no detailed view |
| Room Photos | ❌ Missing | Gallery of room images |
| Booking Creation | ✅ Complete | Date/time slot selection |
| My Bookings | ✅ Complete | List with cancel option |
| Recurring Bookings | ❌ Missing | Weekly/monthly repeats |
| Booking Invites | ❌ Missing | Add attendees via email |
| Calendar Sync | ❌ Missing | Export to device calendar |
| QR Check-in | ❌ Missing | Scan to confirm booking |

#### User Profile
| Feature | Status | Notes |
|---------|--------|-------|
| View Profile | ✅ Complete | Basic user info display |
| Dark Mode Toggle | ✅ Complete | Theme switching |
| Sign Out | ✅ Complete | Secure logout |
| Edit Profile | ❌ Missing | Update name, phone, avatar |
| Notification Settings | ❌ Missing | Push notification preferences |
| Language Selection | ❌ Missing | Multi-language support |
| Security Settings | ❌ Missing | Change password, 2FA |
| Linked Accounts | ❌ Missing | Connect social accounts |

---

## Missing Web Features (To Be Implemented)

### 1. Notifications Center 🔔
**Priority: HIGH**

| Feature | Description | Complexity |
|---------|-------------|------------|
| Push Notifications | Expo Push Notifications integration | Medium |
| Notification List | In-app notification center | Low |
| Notification Preferences | Toggle categories (requests, bookings, announcements) | Medium |
| Deep Linking | Navigate to relevant screen from notification | Medium |
| Badge Counts | Tab bar notification badges | Low |

**API Dependencies:**
- `expo-notifications` setup
- Supabase `user_notification_settings` table
- Push token registration endpoint

---

### 2. Documents & Resources 📄
**Priority: MEDIUM**

| Feature | Description | Complexity |
|---------|-------------|------------|
| Document List | Browse property documents | Low |
| Document Viewer | In-app PDF viewer | Medium |
| Download Offline | Save docs for offline access | Medium |
| Document Categories | Filter by type (policies, forms, guides) | Low |
| E-Signature | Sign documents digitally | High |

**API Dependencies:**
- Supabase Storage for documents
- `react-native-pdf` or WebView viewer

---

### 3. Visitor Management 🚶
**Priority: MEDIUM**

| Feature | Description | Complexity |
|---------|-------------|------------|
| Visitor Pre-registration | Add expected visitors | Medium |
| Visitor History | Past visitor log | Low |
| QR Pass Generation | Generate visitor QR codes | Medium |
| Visitor Notifications | Alert when visitor arrives | Medium |
| Recurring Visitors | Save frequent visitors | Low |

**API Dependencies:**
- `visitors` table
- QR code generation library

---

### 4. Parking Management 🚗
**Priority: MEDIUM**

| Feature | Description | Complexity |
|---------|-------------|------------|
| Parking Spot View | View assigned spots | Low |
| Guest Parking | Book guest spots | Medium |
| Parking History | Entry/exit logs | Low |
| EV Charging | Reserve charging stations | Medium |
| Parking Payments | Pay for additional parking | High |

---

### 5. Community & Communication 💬
**Priority: LOW**

| Feature | Description | Complexity |
|---------|-------------|------------|
| Community Feed | Property-wide announcements | Medium |
| Neighbor Directory | Contact other tenants (opt-in) | Medium |
| Emergency Contacts | Quick access to security/medical | Low |
| Feedback/Surveys | Submit property feedback | Medium |
| Events Calendar | Property events and activities | Medium |

---

### 6. Smart Building Integration 🏢
**Priority: LOW**

| Feature | Description | Complexity |
|---------|-------------|------------|
| Access Control | Unlock doors via app | High |
| Elevator Call | Call elevator to floor | High |
| HVAC Control | Adjust temperature in booked rooms | High |
| Lighting Control | Control smart lights | High |
| Energy Dashboard | View energy usage | Medium |

---

### 7. Billing & Payments 💰
**Priority: HIGH**

| Feature | Description | Complexity |
|---------|-------------|------------|
| Invoice List | View all invoices | Low |
| Invoice Detail | Line items and breakdown | Low |
| Payment Methods | Add/remove cards | High |
| Make Payment | Process payments | High |
| Payment History | Past transactions | Low |
| Auto-pay Setup | Recurring payment setup | High |
| Download Receipts | PDF receipts | Medium |

---

### 8. Advanced Request Features 🔧
**Priority: MEDIUM**

| Feature | Description | Complexity |
|---------|-------------|------------|
| Request Templates | Save common request types | Low |
| Scheduled Requests | Future-dated requests | Medium |
| Priority Override | Request emergency escalation | Low |
| Vendor Ratings | Rate service providers | Low |
| Cost Approval | Approve quote for repairs | Medium |
| Inventory Requests | Request supplies/items | Medium |

---

## Database Schema Coverage

### Tables Referenced in Mobile
```
✅ users (via Supabase Auth)
✅ organization_memberships
✅ property_memberships
✅ properties
✅ tickets
✅ ticket_comments
✅ meeting_rooms
✅ meeting_room_bookings
```

### Tables Not Yet Integrated
```
❌ notifications
❌ documents
❌ visitors
❌ parking_spots
❌ parking_bookings
❌ invoices
❌ payments
❌ feedback
❌ events
❌ access_logs
```

---

## UI/UX Gaps

### Mobile-Specific Patterns Needed

| Pattern | Description | Priority |
|---------|-------------|----------|
| Skeleton Loaders | Better loading states | Medium |
| Empty States | Illustrated empty screens | Low |
| Error Boundaries | Graceful error handling | High |
| Pull-to-Refresh | Consistent refresh pattern | ✅ Done |
| Infinite Scroll | For long lists | Medium |
| Swipe Actions | Quick actions on list items | Medium |
| Bottom Sheets | Native-feeling modals | Medium |
| Haptic Feedback | Touch feedback | Low |
| Shimmer Effects | Loading placeholders | Low |

### Accessibility (A11y) Gaps

| Feature | Status |
|---------|--------|
| Screen Reader Labels | ⚠️ Partial |
| Focus Management | ❌ Missing |
| High Contrast Mode | ❌ Missing |
| Font Size Scaling | ⚠️ Partial |
| VoiceOver/TalkBack | ⚠️ Partial |
| Dynamic Type | ❌ Missing |

---

## Performance Targets

| Metric | Current | Target |
|--------|---------|--------|
| App Launch Time | ~2.5s | <1.5s |
| Time to Interactive | ~3s | <2s |
| List Scroll FPS | ~50 | 60 |
| API Response Cache | None | Implement |
| Bundle Size | ~45MB | <30MB |
| Image Optimization | Basic | Advanced |

---

## Security Checklist

| Feature | Status |
|---------|--------|
| Certificate Pinning | ❌ Missing |
| Root/Jailbreak Detection | ❌ Missing |
| Secure Storage (Keychain) | ✅ Implemented |
| Biometric Authentication | ❌ Missing |
| Session Timeout | ⚠️ Basic |
| App Attestation | ❌ Missing |

---

## Next Steps

1. **Immediate (Sprint 1-2):** Complete MVP gaps (comments, cancellation)
2. **Short-term (Sprint 3-6):** Notifications, billing, documents
3. **Medium-term (Sprint 7-10):** Visitor management, parking
4. **Long-term (Sprint 11+):** Smart building integration

---

*Document Version: 1.0*  
*Last Updated: March 31, 2026*  
*Author: Product Manager Agent*
