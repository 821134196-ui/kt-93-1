import { Router, Request, Response } from 'express';
import { statisticsService } from './statsService';
import { StatisticsFilter, ResourceType } from '../../types';

const router = Router();

router.get('/overview', (req: Request, res: Response) => {
  const filter = parseFilter(req);
  res.json(statisticsService.getOverview(filter));
});

router.get('/utilization', (req: Request, res: Response) => {
  const filter = parseFilter(req);
  res.json(statisticsService.getUtilization(filter));
});

router.get('/peak-hours', (req: Request, res: Response) => {
  const filter = parseFilter(req);
  res.json(statisticsService.getPeakHours(filter));
});

router.get('/departments', (req: Request, res: Response) => {
  const filter = parseFilter(req);
  res.json(statisticsService.getDepartmentStats(filter));
});

function parseFilter(req: Request): StatisticsFilter {
  const startDate = req.query.startDate
    ? new Date(req.query.startDate as string)
    : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const endDate = req.query.endDate
    ? new Date(req.query.endDate as string)
    : new Date();
  const resourceType = req.query.resourceType as ResourceType | undefined;
  const department = req.query.department as string | undefined;

  return { startDate, endDate, resourceType, department };
}

export const statsRoutes = router;
