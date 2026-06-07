import 'dotenv/config';
import express from 'express';
import { resourceRoutes } from './modules/resourceCatalog';
import { bookingRoutes } from './modules/bookingEngine';
import { rulesApprovalRoutes } from './modules/rulesApproval';
import { checkinRoutes } from './modules/checkinRelease';
import { integrationRoutes } from './modules/integrationAdapters';
import { statsRoutes } from './modules/statistics';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (_req, res) => {
  res.json({
    name: '企业会议室与资源预订系统',
    version: '1.0.0',
    endpoints: {
      resources: '/api/resources',
      bookings: '/api/bookings',
      rules: '/api/rules',
      checkin: '/api/checkin',
      integration: '/api/integration',
      statistics: '/api/statistics',
    },
  });
});

app.use('/api/resources', resourceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/rules', rulesApprovalRoutes);
app.use('/api/checkin', checkinRoutes);
app.use('/api/integration', integrationRoutes);
app.use('/api/statistics', statsRoutes);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal Server Error', message: err.message });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`API Docs available at http://localhost:${PORT}`);
});

export default app;
