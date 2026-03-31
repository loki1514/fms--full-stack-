# Development Backlog: Foundever Mobile

## Prioritization Framework

| Priority | Definition | Timeline |
|----------|------------|----------|
| **P0 - Critical** | Blocks release, core functionality | Sprint 1-2 |
| **P1 - High** | Major feature gaps, user expectations | Sprint 3-6 |
| **P2 - Medium** | Nice-to-have, competitive parity | Sprint 7-10 |
| **P3 - Low** | Enhancement, future roadmap | Sprint 11+ |

**Estimate Scale:**
- XS: < 4 hours
- S: 1-2 days
- M: 3-5 days
- L: 1-2 weeks
- XL: 2-4 weeks

---

## Phase 1: MVP Completion (Sprint 1-2)

### P0: Request Management Completion

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P0-1 | **Add Comment on Requests** | Allow tenants to add comments/updates to their tickets | S | TBD | 🔴 Open |
| P0-2 | **Cancel Pending Request** | Cancel button for tickets not yet in_progress | XS | TBD | 🔴 Open |
| P0-3 | **Edit Draft Request** | Edit tickets before assignment | S | TBD | 🔴 Open |
| P0-4 | **Request Search** | Search/filter by title/number in requests list | S | TBD | 🔴 Open |

**Technical Notes:**
- Comment API: `POST /ticket_comments` with `is_internal: false`
- Cancel API: `PATCH /tickets/{id}` with `status: 'cancelled'`
- Edit API: `PATCH /tickets/{id}` for open tickets only

---

### P0: Authentication Improvements

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P0-5 | **Biometric Login** | Face ID / Touch ID authentication | M | TBD | 🔴 Open |
| P0-6 | **Password Reset Flow** | Complete forgot password implementation | M | TBD | 🔴 Open |
| P0-7 | **Session Timeout** | Auto-logout after inactivity | XS | TBD | 🔴 Open |

**Technical Notes:**
- Use `expo-local-authentication` for biometrics
- Supabase provides password reset via email
- Implement `expo-background-fetch` for timeout

---

### P0: UI/UX Polish

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P0-8 | **Pull-to-Refresh Consistency** | Ensure all lists have PTR | XS | TBD | 🟡 Partial |
| P0-9 | **Loading Skeletons** | Replace spinners with skeleton screens | M | TBD | 🔴 Open |
| P0-10 | **Error Boundaries** | Global error handling, retry UI | S | TBD | 🔴 Open |
| P0-11 | **Empty States** | Illustrated empty screens for all lists | S | TBD | 🔴 Open |

---

## Phase 2: Core Feature Expansion (Sprint 3-6)

### P1: Notification Center

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P1-1 | **Push Notification Setup** | Expo push notification infrastructure | M | TBD | 🔴 Open |
| P1-2 | **Notification List Screen** | In-app notification center | S | TBD | 🔴 Open |
| P1-3 | **Notification Preferences** | Toggle categories per user | M | TBD | 🔴 Open |
| P1-4 | **Deep Linking** | Navigate from notification to relevant screen | S | TBD | 🔴 Open |
| P1-5 | **Badge Counts** | Tab bar notification badges | XS | TBD | 🔴 Open |

**Technical Spec:**
```typescript
// New tables needed:
- notifications (id, user_id, type, title, body, data, read, created_at)
- user_notification_settings (user_id, push_enabled, categories)

// Expo integration:
- expo-notifications for tokens
- Supabase function to send push on ticket update
```

**Acceptance Criteria:**
- [ ] User receives push when ticket status changes
- [ ] User receives push when comment is added
- [ ] User receives push for booking reminders
- [ ] Tapping notification opens correct screen
- [ ] Badge count updates in real-time

---

### P1: Documents & Resources

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P1-6 | **Document List** | Browse property documents | S | TBD | 🔴 Open |
| P1-7 | **PDF Viewer** | In-app document viewing | M | TBD | 🔴 Open |
| P1-8 | **Download Offline** | Save docs for offline access | M | TBD | 🔴 Open |
| P1-9 | **New Tab: Documents** | Add Documents to bottom nav | XS | TBD | 🔴 Open |

**Technical Spec:**
```typescript
// New table:
- documents (id, property_id, title, category, file_url, created_at)

// Dependencies:
- react-native-pdf or WebView
- expo-file-system for downloads
```

---

### P1: Billing & Payments (Basic)

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P1-10 | **Invoice List** | View all invoices with status | S | TBD | 🔴 Open |
| P1-11 | **Invoice Detail** | Line items and amounts | S | TBD | 🔴 Open |
| P1-12 | **Payment History** | Past transactions list | S | TBD | 🔴 Open |
| P1-13 | **New Tab: Billing** | Add Billing to bottom nav | XS | TBD | 🔴 Open |

**Technical Spec:**
```typescript
// New tables:
- invoices (id, user_id, property_id, amount, status, due_date, items)
- payments (id, invoice_id, amount, method, status, created_at)

// Display only for Phase 2 - payments in Phase 3
```

---

### P1: Profile Management

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P1-14 | **Edit Profile** | Update name, phone, avatar | M | TBD | 🔴 Open |
| P1-15 | **Change Password** | In-app password change | S | TBD | 🔴 Open |
| P1-16 | **Notification Settings** | Per-category preferences | S | TBD | 🔴 Open |

---

## Phase 3: Advanced Features (Sprint 7-10)

### P2: Visitor Management

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P2-1 | **Visitor Pre-registration** | Add expected visitors | M | TBD | 🔴 Open |
| P2-2 | **QR Pass Generation** | Generate visitor QR codes | M | TBD | 🔴 Open |
| P2-3 | **Visitor History** | Past visitor log | S | TBD | 🔴 Open |
| P2-4 | **Recurring Visitors** | Save frequent visitors | S | TBD | 🔴 Open |

**Technical Spec:**
```typescript
// New table:
- visitors (id, user_id, name, email, phone, company, recurring)
- visitor_passes (id, visitor_id, qr_code, valid_from, valid_until, used)

// Libraries:
- react-native-qrcode-svg for generation
- expo-barcode-scanner for check-in (admin)
```

---

### P2: Enhanced Room Booking

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P2-5 | **Room Detail View** | Full room information with photos | S | TBD | 🔴 Open |
| P2-6 | **Recurring Bookings** | Weekly/monthly repeats | M | TBD | 🔴 Open |
| P2-7 | **Calendar Sync** | Export to device calendar | S | TBD | 🔴 Open |
| P2-8 | **Booking Invites** | Add attendees via email | M | TBD | 🔴 Open |
| P2-9 | **Room Filters** | Filter by capacity, amenities | S | TBD | 🔴 Open |

---

### P2: Parking Management

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P2-10 | **Parking Spot View** | View assigned spots | S | TBD | 🔴 Open |
| P2-11 | **Guest Parking Booking** | Book temporary spots | M | TBD | 🔴 Open |
| P2-12 | **Parking History** | Entry/exit logs | S | TBD | 🔴 Open |

---

### P2: Community Features

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P2-13 | **Property Announcements** | Admin-to-tenant notices | M | TBD | 🔴 Open |
| P2-14 | **Events Calendar** | Property events | M | TBD | 🔴 Open |
| P2-15 | **Emergency Contacts** | Quick dial for security/medical | XS | TBD | 🔴 Open |
| P2-16 | **Feedback/Surveys** | Submit property feedback | M | TBD | 🔴 Open |

---

## Phase 4: Premium Features (Sprint 11+)

### P3: Payment Processing

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P3-1 | **Payment Methods** | Add/remove credit cards | L | TBD | 🔴 Open |
| P3-2 | **In-App Payments** | Process payments via Stripe | L | TBD | 🔴 Open |
| P3-3 | **Auto-pay Setup** | Recurring payment configuration | M | TBD | 🔴 Open |
| P3-4 | **Apple/Google Pay** | Native payment methods | M | TBD | 🔴 Open |

**Technical Spec:**
```typescript
// Integration:
- @stripe/stripe-react-native
- Supabase functions for payment intents
- Webhook handling for payment status
```

---

### P3: Smart Building Integration

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P3-5 | **Mobile Access Control** | Unlock doors via BLE | XL | TBD | 🔴 Open |
| P3-6 | **Elevator Call** | Call elevator to floor | XL | TBD | 🔴 Open |
| P3-7 | **HVAC Control** | Adjust room temperature | XL | TBD | 🔴 Open |
| P3-8 | **Energy Dashboard** | View energy usage | L | TBD | 🔴 Open |

**Technical Spec:**
```typescript
// Requires:
- Hardware integration with building systems
- BLE integration (react-native-ble-plx)
- IoT platform API integration
```

---

### P3: Advanced Request Features

| ID | Feature | Description | Est. | Owner | Status |
|----|---------|-------------|------|-------|--------|
| P3-9 | **Request Templates** | Save common request types | S | TBD | 🔴 Open |
| P3-10 | **Scheduled Requests** | Future-dated submissions | M | TBD | 🔴 Open |
| P3-11 | **Cost Approval Workflow** | Approve quotes in-app | M | TBD | 🔴 Open |
| P3-12 | **Offline Mode** | Queue requests without connection | L | TBD | 🔴 Open |

---

## Technical Debt & Infrastructure

### Infrastructure

| ID | Item | Description | Est. | Priority |
|----|------|-------------|------|----------|
| INF-1 | **Error Monitoring** | Sentry integration | S | P1 |
| INF-2 | **Analytics** | Mixpanel/Amplitude setup | S | P1 |
| INF-3 | **Feature Flags** | LaunchDarkly or custom | M | P2 |
| INF-4 | **OTA Updates** | EAS Update configuration | S | P1 |
| INF-5 | **E2E Tests** | Detox or Maestro setup | L | P2 |
| INF-6 | **Unit Test Coverage** | Jest, 80% target | L | P1 |

### Performance

| ID | Item | Description | Est. | Priority |
|----|------|-------------|------|----------|
| PERF-1 | **Image Optimization** | CDN + lazy loading | M | P1 |
| PERF-2 | **List Virtualization** | FlashList integration | S | P1 |
| PERF-3 | **Bundle Splitting** | Code splitting by route | M | P2 |
| PERF-4 | **Query Caching** | React Query integration | M | P1 |
| PERF-5 | **Background Sync** | Queue API calls offline | L | P2 |

### Accessibility

| ID | Item | Description | Est. | Priority |
|----|------|-------------|------|----------|
| A11Y-1 | **Screen Reader Audit** | Full VoiceOver/TalkBack pass | M | P1 |
| A11Y-2 | **Focus Management** | Proper focus indicators | S | P1 |
| A11Y-3 | **Dynamic Type Support** | Respect system font sizes | S | P2 |
| A11Y-4 | **High Contrast Mode** | Accessible color schemes | M | P3 |

---

## Sprint Planning Overview

### Sprint 1 (Weeks 1-2)
**Theme: MVP Hardening**

| Stories | Points | Focus |
|---------|--------|-------|
| P0-1, P0-2, P0-3, P0-8 | 13 | Request completion |
| P0-10, P0-11 | 8 | Error/empty states |
| INF-1, INF-4 | 5 | Monitoring |
| **Total** | **26** | |

---

### Sprint 2 (Weeks 3-4)
**Theme: Auth & Polish**

| Stories | Points | Focus |
|---------|--------|-------|
| P0-5, P0-6 | 13 | Biometric + password reset |
| P0-9 | 8 | Skeleton loaders |
| PERF-1, PERF-4 | 13 | Performance |
| **Total** | **34** | |

---

### Sprint 3-4 (Weeks 5-8)
**Theme: Notifications**

| Stories | Points | Focus |
|---------|--------|-------|
| P1-1 to P1-5 | 21 | Notification center |
| P1-14, P1-15 | 13 | Profile management |
| INF-2 | 3 | Analytics |
| **Total** | **37** | |

---

### Sprint 5-6 (Weeks 9-12)
**Theme: Documents & Billing**

| Stories | Points | Focus |
|---------|--------|-------|
| P1-6 to P1-9 | 19 | Documents |
| P1-10 to P1-13 | 15 | Billing (display) |
| INF-5 | 21 | E2E tests |
| **Total** | **55** | |

---

## Risk Assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| Supabase rate limits | High | Implement caching, debouncing |
| Push notification deliverability | Medium | Fallback to in-app notifications |
| Payment compliance (PCI-DSS) | High | Use Stripe SDK, avoid storing cards |
| iOS App Store rejection | Medium | Follow HIG, beta test with TestFlight |
| BLE hardware integration | High | Phase 4, extensive testing required |

---

## Success Metrics

| Metric | Target | Current |
|--------|--------|---------|
| App Store Rating | 4.5+ | N/A |
| Crash-Free Rate | 99.5% | N/A |
| Daily Active Users | 70% of tenants | N/A |
| Request Submission via Mobile | 60% of total | 0% |
| Average Session Duration | 3+ minutes | N/A |
| Task Completion Rate | 85%+ | N/A |

---

*Document Version: 1.0*  
*Last Updated: March 31, 2026*  
*Next Review: After Sprint 2 completion*
