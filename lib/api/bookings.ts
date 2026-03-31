/**
 * Room Booking API Services
 */

import { apiClient } from './client';
import { MeetingRoom, RoomBooking, TimeSlot, CreateBookingInput } from '@/types';

export interface GetRoomsParams {
  property_id?: string;
  capacity?: number;
  date?: string;
}

export async function getRooms(params: GetRoomsParams = {}): Promise<MeetingRoom[]> {
  const queryParams: Record<string, string | number | undefined> = {
    is_active: 'eq.true',
    select: '*,property:properties(*)',
    order: 'name.asc',
  };
  
  if (params.property_id) {
    queryParams.property_id = `eq.${params.property_id}`;
  }
  
  if (params.capacity) {
    queryParams.capacity = `gte.${params.capacity}`;
  }
  
  const { data } = await apiClient.get('/meeting_rooms', { params: queryParams });
  return data || [];
}

export async function getRoomById(id: string): Promise<MeetingRoom> {
  const { data } = await apiClient.get('/meeting_rooms', {
    params: {
      id: `eq.${id}`,
      select: '*,property:properties(*)',
    },
  });
  
  return data?.[0];
}

export async function getRoomAvailability(
  roomId: string, 
  date: string
): Promise<TimeSlot[]> {
  // Get existing bookings for the room on this date
  const { data: bookings } = await apiClient.get('/room_bookings', {
    params: {
      room_id: `eq.${roomId}`,
      date: `eq.${date}`,
      status: 'eq.confirmed',
    },
  });
  
  // Generate time slots (9 AM to 6 PM, 30 min intervals)
  const slots: TimeSlot[] = [];
  const startHour = 9;
  const endHour = 18;
  
  for (let hour = startHour; hour < endHour; hour++) {
    for (const minute of [0, 30]) {
      const startTime = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      const endMinute = minute === 0 ? 30 : 0;
      const endHourAdjusted = minute === 30 ? hour + 1 : hour;
      const endTime = `${endHourAdjusted.toString().padStart(2, '0')}:${endMinute.toString().padStart(2, '0')}`;
      
      // Check if slot is booked
      const isBooked = bookings?.some((booking: RoomBooking) => 
        booking.start_time <= startTime && booking.end_time > startTime
      );
      
      slots.push({
        start_time: startTime,
        end_time: endTime,
        is_available: !isBooked,
      });
    }
  }
  
  return slots;
}

export interface GetBookingsParams {
  user_id?: string;
  room_id?: string;
  date_from?: string;
  date_to?: string;
  status?: string;
}

export async function getBookings(params: GetBookingsParams = {}): Promise<RoomBooking[]> {
  const queryParams: Record<string, string | undefined> = {
    select: '*,room:meeting_rooms(*),user:users(*)',
    order: 'date.desc,start_time.asc',
  };
  
  if (params.user_id) {
    queryParams.user_id = `eq.${params.user_id}`;
  }
  
  if (params.room_id) {
    queryParams.room_id = `eq.${params.room_id}`;
  }
  
  if (params.status) {
    queryParams.status = `eq.${params.status}`;
  }
  
  if (params.date_from) {
    queryParams.date = `gte.${params.date_from}`;
  }
  
  if (params.date_to) {
    queryParams.date = `lte.${params.date_to}`;
  }
  
  const { data } = await apiClient.get('/room_bookings', { params: queryParams });
  return data || [];
}

export async function createBooking(input: CreateBookingInput): Promise<RoomBooking> {
  const { data } = await apiClient.post('/room_bookings', {
    ...input,
    status: 'confirmed',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  
  return data?.[0];
}

export async function cancelBooking(id: string): Promise<RoomBooking> {
  const { data } = await apiClient.patch('/room_bookings', {
    status: 'cancelled',
    updated_at: new Date().toISOString(),
  }, {
    params: { id: `eq.${id}` },
  });
  
  return data?.[0];
}

export async function checkInBooking(id: string): Promise<RoomBooking> {
  const { data } = await apiClient.patch('/room_bookings', {
    checked_in_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }, {
    params: { id: `eq.${id}` },
  });
  
  return data?.[0];
}
