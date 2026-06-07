import { Booking } from '../../types';

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  startTime: Date;
  endTime: Date;
  attendees?: string[];
  location?: string;
}

export interface CalendarSyncResult {
  success: boolean;
  externalEventId?: string;
  provider: 'exchange' | 'google';
  error?: string;
}

export class CalendarAdapter {
  private exchangeEvents: Map<string, CalendarEvent> = new Map();
  private googleEvents: Map<string, CalendarEvent> = new Map();

  async syncToExchange(booking: Booking): Promise<CalendarSyncResult> {
    try {
      const event: CalendarEvent = {
        id: `exch-${booking.id}`,
        title: booking.title,
        description: booking.description,
        startTime: booking.startTime,
        endTime: booking.endTime,
        attendees: [booking.userId],
        location: booking.resourceIds.join(', '),
      };
      this.exchangeEvents.set(booking.id, event);
      return {
        success: true,
        externalEventId: event.id,
        provider: 'exchange',
      };
    } catch (e) {
      return {
        success: false,
        provider: 'exchange',
        error: (e as Error).message,
      };
    }
  }

  async syncToGoogle(booking: Booking): Promise<CalendarSyncResult> {
    try {
      const event: CalendarEvent = {
        id: `google-${booking.id}`,
        title: booking.title,
        description: booking.description,
        startTime: booking.startTime,
        endTime: booking.endTime,
        attendees: [booking.userId],
        location: booking.resourceIds.join(', '),
      };
      this.googleEvents.set(booking.id, event);
      return {
        success: true,
        externalEventId: event.id,
        provider: 'google',
      };
    } catch (e) {
      return {
        success: false,
        provider: 'google',
        error: (e as Error).message,
      };
    }
  }

  async removeFromExchange(bookingId: string): Promise<CalendarSyncResult> {
    const removed = this.exchangeEvents.delete(bookingId);
    return {
      success: removed,
      provider: 'exchange',
    };
  }

  async removeFromGoogle(bookingId: string): Promise<CalendarSyncResult> {
    const removed = this.googleEvents.delete(bookingId);
    return {
      success: removed,
      provider: 'google',
    };
  }

  getExchangeEvents(): CalendarEvent[] {
    return Array.from(this.exchangeEvents.values());
  }

  getGoogleEvents(): CalendarEvent[] {
    return Array.from(this.googleEvents.values());
  }
}

export const calendarAdapter = new CalendarAdapter();
