import { Router, Request, Response } from 'express';
import { bookingService } from './bookingService';
import { conflictDetector } from './conflictDetector';
import { Booking, RecurrenceRule } from '../../types';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const filters: {
    resourceId?: string;
    userId?: string;
    status?: Booking['status'];
    startFrom?: Date;
    endBefore?: Date;
  } = {};
  if (req.query.resourceId) filters.resourceId = req.query.resourceId as string;
  if (req.query.userId) filters.userId = req.query.userId as string;
  if (req.query.status) filters.status = req.query.status as Booking['status'];
  if (req.query.startFrom) filters.startFrom = new Date(req.query.startFrom as string);
  if (req.query.endBefore) filters.endBefore = new Date(req.query.endBefore as string);

  const bookings = bookingService.listBookings(filters);
  res.json(bookings);
});

router.get('/conflicts/check', (req: Request, res: Response) => {
  const { resourceIds, start, end } = req.query;
  if (!resourceIds || !start || !end) {
    return res.status(400).json({ error: 'resourceIds, start and end are required' });
  }
  const ids = (resourceIds as string).split(',');
  const conflicts = conflictDetector.checkSingleSlot(ids, {
    start: new Date(start as string),
    end: new Date(end as string),
  });
  res.json({ hasConflicts: conflicts.length > 0, conflicts });
});

router.get('/series/:seriesId', (req: Request, res: Response) => {
  const bookings = bookingService.getSeriesBookings(req.params.seriesId);
  res.json(bookings);
});

router.get('/:id', (req: Request, res: Response) => {
  const booking = bookingService.getBooking(req.params.id);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found' });
  }
  res.json(booking);
});

router.post('/', (req: Request, res: Response) => {
  try {
    const body = {
      ...req.body,
      startTime: new Date(req.body.startTime),
      endTime: new Date(req.body.endTime),
      recurrence: req.body.recurrence
        ? {
            ...req.body.recurrence,
            until: req.body.recurrence.until ? new Date(req.body.recurrence.until) : undefined,
          } as RecurrenceRule
        : undefined,
    };
    const result = bookingService.createBooking(body);
    if (result.conflicts.length > 0) {
      return res.status(409).json({
        error: 'Booking conflicts detected',
        conflicts: result.conflicts,
      });
    }
    res.status(201).json({ bookings: result.bookings });
  } catch (e) {
    res.status(400).json({ error: (e as Error).message });
  }
});

router.put('/:id', (req: Request, res: Response) => {
  try {
    const updates = {
      ...req.body,
      startTime: req.body.startTime ? new Date(req.body.startTime) : undefined,
      endTime: req.body.endTime ? new Date(req.body.endTime) : undefined,
    };
    const booking = bookingService.updateBooking(req.params.id, updates);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    res.json(booking);
  } catch (e) {
    res.status(409).json({ error: (e as Error).message });
  }
});

router.post('/:id/cancel', (req: Request, res: Response) => {
  const booking = bookingService.cancelBooking(req.params.id);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found' });
  }
  res.json(booking);
});

router.post('/series/:seriesId/cancel', (req: Request, res: Response) => {
  const bookings = bookingService.cancelSeries(req.params.seriesId);
  res.json({ cancelled: bookings.length, bookings });
});

export const bookingRoutes = router;
