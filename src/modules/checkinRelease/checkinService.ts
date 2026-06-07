import QRCode from 'qrcode';
import { store } from '../../store/inMemoryStore';
import { Booking } from '../../types';
import { bookingService } from '../bookingEngine';
import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';

export class CheckinService {
  async generateQRCode(bookingId: string): Promise<{ token: string; dataUrl: string } | undefined> {
    const booking = store.getBookingById(bookingId);
    if (!booking) return undefined;
    if (booking.status !== 'approved' && booking.status !== 'checked_in') {
      return undefined;
    }

    const token = booking.qrCodeToken ?? uuidv4();
    if (!booking.qrCodeToken) {
      store.updateBooking(bookingId, { qrCodeToken: token });
    }

    const payload = JSON.stringify({
      bookingId,
      token,
      resourceIds: booking.resourceIds,
      startTime: booking.startTime,
      endTime: booking.endTime,
    });

    const dataUrl = await QRCode.toDataURL(payload);
    return { token, dataUrl };
  }

  verifyAndCheckIn(bookingId: string, token: string): Booking | undefined {
    const booking = store.getBookingById(bookingId);
    if (!booking) return undefined;
    if (booking.qrCodeToken !== token) return undefined;
    if (booking.status !== 'approved') return undefined;

    const now = dayjs();
    const start = dayjs(booking.startTime);
    const rules = store.getBookingRules();

    if (now.isBefore(start.subtract(rules.autoReleaseAfterMinutes, 'minute'))) {
      return undefined;
    }

    return store.updateBooking(bookingId, {
      status: 'checked_in',
      checkInTime: new Date(),
    });
  }

  checkIn(bookingId: string): Booking | undefined {
    const booking = store.getBookingById(bookingId);
    if (!booking) return undefined;
    if (booking.status !== 'approved') return undefined;

    return store.updateBooking(bookingId, {
      status: 'checked_in',
      checkInTime: new Date(),
    });
  }

  checkOut(bookingId: string): Booking | undefined {
    const booking = store.getBookingById(bookingId);
    if (!booking) return undefined;
    if (booking.status !== 'checked_in') return undefined;

    return store.updateBooking(bookingId, {
      status: 'completed',
      checkOutTime: new Date(),
    });
  }

  processAutoReleases(): { released: Booking[]; compensated: Booking[] } {
    const rules = store.getBookingRules();
    const now = dayjs();
    const released: Booking[] = [];
    const compensated: Booking[] = [];

    const toRelease = bookingService
      .listBookings()
      .filter((b) => {
        if (b.status !== 'approved') return false;
        const start = dayjs(b.startTime);
        return now.isAfter(start.add(rules.autoReleaseAfterMinutes, 'minute'));
      });

    for (const booking of toRelease) {
      const updated = store.updateBooking(booking.id, {
        status: 'auto_released',
      });
      if (updated) released.push(updated);
    }

    const justReleasedIds = new Set(released.map((b) => b.id));
    for (const releasedBooking of released) {
      const compensation = this.tryCompensateReleased(releasedBooking);
      if (compensation) {
        compensated.push(compensation);
      }
    }

    return { released, compensated };
  }

  private tryCompensateReleased(releasedBooking: Booking): Booking | undefined {
    const waitingBookings = bookingService
      .listBookings()
      .filter((b) => {
        if (b.status !== 'pending_approval') return false;
        const overlap = dayjs(b.startTime).isBefore(releasedBooking.endTime) &&
          dayjs(b.endTime).isAfter(releasedBooking.startTime);
        if (!overlap) return false;
        const sharedResource = b.resourceIds.some((id) =>
          releasedBooking.resourceIds.includes(id)
        );
        return sharedResource;
      })
      .sort((a, b) => dayjs(a.createdAt).valueOf() - dayjs(b.createdAt).valueOf());

    for (const waiting of waitingBookings) {
      const slot = { start: waiting.startTime, end: waiting.endTime };
      let canCompensate = true;
      for (const resourceId of waiting.resourceIds) {
        const bookings = store.getBookingsByResource(resourceId).filter((b) => {
          if (b.id === waiting.id) return false;
          if (b.id === releasedBooking.id) return false;
          return ['approved', 'checked_in', 'pending_approval'].includes(b.status);
        });
        for (const b of bookings) {
          if (
            dayjs(slot.start).isBefore(b.endTime) &&
            dayjs(slot.end).isAfter(b.startTime)
          ) {
            canCompensate = false;
            break;
          }
        }
        if (!canCompensate) break;
      }

      if (canCompensate) {
        return store.updateBooking(waiting.id, {
          status: 'approved',
          approvalStatus: 'approved',
          compensationApplied: true,
        });
      }
    }

    return undefined;
  }
}

export const checkinService = new CheckinService();
