import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../auth/AuthContext.jsx';
import {
  AsyncState,
  ErrorSummary,
  FieldError,
  fieldErrorId,
  fieldId,
  useApiResource,
} from '../../components/AsyncState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { formatCalendarDate } from '../../components/format.js';
import { applicantRoutes, publicRoutes } from '../../routes.js';
import './applicant.css';

const MAX_CV_BYTES = 5 * 1024 * 1024;
const MAX_EXPERIENCE = 1000;
const MAX_SKILLS = 500;
const MAX_STATEMENT_WORDS = 300;
const YEARS = [1, 2, 3, 4, 5, 6];

const FIELD_LABELS = {
  positionId: 'Vị trí ứng tuyển',
  studentId: 'Mã số sinh viên',
  major: 'Ngành học',
  year: 'Năm học',
  phone: 'Số điện thoại',
  experience: 'Kinh nghiệm',
  skills: 'Kỹ năng',
  statement: 'Lý do ứng tuyển',
  availabilitySlotIds: 'Khung giờ có thể phỏng vấn',
  cv: 'CV (PDF)',
};

function positionsOf(campaign) {
  return (campaign?.departments ?? []).flatMap(
    (department) => department.positions ?? [],
  );
}

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function emptyValues(positionId) {
  return {
    positionId,
    studentId: '',
    major: '',
    year: '',
    phone: '',
    experience: '',
    skills: '',
    statement: '',
    availabilitySlotIds: [],
  };
}

async function hasPdfSignature(file) {
  try {
    const header = await file.slice(0, 5).text();
    return header === '%PDF-';
  } catch {
    return false;
  }
}

async function validate(values, cv) {
  const errors = {};
  if (!values.positionId) errors.positionId = 'Chọn vị trí ứng tuyển.';
  if (!/^\d{8}$/.test(values.studentId.trim()))
    errors.studentId = 'Mã số sinh viên gồm đúng 8 chữ số.';
  const major = values.major.trim();
  if (!major || major.length > 100)
    errors.major = 'Nhập ngành học (1–100 ký tự).';
  if (!YEARS.includes(Number(values.year)))
    errors.year = 'Chọn năm học từ 1 đến 6.';
  if (!/^0\d{9}$/.test(values.phone.trim()))
    errors.phone = 'Số điện thoại gồm 10 chữ số và bắt đầu bằng 0.';
  if (values.experience.length > MAX_EXPERIENCE)
    errors.experience = `Kinh nghiệm tối đa ${MAX_EXPERIENCE} ký tự.`;
  if (values.skills.length > MAX_SKILLS)
    errors.skills = `Kỹ năng tối đa ${MAX_SKILLS} ký tự.`;
  const words = countWords(values.statement);
  if (words < 1 || words > MAX_STATEMENT_WORDS)
    errors.statement = `Viết lý do ứng tuyển từ 1 đến ${MAX_STATEMENT_WORDS} từ.`;
  if (!values.availabilitySlotIds.length)
    errors.availabilitySlotIds = 'Chọn ít nhất một khung giờ có thể phỏng vấn.';
  if (!cv) errors.cv = 'Đính kèm CV định dạng PDF.';
  else if (cv.size > MAX_CV_BYTES) errors.cv = 'Tệp CV tối đa 5 MB.';
  else if (
    (cv.type && cv.type !== 'application/pdf') ||
    !(await hasPdfSignature(cv))
  )
    errors.cv = 'Tệp CV phải là tệp PDF hợp lệ.';
  return errors;
}

/** Maps server paths such as `availabilitySlotIds.0` onto the form's controls. */
function normalizeFieldErrors(fieldErrors) {
  const result = {};
  for (const [path, message] of Object.entries(fieldErrors ?? {})) {
    const base = path.split('.')[0];
    const key = base in FIELD_LABELS ? base : path;
    if (!result[key]) result[key] = message;
  }
  return result;
}

function buildFormData(values, cv) {
  const formData = new FormData();
  formData.append('positionId', values.positionId);
  formData.append('studentId', values.studentId.trim());
  formData.append('major', values.major);
  formData.append('year', String(values.year));
  formData.append('phone', values.phone.trim());
  formData.append('experience', values.experience);
  formData.append('skills', values.skills);
  formData.append('statement', values.statement);
  for (const slotId of values.availabilitySlotIds)
    formData.append('availabilitySlotIds', slotId);
  formData.append('cv', cv);
  return formData;
}

function OutcomePanel({ outcome, onApplyAgain }) {
  const headingRef = useRef(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);
  const { application, created } = outcome;
  return (
    <section
      className={`app-card app-stack apply-outcome ${created ? 'apply-outcome--success' : 'apply-outcome--info'}`}
      aria-labelledby="apply-outcome-heading"
    >
      <h2 id="apply-outcome-heading" ref={headingRef} tabIndex={-1}>
        {created ? 'Đã nộp đơn thành công' : 'Bạn đã ứng tuyển vị trí này'}
      </h2>
      <p>
        {created
          ? `Đơn ${application.id} cho vị trí ${application.positionTitle} đã được ghi nhận với trạng thái ${application.status}.`
          : `Đơn ${application.id} cho vị trí ${application.positionTitle} đã có từ trước, nên không có đơn mới nào được tạo.`}
      </p>
      <div className="app-actions">
        <Link
          className="app-button"
          to={applicantRoutes.application(application.id)}
        >
          {created ? 'Xem đơn vừa nộp' : 'Mở đơn đã nộp'}
        </Link>
        <Link
          className="app-button app-button--secondary"
          to={applicantRoutes.home}
        >
          Đơn của tôi
        </Link>
        <button
          type="button"
          className="app-button app-button--secondary"
          onClick={onApplyAgain}
        >
          Ứng tuyển vị trí khác
        </button>
      </div>
    </section>
  );
}

function ApplicationForm({ campaign, initialPositionId }) {
  const api = useApi();
  const positions = useMemo(() => positionsOf(campaign), [campaign]);
  const slots = campaign.availabilitySlots ?? [];
  const startPosition = positions.some(
    (position) => position.id === initialPositionId,
  )
    ? initialPositionId
    : '';
  const [values, setValues] = useState(() => emptyValues(startPosition));
  const [cv, setCv] = useState(null);
  const [cvInputKey, setCvInputKey] = useState(0);
  const [cvCleared, setCvCleared] = useState(false);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [outcome, setOutcome] = useState(null);
  const submittingRef = useRef(false);
  const summaryRef = useRef(null);
  // Own applications let the form point to an existing application for the chosen position.
  const mine = useApiResource('/api/me/applications');

  useEffect(() => {
    if (formError) summaryRef.current?.focus();
  }, [formError]);

  const fieldErrors = formError?.fieldErrors ?? {};
  const statementWords = countWords(values.statement);
  const existing = mine.data?.applications?.find(
    (application) =>
      application.campaignId === campaign.id &&
      application.positionId === values.positionId,
  );

  function update(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  function toggleSlot(event) {
    const { value, checked } = event.target;
    setValues((current) => ({
      ...current,
      availabilitySlotIds: checked
        ? slots
            .map((slot) => slot.id)
            .filter(
              (id) => id === value || current.availabilitySlotIds.includes(id),
            )
        : current.availabilitySlotIds.filter((id) => id !== value),
    }));
  }

  function chooseCv(event) {
    setCv(event.target.files?.[0] ?? null);
    setCvCleared(false);
  }

  function clearCv() {
    setCv(null);
    setCvInputKey((key) => key + 1);
    setCvCleared(true);
  }

  async function showExisting(applicationId) {
    try {
      const response = await api.get(
        `/api/me/applications/${encodeURIComponent(applicationId)}`,
      );
      setOutcome({ application: response.application, created: false });
      mine.reload();
    } catch (error) {
      setFormError({
        code: error.code,
        message: `Bạn đã có đơn ${applicationId} cho vị trí này nên không có đơn mới nào được tạo. ${error.message}`,
        fieldErrors: {},
      });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const errors = await validate(values, cv);
      if (Object.keys(errors).length) {
        if (errors.cv && cv) clearCv();
        setFormError({
          code: 'VALIDATION_FAILED',
          message: 'Vui lòng sửa các trường được đánh dấu.',
          fieldErrors: errors,
        });
        return;
      }
      setFormError(null);
      const response = await api.post(
        `/api/campaigns/${encodeURIComponent(campaign.id)}/applications`,
        buildFormData(values, cv),
      );
      setOutcome({ application: response.application, created: true });
      mine.reload();
    } catch (error) {
      if (
        error.code === 'APPLICATION_ALREADY_EXISTS' &&
        error.applicationIds?.length
      ) {
        // R3: no new application was created; open the one that already exists.
        await showExisting(error.applicationIds[0]);
        return;
      }
      if (error.code === 'VALIDATION_FAILED') {
        const errors = normalizeFieldErrors(error.fieldErrors);
        if (errors.cv) clearCv();
        setFormError({
          code: error.code,
          message:
            'Máy chủ từ chối một số trường. Vui lòng sửa các trường được đánh dấu.',
          fieldErrors: errors,
        });
      } else if (error.code === 'CAMPAIGN_CLOSED') {
        setFormError({
          code: error.code,
          message:
            'Chiến dịch đã đóng nhận đơn mới nên đơn chưa được gửi. Thông tin bạn nhập vẫn được giữ nguyên.',
          fieldErrors: {},
        });
      } else {
        setFormError({
          code: error.code,
          message: `${error.message} Thông tin bạn nhập vẫn được giữ nguyên; hãy thử gửi lại.`,
          fieldErrors: {},
        });
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function applyAgain() {
    setOutcome(null);
    setValues((current) => ({ ...current, positionId: '' }));
    clearCv();
    setCvCleared(false);
  }

  if (outcome)
    return <OutcomePanel outcome={outcome} onApplyAgain={applyAgain} />;

  const invalid = (name) => (fieldErrors[name] ? true : undefined);
  const describe = (name, ...hintIds) =>
    [...hintIds, fieldErrors[name] ? fieldErrorId(name) : null]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <form
      className="app-card app-form apply-form"
      onSubmit={handleSubmit}
      noValidate
      aria-busy={submitting}
    >
      <ErrorSummary
        ref={summaryRef}
        error={formError}
        fieldLabels={FIELD_LABELS}
      />
      <p className="app-muted">
        Tất cả các trường đều bắt buộc, trừ Kinh nghiệm và Kỹ năng.
      </p>

      <fieldset className="app-fieldset">
        <legend>Vị trí</legend>
        <div className="app-field">
          <label htmlFor={fieldId('positionId')}>Vị trí ứng tuyển</label>
          <select
            id={fieldId('positionId')}
            name="positionId"
            value={values.positionId}
            onChange={update}
            aria-invalid={invalid('positionId')}
            aria-describedby={describe(
              'positionId',
              existing ? 'apply-existing' : null,
            )}
            required
          >
            <option value="">Chọn vị trí</option>
            {campaign.departments.map((department) => (
              <optgroup key={department.id} label={department.name}>
                {(department.positions ?? []).map((position) => (
                  <option key={position.id} value={position.id}>
                    {position.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <FieldError name="positionId" message={fieldErrors.positionId} />
          {existing ? (
            <p className="app-field__hint" id="apply-existing">
              Bạn đã có đơn {existing.id} cho vị trí này.{' '}
              <Link to={applicantRoutes.application(existing.id)}>
                Mở đơn {existing.id}
              </Link>
            </p>
          ) : null}
        </div>
      </fieldset>

      <fieldset className="app-fieldset">
        <legend>Thông tin sinh viên</legend>
        <div className="app-grid apply-grid">
          <div className="app-field">
            <label htmlFor={fieldId('studentId')}>Mã số sinh viên</label>
            <input
              id={fieldId('studentId')}
              name="studentId"
              inputMode="numeric"
              autoComplete="off"
              value={values.studentId}
              onChange={update}
              aria-invalid={invalid('studentId')}
              aria-describedby={describe('studentId', 'studentId-hint')}
              required
            />
            <p className="app-field__hint" id="studentId-hint">
              8 chữ số, ví dụ 24127001.
            </p>
            <FieldError name="studentId" message={fieldErrors.studentId} />
          </div>
          <div className="app-field">
            <label htmlFor={fieldId('major')}>Ngành học</label>
            <input
              id={fieldId('major')}
              name="major"
              maxLength={100}
              value={values.major}
              onChange={update}
              aria-invalid={invalid('major')}
              aria-describedby={describe('major')}
              required
            />
            <FieldError name="major" message={fieldErrors.major} />
          </div>
          <div className="app-field">
            <label htmlFor={fieldId('year')}>Năm học</label>
            <select
              id={fieldId('year')}
              name="year"
              value={values.year}
              onChange={update}
              aria-invalid={invalid('year')}
              aria-describedby={describe('year')}
              required
            >
              <option value="">Chọn năm học</option>
              {YEARS.map((year) => (
                <option key={year} value={year}>
                  Năm {year}
                </option>
              ))}
            </select>
            <FieldError name="year" message={fieldErrors.year} />
          </div>
          <div className="app-field">
            <label htmlFor={fieldId('phone')}>Số điện thoại</label>
            <input
              id={fieldId('phone')}
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              value={values.phone}
              onChange={update}
              aria-invalid={invalid('phone')}
              aria-describedby={describe('phone', 'phone-hint')}
              required
            />
            <p className="app-field__hint" id="phone-hint">
              10 chữ số, bắt đầu bằng 0.
            </p>
            <FieldError name="phone" message={fieldErrors.phone} />
          </div>
        </div>
      </fieldset>

      <fieldset className="app-fieldset">
        <legend>Kinh nghiệm và động lực</legend>
        <div className="app-field">
          <label htmlFor={fieldId('experience')}>
            Kinh nghiệm (không bắt buộc)
          </label>
          <textarea
            id={fieldId('experience')}
            name="experience"
            rows={4}
            maxLength={MAX_EXPERIENCE}
            value={values.experience}
            onChange={update}
            aria-invalid={invalid('experience')}
            aria-describedby={describe('experience', 'experience-count')}
          />
          <p className="app-field__hint" id="experience-count">
            {values.experience.length}/{MAX_EXPERIENCE} ký tự
          </p>
          <FieldError name="experience" message={fieldErrors.experience} />
        </div>
        <div className="app-field">
          <label htmlFor={fieldId('skills')}>Kỹ năng (không bắt buộc)</label>
          <textarea
            id={fieldId('skills')}
            name="skills"
            rows={3}
            maxLength={MAX_SKILLS}
            value={values.skills}
            onChange={update}
            aria-invalid={invalid('skills')}
            aria-describedby={describe('skills', 'skills-count')}
          />
          <p className="app-field__hint" id="skills-count">
            {values.skills.length}/{MAX_SKILLS} ký tự
          </p>
          <FieldError name="skills" message={fieldErrors.skills} />
        </div>
        <div className="app-field">
          <label htmlFor={fieldId('statement')}>Lý do ứng tuyển</label>
          <textarea
            id={fieldId('statement')}
            name="statement"
            rows={6}
            value={values.statement}
            onChange={update}
            aria-invalid={invalid('statement')}
            aria-describedby={describe('statement', 'statement-count')}
            required
          />
          <p
            className={`app-field__hint${statementWords > MAX_STATEMENT_WORDS ? ' app-field__hint--over' : ''}`}
            id="statement-count"
          >
            {statementWords}/{MAX_STATEMENT_WORDS} từ
          </p>
          <FieldError name="statement" message={fieldErrors.statement} />
        </div>
      </fieldset>

      <fieldset
        className="app-fieldset"
        aria-describedby={describe('availabilitySlotIds', 'slots-hint')}
      >
        <legend>Khung giờ có thể phỏng vấn</legend>
        <p className="app-field__hint" id="slots-hint">
          {campaign.interviewDate
            ? `Ngày phỏng vấn: ${formatCalendarDate(campaign.interviewDate)}. `
            : ''}
          Chọn mọi khung giờ bạn có thể tham gia.
        </p>
        {slots.length ? (
          <ul className="apply-slots">
            {slots.map((slot, index) => (
              <li key={slot.id}>
                <label className="app-choice">
                  <input
                    type="checkbox"
                    id={
                      index === 0 ? fieldId('availabilitySlotIds') : undefined
                    }
                    name="availabilitySlotIds"
                    value={slot.id}
                    checked={values.availabilitySlotIds.includes(slot.id)}
                    onChange={toggleSlot}
                  />
                  <span>
                    {slot.start}–{slot.end}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="app-notice app-notice--warning">
            Chiến dịch chưa có khung giờ phỏng vấn để chọn.
          </p>
        )}
        <FieldError
          name="availabilitySlotIds"
          message={fieldErrors.availabilitySlotIds}
        />
      </fieldset>

      <fieldset className="app-fieldset">
        <legend>CV</legend>
        <div className="app-field">
          <label htmlFor={fieldId('cv')}>CV (PDF, tối đa 5 MB)</label>
          <input
            key={cvInputKey}
            id={fieldId('cv')}
            name="cv"
            type="file"
            accept="application/pdf,.pdf"
            onChange={chooseCv}
            aria-invalid={invalid('cv')}
            aria-describedby={describe('cv', cvCleared ? 'cv-cleared' : null)}
            required
          />
          {cvCleared ? (
            <p className="app-field__hint" id="cv-cleared">
              Tệp CV trước đã bị bỏ chọn. Vui lòng chọn lại tệp PDF trước khi
              gửi.
            </p>
          ) : null}
          <FieldError name="cv" message={fieldErrors.cv} />
        </div>
      </fieldset>

      <div className="app-actions">
        <button type="submit" className="app-button" disabled={submitting}>
          {submitting ? 'Đang gửi đơn…' : 'Gửi đơn ứng tuyển'}
        </button>
        <Link
          className="app-button app-button--secondary"
          to={publicRoutes.campaign(campaign.id)}
        >
          Xem lại thông tin chiến dịch
        </Link>
      </div>
    </form>
  );
}

export function ApplyPage({ campaignId, initialPositionId }) {
  const resource = useApiResource(
    `/api/campaigns/${encodeURIComponent(campaignId)}`,
    {
      isEmpty: (data) => positionsOf(data?.campaign).length === 0,
    },
  );
  const campaign = resource.data?.campaign;

  return (
    <div className="app-stack app-stack--page app-narrow">
      <PageHeader
        title="Nộp đơn ứng tuyển"
        eyebrow={campaign?.name ?? 'Ứng tuyển'}
      >
        {campaign ? (
          <p>
            {campaign.hostClub}. Nhận đơn từ{' '}
            {formatCalendarDate(campaign.opensOn)} đến hết{' '}
            {formatCalendarDate(campaign.closesOn)}. Mỗi vị trí là một đơn
            riêng.
          </p>
        ) : null}
      </PageHeader>
      <AsyncState
        status={resource.status}
        error={resource.error}
        onRetry={resource.retry}
        loadingLabel="Đang tải thông tin chiến dịch…"
        emptyTitle="Chiến dịch chưa có vị trí để ứng tuyển"
        emptyMessage="Vui lòng quay lại khi câu lạc bộ cập nhật danh sách vị trí."
        emptyAction={
          <Link
            className="app-button app-button--secondary"
            to={applicantRoutes.home}
          >
            Về đơn của tôi
          </Link>
        }
      >
        {campaign ? (
          <ApplicationForm
            campaign={campaign}
            initialPositionId={initialPositionId}
          />
        ) : null}
      </AsyncState>
    </div>
  );
}
