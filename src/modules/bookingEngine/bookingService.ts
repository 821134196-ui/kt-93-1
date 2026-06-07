import { store } from '../../store/inMemoryStore';
import { Booking, RecurrenceRule, TimeSlot } from '../../types';
import { conflictDetector } from './conflictDetector';
import { expandRecurrence } from '../../utils/recurrence';
import { getDurationMinutes } from '../../utils/timeUtils';
import { v4 as uuidv4 } from 'uuid';

export class BookingService {
  listBookings(filters?: {
    resourceId?: string;
    userId?: string;
    status?: Booking['status'];
    startFrom?: Date;
    endBefore?: Date;
  }): Booking[] {
    let bookings = store.getBookings();
    if (filters?.resourceId) {
      bookings = bookings.filter((b) => b.resourceIds.includes(filters.resourceId!));
    }
    if (filters?.userId) {
      bookings = bookings.filter((b) => b.userId === filters.userId);
    }
    if (filters?.status) {
      bookings = bookings.filter((b) => b.status === filters.status);
    }
    if (filters?.startFrom) {
      bookings = bookings.filter((b) => new Date(b.endTime) >= filters.startFrom!);
    }
    if (filters?.endBefore) {
      bookings = bookings.filter((b) => new Date(b.startTime) <= filters.endBefore!);
    }
    return bookings;
  }

  getBooking(id: string): Booking | undefined {
    return store.getBookingById(id);
  }

  getSeriesBookings(seriesId: string): Booking[] {
    return store.getBookingsBySeriesId(seriesId);
  }

  createBooking(data: {
    resourceIds: string[];
    title: string;
    description?: string;
    userId: string;
    userName: string;
    userDepartment: string;
    startTime: Date;
    endTime: Date;
    recurrence?: RecurrenceRule;
    requiresApproval?: boolean;
  }): { bookings: Booking[]; conflicts: ReturnType<typeof conflictDetector.detectConflicts> } {
    const baseSlot: TimeSlot = { start: data.startTime, end: data.endTime };
    const conflicts = conflictDetector.detectConflicts(
      data.resourceIds,
      baseSlot,
      data.recurrence
    );

    if (conflicts.length > 0) {
      return { bookings: [], conflicts };
    }

    const requiresApproval = data.requiresApproval ?? false;
    const defaultStatus: Booking['status'] = requiresApproval ? 'pending_approval' : 'approved';
    const defaultApproval: Booking['approvalStatus'] = requiresApproval ? 'pending' : 'approved';

    const seriesId = data.recurrence ? uuidv4() : undefined;
    const createdBookings: Booking[] = [];

    if (data.recurrence) {
      const instances = expandRecurrence(baseSlot, data.recurrence);
      for (const slot of instances) {
        const booking = store.addBooking({
          resourceIds: data.resourceIds,
          title: data.title,
          description: data.description,
          userId: data.userId,
          userName: data.userName,
          userDepartment: data.userDepartment,
          startTime: slot.start,
          endTime: slot.end,
          recurrence: data.recurrence,
          recurrenceSeriesId: seriesId,
          status: defaultStatus,
          approvalStatus: defaultApproval,
          requiresApproval,
        });
        createdBookings.push(booking);
      }
    } else {
      const booking = store.addBooking({
        resourceIds: data.resourceIds,
        title: data.title,
        description: data.description,
        userId: data.userId,
        userName: data.userName,
        userDepartment: data.userDepartment,
        startTime: data.startTime,
        endTime: data.endTime,
        status: defaultStatus,
        approvalStatus: defaultApproval,
        requiresApproval,
      });
      createdBookings.push(booking);
    }

    return { bookings: createdBookings, conflicts: [] };
  }

  updateBooking(
    id: string,
    updates: Partial<Pick<Booking, 'title' | 'description' | 'resourceIds' | 'startTime' | 'endTime'>>
  ): Booking | undefined {
    const existing = store.getBookingById(id);
    if (!existing) return undefined;

    if (updates.resourceIds || updates.startTime || updates.endTime) {
      const resourceIds = updates.resourceIds ?? existing.resourceIds;
      const slot: TimeSlot = {
        start: updates.startTime ?? existing.startTime,
        end: updates.endTime ?? existing.endTime,
      };
      const conflicts = conflictDetector.checkSingleSlot(resourceIds, slot, id);
      if (conflicts.length > 0) {
        throw new Error('Time slot conflicts with existing bookings');
      }
    }

    return store.updateBooking(id, updates);
  }

  cancelBooking(id: string): Booking | undefined {
    return store.updateBooking(id, { status: 'cancelled', approvalStatus: 'rejected' });
  }

  cancelSeries(seriesId: string): Booking[] {
    const bookings = store.getBookingsBySeriesId(seriesId);
    return bookings
      .map((b) => store.updateBooking(b.id, { status: 'cancelled', approvalStatus: 'rejected' }))
      .filter((b): b is Booking => b !== undefined);
  }

  getBookingDuration(booking: Booking): number {
    return getDurationMinutes({ start: booking.startTime, end: booking.endTime });
  }
}

export const bookingService = new BookingService();
