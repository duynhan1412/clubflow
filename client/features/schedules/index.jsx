import { useEffect, useMemo, useState } from 'react';
import { Link, useBlocker } from 'react-router-dom';
import './schedules.css';

const API_ERROR_FALLBACK = 'Đã xảy ra lỗi. Vui lòng thử lại.';

export const scheduleUiRoutes = {
  schedule: (campaignId) =>
    `/executive/campaigns/${encodeURIComponent(campaignId)}/schedule`,
  interviewSetup: (campaignId) =>
    `/executive/campaigns/${encodeURIComponent(campaignId)}/interview-setup`,
  campaign: (campaignId) =>
    `/executive/campaigns/${encodeURIComponent(campaignId)}`,
};

function apiCall(api, path, options = {}) {
  if (typeof api === 'function') return api(path, options);
  if (typeof api?.request === 'function') return api.request(path, options);
  const method = (options.method ?? 'GET').toLowerCase();
  if (typeof api?.[method] === 'function') {
    return method === 'get'
      ? api.get(path, options)
      : api[method](path, options.body, options);
  }
  throw new Error(API_ERROR_FALLBACK);
}

async function requestApi(api, path, options = {}) {
  const result = await apiCall(api, path, options);
  if (result && typeof result.json === 'function') {
    const body = await result.json();
    if (!result.ok) {
      const error = new Error(body?.error?.message || API_ERROR_FALLBACK);
      error.status = result.status;
      error.body = body;
      throw error;
    }
    return body;
  }
  if (result?.status >= 400 && (result?.error || result?.body?.error)) {
    const body = result.body ?? result;
    const error = new Error(body?.error?.message || API_ERROR_FALLBACK);
    error.status = result.status;
    error.body = body;
    throw error;
  }
  return result;
}

function readApiError(error) {
  const body = error?.body ?? error?.response?.data ?? error?.data ?? error;
  const detail = body?.error ?? body;
  return {
    code: detail?.code ?? '',
    message: detail?.message ?? error?.message ?? API_ERROR_FALLBACK,
    fieldErrors:
      detail?.fieldErrors && typeof detail.fieldErrors === 'object'
        ? detail.fieldErrors
        : {},
    applicationIds: Array.isArray(detail?.applicationIds)
      ? detail.applicationIds
      : [],
  };
}

async function requestCsv(api, path) {
  const result = await apiCall(api, path, {
    method: 'GET',
    responseType: 'blob',
  });
  if (result && typeof result.blob === 'function') {
    if (!result.ok) {
      let body = {};
      try {
        body = await result.json();
      } catch {
        /* The error envelope is JSON by contract. */
      }
      const error = new Error(body?.error?.message || API_ERROR_FALLBACK);
      error.status = result.status;
      error.body = body;
      throw error;
    }
    return result.blob();
  }
  if (result instanceof Blob) return result;
  if (typeof result === 'string')
    return new Blob([result], { type: 'text/csv;charset=utf-8' });
  if (result?.data instanceof Blob) return result.data;
  if (result?.status >= 400 && (result?.error || result?.body?.error)) {
    const body = result.body ?? result;
    const error = new Error(body?.error?.message || API_ERROR_FALLBACK);
    error.status = result.status;
    error.body = body;
    throw error;
  }
  throw new Error('Không nhận được tệp CSV từ dịch vụ dùng chung.');
}

function initialRows(rows = []) {
  return rows.map((row) => ({
    applicationId: row.applicationId,
    applicantId: row.applicantId,
    applicantName: row.applicantName,
    positionId: row.positionId,
    positionTitle: row.positionTitle,
    availabilitySlotIds: row.availabilitySlotIds ?? [],
    start: row.time?.start ?? '',
    interviewerId: row.interviewerId ?? '',
    roomId: row.roomId ?? '',
    status: row.status,
    reason: row.reason,
    conflictingApplicationIds: row.conflictingApplicationIds ?? [],
  }));
}

function editableSnapshot(rows) {
  return rows.map(({ applicationId, start, interviewerId, roomId }) => ({
    applicationId,
    start,
    interviewerId,
    roomId,
  }));
}

function timeToMinutes(value) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value ?? '')) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(value) {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

function compareCodePoint(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function timeChoices(setup, rowStart) {
  const start = timeToMinutes(setup?.interviewWindow?.start);
  const end = timeToMinutes(setup?.interviewWindow?.end);
  const duration = Number(setup?.durationMinutes);
  if (
    start == null ||
    end == null ||
    ![15, 20, 30].includes(duration) ||
    end - start < duration
  )
    return [];
  const starts = [];
  for (
    let candidate = start;
    candidate + duration <= end;
    candidate += duration
  )
    starts.push(minutesToTime(candidate));
  if (rowStart && !starts.includes(rowStart)) starts.push(rowStart);
  return starts;
}

function mergeRanges(ranges = []) {
  const sorted = ranges
    .map((range) => ({
      start: timeToMinutes(range.start),
      end: timeToMinutes(range.end),
    }))
    .filter(
      (range) =>
        range.start != null && range.end != null && range.start < range.end,
    )
    .sort((left, right) => left.start - right.start);
  const merged = [];
  for (const range of sorted) {
    const previous = merged.at(-1);
    if (previous && range.start <= previous.end)
      previous.end = Math.max(previous.end, range.end);
    else merged.push({ ...range });
  }
  return merged;
}

function covers(ranges, start, end) {
  return mergeRanges(ranges).some(
    (range) => range.start <= start && end <= range.end,
  );
}

function rangesLabel(ranges = []) {
  return ranges.length
    ? ranges.map((range) => `${range.start}–${range.end}`).join(', ')
    : 'Chưa khai báo';
}

function formatDate(value) {
  if (!value) return 'Chưa thiết lập';
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

function statusName(status) {
  return (
    {
      Proposed: 'Proposed · hợp lệ',
      Conflict: 'Conflict · cần xử lý',
      Unassigned: 'Unassigned · chưa xếp',
    }[status] ?? status
  );
}

function fieldErrorLabel(path, rows = []) {
  const rowMatch = /^rows\.(\d+)(?:\.(.+))?$/.exec(path);
  if (rowMatch) {
    const rowIndex = Number(rowMatch[1]);
    const row = rows[rowIndex];
    const fieldName =
      {
        applicationId: 'đơn ứng tuyển',
        assignment: 'thông tin phân công',
        time: 'khung giờ',
        'time.start': 'giờ bắt đầu',
        'time.end': 'giờ kết thúc',
        interviewerId: 'người phỏng vấn',
        roomId: 'phòng',
      }[rowMatch[2] ?? ''] ?? 'thông tin phân công';
    return `${row?.applicationId ?? `Đơn ${rowIndex + 1}`} · ${fieldName}`;
  }
  return (
    {
      rows: 'Các lượt phỏng vấn',
      campaignStatus: 'Trạng thái chiến dịch',
      closesOn: 'Ngày đóng đơn',
      applications: 'Các đơn ứng tuyển',
      interviewDate: 'Ngày phỏng vấn',
      interviewWindow: 'Khung giờ phỏng vấn',
      'interviewWindow.start': 'Giờ bắt đầu khung phỏng vấn',
      'interviewWindow.end': 'Giờ kết thúc khung phỏng vấn',
      durationMinutes: 'Thời lượng mỗi lượt',
      schedule: 'Lịch phỏng vấn',
    }[path] ?? path
  );
}

function FieldErrorDetails({ details, rows }) {
  const entries = Object.entries(details ?? {});
  if (!entries.length) return null;
  return (
    <ul className="schedule-field-errors" aria-label="Chi tiết cần xử lý">
      {entries.map(([path, message]) => (
        <li key={path}>
          <strong>{fieldErrorLabel(path, rows)}:</strong> {message}
        </li>
      ))}
    </ul>
  );
}

function buildPayload(rows, durationMinutes) {
  const errors = {};
  const payload = rows.map((row, index) => {
    const hasStart = Boolean(row.start);
    const hasInterviewer = Boolean(row.interviewerId);
    const hasRoom = Boolean(row.roomId);
    const assignedCount =
      Number(hasStart) + Number(hasInterviewer) + Number(hasRoom);
    if (assignedCount > 0 && assignedCount < 3) {
      errors[`rows.${index}.assignment`] =
        'Chọn đủ giờ, người phỏng vấn và phòng, hoặc xóa cả ba mục.';
    }
    if (assignedCount === 0)
      return {
        applicationId: row.applicationId,
        time: null,
        interviewerId: null,
        roomId: null,
      };
    const start = timeToMinutes(row.start);
    if (start == null) {
      errors[`rows.${index}.time`] = 'Chọn giờ bắt đầu hợp lệ.';
      return {
        applicationId: row.applicationId,
        time: null,
        interviewerId: null,
        roomId: null,
      };
    }
    return {
      applicationId: row.applicationId,
      time: {
        start: row.start,
        end: minutesToTime(start + Number(durationMinutes)),
      },
      interviewerId: row.interviewerId || null,
      roomId: row.roomId || null,
    };
  });
  return { payload, errors };
}

function StatePanel({ title, message, action, headingLevel = 'h2' }) {
  const Heading = headingLevel;
  return (
    <section className="schedule-state" aria-live="polite">
      <Heading>{title}</Heading>
      <p>{message}</p>
      {action}
    </section>
  );
}

function SummaryCards({ summary, hasDraft }) {
  const items = [
    {
      label: 'Đơn Shortlisted',
      value: summary?.shortlistedApplications ?? 0,
      hint: 'mỗi đơn được xét riêng',
      tone: '',
    },
    {
      label: 'Proposed',
      value: hasDraft ? (summary?.proposed ?? 0) : 0,
      hint: 'lịch hợp lệ sau lần lưu gần nhất',
      tone: 'is-proposed',
    },
    {
      label: 'Conflict',
      value: hasDraft ? (summary?.conflict ?? 0) : 0,
      hint: 'xung đột hoặc chưa đúng điều kiện',
      tone: 'is-conflict',
    },
    {
      label: 'Unassigned',
      value: summary?.unassigned ?? 0,
      hint: 'chưa có một tổ hợp đầy đủ',
      tone: 'is-unassigned',
    },
  ];
  return (
    <section className="schedule-stats" aria-label="Tổng quan lịch nháp">
      {items.map((item) => (
        <article className={`schedule-stat ${item.tone}`} key={item.label}>
          <span>{item.label}</span>
          <strong>{String(item.value).padStart(2, '0')}</strong>
          <small>{item.hint}</small>
        </article>
      ))}
    </section>
  );
}

function SetupOverview({ campaign, setup, schedule, setupPath }) {
  const qualifiedInterviewers = (setup?.interviewers ?? []).filter(
    (interviewer) => (interviewer.positionIds ?? []).length > 0,
  );
  const selectedRooms = (setup?.roomIds ?? [])
    .map((roomId) => setup.rooms?.find((room) => room.id === roomId))
    .filter(Boolean);
  return (
    <section
      className="schedule-panel"
      aria-labelledby="schedule-setup-heading"
    >
      <header className="schedule-panel-heading">
        <span className="schedule-section-number">01</span>
        <div>
          <h2 id="schedule-setup-heading">Thiết lập từ C4</h2>
          <p>
            Ngày, thời lượng, chuyên môn, lịch rảnh và phòng dùng để kiểm tra
            từng lượt.
          </p>
        </div>
      </header>
      <dl className="schedule-setup-facts">
        <div>
          <dt>Ngày phỏng vấn</dt>
          <dd>{formatDate(schedule?.date ?? setup?.interviewDate)}</dd>
        </div>
        <div>
          <dt>Khung giờ</dt>
          <dd>
            {schedule?.window
              ? `${schedule.window.start}–${schedule.window.end}`
              : setup?.interviewWindow
                ? `${setup.interviewWindow.start}–${setup.interviewWindow.end}`
                : 'Chưa thiết lập'}
          </dd>
        </div>
        <div>
          <dt>Thời lượng mỗi lượt</dt>
          <dd>
            {schedule?.durationMinutes ??
              setup?.durationMinutes ??
              'Chưa thiết lập'}
            {schedule?.durationMinutes || setup?.durationMinutes ? ' phút' : ''}
          </dd>
        </div>
      </dl>
      <div className="schedule-resource-grid">
        <div>
          <h3>Người phỏng vấn</h3>
          {qualifiedInterviewers.length ? (
            <ul>
              {qualifiedInterviewers.map((person) => {
                const titles = (person.positionIds ?? []).map(
                  (id) =>
                    setup.positions?.find((position) => position.id === id)
                      ?.title ?? id,
                );
                return (
                  <li key={person.id}>
                    <strong>{person.name}</strong>
                    <span>
                      {titles.join(', ')} · {rangesLabel(person.availability)}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p>Chưa phân công người phỏng vấn đủ chuyên môn.</p>
          )}
        </div>
        <div>
          <h3>Phòng đã chọn</h3>
          {selectedRooms.length ? (
            <ul>
              {selectedRooms.map((room) => (
                <li key={room.id}>
                  <strong>{room.name}</strong>
                  <span>{rangesLabel(room.availability)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>Chưa chọn phòng.</p>
          )}
        </div>
      </div>
      <Link className="schedule-text-link" to={setupPath}>
        Mở thiết lập phỏng vấn <span aria-hidden="true">→</span>
      </Link>
      <p className="schedule-campaign-meta">
        Chiến dịch: {campaign?.name ?? campaign?.id} ·{' '}
        {campaign?.status === 'Published' ? 'Đã công bố' : 'Bản nháp'}
      </p>
    </section>
  );
}

function GateList({ summary, schedule, campaign, setup }) {
  const allRowsValid =
    Boolean(schedule) &&
    summary.proposed === summary.shortlistedApplications &&
    summary.conflict === 0 &&
    summary.unassigned === 0;
  const validDuration = [15, 20, 30].includes(Number(setup?.durationMinutes));
  const windowStart = timeToMinutes(setup?.interviewWindow?.start);
  const windowEnd = timeToMinutes(setup?.interviewWindow?.end);
  const validWindow =
    windowStart != null &&
    windowEnd != null &&
    windowStart < windowEnd &&
    validDuration &&
    windowEnd - windowStart >= Number(setup?.durationMinutes);
  const interviewDateFollowsClose =
    !campaign?.closesOn || setup?.interviewDate > campaign.closesOn;
  const completeSetup = Boolean(
    setup?.interviewDate && validWindow && interviewDateFollowsClose,
  );
  const checks = [
    {
      passed: campaign?.status === 'Published',
      title: 'Chiến dịch đã công bố',
      detail:
        campaign?.status === 'Published'
          ? 'Chiến dịch đã ở trạng thái Published.'
          : 'Lưu và công bố chiến dịch trước khi xác nhận.',
    },
    {
      passed: Boolean(summary?.applicationsClosed),
      title: 'Đã đóng nhận đơn',
      detail: summary?.applicationsClosed
        ? 'Ngày đóng đơn đã qua.'
        : `Ngày đóng đơn: ${formatDate(campaign?.closesOn)}.`,
    },
    {
      passed: Boolean(summary?.allApplicationsReviewed),
      title: 'Đã xét mọi đơn',
      detail: `${summary?.reviewedApplications ?? 0} / ${summary?.totalApplications ?? 0} đơn đã có quyết định.`,
    },
    {
      passed: completeSetup,
      title: 'Thiết lập C4 hợp lệ',
      detail: completeSetup
        ? `${formatDate(setup.interviewDate)} · ${setup.interviewWindow.start}–${setup.interviewWindow.end} · ${setup.durationMinutes} phút.`
        : 'Cần ngày phỏng vấn, khung giờ hợp lệ và thời lượng 15, 20 hoặc 30 phút.',
    },
    {
      passed: Boolean(schedule),
      title: 'Đã lưu lịch nháp',
      detail: schedule
        ? 'Có thể tiếp tục sửa trước khi xác nhận.'
        : 'Tạo lịch nháp để bắt đầu xếp lịch.',
    },
    {
      passed: allRowsValid,
      title: 'Mỗi đơn Shortlisted có đúng một lịch hợp lệ',
      detail: `${summary?.proposed ?? 0} Proposed · ${summary?.conflict ?? 0} Conflict · ${summary?.unassigned ?? 0} Unassigned.`,
    },
    {
      passed: Boolean(summary?.canConfirm),
      title: 'Không còn điều kiện chặn',
      detail: summary?.canConfirm
        ? 'Máy chủ cho phép xác nhận lịch này.'
        : 'Giải quyết các điều kiện ở trên rồi kiểm tra lại.',
    },
  ];
  return (
    <ul className="schedule-gate-list">
      {checks.map((check) => (
        <li
          className={check.passed ? 'is-passed' : 'is-blocked'}
          key={check.title}
        >
          <span aria-hidden="true">{check.passed ? '✓' : '!'}</span>
          <div>
            <strong>{check.title}</strong>
            <small>{check.detail}</small>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ScheduleRowEditor({
  row,
  rowIndex,
  rows,
  setup,
  slots,
  disabled,
  hasUnsavedChanges,
  fieldError,
  onChange,
  onQuickAssign,
}) {
  const interviewerCatalogue = setup?.interviewers ?? [];
  const qualified = interviewerCatalogue.filter((person) =>
    person.positionIds?.includes(row.positionId),
  );
  const selectedInterviewer = interviewerCatalogue.find(
    (person) => person.id === row.interviewerId,
  );
  const interviewers =
    selectedInterviewer &&
    !qualified.some((person) => person.id === selectedInterviewer.id)
      ? [...qualified, selectedInterviewer]
      : qualified;
  const selectedRoom = setup?.rooms?.find((room) => room.id === row.roomId);
  const selectedRoomIds = setup?.roomIds ?? [];
  const roomIds =
    selectedRoom && !selectedRoomIds.includes(selectedRoom.id)
      ? [...selectedRoomIds, selectedRoom.id]
      : selectedRoomIds;
  const roomChoices = roomIds
    .map((id) => setup?.rooms?.find((room) => room.id === id))
    .filter(Boolean);
  const applicantRanges = (row.availabilitySlotIds ?? [])
    .map((id) => slots.find((slot) => slot.id === id))
    .filter(Boolean);
  const selectedPerson = interviewerCatalogue.find(
    (person) => person.id === row.interviewerId,
  );
  const serverRow = rows.find(
    (item) => item.applicationId === row.applicationId,
  );
  const conflictingIds = serverRow?.conflictingApplicationIds ?? [];
  const errorId = `schedule-row-error-${rowIndex}`;
  const choices = timeChoices(setup, row.start);
  return (
    <article
      className={`schedule-row-card is-${String(row.status ?? 'Unassigned').toLowerCase()}`}
      aria-labelledby={`schedule-row-title-${rowIndex}`}
    >
      <header className="schedule-row-heading">
        <div>
          <p className="schedule-app-id">{row.applicationId}</p>
          <h3 id={`schedule-row-title-${rowIndex}`}>{row.applicantName}</h3>
          <p>{row.positionTitle}</p>
        </div>
        <span
          className={`schedule-status is-${String(row.status ?? 'Unassigned').toLowerCase()}`}
        >
          {statusName(row.status)}
        </span>
      </header>
      <dl className="schedule-row-context">
        <div>
          <dt>Thời gian ứng viên chọn</dt>
          <dd>{rangesLabel(applicantRanges)}</dd>
        </div>
        <div>
          <dt>Người phỏng vấn đủ chuyên môn</dt>
          <dd>
            {qualified.length
              ? qualified
                  .map(
                    (person) =>
                      `${person.name} (${rangesLabel(person.availability)})`,
                  )
                  .join('; ')
              : 'Chưa có'}
          </dd>
        </div>
        <div>
          <dt>Phòng được chọn</dt>
          <dd>
            {roomChoices.length
              ? roomChoices
                  .map(
                    (room) =>
                      `${room.name} (${rangesLabel(room.availability)})`,
                  )
                  .join('; ')
              : 'Chưa có'}
          </dd>
        </div>
      </dl>
      <div className="schedule-edit-grid">
        <div className="schedule-field">
          <label htmlFor={`schedule-time-${rowIndex}`}>Bắt đầu</label>
          <select
            id={`schedule-time-${rowIndex}`}
            value={row.start}
            disabled={disabled}
            aria-describedby={fieldError ? errorId : undefined}
            aria-invalid={fieldError ? 'true' : undefined}
            onChange={(event) =>
              onChange(row.applicationId, { start: event.target.value })
            }
          >
            <option value="">Chưa xếp</option>
            {choices.map((start) => {
              const end =
                timeToMinutes(start) + Number(setup?.durationMinutes ?? 0);
              return (
                <option value={start} key={start}>
                  {start}–{minutesToTime(end)}
                </option>
              );
            })}
          </select>
        </div>
        <div className="schedule-field">
          <label htmlFor={`schedule-interviewer-${rowIndex}`}>
            Người phỏng vấn
          </label>
          <select
            id={`schedule-interviewer-${rowIndex}`}
            value={row.interviewerId}
            disabled={disabled}
            aria-describedby={fieldError ? errorId : undefined}
            aria-invalid={fieldError ? 'true' : undefined}
            onChange={(event) =>
              onChange(row.applicationId, { interviewerId: event.target.value })
            }
          >
            <option value="">Chưa chọn</option>
            {interviewers.map((person) => (
              <option value={person.id} key={person.id}>
                {person.name}
                {person.positionIds?.includes(row.positionId)
                  ? ''
                  : ' · chuyên môn không còn phù hợp'}
              </option>
            ))}
          </select>
        </div>
        <div className="schedule-field">
          <label htmlFor={`schedule-room-${rowIndex}`}>Phòng</label>
          <select
            id={`schedule-room-${rowIndex}`}
            value={row.roomId}
            disabled={disabled}
            aria-describedby={fieldError ? errorId : undefined}
            aria-invalid={fieldError ? 'true' : undefined}
            onChange={(event) =>
              onChange(row.applicationId, { roomId: event.target.value })
            }
          >
            <option value="">Chưa chọn</option>
            {roomChoices.map((room) => (
              <option value={room.id} key={room.id}>
                {room.name}
                {selectedRoomIds.includes(room.id)
                  ? ''
                  : ' · không còn được chọn'}
              </option>
            ))}
          </select>
        </div>
      </div>
      {fieldError ? (
        <p className="schedule-row-field-error" id={errorId} role="alert">
          {fieldError}
        </p>
      ) : null}
      {row.reason ? (
        <p
          className={`schedule-row-reason is-${String(row.status ?? '').toLowerCase()}`}
        >
          <strong>
            {row.status === 'Unassigned'
              ? 'Lý do chưa xếp:'
              : 'Lý do cần xử lý:'}
          </strong>{' '}
          {row.reason}
        </p>
      ) : null}
      {conflictingIds.length ? (
        <p className="schedule-conflicting-apps">
          Đơn liên quan: {conflictingIds.join(', ')}
        </p>
      ) : null}
      {row.status === 'Unassigned' &&
      !row.start &&
      !row.interviewerId &&
      !row.roomId ? (
        <>
          <button
            className="schedule-button schedule-button-tertiary"
            type="button"
            disabled={disabled || hasUnsavedChanges}
            onClick={() => onQuickAssign(row.applicationId)}
          >
            + Gán khung giờ
          </button>
          {hasUnsavedChanges ? (
            <p className="schedule-quick-assign-help">
              Lưu các thay đổi đang nhập trước khi gán lượt này.
            </p>
          ) : null}
        </>
      ) : null}
      {selectedPerson && row.interviewerId ? (
        <p className="schedule-selected-resource">
          Người đang chọn: {selectedPerson.name} ·{' '}
          {rangesLabel(selectedPerson.availability)}
        </p>
      ) : null}
    </article>
  );
}

export function SchedulePage({
  api,
  campaignId,
  campaignPath,
  interviewSetupPath,
}) {
  const [attempt, setAttempt] = useState(0);
  const [loadStatus, setLoadStatus] = useState('loading');
  const [loadError, setLoadError] = useState(null);
  const [campaign, setCampaign] = useState(null);
  const [setup, setSetup] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [summary, setSummary] = useState(null);
  const [draftRows, setDraftRows] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [downloadBusy, setDownloadBusy] = useState(false);
  const schedulePath = `/api/executive/campaigns/${encodeURIComponent(campaignId)}/schedule`;
  const setupPath =
    interviewSetupPath ?? scheduleUiRoutes.interviewSetup(campaignId);
  const campaignHref = campaignPath ?? scheduleUiRoutes.campaign(campaignId);
  const isConfirmed = schedule?.status === 'Confirmed';
  const isDirty = useMemo(
    () =>
      JSON.stringify(editableSnapshot(draftRows)) !==
      JSON.stringify(editableSnapshot(initialRows(schedule?.rows ?? []))),
    [draftRows, schedule],
  );
  const editLocked = busy || isConfirmed || !schedule;

  useEffect(() => {
    let active = true;
    setLoadStatus('loading');
    setLoadError(null);
    Promise.all([
      requestApi(
        api,
        `/api/executive/campaigns/${encodeURIComponent(campaignId)}`,
      ),
      requestApi(
        api,
        `/api/executive/campaigns/${encodeURIComponent(campaignId)}/interview-setup`,
      ),
      requestApi(api, schedulePath),
    ])
      .then(([campaignResponse, setupResponse, scheduleResponse]) => {
        if (!active) return;
        setCampaign(campaignResponse.campaign);
        setSetup(setupResponse.interviewSetup);
        setSchedule(scheduleResponse.schedule);
        setSummary(scheduleResponse.summary);
        setDraftRows(initialRows(scheduleResponse.schedule?.rows ?? []));
        setLoadStatus('success');
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(readApiError(error));
        setLoadStatus('error');
      });
    return () => {
      active = false;
    };
  }, [api, campaignId, schedulePath, attempt]);

  useEffect(() => {
    if (!isDirty) return undefined;
    const warnBeforeLeave = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeLeave);
    return () => window.removeEventListener('beforeunload', warnBeforeLeave);
  }, [isDirty]);

  // In-app navigation (shell links, breadcrumbs) does not fire beforeunload, so ask through the router too.
  const blocker = useBlocker(isDirty);
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (
      window.confirm(
        'Có thay đổi lịch chưa lưu. Rời trang và bỏ các thay đổi này?',
      )
    )
      blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  const slots = campaign?.availabilitySlots ?? [];
  const frozen = isConfirmed;

  function changeRow(applicationId, change) {
    setDraftRows((current) =>
      current.map((row) =>
        row.applicationId === applicationId ? { ...row, ...change } : row,
      ),
    );
    setFieldErrors({});
    setMessage(null);
  }

  function showServerError(error, fallbackTitle) {
    const detail = readApiError(error);
    setFieldErrors(detail.fieldErrors);
    if (detail.code === 'CAMPAIGN_LOCKED') {
      setSchedule((current) =>
        current ? { ...current, status: 'Confirmed' } : current,
      );
    }
    const ids = detail.applicationIds.length
      ? ` Đơn cần kiểm tra: ${detail.applicationIds.join(', ')}.`
      : '';
    setMessage({
      kind: 'error',
      text: `${fallbackTitle ? `${fallbackTitle} ` : ''}${detail.message}${ids}`,
      details: detail.fieldErrors,
    });
  }

  async function saveRows(
    rowsToSave = draftRows,
    successMessage = 'Đã lưu bản nháp và kiểm tra lại các lượt.',
  ) {
    if (frozen || !schedule) return false;
    const { payload, errors } = buildPayload(
      rowsToSave,
      schedule.durationMinutes,
    );
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setMessage({
        kind: 'error',
        text: 'Hãy hoàn thiện hoặc xóa các thông tin xếp lịch còn thiếu.',
        details: errors,
      });
      return false;
    }
    setBusy(true);
    setMessage(null);
    try {
      const response = await requestApi(api, schedulePath, {
        method: 'PUT',
        body: { rows: payload },
      });
      setSchedule(response.schedule);
      setSummary(response.summary);
      setDraftRows(initialRows(response.schedule.rows));
      setFieldErrors({});
      setMessage({ kind: 'success', text: successMessage });
      return true;
    } catch (error) {
      showServerError(error, '');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function generateDraft() {
    if (frozen || isDirty) return;
    if (
      schedule &&
      !window.confirm(
        'Tạo lại sẽ thay thế toàn bộ lịch nháp đã lưu và xóa các chỉnh sửa trong lịch đó. Bạn có muốn tiếp tục?',
      )
    )
      return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await requestApi(api, `${schedulePath}/generate`, {
        method: 'POST',
      });
      setSchedule(response.schedule);
      setSummary(response.summary);
      setDraftRows(initialRows(response.schedule.rows));
      setFieldErrors({});
      setMessage({
        kind: 'success',
        text: 'Đã tạo lịch nháp. Hãy kiểm tra các lượt Conflict và Unassigned.',
      });
    } catch (error) {
      showServerError(error, 'Không tạo được lịch nháp.');
    } finally {
      setBusy(false);
    }
  }

  function findQuickAssignment(row) {
    const duration = Number(setup?.durationMinutes);
    const starts = timeChoices(setup, '').filter((start) => {
      const startMinutes = timeToMinutes(start);
      const endMinutes = startMinutes + duration;
      const applicantRanges = (row.availabilitySlotIds ?? [])
        .map((id) => slots.find((slot) => slot.id === id))
        .filter(Boolean);
      return covers(applicantRanges, startMinutes, endMinutes);
    });
    const qualified = (setup?.interviewers ?? [])
      .filter((person) => person.positionIds?.includes(row.positionId))
      .sort((a, b) => compareCodePoint(a.id, b.id));
    const rooms = (setup?.roomIds ?? [])
      .map((id) => setup.rooms?.find((room) => room.id === id))
      .filter(Boolean)
      .sort((a, b) => compareCodePoint(a.id, b.id));
    const otherAssignments = draftRows.filter(
      (item) =>
        item.applicationId !== row.applicationId &&
        item.start &&
        item.interviewerId &&
        item.roomId,
    );
    for (const start of starts) {
      const startMinutes = timeToMinutes(start);
      const endMinutes = startMinutes + duration;
      for (const interviewer of qualified) {
        if (!covers(interviewer.availability, startMinutes, endMinutes))
          continue;
        for (const room of rooms) {
          if (!covers(room.availability, startMinutes, endMinutes)) continue;
          const overlaps = otherAssignments.some((other) => {
            const otherStart = timeToMinutes(other.start);
            const otherEnd = otherStart + duration;
            const timeOverlaps =
              startMinutes < otherEnd && otherStart < endMinutes;
            return (
              timeOverlaps &&
              (other.applicantId === row.applicantId ||
                other.interviewerId === interviewer.id ||
                other.roomId === room.id)
            );
          });
          if (!overlaps)
            return { start, interviewerId: interviewer.id, roomId: room.id };
        }
      }
    }
    return null;
  }

  async function quickAssign(applicationId) {
    if (isDirty) {
      setMessage({
        kind: 'warning',
        text: 'Hãy lưu các thay đổi đang nhập trước khi gán khung giờ cho đơn khác.',
      });
      return;
    }
    const row = draftRows.find((item) => item.applicationId === applicationId);
    const candidate = row && findQuickAssignment(row);
    if (!candidate) {
      setMessage({
        kind: 'warning',
        text: `Chưa tìm được tổ hợp giờ, người phỏng vấn đủ chuyên môn và phòng rảnh cho ${applicationId}. Kiểm tra lại thiết lập C4 và thời gian ứng viên đã chọn.`,
      });
      return;
    }
    const changedRows = draftRows.map((item) =>
      item.applicationId === applicationId ? { ...item, ...candidate } : item,
    );
    setDraftRows(changedRows);
    await saveRows(
      changedRows,
      `Đã gán ${applicationId} và kiểm tra lại toàn bộ lịch.`,
    );
  }

  async function confirmSchedule() {
    if (frozen || !summary?.canConfirm || isDirty || !schedule) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await requestApi(api, `${schedulePath}/confirm`, {
        method: 'POST',
      });
      setSchedule(response.schedule);
      setSummary(response.summary);
      setDraftRows(initialRows(response.schedule.rows));
      setFieldErrors({});
      setMessage({
        kind: 'success',
        text: `Đã xác nhận lịch${response.schedule.confirmedAt ? ` lúc ${new Date(response.schedule.confirmedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}` : ''}. Thiết lập và lịch hiện chỉ đọc.`,
      });
    } catch (error) {
      showServerError(error, 'Chưa thể xác nhận lịch.');
      if (readApiError(error).code === 'SCHEDULE_CONFIRMATION_BLOCKED') {
        try {
          const latest = await requestApi(api, schedulePath);
          setSchedule(latest.schedule);
          setSummary(latest.summary);
          setDraftRows(initialRows(latest.schedule?.rows ?? []));
        } catch {
          /* Keep the refusal details visible if refresh also fails. */
        }
      }
    } finally {
      setBusy(false);
    }
  }

  async function exportSchedule() {
    if (!schedule) return;
    setDownloadBusy(true);
    setMessage(null);
    try {
      const blob = await requestCsv(api, `${schedulePath}/export`);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${campaignId.replace(/[^a-zA-Z0-9_-]/g, '_')}-schedule.csv`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage({ kind: 'success', text: 'Đã tải tệp lịch CSV.' });
    } catch (error) {
      showServerError(error, 'Không xuất được lịch.');
    } finally {
      setDownloadBusy(false);
    }
  }

  if (loadStatus === 'loading')
    return (
      <main className="schedule-shell" id="main-content">
        <StatePanel
          title="Đang tải lịch phỏng vấn"
          message="Đang lấy lịch, thiết lập và thông tin chiến dịch."
          headingLevel="h1"
        />
      </main>
    );
  if (loadStatus === 'error')
    return (
      <main className="schedule-shell" id="main-content">
        <StatePanel
          title="Không tải được lịch"
          message={loadError?.message ?? API_ERROR_FALLBACK}
          action={
            <button
              className="schedule-button schedule-button-secondary"
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
            >
              Thử lại
            </button>
          }
          headingLevel="h1"
        />
      </main>
    );

  const rowErrors = draftRows.map((_, index) =>
    Object.entries(fieldErrors)
      .filter(([path]) => path.startsWith(`rows.${index}.`))
      .map(([, value]) => value)
      .join(' '),
  );
  const blockers = summary?.blockingApplicationIds ?? [];
  const canConfirm = Boolean(
    summary?.canConfirm && !isDirty && !busy && !isConfirmed,
  );

  return (
    <main className="schedule-shell" id="main-content">
      <nav className="schedule-breadcrumb" aria-label="Đường dẫn">
        <Link to={campaignHref}>Chiến dịch</Link>
        <span aria-hidden="true">/</span>
        <Link to={setupPath}>Thiết lập phỏng vấn</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Xếp lịch phỏng vấn</span>
      </nav>
      <section className="schedule-page-intro">
        <div>
          <p className="schedule-eyebrow">
            {campaign?.name ?? 'QUẢN LÝ CHIẾN DỊCH'}
          </p>
          <h1>Xếp lịch phỏng vấn</h1>
          <p className="schedule-lead">
            Kiểm tra một lịch cho mỗi đơn Shortlisted. Lịch chỉ chuyển sang chỉ
            đọc sau khi mọi điều kiện xác nhận đã được đáp ứng.
          </p>
        </div>
        <span
          className={`schedule-badge ${isConfirmed ? 'is-confirmed' : 'is-draft'}`}
        >
          {isConfirmed
            ? 'Confirmed · chỉ đọc'
            : schedule
              ? 'Draft · có thể chỉnh sửa'
              : 'Chưa có bản nháp'}
        </span>
      </section>

      {isConfirmed ? (
        <p className="schedule-readonly-banner" role="status">
          Lịch đã xác nhận. Lịch, cấu hình chiến dịch và các quyết định xét đơn
          hiện chỉ xem được.
        </p>
      ) : null}
      {isDirty ? (
        <p className="schedule-unsaved-banner" role="status">
          Có thay đổi chưa lưu. Trạng thái bên dưới phản ánh lần lưu gần nhất;
          hãy lưu để kiểm tra lại lịch.
        </p>
      ) : null}

      <SummaryCards summary={summary} hasDraft={Boolean(schedule)} />

      <SetupOverview
        campaign={campaign}
        setup={setup}
        schedule={schedule}
        setupPath={setupPath}
      />

      <section
        className="schedule-panel"
        aria-labelledby="schedule-rows-heading"
      >
        <header className="schedule-panel-heading">
          <span className="schedule-section-number">02</span>
          <div>
            <h2 id="schedule-rows-heading">Các lượt phỏng vấn</h2>
            <p>
              {schedule
                ? `${schedule.rows.length} đơn Shortlisted · trạng thái được kiểm tra lại sau mỗi lần lưu.`
                : 'Tạo lịch nháp để nhận các đơn Shortlisted và bắt đầu chỉnh sửa.'}
            </p>
          </div>
        </header>
        {schedule ? (
          <div className="schedule-row-list">
            {draftRows.map((row, index) => (
              <ScheduleRowEditor
                key={row.applicationId}
                row={row}
                rowIndex={index}
                rows={schedule.rows}
                setup={setup}
                slots={slots}
                disabled={editLocked}
                hasUnsavedChanges={isDirty}
                fieldError={rowErrors[index]}
                onChange={changeRow}
                onQuickAssign={quickAssign}
              />
            ))}
          </div>
        ) : (
          <div className="schedule-empty">
            <h3>Chưa có lịch nháp</h3>
            <p>
              Tạo lịch nháp từ các đơn đã Shortlisted. Máy chủ sẽ dùng ngày,
              khung giờ, người phỏng vấn và phòng trong thiết lập C4.
            </p>
          </div>
        )}
        {schedule && draftRows.length === 0 ? (
          <p className="schedule-empty-inline">
            Chiến dịch hiện không có đơn Shortlisted.
          </p>
        ) : null}
        {message ? (
          <div
            className={`schedule-message is-${message.kind}`}
            role={message.kind === 'error' ? 'alert' : 'status'}
            aria-live="polite"
          >
            <p>{message.text}</p>
            <FieldErrorDetails details={message.details} rows={draftRows} />
          </div>
        ) : null}
        <div className="schedule-actions">
          {schedule ? (
            <button
              className="schedule-button schedule-button-primary"
              type="button"
              disabled={busy || isConfirmed || !isDirty}
              onClick={() => saveRows()}
            >
              {busy ? 'Đang lưu…' : 'Lưu thay đổi'}
            </button>
          ) : null}
          <button
            className="schedule-button schedule-button-secondary"
            type="button"
            disabled={busy || isConfirmed || isDirty}
            onClick={generateDraft}
          >
            {busy
              ? 'Đang xử lý…'
              : schedule
                ? 'Tạo lại lịch nháp'
                : 'Tạo lịch nháp'}
          </button>
          <button
            className="schedule-button schedule-button-secondary"
            type="button"
            disabled={downloadBusy || !schedule || isDirty}
            onClick={exportSchedule}
          >
            {downloadBusy ? 'Đang xuất…' : 'Xuất CSV'}
          </button>
        </div>
      </section>

      <section
        className="schedule-panel schedule-approval-panel"
        aria-labelledby="schedule-approval-heading"
      >
        <header className="schedule-panel-heading">
          <span className="schedule-section-number">03</span>
          <div>
            <h2 id="schedule-approval-heading">Điều kiện xác nhận</h2>
            <p>
              Máy chủ kiểm tra lại cấu hình, đơn đã duyệt và toàn bộ lượt tại
              thời điểm xác nhận.
            </p>
          </div>
        </header>
        <GateList
          summary={summary}
          schedule={schedule}
          campaign={campaign}
          setup={setup}
        />
        {blockers.length ? (
          <p className="schedule-blocker-list">
            <strong>Đơn đang chặn xác nhận:</strong> {blockers.join(', ')}
          </p>
        ) : null}
        <div className="schedule-actions">
          <button
            className="schedule-button schedule-button-primary"
            type="button"
            disabled={!canConfirm}
            onClick={confirmSchedule}
          >
            {busy
              ? 'Đang xác nhận…'
              : isConfirmed
                ? 'Đã xác nhận'
                : 'Phê duyệt & xác nhận lịch'}
          </button>
          <Link
            className="schedule-button schedule-button-secondary"
            to={setupPath}
          >
            Sửa thiết lập C4
          </Link>
        </div>
        {!summary?.canConfirm && !isConfirmed ? (
          <p className="schedule-confirm-help">
            Nút xác nhận sẽ mở khi lịch được lưu và máy chủ báo đủ điều kiện.
            Các đơn cần xử lý được liệt kê ở trên.
          </p>
        ) : null}
      </section>
    </main>
  );
}
