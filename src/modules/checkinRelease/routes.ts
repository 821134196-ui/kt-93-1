import { Router, Request, Response } from 'express';
import { checkinService } from './checkinService';

const router = Router();

router.get('/bookings/:bookingId/qrcode', async (req: Request, res: Response) => {
  const result = await checkinService.generateQRCode(req.params.bookingId);
  if (!result) {
    return res.status(404).json({ error: 'Booking not found or not eligible' });
  }
  res.json(result);
});

router.post('/bookings/:bookingId/verify-checkin', (req: Request, res: Response) => {
  const { token } = req.body;
  if (!token) {
    return res.status(400).json({ error: 'token is required' });
  }
  const booking = checkinService.verifyAndCheckIn(req.params.bookingId, token);
  if (!booking) {
    return res.status(400).json({ error: 'Check-in failed' });
  }
  res.json(booking);
});

router.post('/bookings/:bookingId/checkin', (req: Request, res: Response) => {
  const booking = checkinService.checkIn(req.params.bookingId);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found or not eligible' });
  }
  res.json(booking);
});

router.post('/bookings/:bookingId/checkout', (req: Request, res: Response) => {
  const booking = checkinService.checkOut(req.params.bookingId);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found or not checked in' });
  }
  res.json(booking);
});

router.post('/auto-release/run', (_req: Request, res: Response) => {
  const result = checkinService.processAutoReleases();
  res.json({
    releasedCount: result.released.length,
    compensatedCount: result.compensated.length,
    released: result.released,
    compensated: result.compensated,
  });
});

export const checkinRoutes = router;
