/**
 * Core data models for Foundever Tenant Portal
 * Aligned with Supabase schema
 */

// ==================== USER ====================

export type UserRole = 'org_admin' | 'property_admin' | 'mst' | 'tenant' | 'vendor';

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  avatar_url?: string;
  role: UserRole;
  is_active: boolean;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
  last_sign_in_at?: string;
}

export interface UserProfile {
  id: string;
  user_id: string;
  full_name: string;
  phone?: string;
  avatar_url?: string;
  notification_preferences: NotificationPreferences;
  timezone: string;
  language: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationPreferences {
  push_enabled: boolean;
  email_enabled: boolean;
  ticket_updates: boolean;
  booking_reminders: boolean;
  announcements: boolean;
  marketing: boolean;
}

export interface UserMembership {
  org_id: string | null;
  org_name: string | null;
  org_role: string | null;
  properties: PropertyMembership[];
}

export interface PropertyMembership {
  id: string;
  name: string;
  code: string;
  role: UserRole;
  address?: string;
}

// ==================== ORGANIZATION ====================

export interface Organization {
  id: string;
  name: string;
  slug: string;
  logo_url?: string;
  primary_color?: string;
  is_active: boolean;
  settings: OrgSettings;
  created_at: string;
  updated_at: string;
}

export interface OrgSettings {
  features: {
    ticketing: boolean;
    room_booking: boolean;
    visitor_management: boolean;
    parking: boolean;
    documents: boolean;
    billing: boolean;
  };
  ticket_categories: string[];
  room_booking_advance_days: number;
  visitor_pre_registration: boolean;
}

// ==================== PROPERTY ====================

export interface Property {
  id: string;
  organization_id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  timezone: string;
  photo_url?: string;
  is_active: boolean;
  settings: PropertySettings;
  created_at: string;
  updated_at: string;
}

export interface PropertySettings {
  maintenance_hours: {
    start: string;
    end: string;
    days: string[];
  };
  emergency_contact?: string;
  amenities: string[];
}

// ==================== TICKETS ====================

export type TicketStatus = 
  | 'draft'
  | 'open' 
  | 'in_progress' 
  | 'on_hold' 
  | 'completed' 
  | 'cancelled'
  | 'reopened';

export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Ticket {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: string;
  subcategory?: string;
  property_id: string;
  tenant_id: string;
  assigned_to?: string;
  assigned_to_user?: User;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  cancelled_at?: string;
  sla_deadline?: string;
  sla_status?: 'on_track' | 'at_risk' | 'breached';
  photo_urls?: string[];
  resolution_notes?: string;
  resolution_photo_urls?: string[];
  cancellation_reason?: string;
  rating?: number;
  rating_comment?: string;
  ai_classification?: AIClassification;
  property?: Property;
  tenant?: User;
}

export interface AIClassification {
  category: string;
  priority: TicketPriority;
  confidence: number;
  reasoning: string;
  risk_level: 'low' | 'medium' | 'high';
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  author_id: string;
  author?: User;
  content: string;
  is_internal: boolean;
  created_at: string;
  updated_at?: string;
  attachments?: Attachment[];
}

export interface Attachment {
  id: string;
  file_name: string;
  file_url: string;
  file_type: string;
  file_size: number;
  uploaded_by: string;
  created_at: string;
}

export interface TicketActivity {
  id: string;
  ticket_id: string;
  actor_id: string;
  actor?: User;
  action: string;
  old_value?: string;
  new_value?: string;
  created_at: string;
}

// ==================== ROOMS ====================

export interface MeetingRoom {
  id: string;
  property_id: string;
  name: string;
  description?: string;
  capacity: number;
  amenities: string[];
  photo_urls?: string[];
  floor?: string;
  location_description?: string;
  is_active: boolean;
  booking_rules: BookingRules;
  created_at: string;
  updated_at: string;
  property?: Property;
}

export interface BookingRules {
  min_advance_minutes: number;
  max_advance_days: number;
  min_duration_minutes: number;
  max_duration_minutes: number;
  allow_recurring: boolean;
  require_approval: boolean;
}

export interface TimeSlot {
  start_time: string; // HH:mm
  end_time: string;   // HH:mm
  is_available: boolean;
  reason?: string;
}

export interface RoomBooking {
  id: string;
  room_id: string;
  user_id: string;
  title: string;
  description?: string;
  date: string;        // YYYY-MM-DD
  start_time: string;  // HH:mm
  end_time: string;    // HH:mm
  attendees?: string[];
  is_recurring: boolean;
  recurrence_pattern?: RecurrencePattern;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  checked_in_at?: string;
  created_at: string;
  updated_at: string;
  room?: MeetingRoom;
  user?: User;
}

export interface RecurrencePattern {
  frequency: 'daily' | 'weekly' | 'monthly';
  interval: number;
  end_date?: string;
  days_of_week?: number[];
}

// ==================== VISITORS ====================

export interface Visitor {
  id: string;
  property_id: string;
  host_id: string;
  full_name: string;
  email?: string;
  phone?: string;
  company?: string;
  photo_url?: string;
  visit_date: string;
  expected_arrival: string;
  expected_departure?: string;
  purpose?: string;
  status: 'pre_registered' | 'checked_in' | 'checked_out' | 'cancelled';
  check_in_time?: string;
  check_out_time?: string;
  qr_code?: string;
  created_at: string;
  updated_at: string;
  host?: User;
}

// ==================== NOTIFICATIONS ====================

export type NotificationType = 
  | 'ticket_created'
  | 'ticket_updated'
  | 'ticket_assigned'
  | 'ticket_completed'
  | 'booking_confirmed'
  | 'booking_reminder'
  | 'visitor_arrived'
  | 'announcement'
  | 'billing';

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  is_read: boolean;
  read_at?: string;
  created_at: string;
}

// ==================== DOCUMENTS ====================

export interface Document {
  id: string;
  property_id: string;
  category: string;
  title: string;
  description?: string;
  file_url: string;
  file_type: string;
  file_size: number;
  uploaded_by: string;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  uploaded_by_user?: User;
}

// ==================== BILLING ====================

export interface Invoice {
  id: string;
  property_id: string;
  tenant_id: string;
  invoice_number: string;
  amount: number;
  currency: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  due_date: string;
  paid_at?: string;
  items: InvoiceItem[];
  created_at: string;
  updated_at: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

// ==================== API RESPONSES ====================

export interface ApiResponse<T> {
  data: T;
  error: null;
  status: number;
  message?: string;
}

export interface ApiError {
  data: null;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  status: number;
}

export type ApiResult<T> = ApiResponse<T> | ApiError;

export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  per_page: number;
  total_pages: number;
  has_more: boolean;
}

// ==================== FORM TYPES ====================

export interface CreateTicketInput {
  title: string;
  description: string;
  category: string;
  priority?: TicketPriority;
  property_id: string;
  photo_urls?: string[];
}

export interface UpdateTicketInput {
  title?: string;
  description?: string;
  category?: string;
  priority?: TicketPriority;
  status?: TicketStatus;
  photo_urls?: string[];
}

export interface CreateBookingInput {
  room_id: string;
  title: string;
  date: string;
  start_time: string;
  end_time: string;
  description?: string;
  attendees?: string[];
}

export interface CreateCommentInput {
  ticket_id: string;
  content: string;
  attachments?: string[];
}
