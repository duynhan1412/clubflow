// C6 — the signed-in applicant's own applications (docs/api/04-applications.md).
import { Router } from 'express';
import {
  findApplication,
  listApplicantApplications,
} from '../db/applications.mjs';
import {
  applicantDetail,
  applicantSummary,
} from '../http/application-views.mjs';
import { readQuery } from '../http/validate.mjs';
import { authenticate, requireRole } from '../middleware/auth.mjs';
import { applicationNotFound } from './applications.mjs';

export const myApplicationsRouter = Router();
myApplicationsRouter.use(
  '/me/applications',
  authenticate,
  requireRole('Applicant'),
);

myApplicationsRouter.get('/me/applications', async (req, res) => {
  readQuery(req);
  // S4: the owner check is part of the query, so another applicant's rows are never read.
  const rows = await listApplicantApplications(req.user.id);
  res.json({ applications: rows.map(applicantSummary) });
});

myApplicationsRouter.get(
  '/me/applications/:applicationId',
  async (req, res) => {
    readQuery(req);
    const row = await findApplication(req.params.applicationId);
    // Another applicant's application answers exactly like a missing one.
    if (!row || row.applicant_id !== req.user.id) throw applicationNotFound();
    res.json({ application: applicantDetail(row) });
  },
);
