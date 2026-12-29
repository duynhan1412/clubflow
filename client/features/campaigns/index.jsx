import { useEffect, useRef, useState } from 'react';
import { Link, useBlocker } from 'react-router-dom';
import { PageHeader } from '../../src/components/PageHeader.jsx';
import { StepMark } from '../../src/components/StepMark.jsx';
import './campaigns.css';

const API_ERROR_FALLBACK = 'Đã xảy ra lỗi. Vui lòng thử lại.';

export const campaignUiRoutes = {
  publicCampaigns: '/',
  publicCampaign: (id) => `/campaigns/${encodeURIComponent(id)}`,
  newCampaign: '/executive/campaigns/new',
  campaign: (id) => `/executive/campaigns/${encodeURIComponent(id)}`,
  interviewSetup: (id, interviewDate) => {
    const path = `/executive/campaigns/${encodeURIComponent(id)}/interview-setup`;
    return interviewDate
      ? `${path}?interviewDate=${encodeURIComponent(interviewDate)}`
      : path;
  },
  schedule: (id) => `/executive/campaigns/${encodeURIComponent(id)}/schedule`,
};

async function requestApi(api, path, options = {}) {
  let result;
  if (typeof api === 'function') {
    result = await api(path, options);
  } else if (typeof api?.request === 'function') {
    result = await api.request(path, options);
  } else {
    const method = (options.method ?? 'GET').toLowerCase();
    if (typeof api?.[method] !== 'function') {
      throw new Error('Không thể tải dữ liệu lúc này. Vui lòng thử lại.');
    }
    result = await api[method](path, options.body);
  }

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

function newId(prefix) {
  const value =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${value}`;
}

function emptyCampaignForm() {
  return {
    id: '',
    name: '',
    hostClub: '',
    description: '',
    instructions: '',
    opensOn: '',
    closesOn: '',
    interviewDate: '',
    departments: [],
  };
}

function campaignToForm(campaign, setup) {
  return {
    id: campaign.id ?? '',
    name: campaign.name ?? '',
    hostClub: campaign.hostClub ?? '',
    description: campaign.description ?? '',
    instructions: campaign.instructions ?? '',
    opensOn: campaign.opensOn ?? '',
    closesOn: campaign.closesOn ?? '',
    interviewDate: setup?.interviewDate ?? campaign.interviewDate ?? '',
    departments: (campaign.departments ?? []).map((department) => ({
      _key: newId('department-row'),
      id: department.id,
      name: department.name,
      positions: (department.positions ?? []).map((position) => ({
        ...position,
        _key: newId('position-row'),
        quota: position.quota ?? '',
      })),
    })),
  };
}

function campaignPayload(form, includeId) {
  return {
    ...(includeId ? { id: form.id.trim() } : {}),
    name: form.name,
    hostClub: form.hostClub,
    description: form.description,
    instructions: form.instructions,
    opensOn: form.opensOn || null,
    closesOn: form.closesOn || null,
    departments: form.departments.map((department) => ({
      id: department.id,
      name: department.name,
      positions: department.positions.map((position) => ({
        id: position.id,
        title: position.title,
        quota: position.quota === '' ? null : Number(position.quota),
        description: position.description,
        requirements: position.requirements,
      })),
    })),
  };
}

function campaignFormSnapshot(form, interviewDate = form.interviewDate) {
  return {
    id: form.id,
    name: form.name,
    hostClub: form.hostClub,
    description: form.description,
    instructions: form.instructions,
    opensOn: form.opensOn,
    closesOn: form.closesOn,
    interviewDate,
    departments: form.departments.map((department) => ({
      id: department.id,
      name: department.name,
      positions: department.positions.map((position) => ({
        id: position.id,
        title: position.title,
        quota: position.quota,
        description: position.description,
        requirements: position.requirements,
      })),
    })),
  };
}

function interviewSetupSnapshot(setup) {
  return {
    interviewDate: setup.interviewDate ?? '',
    interviewWindow: setup.interviewWindow
      ? { ...setup.interviewWindow }
      : null,
    durationMinutes: setup.durationMinutes,
    roomIds: [...setup.roomIds],
    interviewers: setup.interviewers.map((interviewer) => ({
      id: interviewer.id,
      positionIds: [...interviewer.positionIds],
      availability: interviewer.availability.map((range) => ({ ...range })),
    })),
  };
}

function useBeforeUnloadWarning(shouldWarn) {
  useEffect(() => {
    if (!shouldWarn) return undefined;
    const warnBeforeLeave = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeLeave);
    return () => window.removeEventListener('beforeunload', warnBeforeLeave);
  }, [shouldWarn]);
}

function focusFirstError(errors, fallbackRef) {
  const paths = Object.keys(errors ?? {});
  requestAnimationFrame(() => {
    const fields = Array.from(document.querySelectorAll('[data-field-path]'));
    const target = fields.find(
      (field) =>
        !field.disabled &&
        paths.some(
          (path) =>
            field.dataset.fieldPath === path ||
            field.dataset.fieldPath.startsWith(`${path}.`),
        ),
    );
    (target ?? fallbackRef?.current)?.focus();
  });
}

function setupPayloadFrom(existingSetup, interviewDate) {
  const current = existingSetup;
  if (!current?.interviewWindow) return null;
  return {
    interviewDate,
    interviewWindow: current.interviewWindow,
    durationMinutes: current.durationMinutes,
    roomIds: current.roomIds,
    interviewers: current.interviewers.map((interviewer) => ({
      id: interviewer.id,
      positionIds: interviewer.positionIds ?? [],
      availability: interviewer.availability ?? [],
    })),
  };
}

function formatDate(value) {
  if (!value) return 'Chưa thiết lập';
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p className="app-field__error" id={`${id}-error`}>
      {message}
    </p>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  type = 'text',
  multiline = false,
  required = false,
  fieldPath = id,
}) {
  const hintId = hint ? `${id}-hint` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  const common = {
    id,
    name: id,
    value,
    onChange: (event) => onChange(event.target.value),
    'data-field-path': fieldPath,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': describedBy,
  };

  return (
    <div className="app-field">
      <label htmlFor={id}>
        {label}
        {required ? (
          <span className="cf-required" aria-hidden="true">
            {' '}
            *
          </span>
        ) : null}
      </label>
      {multiline ? (
        <textarea {...common} rows={4} />
      ) : (
        <input {...common} type={type} />
      )}
      {hint ? (
        <p className="app-field__hint" id={hintId}>
          {hint}
        </p>
      ) : null}
      <FieldError id={id} message={error} />
    </div>
  );
}

function StatePanel({ title, message, action, headingLevel = 'h2' }) {
  const Heading = headingLevel;
  return (
    <section className="app-state" aria-live="polite">
      <Heading>{title}</Heading>
      <p>{message}</p>
      {action}
    </section>
  );
}

function UnsavedChangesPrompt({ blocker }) {
  const dialogRef = useRef(null);
  const stayButtonRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (blocker.state !== 'blocked') return undefined;
    previousFocusRef.current = document.activeElement;
    stayButtonRef.current?.focus();
    return () => {
      if (
        previousFocusRef.current instanceof HTMLElement &&
        previousFocusRef.current.isConnected
      ) {
        previousFocusRef.current.focus();
      }
    };
  }, [blocker.state]);

  function handleDialogKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      blocker.reset();
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = Array.from(
      dialogRef.current?.querySelectorAll('button:not(:disabled)') ?? [],
    );
    if (controls.length < 2) return;
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  if (blocker.state !== 'blocked') return null;
  return (
    <div className="cf-dialog-backdrop">
      <section
        ref={dialogRef}
        className="cf-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="unsaved-title"
        aria-describedby="unsaved-description"
        onKeyDown={handleDialogKeyDown}
      >
        <h2 id="unsaved-title">Có thay đổi chưa lưu</h2>
        <p id="unsaved-description">
          Nếu rời trang, các thay đổi này sẽ bị bỏ.
        </p>
        <div className="app-actions">
          <button
            ref={stayButtonRef}
            className="app-button app-button--secondary"
            type="button"
            onClick={() => blocker.reset()}
          >
            Ở lại trang
          </button>
          <button
            className="app-button app-button--danger"
            type="button"
            onClick={() => blocker.proceed()}
          >
            Bỏ thay đổi và tiếp tục
          </button>
        </div>
      </section>
    </div>
  );
}

function RetryButton({ onClick, children = 'Thử lại' }) {
  return (
    <button
      className="app-button app-button--secondary"
      type="button"
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function CampaignCard({
  campaign,
  signInPath,
  isSignedIn,
  applyPathForCampaign,
  topLevel,
}) {
  // A lone campaign is the page's subject, so its name is the h1.
  const [Title, Section, Department, Position] = (
    topLevel ? [1, 2, 3, 4] : [2, 3, 4, 5]
  ).map((level) => `h${level}`);
  const applyHref = (positionId) => {
    const path = applyPathForCampaign(campaign.id, positionId);
    return isSignedIn
      ? path
      : `${signInPath}?returnTo=${encodeURIComponent(path)}`;
  };
  return (
    <article className="cf-public">
      <header className="cf-public__header">
        <span className="app-badge app-badge--published">Đã công bố</span>
        <Title>{campaign.name}</Title>
        <p className="cf-public__club">{campaign.hostClub}</p>
      </header>
      <aside
        className="app-card app-stack cf-public__apply"
        aria-label="Thời gian và ứng tuyển"
      >
        <dl className="cf-dates">
          <div>
            <dt>Mở đơn</dt>
            <dd>{formatDate(campaign.opensOn)}</dd>
          </div>
          <div>
            <dt>Đóng đơn</dt>
            <dd>{formatDate(campaign.closesOn)}</dd>
          </div>
          <div>
            <dt>Phỏng vấn dự kiến</dt>
            <dd>{formatDate(campaign.interviewDate)}</dd>
          </div>
        </dl>
        <Link className="app-button" to={applyHref()}>
          {isSignedIn ? 'Bắt đầu ứng tuyển' : 'Đăng nhập để ứng tuyển'}
        </Link>
        <p className="app-muted">
          Giờ{' '}
          {campaign.timeZone === 'Asia/Ho_Chi_Minh'
            ? 'Việt Nam (UTC+7)'
            : campaign.timeZone}
        </p>
      </aside>
      <div className="cf-public__body">
        <section
          className="cf-copy-block"
          aria-labelledby={`campaign-description-${campaign.id}`}
        >
          <Section id={`campaign-description-${campaign.id}`}>
            Giới thiệu chiến dịch
          </Section>
          <p>{campaign.description}</p>
        </section>
        <section
          className="cf-copy-block"
          aria-labelledby={`campaign-instructions-${campaign.id}`}
        >
          <Section id={`campaign-instructions-${campaign.id}`}>
            Hướng dẫn ứng tuyển
          </Section>
          <p>{campaign.instructions}</p>
        </section>
        <section
          className="app-stack"
          aria-labelledby={`campaign-positions-${campaign.id}`}
        >
          <Section id={`campaign-positions-${campaign.id}`}>
            Ban &amp; vị trí tuyển
          </Section>
          {campaign.departments?.length ? (
            campaign.departments.map((department) => (
              <section className="app-card cf-department" key={department.id}>
                <Department>{department.name}</Department>
                {department.positions?.length ? (
                  department.positions.map((position) => (
                    <article className="cf-position" key={position.id}>
                      <div className="app-section-heading">
                        <Position>{position.title}</Position>
                        <span className="cf-quota">
                          {position.quota == null
                            ? 'Chưa đặt chỉ tiêu'
                            : `${position.quota} chỉ tiêu`}
                        </span>
                      </div>
                      <dl className="cf-position__facts">
                        <div>
                          <dt>Mô tả công việc</dt>
                          <dd>{position.description}</dd>
                        </div>
                        <div>
                          <dt>Yêu cầu</dt>
                          <dd>{position.requirements}</dd>
                        </div>
                      </dl>
                      <p>
                        <Link
                          className="app-button app-button--secondary"
                          to={applyHref(position.id)}
                        >
                          Ứng tuyển vị trí này
                          <span className="app-visually-hidden">
                            : {position.title}
                          </span>
                        </Link>
                      </p>
                    </article>
                  ))
                ) : (
                  <p className="app-muted">Ban này chưa có vị trí tuyển.</p>
                )}
              </section>
            ))
          ) : (
            <p className="app-muted">
              Chiến dịch chưa có ban hoặc vị trí tuyển.
            </p>
          )}
        </section>
      </div>
    </article>
  );
}

export function CampaignLandingPage({
  api,
  campaignId,
  signInPath = '/signin',
  isSignedIn = false,
  applyPathForCampaign,
}) {
  const path = campaignId
    ? `/api/campaigns/${encodeURIComponent(campaignId)}`
    : '/api/campaigns';
  const [attempt, setAttempt] = useState(0);
  const [resource, setResource] = useState({
    status: 'loading',
    value: null,
    error: null,
  });

  useEffect(() => {
    let active = true;
    setResource({ status: 'loading', value: null, error: null });
    requestApi(api, path)
      .then((value) => {
        if (active) setResource({ status: 'success', value, error: null });
      })
      .catch((error) => {
        if (active)
          setResource({
            status: 'error',
            value: null,
            error: readApiError(error),
          });
      });
    return () => {
      active = false;
    };
  }, [api, path, attempt]);

  let content;
  let topLevel = false;
  if (resource.status === 'loading') {
    content = (
      <StatePanel
        title="Đang tải chiến dịch"
        message="Đang lấy thông tin tuyển thành viên mới nhất."
      />
    );
  } else if (resource.status === 'error') {
    content = (
      <StatePanel
        title="Không tải được chiến dịch"
        message={resource.error.message}
        action={
          <RetryButton onClick={() => setAttempt((value) => value + 1)} />
        }
      />
    );
  } else {
    const campaigns = resource.value?.campaign
      ? [resource.value.campaign]
      : (resource.value?.campaigns ?? []);
    topLevel = campaigns.length === 1;
    content = campaigns.length ? (
      <div className="cf-public-list">
        {campaigns.map((campaign) => (
          <CampaignCard
            key={campaign.id}
            campaign={campaign}
            signInPath={signInPath}
            isSignedIn={isSignedIn}
            applyPathForCampaign={applyPathForCampaign}
            topLevel={topLevel}
          />
        ))}
      </div>
    ) : (
      <StatePanel
        title="Chưa có chiến dịch tuyển dụng"
        message="Hiện chưa có chiến dịch nào được công bố. Vui lòng quay lại sau."
      />
    );
  }

  return (
    <main className="app-page app-stack app-stack--page" id="main-content">
      {topLevel ? null : (
        <PageHeader title="Chiến dịch tuyển thành viên">
          <p>Tìm vị trí phù hợp và xem thông tin ứng tuyển từ câu lạc bộ.</p>
        </PageHeader>
      )}
      {content}
    </main>
  );
}

function validateCampaign(form, { needsId, publish }) {
  const errors = {};
  if (needsId && !form.id.trim()) errors.id = 'Nhập mã chiến dịch.';
  if (needsId && form.id.trim() !== form.id)
    errors.id = 'Mã chiến dịch không được có khoảng trắng ở đầu hoặc cuối.';
  form.departments.forEach((department, departmentIndex) => {
    const departmentPath = `departments.${departmentIndex}`;
    if (!department.id.trim()) errors[`${departmentPath}.id`] = 'Nhập mã ban.';
    else if (department.id.trim() !== department.id)
      errors[`${departmentPath}.id`] =
        'Mã ban không được có khoảng trắng ở đầu hoặc cuối.';
    if (publish && !department.name.trim())
      errors[`${departmentPath}.name`] = 'Nhập tên ban trước khi công bố.';
    department.positions.forEach((position, positionIndex) => {
      const positionPath = `${departmentPath}.positions.${positionIndex}`;
      if (!position.id.trim()) errors[`${positionPath}.id`] = 'Nhập mã vị trí.';
      else if (position.id.trim() !== position.id)
        errors[`${positionPath}.id`] =
          'Mã vị trí không được có khoảng trắng ở đầu hoặc cuối.';
      if (position.quota !== '' && !Number.isInteger(Number(position.quota)))
        errors[`${positionPath}.quota`] =
          'Chỉ tiêu phải là số nguyên hoặc để trống.';
      if (publish) {
        if (!position.title.trim())
          errors[`${positionPath}.title`] =
            'Nhập tên vị trí trước khi công bố.';
        if (position.quota === '' || Number(position.quota) <= 0)
          errors[`${positionPath}.quota`] = 'Nhập chỉ tiêu là số nguyên dương.';
        if (!position.description.trim())
          errors[`${positionPath}.description`] =
            'Nhập mô tả công việc trước khi công bố.';
        if (!position.requirements.trim())
          errors[`${positionPath}.requirements`] =
            'Nhập yêu cầu trước khi công bố.';
      }
    });
    if (publish && department.positions.length === 0)
      errors[`${departmentPath}.positions`] =
        'Thêm ít nhất một vị trí cho mỗi ban.';
  });
  if (publish) {
    for (const field of ['name', 'hostClub', 'description', 'instructions']) {
      if (!form[field].trim())
        errors[field] = 'Trường này bắt buộc trước khi công bố.';
    }
    if (!form.opensOn) errors.opensOn = 'Chọn ngày mở đơn.';
    if (!form.closesOn) errors.closesOn = 'Chọn ngày đóng đơn.';
    if (!form.interviewDate) errors.interviewDate = 'Chọn ngày phỏng vấn.';
    if (form.opensOn && form.closesOn && form.opensOn > form.closesOn)
      errors.closesOn = 'Ngày đóng đơn phải cùng ngày hoặc sau ngày mở đơn.';
    if (
      form.closesOn &&
      form.interviewDate &&
      form.closesOn >= form.interviewDate
    )
      errors.interviewDate = 'Ngày phỏng vấn phải sau ngày đóng đơn.';
    if (form.departments.length === 0)
      errors.departments = 'Thêm ít nhất một ban trước khi công bố.';
  }
  return errors;
}

const PUBLISH_CHECKS = [
  {
    label: 'Tên, câu lạc bộ, giới thiệu và hướng dẫn',
    fields: ['name', 'hostClub', 'description', 'instructions'],
  },
  {
    label: 'Ngày mở đơn, đóng đơn và phỏng vấn theo đúng thứ tự',
    fields: ['opensOn', 'closesOn', 'interviewDate'],
  },
  {
    label: 'Mỗi ban có vị trí đủ chỉ tiêu, mô tả và yêu cầu',
    fields: ['departments'],
  },
];

/** What still blocks publication, from the same rules the Publish button applies. */
function PublishChecklist({ form, setup }) {
  const invalid = Object.keys(
    validateCampaign(form, { needsId: false, publish: true }),
  );
  const checks = [
    ...PUBLISH_CHECKS.map(({ label, fields }) => ({
      label,
      passed: !invalid.some((path) => fields.includes(path.split('.')[0])),
    })),
    {
      label: 'Khung giờ trong Thiết lập phỏng vấn',
      passed: Boolean(setup?.interviewWindow),
    },
  ];
  return (
    <section
      className="app-card app-stack"
      aria-labelledby="publish-checklist-heading"
    >
      <h2 id="publish-checklist-heading">Trước khi công bố</h2>
      <ul className="cf-checklist">
        {checks.map(({ label, passed }) => (
          <li key={label}>
            <StepMark state={passed ? 'done' : 'todo'} />
            <span>
              {label}
              <span className="app-visually-hidden">
                {passed ? ': đã đủ' : ': còn thiếu'}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PreviewCampaign({ form }) {
  const positions = form.departments.flatMap((department) =>
    department.positions.map((position) => ({
      ...position,
      departmentName: department.name,
    })),
  );
  return (
    <section
      className="app-card app-stack"
      aria-label="Bản xem trước chiến dịch"
    >
      <p className="app-badge app-badge--draft">Xem trước, chưa lưu</p>
      <h2>{form.name || 'Tên chiến dịch'}</h2>
      <p className="app-muted">{form.hostClub || 'Câu lạc bộ tổ chức'}</p>
      <p>{form.description || 'Phần giới thiệu sẽ hiển thị tại đây.'}</p>
      <dl className="cf-dates">
        <div>
          <dt>Mở đơn</dt>
          <dd>{formatDate(form.opensOn)}</dd>
        </div>
        <div>
          <dt>Đóng đơn</dt>
          <dd>{formatDate(form.closesOn)}</dd>
        </div>
        <div>
          <dt>Phỏng vấn</dt>
          <dd>{formatDate(form.interviewDate)}</dd>
        </div>
      </dl>
      <h3>Vị trí tuyển</h3>
      {positions.length ? (
        <div>
          {positions.map((position) => (
            <article className="cf-position" key={position.id}>
              <div className="app-section-heading">
                <div>
                  <p className="app-muted">
                    {position.departmentName || 'Chưa đặt tên ban'}
                  </p>
                  <h4>{position.title || 'Chưa đặt tên vị trí'}</h4>
                </div>
                <span className="cf-quota">
                  {position.quota === '' || position.quota == null
                    ? 'Chưa đặt chỉ tiêu'
                    : `${position.quota} chỉ tiêu`}
                </span>
              </div>
              <dl className="cf-position__facts">
                <div>
                  <dt>Mô tả công việc</dt>
                  <dd>
                    {position.description || 'Chưa nhập mô tả công việc.'}
                  </dd>
                </div>
                <div>
                  <dt>Yêu cầu</dt>
                  <dd>{position.requirements || 'Chưa nhập yêu cầu.'}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      ) : (
        <p className="app-muted">Chưa có vị trí.</p>
      )}
      <h3>Hướng dẫn ứng tuyển</h3>
      <p>{form.instructions || 'Hướng dẫn ứng tuyển sẽ hiển thị tại đây.'}</p>
    </section>
  );
}

function DepartmentEditor({
  department,
  departmentIndex,
  updateDepartment,
  updatePosition,
  onRemove,
  errors,
}) {
  const departmentPath = `departments.${departmentIndex}`;
  return (
    <fieldset className="cf-department-editor">
      <legend>Ban {departmentIndex + 1}</legend>
      <div className="cf-field-grid">
        <Field
          id={`department-${departmentIndex}-id`}
          fieldPath={`${departmentPath}.id`}
          label="Mã ban"
          value={department.id}
          onChange={(value) => updateDepartment('id', value)}
          error={errors[`${departmentPath}.id`]}
        />
        <Field
          id={`department-${departmentIndex}-name`}
          fieldPath={`${departmentPath}.name`}
          label="Tên ban"
          value={department.name}
          onChange={(value) => updateDepartment('name', value)}
          error={errors[`${departmentPath}.name`]}
        />
      </div>
      <div className="app-section-heading">
        <div>
          <h3>Vị trí tuyển</h3>
          <p className="app-muted">
            Không đổi mã vị trí khi đã có người nộp đơn.
          </p>
        </div>
        <button
          className="app-button app-button--secondary"
          type="button"
          data-field-path={`${departmentPath}.positions`}
          aria-describedby={
            errors[`${departmentPath}.positions`]
              ? `${departmentPath}-positions-error`
              : undefined
          }
          onClick={() => updateDepartment('add-position')}
        >
          Thêm vị trí
        </button>
      </div>
      {errors[`${departmentPath}.positions`] ? (
        <p
          className="app-field__error"
          id={`${departmentPath}-positions-error`}
          role="alert"
        >
          {errors[`${departmentPath}.positions`]}
        </p>
      ) : null}
      {department.positions.length ? (
        department.positions.map((position, positionIndex) => {
          const positionPath = `${departmentPath}.positions.${positionIndex}`;
          return (
            <div className="cf-position-editor" key={position._key}>
              <div className="cf-field-grid">
                <Field
                  id={`department-${departmentIndex}-position-${positionIndex}-id`}
                  fieldPath={`${positionPath}.id`}
                  label="Mã vị trí"
                  value={position.id}
                  onChange={(value) =>
                    updatePosition(positionIndex, 'id', value)
                  }
                  error={errors[`${positionPath}.id`]}
                />
                <Field
                  id={`department-${departmentIndex}-position-${positionIndex}-title`}
                  fieldPath={`${positionPath}.title`}
                  label="Tên vị trí"
                  value={position.title}
                  onChange={(value) =>
                    updatePosition(positionIndex, 'title', value)
                  }
                  error={errors[`${positionPath}.title`]}
                />
                <Field
                  id={`department-${departmentIndex}-position-${positionIndex}-quota`}
                  fieldPath={`${positionPath}.quota`}
                  label="Chỉ tiêu"
                  type="number"
                  value={position.quota}
                  onChange={(value) =>
                    updatePosition(positionIndex, 'quota', value)
                  }
                  error={errors[`${positionPath}.quota`]}
                />
              </div>
              <div className="cf-field-grid">
                <Field
                  id={`department-${departmentIndex}-position-${positionIndex}-description`}
                  fieldPath={`${positionPath}.description`}
                  label="Mô tả công việc"
                  value={position.description}
                  onChange={(value) =>
                    updatePosition(positionIndex, 'description', value)
                  }
                  error={errors[`${positionPath}.description`]}
                  multiline
                />
                <Field
                  id={`department-${departmentIndex}-position-${positionIndex}-requirements`}
                  fieldPath={`${positionPath}.requirements`}
                  label="Yêu cầu"
                  value={position.requirements}
                  onChange={(value) =>
                    updatePosition(positionIndex, 'requirements', value)
                  }
                  error={errors[`${positionPath}.requirements`]}
                  multiline
                />
              </div>
              <button
                className="app-button app-button--danger cf-remove"
                type="button"
                onClick={() =>
                  updateDepartment('remove-position', positionIndex)
                }
              >
                Xóa vị trí
              </button>
            </div>
          );
        })
      ) : (
        <p className="app-muted">Chưa có vị trí trong ban này.</p>
      )}
      <button
        className="app-button app-button--danger cf-remove"
        type="button"
        onClick={onRemove}
      >
        Xóa ban
      </button>
    </fieldset>
  );
}

function CampaignFields({ form, setForm, errors, currentCampaignId }) {
  const updateField = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }));
  const updateDepartment = (index, field, value) => {
    setForm((current) => ({
      ...current,
      departments: current.departments.map((department, currentIndex) => {
        if (currentIndex !== index) return department;
        if (field === 'add-position')
          return {
            ...department,
            positions: [
              ...department.positions,
              {
                _key: newId('position-row'),
                id: newId('position'),
                title: '',
                quota: '',
                description: '',
                requirements: '',
              },
            ],
          };
        if (field === 'remove-position')
          return {
            ...department,
            positions: department.positions.filter(
              (_, positionIndex) => positionIndex !== value,
            ),
          };
        return { ...department, [field]: value };
      }),
    }));
  };
  const updatePosition = (departmentIndex, positionIndex, field, value) => {
    setForm((current) => ({
      ...current,
      departments: current.departments.map((department, index) =>
        index !== departmentIndex
          ? department
          : {
              ...department,
              positions: department.positions.map((position, nestedIndex) =>
                nestedIndex !== positionIndex
                  ? position
                  : { ...position, [field]: value },
              ),
            },
      ),
    }));
  };

  return (
    <>
      <section
        className="app-card app-stack"
        aria-labelledby="campaign-overview-heading"
      >
        <div className="app-section-heading">
          <div>
            <h2 id="campaign-overview-heading">Thông tin chiến dịch</h2>
          </div>
          <p className="app-muted">
            Trường có dấu * cần điền trước khi công bố.
          </p>
        </div>
        {!currentCampaignId ? (
          <Field
            id="campaign-id"
            fieldPath="id"
            label="Mã chiến dịch"
            value={form.id}
            onChange={(value) => updateField('id', value)}
            error={errors.id}
            hint="Mã do bạn chọn, dùng để nhận diện chiến dịch trong đường dẫn."
          />
        ) : (
          <p>
            <span className="app-muted">Mã chiến dịch:</span>{' '}
            <strong>{currentCampaignId}</strong>
          </p>
        )}
        <Field
          id="campaign-name"
          fieldPath="name"
          label="Tên chiến dịch"
          value={form.name}
          onChange={(value) => updateField('name', value)}
          error={errors.name}
          required
        />
        <Field
          id="campaign-host-club"
          fieldPath="hostClub"
          label="Câu lạc bộ tổ chức"
          value={form.hostClub}
          onChange={(value) => updateField('hostClub', value)}
          error={errors.hostClub}
          required
        />
        <Field
          id="campaign-description"
          fieldPath="description"
          label="Giới thiệu chiến dịch"
          value={form.description}
          onChange={(value) => updateField('description', value)}
          error={errors.description}
          multiline
          required
        />
      </section>

      <section
        className="app-card app-stack"
        aria-labelledby="campaign-dates-heading"
      >
        <div className="app-section-heading">
          <div>
            <h2 id="campaign-dates-heading">Thời gian &amp; hướng dẫn</h2>
          </div>
        </div>
        <div className="cf-field-grid cf-field-grid--dates">
          <Field
            id="campaign-opens-on"
            fieldPath="opensOn"
            label="Mở đơn"
            type="date"
            value={form.opensOn}
            onChange={(value) => updateField('opensOn', value)}
            error={errors.opensOn}
            required
          />
          <Field
            id="campaign-closes-on"
            fieldPath="closesOn"
            label="Đóng đơn"
            type="date"
            value={form.closesOn}
            onChange={(value) => updateField('closesOn', value)}
            error={errors.closesOn}
            required
          />
          <Field
            id="campaign-interview-date"
            fieldPath="interviewDate"
            label="Ngày phỏng vấn"
            type="date"
            value={form.interviewDate}
            onChange={(value) => updateField('interviewDate', value)}
            error={errors.interviewDate}
            required
          />
        </div>
        <Field
          id="campaign-instructions"
          fieldPath="instructions"
          label="Hướng dẫn ứng tuyển"
          value={form.instructions}
          onChange={(value) => updateField('instructions', value)}
          error={errors.instructions}
          multiline
          required
        />
      </section>

      <section
        className="app-card app-stack"
        aria-labelledby="departments-heading"
      >
        <div className="app-section-heading">
          <div>
            <h2 id="departments-heading">Ban &amp; vị trí tuyển</h2>
          </div>
          <button
            className="app-button app-button--secondary"
            type="button"
            data-field-path="departments"
            aria-describedby={
              errors.departments ? 'departments-error' : undefined
            }
            onClick={() =>
              setForm((current) => ({
                ...current,
                departments: [
                  ...current.departments,
                  {
                    _key: newId('department-row'),
                    id: newId('department'),
                    name: '',
                    positions: [],
                  },
                ],
              }))
            }
          >
            Thêm ban
          </button>
        </div>
        {errors.departments ? (
          <p className="app-field__error" id="departments-error" role="alert">
            {errors.departments}
          </p>
        ) : null}
        {form.departments.length ? (
          <div className="cf-department-editors">
            {form.departments.map((department, index) => (
              <DepartmentEditor
                key={department._key}
                department={department}
                departmentIndex={index}
                errors={errors}
                onRemove={() =>
                  setForm((current) => ({
                    ...current,
                    departments: current.departments.filter(
                      (_, itemIndex) => itemIndex !== index,
                    ),
                  }))
                }
                updateDepartment={(field, value) =>
                  updateDepartment(index, field, value)
                }
                updatePosition={(positionIndex, field, value) =>
                  updatePosition(index, positionIndex, field, value)
                }
              />
            ))}
          </div>
        ) : (
          <p className="cf-empty">
            Chưa có ban. Thêm ban để bắt đầu khai báo vị trí tuyển.
          </p>
        )}
      </section>
    </>
  );
}

export function CampaignEditorPage({
  api,
  campaignId,
  onNavigate,
  getCampaignPath,
  getInterviewSetupPath,
}) {
  const [form, setForm] = useState(emptyCampaignForm);
  const [baselineForm, setBaselineForm] = useState(() =>
    campaignFormSnapshot(emptyCampaignForm()),
  );
  const [setup, setSetup] = useState(null);
  const [savedId, setSavedId] = useState('');
  const [status, setStatus] = useState('Draft');
  const [scheduleConfirmed, setScheduleConfirmed] = useState(false);
  const [loadStatus, setLoadStatus] = useState(
    campaignId ? 'loading' : 'ready',
  );
  const [loadError, setLoadError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const messageRef = useRef(null);
  const currentId = campaignId || savedId;
  const isDirty =
    JSON.stringify(campaignFormSnapshot(form)) !== JSON.stringify(baselineForm);
  // Read through a ref so a navigation issued right after a successful save is not blocked by the
  // previous render's dirty state.
  const dirtyRef = useRef(isDirty);
  dirtyRef.current = isDirty;
  const blocker = useBlocker(() => dirtyRef.current);
  useBeforeUnloadWarning(isDirty);
  const interviewSetupPath = currentId
    ? getInterviewSetupPath?.(currentId, form.interviewDate)
    : null;

  useEffect(() => {
    if (!campaignId) {
      const blankForm = emptyCampaignForm();
      setForm(blankForm);
      setBaselineForm(campaignFormSnapshot(blankForm));
      setSetup(null);
      setScheduleConfirmed(false);
      setLoadStatus('ready');
      setLoadError(null);
      return undefined;
    }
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
      requestApi(
        api,
        `/api/executive/campaigns/${encodeURIComponent(campaignId)}/schedule`,
      ),
    ])
      .then(([campaignResponse, setupResponse, scheduleResponse]) => {
        if (!active) return;
        const loadedForm = campaignToForm(
          campaignResponse.campaign,
          setupResponse.interviewSetup,
        );
        setForm(loadedForm);
        setBaselineForm(campaignFormSnapshot(loadedForm));
        setSetup(setupResponse.interviewSetup);
        setStatus(campaignResponse.campaign.status);
        setScheduleConfirmed(scheduleResponse.schedule?.status === 'Confirmed');
        setLoadStatus('ready');
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(readApiError(error));
        setLoadStatus('error');
      });
    return () => {
      active = false;
    };
  }, [api, campaignId, attempt]);

  async function saveCampaign(publishAfterSave) {
    if (scheduleConfirmed) {
      setMessage({
        kind: 'error',
        text: 'Lịch phỏng vấn đã xác nhận. Thông tin chiến dịch hiện chỉ xem được.',
      });
      return;
    }
    const validationErrors = validateCampaign(form, {
      needsId: !currentId,
      publish: publishAfterSave,
    });
    if (!form.interviewDate && currentId && setup?.interviewDate) {
      validationErrors.interviewDate =
        'Ngày phỏng vấn đã thiết lập không thể để trống. Chọn ngày khác nếu muốn thay đổi.';
    }
    setErrors(validationErrors);
    setMessage(null);
    if (Object.keys(validationErrors).length) {
      setMessage({
        kind: 'error',
        text: 'Hãy sửa các trường được đánh dấu rồi lưu lại.',
      });
      focusFirstError(validationErrors, messageRef);
      return;
    }

    setBusy(true);
    try {
      const payload = campaignPayload(form, !currentId);
      const campaignResponse = await requestApi(
        api,
        currentId
          ? `/api/executive/campaigns/${encodeURIComponent(currentId)}`
          : '/api/executive/campaigns',
        { method: currentId ? 'PATCH' : 'POST', body: payload },
      );
      const savedCampaignId = campaignResponse.campaign.id;
      if (!currentId) setSavedId(savedCampaignId);
      setStatus(campaignResponse.campaign.status);
      const savedInterviewDate = setup?.interviewDate ?? '';
      setBaselineForm(campaignFormSnapshot(form, savedInterviewDate));

      const needsInterviewSetupSave = Boolean(
        form.interviewDate &&
        (!setup?.interviewDate || setup.interviewDate !== form.interviewDate),
      );
      if (needsInterviewSetupSave) {
        const interviewSetupPayload = setupPayloadFrom(
          setup,
          form.interviewDate,
        );
        if (!interviewSetupPayload) {
          setMessage({
            kind: 'warning',
            text: publishAfterSave
              ? 'Nội dung đã lưu. Hãy thiết lập khung giờ và thời lượng phỏng vấn để lưu ngày và tiếp tục công bố.'
              : 'Nội dung đã lưu. Hãy thiết lập khung giờ và thời lượng phỏng vấn để lưu ngày phỏng vấn.',
          });
          return;
        }
        try {
          const setupResponse = await requestApi(
            api,
            `/api/executive/campaigns/${encodeURIComponent(savedCampaignId)}/interview-setup`,
            { method: 'PUT', body: interviewSetupPayload },
          );
          setSetup(setupResponse.interviewSetup);
          setBaselineForm(campaignFormSnapshot(form));
        } catch (error) {
          const detail = readApiError(error);
          setErrors(detail.fieldErrors);
          if (detail.code === 'CAMPAIGN_LOCKED') setScheduleConfirmed(true);
          setMessage({
            kind: 'error',
            text: `Đã lưu nội dung chiến dịch, nhưng chưa lưu được ngày phỏng vấn: ${detail.message}`,
          });
          focusFirstError(detail.fieldErrors, messageRef);
          return;
        }
      } else {
        setBaselineForm(campaignFormSnapshot(form));
      }

      if (publishAfterSave) {
        const result = await requestApi(
          api,
          `/api/executive/campaigns/${encodeURIComponent(savedCampaignId)}/publish`,
          { method: 'POST' },
        );
        setStatus(result.campaign.status);
        setMessage({ kind: 'success', text: 'Chiến dịch đã được công bố.' });
      } else {
        setMessage({
          kind: 'success',
          text:
            status === 'Published' ? 'Đã lưu thay đổi.' : 'Đã lưu bản nháp.',
        });
      }
      const savedCampaignPath = getCampaignPath?.(savedCampaignId);
      if (onNavigate && !campaignId && savedCampaignPath) {
        dirtyRef.current = false;
        onNavigate(savedCampaignPath);
      }
    } catch (error) {
      const detail = readApiError(error);
      setErrors(detail.fieldErrors);
      if (detail.code === 'CAMPAIGN_LOCKED') setScheduleConfirmed(true);
      const ids = detail.applicationIds.length
        ? ` Ảnh hưởng đến đơn: ${detail.applicationIds.join(', ')}.`
        : '';
      setMessage({ kind: 'error', text: `${detail.message}${ids}` });
      focusFirstError(detail.fieldErrors, messageRef);
    } finally {
      setBusy(false);
    }
  }

  const published = status === 'Published';
  const positions = form.departments.flatMap(
    (department) => department.positions,
  );
  if (loadStatus === 'loading') {
    return (
      <main className="app-page app-stack app-stack--page" id="main-content">
        <StatePanel
          title="Đang tải chiến dịch"
          message="Đang lấy nội dung và cấu hình phỏng vấn."
          headingLevel="h1"
        />
      </main>
    );
  }
  if (loadStatus === 'error') {
    return (
      <main className="app-page app-stack app-stack--page" id="main-content">
        <StatePanel
          title="Không tải được chiến dịch"
          message={loadError.message}
          action={
            <RetryButton onClick={() => setAttempt((value) => value + 1)} />
          }
          headingLevel="h1"
        />
      </main>
    );
  }

  return (
    <main className="app-page app-stack app-stack--page" id="main-content">
      <PageHeader
        title={
          currentId ? 'Chỉnh sửa chiến dịch' : 'Tạo chiến dịch tuyển thành viên'
        }
        aside={
          <span
            className={`app-badge app-badge--${published ? 'published' : 'draft'}`}
          >
            {published ? 'Đã công bố' : currentId ? 'Bản nháp' : 'Chưa lưu'}
          </span>
        }
      >
        <p>
          Soạn nội dung, thêm ban và vị trí, xem trước rồi lưu bản nháp hoặc
          công bố.
        </p>
      </PageHeader>

      <form
        className="app-form"
        onSubmit={(event) => {
          event.preventDefault();
          saveCampaign(false);
        }}
      >
        <div className="cf-editor-layout">
          <div className="cf-editor-column">
            {scheduleConfirmed ? (
              <p className="app-notice" role="status">
                Lịch phỏng vấn đã xác nhận. Nội dung và thiết lập chiến dịch
                hiện chỉ xem được.
              </p>
            ) : null}
            <fieldset
              className="cf-editor-lock"
              disabled={busy || scheduleConfirmed}
            >
              <CampaignFields
                form={form}
                setForm={setForm}
                errors={errors}
                currentCampaignId={currentId}
              />
            </fieldset>
            <div className="app-savebar">
              {message ? (
                <p
                  ref={messageRef}
                  tabIndex={-1}
                  className={`app-notice app-notice--${message.kind}`}
                  role={message.kind === 'error' ? 'alert' : 'status'}
                >
                  {message.text}
                </p>
              ) : null}
              <div className="app-savebar__row">
                <p className={isDirty ? undefined : 'app-savebar__idle'}>
                  {isDirty ? 'Có thay đổi chưa lưu.' : 'Không có thay đổi mới.'}
                </p>
                {savedId && !campaignId && getCampaignPath?.(savedId) ? (
                  <Link to={getCampaignPath(savedId)}>
                    Mở chiến dịch vừa lưu
                  </Link>
                ) : null}
                <button
                  className={`app-button${published ? '' : ' app-button--secondary'}`}
                  type="submit"
                  disabled={busy || scheduleConfirmed}
                >
                  {busy
                    ? 'Đang lưu…'
                    : published
                      ? 'Lưu thay đổi'
                      : 'Lưu bản nháp'}
                </button>
                {published ? null : (
                  <button
                    className="app-button"
                    type="button"
                    disabled={busy || scheduleConfirmed}
                    onClick={() => saveCampaign(true)}
                  >
                    {busy ? 'Đang xử lý…' : 'Công bố chiến dịch'}
                  </button>
                )}
              </div>
            </div>
          </div>
          <aside
            className="cf-side-column"
            aria-label="Tổng quan và bản xem trước"
          >
            {published ? null : <PublishChecklist form={form} setup={setup} />}
            <section
              className="app-card app-stack"
              aria-labelledby="campaign-summary-heading"
            >
              <h2 id="campaign-summary-heading">Tóm tắt</h2>
              <dl className="cf-dates">
                <div>
                  <dt>Số vị trí</dt>
                  <dd>{positions.length}</dd>
                </div>
                <div>
                  <dt>Tổng chỉ tiêu</dt>
                  <dd>
                    {positions.reduce(
                      (total, position) =>
                        total +
                        (Number.isInteger(Number(position.quota))
                          ? Number(position.quota)
                          : 0),
                      0,
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Đóng đơn</dt>
                  <dd>{formatDate(form.closesOn)}</dd>
                </div>
              </dl>
              <button
                className="app-button app-button--secondary"
                type="button"
                aria-expanded={previewOpen}
                onClick={() => setPreviewOpen((value) => !value)}
              >
                {previewOpen ? 'Ẩn bản xem trước' : 'Xem trước chiến dịch'}
              </button>
              {interviewSetupPath ? (
                <Link
                  className="app-button app-button--secondary"
                  to={interviewSetupPath}
                >
                  Thiết lập phỏng vấn
                </Link>
              ) : null}
            </section>
            {previewOpen ? <PreviewCampaign form={form} /> : null}
          </aside>
        </div>
        <UnsavedChangesPrompt blocker={blocker} />
      </form>
    </main>
  );
}

function AvailabilityEditor({
  interviewer,
  interviewerIndex,
  onChange,
  errors,
}) {
  return (
    <section className="cf-interviewer">
      <div className="cf-interviewer__heading">
        <h3>{interviewer.name}</h3>
        <p className="app-muted">
          {interviewer.positionIds.length
            ? `${interviewer.positionIds.length} vị trí được phân công`
            : 'Chưa phân công vị trí'}
        </p>
      </div>
      <fieldset className="cf-interviewer__positions">
        <legend>Vị trí đủ chuyên môn</legend>
        <div className="cf-checkbox-list">
          {interviewer._positions.map((position, positionIndex) => {
            const selectedPositionIndex = interviewer.positionIds.indexOf(
              position.id,
            );
            const checked = selectedPositionIndex >= 0;
            const positionPath = checked
              ? `interviewers.${interviewerIndex}.positionIds.${selectedPositionIndex}`
              : `interviewers.${interviewerIndex}.positionChoices.${positionIndex}`;
            const positionsErrorId = `interviewer-${interviewerIndex}-positions-error`;
            const positionError = errors[positionPath];
            const positionErrorId = `interviewer-${interviewerIndex}-position-${selectedPositionIndex}-error`;
            return (
              <label className="app-choice" key={position.id}>
                <input
                  type="checkbox"
                  data-field-path={positionPath}
                  checked={checked}
                  onChange={(event) => {
                    const nextIds = event.target.checked
                      ? [...interviewer.positionIds, position.id]
                      : interviewer.positionIds.filter(
                          (id) => id !== position.id,
                        );
                    onChange({ ...interviewer, positionIds: nextIds });
                  }}
                  aria-invalid={
                    positionError ||
                    errors[`interviewers.${interviewerIndex}.positionIds`] ||
                    errors.interviewers
                      ? 'true'
                      : undefined
                  }
                  aria-describedby={
                    [
                      positionError ? positionErrorId : null,
                      errors[`interviewers.${interviewerIndex}.positionIds`]
                        ? positionsErrorId
                        : null,
                      errors.interviewers ? 'interviewers-error' : null,
                    ]
                      .filter(Boolean)
                      .join(' ') || undefined
                  }
                />
                <span>
                  {position.title}
                  {positionError ? (
                    <span className="app-field__error" id={positionErrorId}>
                      {' '}
                      — {positionError}
                    </span>
                  ) : null}
                </span>
              </label>
            );
          })}
        </div>
        {errors[`interviewers.${interviewerIndex}.positionIds`] ? (
          <p
            className="app-field__error"
            id={`interviewer-${interviewerIndex}-positions-error`}
            role="alert"
          >
            {errors[`interviewers.${interviewerIndex}.positionIds`]}
          </p>
        ) : null}
        {interviewer._positions.length === 0 ? (
          <p className="cf-empty">Chiến dịch chưa có vị trí để phân công.</p>
        ) : null}
      </fieldset>
      <div className="cf-interviewer__times">
        <div className="app-section-heading">
          <h4>Thời gian sẵn sàng</h4>
          <button
            className="app-button app-button--secondary"
            type="button"
            data-field-path={`interviewers.${interviewerIndex}.availability`}
            aria-describedby={
              errors[`interviewers.${interviewerIndex}.availability`]
                ? `interviewer-${interviewerIndex}-availability-error`
                : undefined
            }
            onClick={() =>
              onChange({
                ...interviewer,
                availability: [
                  ...interviewer.availability,
                  { start: '', end: '' },
                ],
              })
            }
          >
            Thêm khoảng giờ
          </button>
        </div>
        {interviewer.availability.length ? (
          interviewer.availability.map((range, rangeIndex) => {
            const startPath = `interviewers.${interviewerIndex}.availability.${rangeIndex}.start`;
            const endPath = `interviewers.${interviewerIndex}.availability.${rangeIndex}.end`;
            const rangePath = `interviewers.${interviewerIndex}.availability.${rangeIndex}`;
            return (
              <div
                className="cf-range-row"
                key={`${interviewer.id}-${rangeIndex}`}
              >
                <div className="cf-field-grid cf-field-grid--times">
                  <Field
                    id={`interviewer-${interviewerIndex}-range-${rangeIndex}-start`}
                    fieldPath={startPath}
                    label="Bắt đầu"
                    type="time"
                    value={range.start}
                    onChange={(value) =>
                      onChange({
                        ...interviewer,
                        availability: interviewer.availability.map(
                          (item, index) =>
                            index === rangeIndex
                              ? { ...item, start: value }
                              : item,
                        ),
                      })
                    }
                    error={errors[startPath] ?? errors[rangePath]}
                  />
                  <Field
                    id={`interviewer-${interviewerIndex}-range-${rangeIndex}-end`}
                    fieldPath={endPath}
                    label="Kết thúc"
                    type="time"
                    value={range.end}
                    onChange={(value) =>
                      onChange({
                        ...interviewer,
                        availability: interviewer.availability.map(
                          (item, index) =>
                            index === rangeIndex
                              ? { ...item, end: value }
                              : item,
                        ),
                      })
                    }
                    error={errors[endPath]}
                  />
                  {errors[rangePath] ? (
                    <p className="app-field__error" role="alert">
                      {errors[rangePath]}
                    </p>
                  ) : null}
                </div>
                <button
                  className="app-button app-button--danger"
                  type="button"
                  onClick={() =>
                    onChange({
                      ...interviewer,
                      availability: interviewer.availability.filter(
                        (_, index) => index !== rangeIndex,
                      ),
                    })
                  }
                >
                  Xóa khoảng giờ
                </button>
              </div>
            );
          })
        ) : (
          <p className="cf-empty">Chưa khai báo thời gian sẵn sàng.</p>
        )}
        {errors[`interviewers.${interviewerIndex}.availability`] ? (
          <p
            className="app-field__error"
            id={`interviewer-${interviewerIndex}-availability-error`}
            role="alert"
          >
            {errors[`interviewers.${interviewerIndex}.availability`]}
          </p>
        ) : null}
      </div>
    </section>
  );
}

export function InterviewSetupPage({
  api,
  campaignId,
  initialInterviewDate = '',
}) {
  const [setup, setSetup] = useState(null);
  const [baselineSetup, setBaselineSetup] = useState(null);
  const [status, setStatus] = useState('loading');
  const [scheduleConfirmed, setScheduleConfirmed] = useState(false);
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const messageRef = useRef(null);
  const isDirty = Boolean(
    setup &&
    baselineSetup &&
    JSON.stringify(interviewSetupSnapshot(setup)) !==
      JSON.stringify(baselineSetup),
  );
  const blocker = useBlocker(isDirty);
  useBeforeUnloadWarning(isDirty);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setError(null);
    Promise.all([
      requestApi(
        api,
        `/api/executive/campaigns/${encodeURIComponent(campaignId)}/interview-setup`,
      ),
      requestApi(
        api,
        `/api/executive/campaigns/${encodeURIComponent(campaignId)}/schedule`,
      ),
    ])
      .then(([response, scheduleResponse]) => {
        if (!active) return;
        const interviewSetup = response.interviewSetup;
        const displaySetup = {
          ...interviewSetup,
          interviewDate:
            initialInterviewDate || interviewSetup.interviewDate || '',
        };
        setSetup(displaySetup);
        setBaselineSetup(interviewSetupSnapshot(interviewSetup));
        setScheduleConfirmed(scheduleResponse.schedule?.status === 'Confirmed');
        setStatus('success');
      })
      .catch((requestError) => {
        if (!active) return;
        setError(readApiError(requestError));
        setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [api, campaignId, initialInterviewDate, attempt]);

  function updateSetup(field, value) {
    setErrors({});
    setMessage(null);
    setSetup((current) => ({ ...current, [field]: value }));
  }

  function updateInterviewer(index, interviewer) {
    setErrors({});
    setMessage(null);
    setSetup((current) => ({
      ...current,
      interviewers: current.interviewers.map((item, itemIndex) =>
        itemIndex === index ? interviewer : item,
      ),
    }));
  }

  async function saveSetup() {
    if (scheduleConfirmed) {
      setMessage({
        kind: 'error',
        text: 'Lịch phỏng vấn đã xác nhận. Thiết lập hiện chỉ xem được.',
      });
      return;
    }
    setErrors({});
    setMessage(null);
    const localErrors = {};
    if (!setup.interviewDate)
      localErrors.interviewDate = 'Chọn ngày phỏng vấn.';
    if (!setup.interviewWindow?.start)
      localErrors['interviewWindow.start'] = 'Chọn giờ bắt đầu.';
    if (!setup.interviewWindow?.end)
      localErrors['interviewWindow.end'] = 'Chọn giờ kết thúc.';
    if (
      setup.interviewWindow?.start &&
      setup.interviewWindow?.end &&
      setup.interviewWindow.start >= setup.interviewWindow.end
    ) {
      localErrors['interviewWindow.end'] = 'Giờ kết thúc phải sau giờ bắt đầu.';
    }
    if (![15, 20, 30].includes(Number(setup.durationMinutes)))
      localErrors.durationMinutes = 'Chọn 15, 20 hoặc 30 phút.';
    setErrors(localErrors);
    if (Object.keys(localErrors).length) {
      setMessage({
        kind: 'error',
        text: 'Hãy sửa các trường được đánh dấu rồi lưu lại.',
      });
      focusFirstError(localErrors, messageRef);
      return;
    }

    setBusy(true);
    try {
      const payload = {
        interviewDate: setup.interviewDate,
        interviewWindow: { ...setup.interviewWindow },
        durationMinutes: Number(setup.durationMinutes),
        roomIds: [...setup.roomIds],
        interviewers: setup.interviewers.map((interviewer) => ({
          id: interviewer.id,
          positionIds: [...interviewer.positionIds],
          availability: interviewer.availability.map((range) => ({ ...range })),
        })),
      };
      const response = await requestApi(
        api,
        `/api/executive/campaigns/${encodeURIComponent(campaignId)}/interview-setup`,
        { method: 'PUT', body: payload },
      );
      setSetup(response.interviewSetup);
      setBaselineSetup(interviewSetupSnapshot(response.interviewSetup));
      setMessage({ kind: 'success', text: 'Đã lưu thiết lập phỏng vấn.' });
    } catch (requestError) {
      const detail = readApiError(requestError);
      setErrors(detail.fieldErrors);
      if (detail.code === 'CAMPAIGN_LOCKED') setScheduleConfirmed(true);
      const ids = detail.applicationIds.length
        ? ` Các đơn liên quan: ${detail.applicationIds.join(', ')}.`
        : '';
      setMessage({ kind: 'error', text: `${detail.message}${ids}` });
      focusFirstError(detail.fieldErrors, messageRef);
    } finally {
      setBusy(false);
    }
  }

  if (status === 'loading')
    return (
      <main className="app-page app-stack app-stack--page" id="main-content">
        <StatePanel
          title="Đang tải thiết lập"
          message="Đang lấy danh sách người phỏng vấn, vị trí và phòng."
          headingLevel="h1"
        />
      </main>
    );
  if (status === 'error')
    return (
      <main className="app-page app-stack app-stack--page" id="main-content">
        <StatePanel
          title="Không tải được thiết lập"
          message={error.message}
          action={
            <RetryButton onClick={() => setAttempt((value) => value + 1)} />
          }
          headingLevel="h1"
        />
      </main>
    );

  const positions = setup.positions ?? [];
  const rooms = setup.rooms ?? [];
  const interviewers = setup.interviewers ?? [];

  return (
    <main className="app-page app-stack app-stack--page" id="main-content">
      <PageHeader title="Thiết lập phỏng vấn">
        <p>
          Chọn ngày, thời lượng và phòng, rồi phân công vị trí và giờ rảnh cho
          từng người phỏng vấn.
        </p>
      </PageHeader>

      <form
        className="app-form"
        onSubmit={(event) => {
          event.preventDefault();
          saveSetup();
        }}
      >
        {scheduleConfirmed ? (
          <p className="app-notice" role="status">
            Lịch phỏng vấn đã xác nhận. Thiết lập hiện chỉ xem được.
          </p>
        ) : null}
        <fieldset
          className="cf-editor-lock"
          disabled={busy || scheduleConfirmed}
        >
          <div className="cf-setup-layout">
            <section
              className="app-card app-stack"
              aria-labelledby="interview-window-heading"
            >
              <div className="app-section-heading">
                <div>
                  <h2 id="interview-window-heading">Ngày và khung giờ</h2>
                </div>
              </div>
              <div className="cf-field-grid">
                <Field
                  id="setup-interview-date"
                  fieldPath="interviewDate"
                  label="Ngày phỏng vấn"
                  type="date"
                  value={setup.interviewDate ?? ''}
                  onChange={(value) => updateSetup('interviewDate', value)}
                  error={errors.interviewDate}
                />
                <div className="app-field">
                  <label htmlFor="setup-duration">Thời lượng mỗi lượt</label>
                  <select
                    id="setup-duration"
                    data-field-path="durationMinutes"
                    value={setup.durationMinutes}
                    onChange={(event) =>
                      updateSetup('durationMinutes', Number(event.target.value))
                    }
                    aria-describedby={
                      errors.durationMinutes
                        ? 'setup-duration-error'
                        : undefined
                    }
                    aria-invalid={errors.durationMinutes ? 'true' : undefined}
                  >
                    <option value={15}>15 phút</option>
                    <option value={20}>20 phút</option>
                    <option value={30}>30 phút</option>
                  </select>
                  <FieldError
                    id="setup-duration"
                    message={errors.durationMinutes}
                  />
                </div>
                <Field
                  id="setup-window-start"
                  fieldPath="interviewWindow.start"
                  label="Bắt đầu khung giờ"
                  type="time"
                  value={setup.interviewWindow?.start ?? ''}
                  onChange={(value) =>
                    updateSetup('interviewWindow', {
                      ...setup.interviewWindow,
                      start: value,
                    })
                  }
                  error={errors['interviewWindow.start']}
                />
                <Field
                  id="setup-window-end"
                  fieldPath="interviewWindow.end"
                  label="Kết thúc khung giờ"
                  type="time"
                  value={setup.interviewWindow?.end ?? ''}
                  onChange={(value) =>
                    updateSetup('interviewWindow', {
                      ...setup.interviewWindow,
                      end: value,
                    })
                  }
                  error={errors['interviewWindow.end']}
                />
              </div>
            </section>

            <section
              className="app-card app-stack"
              aria-labelledby="rooms-heading"
            >
              <div className="app-section-heading">
                <div>
                  <h2 id="rooms-heading">Phòng phỏng vấn</h2>
                </div>
              </div>
              {rooms.length ? (
                <div className="cf-room-list">
                  {rooms.map((room, roomIndex) => {
                    const selectedRoomIndex = setup.roomIds.indexOf(room.id);
                    const checked = selectedRoomIndex >= 0;
                    const roomError =
                      selectedRoomIndex >= 0
                        ? errors[`roomIds.${selectedRoomIndex}`]
                        : undefined;
                    const roomErrorId = `room-${roomIndex}-error`;
                    const roomFieldPath =
                      selectedRoomIndex >= 0
                        ? `roomIds.${selectedRoomIndex}`
                        : `roomIds.choices.${roomIndex}`;
                    return (
                      <label className="app-choice" key={room.id}>
                        <input
                          type="checkbox"
                          data-field-path={roomFieldPath}
                          checked={checked}
                          aria-invalid={
                            roomError || errors.roomIds ? 'true' : undefined
                          }
                          aria-describedby={
                            [
                              roomError ? roomErrorId : null,
                              errors.roomIds ? 'setup-room-ids-error' : null,
                            ]
                              .filter(Boolean)
                              .join(' ') || undefined
                          }
                          onChange={(event) =>
                            updateSetup(
                              'roomIds',
                              event.target.checked
                                ? [...setup.roomIds, room.id]
                                : setup.roomIds.filter((id) => id !== room.id),
                            )
                          }
                        />
                        <span className="cf-room">
                          <strong>{room.name}</strong>
                          <span>
                            {room.availability?.length
                              ? room.availability
                                  .map((range) => `${range.start}–${range.end}`)
                                  .join(', ')
                              : 'Chưa khai báo thời gian sẵn sàng'}
                          </span>
                          {roomError ? (
                            <span className="app-field__error" id={roomErrorId}>
                              {roomError}
                            </span>
                          ) : null}
                        </span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="cf-empty">
                  Danh mục phòng hiện trống. Có thể lưu bản nháp với lựa chọn
                  phòng rỗng.
                </p>
              )}
              {errors.roomIds ? (
                <p
                  className="app-field__error"
                  id="setup-room-ids-error"
                  role="alert"
                >
                  {errors.roomIds}
                </p>
              ) : null}
            </section>

            <section
              className="app-card app-stack"
              aria-labelledby="interviewers-heading"
            >
              <div className="app-section-heading">
                <div>
                  <h2
                    id="interviewers-heading"
                    aria-describedby={
                      errors.interviewers ? 'interviewers-error' : undefined
                    }
                  >
                    Người phỏng vấn và chuyên môn
                  </h2>
                </div>
              </div>
              {positions.length === 0 ? (
                <p className="cf-empty">
                  Chiến dịch chưa có vị trí. Thêm vị trí trong phần nội dung
                  chiến dịch trước khi phân công.
                </p>
              ) : null}
              {interviewers.length ? (
                <div className="cf-interviewer-list">
                  {interviewers.map((interviewer, index) => (
                    <AvailabilityEditor
                      key={interviewer.id}
                      interviewer={{ ...interviewer, _positions: positions }}
                      interviewerIndex={index}
                      errors={errors}
                      onChange={(value) => updateInterviewer(index, value)}
                    />
                  ))}
                </div>
              ) : (
                <p className="cf-empty">
                  Danh mục người phỏng vấn hiện trống. Không thể thêm người mới
                  từ thiết lập chiến dịch.
                </p>
              )}
              {errors.interviewers ? (
                <p
                  className="app-field__error"
                  id="interviewers-error"
                  role="alert"
                >
                  {errors.interviewers}
                </p>
              ) : null}
            </section>
          </div>
        </fieldset>

        <div className="app-savebar">
          {message ? (
            <p
              ref={messageRef}
              tabIndex={-1}
              className={`app-notice app-notice--${message.kind}`}
              role={message.kind === 'error' ? 'alert' : 'status'}
            >
              {message.text}
            </p>
          ) : null}
          <div className="app-savebar__row">
            <p className={isDirty ? undefined : 'app-savebar__idle'}>
              {isDirty ? 'Có thay đổi chưa lưu.' : 'Không có thay đổi mới.'}
            </p>
            <Link
              className="app-button app-button--secondary app-savebar__extra"
              to={campaignUiRoutes.schedule(campaignId)}
            >
              Mở lịch phỏng vấn
            </Link>
            <button
              className="app-button"
              type="submit"
              disabled={busy || scheduleConfirmed || !isDirty}
            >
              {busy ? 'Đang lưu…' : 'Lưu thiết lập'}
            </button>
          </div>
        </div>
        <UnsavedChangesPrompt blocker={blocker} />
      </form>
    </main>
  );
}
