import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import { createSeedData } from '../../../mock/data/seed.mjs';
import { withDatabaseTransaction } from './database.mjs';
import {
  demoUploadDirectory,
  removeObsoleteCvs,
  stageDemoCvs,
} from './demo-cvs.mjs';
import { applyMigrations } from './migrations.mjs';

async function insertCampaign(client, campaign, rooms) {
  const { id, interviewWindow } = campaign;
  await client.query(
    `INSERT INTO campaigns (id, name, host_club, description, instructions, status,
                            opens_on, closes_on, interview_date, window_start, window_end, duration_minutes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [
      id,
      campaign.name,
      campaign.hostClub,
      campaign.description,
      campaign.instructions,
      campaign.status,
      campaign.opensOn,
      campaign.closesOn,
      campaign.interviewDate,
      interviewWindow.start,
      interviewWindow.end,
      campaign.durationMinutes,
    ],
  );

  for (const [ordinal, department] of campaign.departments.entries()) {
    await client.query(
      'INSERT INTO departments (campaign_id, id, name, ordinal) VALUES ($1, $2, $3, $4)',
      [id, department.id, department.name, ordinal],
    );
    for (const [positionOrdinal, position] of department.positions.entries()) {
      await client.query(
        `INSERT INTO positions (campaign_id, id, department_id, title, description, requirements, quota, ordinal)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          id,
          position.id,
          department.id,
          position.title,
          position.description,
          position.requirements,
          position.quota,
          positionOrdinal,
        ],
      );
    }
  }

  for (const [ordinal, slot] of campaign.availabilitySlots.entries()) {
    await client.query(
      'INSERT INTO campaign_slots (campaign_id, id, starts_at, ends_at, ordinal) VALUES ($1, $2, $3, $4, $5)',
      [id, slot.id, slot.start, slot.end, ordinal],
    );
  }

  for (const room of rooms) {
    await client.query('INSERT INTO rooms (id, name) VALUES ($1, $2)', [
      room.id,
      room.name,
    ]);
    for (const { start, end } of room.availability) {
      await client.query(
        'INSERT INTO room_availability (room_id, starts_at, ends_at) VALUES ($1, $2, $3)',
        [room.id, start, end],
      );
    }
  }

  for (const roomId of campaign.roomIds) {
    await client.query(
      'INSERT INTO campaign_rooms (campaign_id, room_id) VALUES ($1, $2)',
      [id, roomId],
    );
  }

  for (const interviewer of campaign.interviewers) {
    for (const positionId of interviewer.positionIds) {
      await client.query(
        'INSERT INTO interviewer_qualifications (campaign_id, interviewer_id, position_id) VALUES ($1, $2, $3)',
        [id, interviewer.id, positionId],
      );
    }
    for (const { start, end } of interviewer.availability) {
      await client.query(
        'INSERT INTO interviewer_availability (campaign_id, interviewer_id, starts_at, ends_at) VALUES ($1, $2, $3, $4)',
        [id, interviewer.id, start, end],
      );
    }
  }
}

async function insertApplication(client, application, cv) {
  const { id, campaignId, student } = application;
  await client.query(
    `INSERT INTO applications (id, campaign_id, position_id, applicant_id, student_id, major, year,
                               phone, experience, skills, statement, status, internal_note, submitted_at,
                               cv_original_filename, cv_storage_key, cv_size_bytes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
    [
      id,
      campaignId,
      application.positionId,
      application.applicantId,
      student.studentId,
      student.major,
      student.year,
      student.phone,
      application.experience,
      application.skills,
      application.statement,
      application.status,
      application.internalNote,
      application.submittedAt,
      application.cvFilename,
      cv.key,
      cv.size,
    ],
  );
  for (const [ordinal, slotId] of application.availabilitySlotIds.entries()) {
    await client.query(
      'INSERT INTO application_slots (application_id, campaign_id, slot_id, ordinal) VALUES ($1, $2, $3, $4)',
      [id, campaignId, slotId, ordinal],
    );
  }
}

async function restoreDemo(client) {
  const {
    accounts,
    campaigns: [campaign],
    rooms,
    applications,
    schedules: [schedule],
  } = createSeedData();
  const directory = demoUploadDirectory();
  await applyMigrations(client);

  const previousCvs = await client.query(
    'SELECT cv_storage_key FROM applications',
  );
  await client.query(`
    TRUNCATE notifications, application_results, assessments, schedule_assignments, schedules,
             application_slots, applications, interviewer_availability, interviewer_qualifications,
             campaign_rooms, room_availability, rooms, campaign_slots, positions, departments,
             campaigns, accounts RESTART IDENTITY
  `);

  for (const { id, email, name, role, password } of accounts) {
    await client.query(
      'INSERT INTO accounts (id, email, name, role, password_hash) VALUES ($1, $2, $3, $4, $5)',
      [id, email, name, role, await bcrypt.hash(password, 10)],
    );
  }
  await insertCampaign(client, campaign, rooms);

  const cvs = await stageDemoCvs(directory, applications);
  for (const application of applications) {
    await insertApplication(client, application, cvs.get(application.id));
  }

  await client.query(
    'INSERT INTO schedules (campaign_id, confirmed_at) VALUES ($1, $2)',
    [schedule.campaignId, schedule.confirmedAt],
  );
  for (const { applicationId, time, interviewerId, roomId } of schedule.rows) {
    await client.query(
      `INSERT INTO schedule_assignments (application_id, campaign_id, starts_at, ends_at, interviewer_id, room_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        applicationId,
        schedule.campaignId,
        time?.start ?? null,
        time?.end ?? null,
        interviewerId,
        roomId,
      ],
    );
  }
  await client.query('ALTER SEQUENCE application_id_seq RESTART WITH 6');

  const retainedKeys = new Set([...cvs.values()].map(({ key }) => key));
  const obsoleteKeys = previousCvs.rows
    .map(({ cv_storage_key: key }) => key)
    .filter((key) => !retainedKeys.has(key));
  return { directory, obsoleteKeys };
}

// Restores the demo data; also used by the HTTP tests to start each file from the same state.
export async function seedDemo() {
  const { directory, obsoleteKeys } =
    await withDatabaseTransaction(restoreDemo);
  await removeObsoleteCvs(directory, obsoleteKeys);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    await seedDemo();
    console.log('ClubFlow demo restored. The next application ID is A06.');
  } catch (error) {
    console.error('ClubFlow demo seed failed.', error.message);
    process.exitCode = 1;
  }
}
