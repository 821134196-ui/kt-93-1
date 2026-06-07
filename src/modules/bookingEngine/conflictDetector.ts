import { store } from '../../store/inMemoryStore';
import { Booking, ConflictDetail, TimeSlot } from '../../types';
import { isTimeOverlap } from '../../utils/timeUtils';
import { expandRecurrence } from '../../utils/recurrence';

export class ConflictDetector {
  detectConflicts(
    resourceIds: string[],
    slot: TimeSlot,
    recurrence?: Booking['recurrence'],
    excludeBookingId?: string
  ): ConflictDetail[] {
    const conflicts: ConflictDetail[] = [];
    const slotsToCheck: TimeSlot[] = [];

    if (recurrence) {
      slotsToCheck.push(...expandRecurrence(slot, recurrence));
    } else {
      slotsToCheck.push(slot);
    }

    for (const resourceId of resourceIds) {
      const existingBookings = store
        .getBookingsByResource(resourceId)
        .filter((b) => {
          if (excludeBookingId && b.id === excludeBookingId) return false;
          if (excludeBookingId && b.recurrenceSeriesId && b.recurrenceSeriesId === store.getBookingById(excludeBookingId)?.recurrenceSeriesId) {
            return false;
          }
          return ['approved', 'pending_approval', 'checked_in'].includes(b.status);
        });

      for (const existing of existingBookings) {
        const existingSlots: TimeSlot[] = existing.recurrence
          ? expandRecurrence(
              { start: existing.startTime, end: existing.endTime },
              existing.recurrence
            )
          : [{ start: existing.startTime, end: existing.endTime }];

        for (const checkSlot of slotsToCheck) {
          for (const existingSlot of existingSlots) {
            if (isTimeOverlap(checkSlot, existingSlot)) {
              if (!conflicts.find((c) => c.bookingId === existing.id && c.resourceId === resourceId)) {
                conflicts.push({
                  bookingId: existing.id,
                  resourceId,
                  conflictingStart: existingSlot.start,
                  conflictingEnd: existingSlot.end,
                });
              }
            }
          }
        }
      }
    }

    return conflicts;
  }

  checkSingleSlot(resourceIds: string[], slot: TimeSlot, excludeBookingId?: string): ConflictDetail[] {
    return this.detectConflicts(resourceIds, slot, undefined, excludeBookingId);
  }
}

export const conflictDetector = new ConflictDetector();
