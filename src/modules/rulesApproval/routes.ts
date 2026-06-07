import { Router, Request, Response } from 'express';
import { ruleValidator } from './ruleValidator';
import { approvalService } from './approvalService';

const router = Router();

router.get('/rules', (_req: Request, res: Response) => {
  res.json(ruleValidator.getRules());
});

router.put('/rules', (req: Request, res: Response) => {
  const rules = ruleValidator.updateRules(req.body);
  res.json(rules);
});

router.post('/validate', (req: Request, res: Response) => {
  const result = ruleValidator.validateBooking({
    resourceIds: req.body.resourceIds,
    startTime: new Date(req.body.startTime),
    endTime: new Date(req.body.endTime),
    userDepartment: req.body.userDepartment,
  });
  res.json(result);
});

router.get('/approvals/pending', (_req: Request, res: Response) => {
  res.json(approvalService.listPendingApprovals());
});

router.get('/bookings/:bookingId/approvals', (req: Request, res: Response) => {
  res.json(approvalService.getApprovalsByBooking(req.params.bookingId));
});

router.post('/bookings/:bookingId/approve', (req: Request, res: Response) => {
  const { approverId, approverName, comment } = req.body;
  if (!approverId || !approverName) {
    return res.status(400).json({ error: 'approverId and approverName are required' });
  }
  const booking = approvalService.approveBooking(req.params.bookingId, approverId, approverName, comment);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found or not pending approval' });
  }
  res.json(booking);
});

router.post('/bookings/:bookingId/reject', (req: Request, res: Response) => {
  const { approverId, approverName, comment } = req.body;
  if (!approverId || !approverName) {
    return res.status(400).json({ error: 'approverId and approverName are required' });
  }
  const booking = approvalService.rejectBooking(req.params.bookingId, approverId, approverName, comment);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found or not pending approval' });
  }
  res.json(booking);
});

router.post('/series/:seriesId/approve', (req: Request, res: Response) => {
  const { approverId, approverName, comment } = req.body;
  if (!approverId || !approverName) {
    return res.status(400).json({ error: 'approverId and approverName are required' });
  }
  const bookings = approvalService.approveSeries(req.params.seriesId, approverId, approverName, comment);
  res.json({ approved: bookings.length, bookings });
});

router.post('/series/:seriesId/reject', (req: Request, res: Response) => {
  const { approverId, approverName, comment } = req.body;
  if (!approverId || !approverName) {
    return res.status(400).json({ error: 'approverId and approverName are required' });
  }
  const bookings = approvalService.rejectSeries(req.params.seriesId, approverId, approverName, comment);
  res.json({ rejected: bookings.length, bookings });
});

export const rulesApprovalRoutes = router;
