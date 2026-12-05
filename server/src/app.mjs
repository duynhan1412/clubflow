// Builds the Express app: JSON parsing, the /api routers, one 404 and one error handler.
import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/errors.mjs';
import { applicationsRouter } from './routes/applications.mjs';
import { interviewsRouter } from './routes/interviews.mjs';
import { myApplicationsRouter } from './routes/my-applications.mjs';
import { resultsRouter } from './routes/results.mjs';
import { reviewRouter } from './routes/review.mjs';
import { sessionRouter } from './routes/session.mjs';

const routers = [
  sessionRouter,
  applicationsRouter,
  myApplicationsRouter,
  reviewRouter,
  interviewsRouter,
  resultsRouter,
];

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  for (const router of routers) app.use('/api', router);
  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
