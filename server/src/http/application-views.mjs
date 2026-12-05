// Response shapes of docs/api/04-applications.md, built from database rows per role.
// Applicant views never include the internal note, assessments or draft assignments.
import { toLocalIso } from '../config/clock.mjs';

const hhmm = (time) => (time ? time.slice(0, 5) : null);

export function isConfirmedAssignment(row) {
  return Boolean(row.confirmed_at && row.starts_at);
}

function interview(row) {
  if (!isConfirmedAssignment(row)) return null;
  return {
    date: row.interview_date,
    start: hhmm(row.starts_at),
    end: hhmm(row.ends_at),
    roomName: row.room_name,
  };
}

function student(row) {
  return {
    name: row.applicant_name,
    studentId: row.student_id,
    major: row.major,
    year: row.year,
    phone: row.phone,
  };
}

export function applicantSummary(row) {
  return {
    id: row.id,
    campaignId: row.campaign_id,
    campaignName: row.campaign_name,
    positionId: row.position_id,
    positionTitle: row.position_title,
    submittedAt: toLocalIso(row.submitted_at),
    status: row.status,
    interview: interview(row),
    result: row.result_published_at ? row.result_value : null,
  };
}

export function applicantDetail(row) {
  return {
    ...applicantSummary(row),
    student: student(row),
    experience: row.experience,
    skills: row.skills,
    statement: row.statement,
    availabilitySlotIds: [...row.slot_ids],
    cvFilename: row.cv_original_filename,
  };
}

function executiveResult(row) {
  return row.result_value
    ? {
        value: row.result_value,
        publishedAt: toLocalIso(row.result_published_at),
      }
    : null;
}

export function executiveRow(row) {
  return {
    id: row.id,
    applicantId: row.applicant_id,
    applicantName: row.applicant_name,
    positionId: row.position_id,
    positionTitle: row.position_title,
    submittedAt: toLocalIso(row.submitted_at),
    status: row.status,
    result: executiveResult(row),
  };
}

export function assessmentView(assessment) {
  if (!assessment) return null;
  return {
    applicationId: assessment.application_id,
    interviewerId: assessment.interviewer_id,
    interviewerName: assessment.interviewer_name,
    rating: assessment.rating,
    recommendation: assessment.recommendation,
    comments: assessment.comments,
    submittedAt: toLocalIso(assessment.submitted_at),
  };
}

export function executiveDetail(row, { otherApplicationIds, assessment }) {
  const view = assessmentView(assessment);
  if (view) delete view.applicationId;
  return {
    id: row.id,
    campaignId: row.campaign_id,
    applicantId: row.applicant_id,
    student: student(row),
    positionId: row.position_id,
    positionTitle: row.position_title,
    submittedAt: toLocalIso(row.submitted_at),
    status: row.status,
    availabilitySlotIds: [...row.slot_ids],
    cvFilename: row.cv_original_filename,
    experience: row.experience,
    skills: row.skills,
    statement: row.statement,
    internalNote: row.internal_note,
    otherApplicationIds,
    assessment: view,
    result: executiveResult(row),
  };
}
