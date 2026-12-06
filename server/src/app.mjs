// Builds the Express app: JSON parsing, the /api routers, one 404 and one error handler.
import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/errors.mjs';
import { applicationsRouter } from './routes/applications.mjs';
import { createCampaignsRouter } from './routes/campaigns.mjs';
import { interviewsRouter } from './routes/interviews.mjs';
import { myApplicationsRouter } from './routes/my-applications.mjs';
import { resultsRouter } from './routes/results.mjs';
import { createReviewRouter } from './routes/review.mjs';
import { schedulesRouter } from './routes/schedules.mjs';
import { sessionRouter } from './routes/session.mjs';

const routers = [
  sessionRouter,
  applicationsRouter,
  myApplicationsRouter,
  interviewsRouter,
  resultsRouter,
];

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  const parseJson = express.json({ limit: '100kb' });
  app.use('/api', createCampaignsRouter(parseJson));
  app.use('/api', schedulesRouter);
  app.use('/api', createReviewRouter(parseJson));
  app.use(parseJson);
  for (const router of routers) app.use('/api', router);
  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
