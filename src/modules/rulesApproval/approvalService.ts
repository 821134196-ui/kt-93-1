import { store } from '../../store/inMemoryStore';
import { Booking, ApprovalRecord } from '../../types';
import { bookingService } from '../bookingEngine';

export class ApprovalService {
  listPendingApprovals(): Booking[] {
    return bookingService
      .listBookings()
      .filter((b) => b.status === 'pending_approval' && b.approvalStatus === 'pending');
  }

  getApprovalsByBooking(bookingId: string): ApprovalRecord[] {
    return store.getApprovalsByBooking(bookingId);
  }

  approveBooking(bookingId: string, approverId: string, approverName: string, comment?: string): Booking | undefined {
    const booking = store.getBookingById(bookingId);
    if (!booking || booking.approvalStatus !== 'pending') {
      return undefined;
    }

    store.addApproval({
      bookingId,
      approverId,
      approverName,
      decision: 'approved',
      comment,
      decidedAt: new Date(),
    });

    return store.updateBooking(bookingId, {
      approvalStatus: 'approved',
      status: 'approved',
      approverId,
    });
  }

  rejectBooking(bookingId: string, approverId: string, approverName: string, comment?: string): Booking | undefined {
    const booking = store.getBookingById(bookingId);
    if (!booking || booking.approvalStatus !== 'pending') {
      return undefined;
    }

    store.addApproval({
      bookingId,
      approverId,
      approverName,
      decision: 'rejected',
      comment,
      decidedAt: new Date(),
    });

    return store.updateBooking(bookingId, {
      approvalStatus: 'rejected',
      status: 'rejected',
      approverId,
    });
  }

  approveSeries(seriesId: string, approverId: string, approverName: string, comment?: string): Booking[] {
    const bookings = bookingService.getSeriesBookings(seriesId);
    return bookings
      .map((b) => this.approveBooking(b.id, approverId, approverName, comment))
      .filter((b): b is Booking => b !== undefined);
  }

  rejectSeries(seriesId: string, approverId: string, approverName: string, comment?: string): Booking[] {
    const bookings = bookingService.getSeriesBookings(seriesId);
    return bookings
      .map((b) => this.rejectBooking(b.id, approverId, approverName, comment))
      .filter((b): b is Booking => b !== undefined);
  }
}

export const approvalService = new ApprovalService();
