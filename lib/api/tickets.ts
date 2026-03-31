/**
 * Ticket API Services
 * CRUD operations for tickets with React Query integration
 */

import { apiClient } from './client';
import { 
  Ticket, 
  TicketComment, 
  CreateTicketInput, 
  UpdateTicketInput, 
  CreateCommentInput,
  PaginatedResponse,
  TicketActivity
} from '@/types';

// ==================== TICKETS ====================

export interface GetTicketsParams {
  property_id?: string;
  status?: string;
  priority?: string;
  category?: string;
  assigned_to?: string;
  search?: string;
  page?: number;
  per_page?: number;
}

export async function getTickets(params: GetTicketsParams = {}): Promise<PaginatedResponse<Ticket>> {
  const { data } = await apiClient.get('/tickets', {
    params: {
      select: '*,property:properties(*),tenant:users(*),assigned_to_user:users(*)',
      order: 'created_at.desc',
      ...params,
    },
  });
  
  return {
    data: data || [],
    count: data?.length || 0,
    page: params.page || 1,
    per_page: params.per_page || 20,
    total_pages: 1,
    has_more: false,
  };
}

export async function getTicketById(id: string): Promise<Ticket> {
  const { data } = await apiClient.get(`/tickets`, {
    params: {
      id: `eq.${id}`,
      select: '*,property:properties(*),tenant:users(*),assigned_to_user:users(*)',
    },
  });
  
  return data?.[0];
}

export async function createTicket(input: CreateTicketInput): Promise<Ticket> {
  const { data } = await apiClient.post('/tickets', {
    ...input,
    status: 'open',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  
  return data?.[0];
}

export async function updateTicket(id: string, input: UpdateTicketInput): Promise<Ticket> {
  const { data } = await apiClient.patch('/tickets', {
    ...input,
    updated_at: new Date().toISOString(),
  }, {
    params: { id: `eq.${id}` },
  });
  
  return data?.[0];
}

export async function cancelTicket(id: string, reason?: string): Promise<Ticket> {
  const { data } = await apiClient.patch('/tickets', {
    status: 'cancelled',
    cancellation_reason: reason,
    cancelled_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }, {
    params: { id: `eq.${id}` },
  });
  
  return data?.[0];
}

export async function rateTicket(id: string, rating: number, comment?: string): Promise<Ticket> {
  const { data } = await apiClient.patch('/tickets', {
    rating,
    rating_comment: comment,
    updated_at: new Date().toISOString(),
  }, {
    params: { id: `eq.${id}` },
  });
  
  return data?.[0];
}

// ==================== COMMENTS ====================

export async function getTicketComments(ticketId: string): Promise<TicketComment[]> {
  const { data } = await apiClient.get('/ticket_comments', {
    params: {
      ticket_id: `eq.${ticketId}`,
      select: '*,author:users(*)',
      order: 'created_at.desc',
    },
  });
  
  return data || [];
}

export async function addComment(input: CreateCommentInput): Promise<TicketComment> {
  const { data } = await apiClient.post('/ticket_comments', {
    ...input,
    is_internal: false,
    created_at: new Date().toISOString(),
  });
  
  return data?.[0];
}

// ==================== ACTIVITY ====================

export async function getTicketActivity(ticketId: string): Promise<TicketActivity[]> {
  const { data } = await apiClient.get('/ticket_activities', {
    params: {
      ticket_id: `eq.${ticketId}`,
      select: '*,actor:users(*)',
      order: 'created_at.desc',
    },
  });
  
  return data || [];
}

// ==================== CATEGORIES ====================

export async function getTicketCategories(propertyId?: string): Promise<string[]> {
  // In a real implementation, this would fetch from a categories table
  // For now, return default categories
  return [
    'Maintenance',
    'Cleaning',
    'Security',
    'IT Support',
    'Facilities',
    'HVAC',
    'Plumbing',
    'Electrical',
    'Other',
  ];
}
