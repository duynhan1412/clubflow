// State the seed does not have, created straight in the test database before the requests.
// setup.mjs runs first so the server modules below read the tests' UPLOAD_DIR and JWT_SECRET.
import './setup.mjs';
import { readdirSync } from 'node:fs';
import { config } from '../../src/config/env.mjs';
import { query } from '../../src/db/pool.mjs';

// A Published campaign accepting applications on APP_TODAY (2026-11-06 in the tests).
export async function createOpenCampaign() {
  await query(
    `INSERT INTO campaigns (id, name, host_club, description, instructions, status,
                            opens_on, closes_on, interview_date, window_start, window_end, duration_minutes)
     VALUES ('test-open', 'Test open intake', 'Test club', 'Open intake for tests.', 'Apply with a PDF.',
             'Published', '2026-11-01', '2026-11-20', '2026-11-25', '09:00', '11:00', 20)`,
  );
  await query(
    `INSERT INTO departments (campaign_id, id, name, ordinal) VALUES ('test-open', 'dept', 'Dept', 0)`,
  );
  await query(
    `INSERT INTO positions (campaign_id, id, department_id, title, description, requirements, quota, ordinal)
     VALUES ('test-open', 'pos-writer', 'dept', 'Writer', 'Writes.', 'Writing.', 2, 0),
            ('test-open', 'pos-designer', 'dept', 'Designer', 'Designs.', 'Design.', 2, 1)`,
  );
  await query(
    `INSERT INTO campaign_slots (campaign_id, id, starts_at, ends_at, ordinal)
     VALUES ('test-open', 'slot-1', '09:00', '09:20', 0), ('test-open', 'slot-2', '09:20', '09:40', 1)`,
  );
}

// Repairs the seeded fall-2026 draft and confirms it, as 05-schedules.md ends:
// A01 09:00 Lab 1 and A04 10:00 Lab 1 with interviewer-1, A02 09:20 Lab 2 with interviewer-2,
// A03 09:20 Lab 3 with interviewer-3.
export async function confirmSeedSchedule() {
  await query(
    `UPDATE schedule_assignments SET starts_at = '09:20', ends_at = '09:40' WHERE application_id = 'A02'`,
  );
  await query(
    `UPDATE schedule_assignments SET starts_at = '10:00', ends_at = '10:20', interviewer_id = 'interviewer-1',
            room_id = 'room-1' WHERE application_id = 'A04'`,
  );
  await query(
    `UPDATE schedules SET confirmed_at = '2026-11-06T09:00:00+07:00' WHERE campaign_id = 'fall-2026'`,
  );
}

export async function countApplications() {
  const { rows } = await query('SELECT count(*)::int AS n FROM applications');
  return rows[0].n;
}

export function uploadedFiles() {
  return readdirSync(config.uploadDir).filter((name) => !name.startsWith('.'));
}

export function pdf(size = 1024) {
  const head = Buffer.from('%PDF-1.4\n% ClubFlow test CV\n');
  return Buffer.concat([
    head,
    Buffer.alloc(Math.max(0, size - head.length), 0x20),
  ]);
}

const validFields = {
  studentId: '23127215',
  major: 'Thiết kế Đồ họa',
  year: '3',
  phone: '0912345678',
  experience: 'Poster cho workshop.',
  skills: 'Figma',
  statement: 'Mình muốn tham gia câu lạc bộ.',
};

// multipart/form-data for POST /api/campaigns/:id/applications. `file` false leaves the CV out.
export function applicationForm(
  overrides = {},
  { file = pdf(), filename = 'cv.pdf', type = 'application/pdf' } = {},
) {
  const form = new FormData();
  const fields = {
    ...validFields,
    availabilitySlotIds: ['slot-1'],
    ...overrides,
  };
  for (const [name, value] of Object.entries(fields)) {
    for (const item of Array.isArray(value) ? value : [value])
      form.append(name, item);
  }
  if (file) form.append('cv', new Blob([file], { type }), filename);
  return form;
}
