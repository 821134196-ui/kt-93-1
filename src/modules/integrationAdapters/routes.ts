import { Router, Request, Response } from 'express';
import { calendarAdapter } from './calendarAdapter';
import { accessControlAdapter } from './accessControlAdapter';
import { bookingService } from '../bookingEngine';

const router = Router();

router.post('/calendar/exchange/sync/:bookingId', async (req: Request, res: Response) => {
  const booking = bookingService.getBooking(req.params.bookingId);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found' });
  }
  const result = await calendarAdapter.syncToExchange(booking);
  res.json(result);
});

router.post('/calendar/google/sync/:bookingId', async (req: Request, res: Response) => {
  const booking = bookingService.getBooking(req.params.bookingId);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found' });
  }
  const result = await calendarAdapter.syncToGoogle(booking);
  res.json(result);
});

router.delete('/calendar/exchange/:bookingId', async (req: Request, res: Response) => {
  const result = await calendarAdapter.removeFromExchange(req.params.bookingId);
  res.json(result);
});

router.delete('/calendar/google/:bookingId', async (req: Request, res: Response) => {
  const result = await calendarAdapter.removeFromGoogle(req.params.bookingId);
  res.json(result);
});

router.get('/calendar/exchange/events', (_req: Request, res: Response) => {
  res.json(calendarAdapter.getExchangeEvents());
});

router.get('/calendar/google/events', (_req: Request, res: Response) => {
  res.json(calendarAdapter.getGoogleEvents());
});

router.post('/access/grant', async (req: Request, res: Response) => {
  const { bookingId, userId, resourceIds, validFrom, validUntil } = req.body;
  if (!bookingId || !userId || !resourceIds || !validFrom || !validUntil) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const grant = await accessControlAdapter.grantAccess({
    bookingId,
    userId,
    resourceIds,
    validFrom: new Date(validFrom),
    validUntil: new Date(validUntil),
  });
  res.status(201).json(grant);
});

router.post('/access/revoke/:bookingId', async (req: Request, res: Response) => {
  const revoked = await accessControlAdapter.revokeAccess(req.params.bookingId);
  res.json({ success: revoked });
});

router.post('/access/verify', async (req: Request, res: Response) => {
  const { resourceId, userId } = req.body;
  if (!resourceId || !userId) {
    return res.status(400).json({ error: 'resourceId and userId are required' });
  }
  const result = await accessControlAdapter.verifyAccess(resourceId, userId);
  res.json(result);
});

router.get('/access/grants', (_req: Request, res: Response) => {
  res.json(accessControlAdapter.getGrants());
});

router.get('/access/logs', (req: Request, res: Response) => {
  const resourceId = req.query.resourceId as string | undefined;
  res.json(accessControlAdapter.getLogs(resourceId));
});

export const integrationRoutes = router;
