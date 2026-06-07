import { Router, Request, Response } from 'express';
import { resourceService } from './resourceService';
import { ResourceType } from '../../types';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const type = req.query.type as ResourceType | undefined;
  const isActive = req.query.isActive !== undefined ? req.query.isActive === 'true' : undefined;
  const resources = resourceService.listResources({ type, isActive });
  res.json(resources);
});

router.get('/available', (req: Request, res: Response) => {
  const { start, end, type } = req.query;
  if (!start || !end) {
    return res.status(400).json({ error: 'start and end are required' });
  }
  const slot = {
    start: new Date(start as string),
    end: new Date(end as string),
  };
  const resources = resourceService.getAvailableResources(slot, type as ResourceType | undefined);
  res.json(resources);
});

router.get('/:id', (req: Request, res: Response) => {
  const resource = resourceService.getResource(req.params.id);
  if (!resource) {
    return res.status(404).json({ error: 'Resource not found' });
  }
  res.json(resource);
});

router.post('/', (req: Request, res: Response) => {
  const resource = resourceService.createResource(req.body);
  res.status(201).json(resource);
});

router.put('/:id', (req: Request, res: Response) => {
  const resource = resourceService.updateResource(req.params.id, req.body);
  if (!resource) {
    return res.status(404).json({ error: 'Resource not found' });
  }
  res.json(resource);
});

router.post('/:id/deactivate', (req: Request, res: Response) => {
  const resource = resourceService.deactivateResource(req.params.id);
  if (!resource) {
    return res.status(404).json({ error: 'Resource not found' });
  }
  res.json(resource);
});

router.post('/:id/activate', (req: Request, res: Response) => {
  const resource = resourceService.activateResource(req.params.id);
  if (!resource) {
    return res.status(404).json({ error: 'Resource not found' });
  }
  res.json(resource);
});

router.delete('/:id', (req: Request, res: Response) => {
  const deleted = resourceService.deleteResource(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Resource not found' });
  }
  res.json({ success: true });
});

router.get('/:id/maintenance', (req: Request, res: Response) => {
  const windows = resourceService.listMaintenanceWindows(req.params.id);
  res.json(windows);
});

router.post('/:id/maintenance', (req: Request, res: Response) => {
  const window = resourceService.addMaintenanceWindow({
    resourceId: req.params.id,
    start: new Date(req.body.start),
    end: new Date(req.body.end),
    reason: req.body.reason,
  });
  res.status(201).json(window);
});

router.delete('/maintenance/:windowId', (req: Request, res: Response) => {
  const deleted = resourceService.removeMaintenanceWindow(req.params.windowId);
  if (!deleted) {
    return res.status(404).json({ error: 'Maintenance window not found' });
  }
  res.json({ success: true });
});

export const resourceRoutes = router;
