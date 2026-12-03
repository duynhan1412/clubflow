import { useEffect, useRef, useState } from 'react';
import { Link, useBlocker } from 'react-router-dom';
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
    <p className="cf-field-error" id={`${id}-error`}>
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
    <div className="cf-field">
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
        <p className="cf-field-hint" id={hintId}>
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
    <section className="cf-state-panel" aria-live="polite">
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
        <div className="cf-action-row">
          <button
            ref={stayButtonRef}
            className="cf-button cf-button-secondary"
            type="button"
            onClick={() => blocker.reset()}
          >
            Ở lại trang
          </button>
          <button
            className="cf-button cf-button-danger"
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
      className="cf-button cf-button-secondary"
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
}) {
  const applyPath =
    applyPathForCampaign?.(campaign.id) ??
    `/campaigns/${encodeURIComponent(campaign.id)}/apply`;
  const applyHref = isSignedIn
    ? applyPath
    : `${signInPath}?returnTo=${encodeURIComponent(applyPath)}`;
  return (
    <article className="cf-panel cf-public-campaign">
      <header className="cf-campaign-heading">
        <div>
          <p className="cf-eyebrow">{campaign.hostClub}</p>
          <h2>{campaign.name}</h2>
        </div>
        <span className="cf-status-pill">Đã công bố</span>
      </header>
      <dl className="cf-campaign-dates">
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
      <section
        className="cf-copy-block"
        aria-labelledby={`campaign-description-${campaign.id}`}
      >
        <h3 id={`campaign-description-${campaign.id}`}>
          Giới thiệu chiến dịch
        </h3>
        <p>{campaign.description}</p>
      </section>
      <section
        className="cf-copy-block"
        aria-labelledby={`campaign-instructions-${campaign.id}`}
      >
        <h3 id={`campaign-instructions-${campaign.id}`}>Hướng dẫn ứng tuyển</h3>
        <p>{campaign.instructions}</p>
      </section>
      <section
        className="cf-copy-block"
        aria-labelledby={`campaign-positions-${campaign.id}`}
      >
        <div className="cf-section-heading">
          <div>
            <p className="cf-section-index">01</p>
            <h3 id={`campaign-positions-${campaign.id}`}>
              Ban &amp; vị trí tuyển
            </h3>
          </div>
          <p>{campaign.departments?.length ?? 0} ban</p>
        </div>
        {campaign.departments?.length ? (
          <div className="cf-position-list">
            {campaign.departments.map((department) => (
              <section className="cf-department" key={department.id}>
                <h4>{department.name}</h4>
                {department.positions?.length ? (
                  department.positions.map((position) => (
                    <article className="cf-position-card" key={position.id}>
                      <div className="cf-position-heading">
                        <h5>{position.title}</h5>
                        <span className="cf-quota">
                          {position.quota == null
                            ? 'Chưa đặt chỉ tiêu'
                            : `${position.quota} chỉ tiêu`}
                        </span>
                      </div>
                      <dl>
                        <div>
                          <dt>Mô tả công việc</dt>
                          <dd>{position.description}</dd>
                        </div>
                        <div>
                          <dt>Yêu cầu</dt>
                          <dd>{position.requirements}</dd>
                        </div>
                      </dl>
                    </article>
                  ))
                ) : (
                  <p className="cf-muted">Ban này chưa có vị trí tuyển.</p>
                )}
              </section>
            ))}
          </div>
        ) : (
          <p className="cf-muted">Chiến dịch chưa có ban hoặc vị trí tuyển.</p>
        )}
      </section>
      <footer className="cf-campaign-footer">
        <p>
          Thời gian địa phương:{' '}
          {campaign.timeZone === 'Asia/Ho_Chi_Minh'
            ? 'Việt Nam (UTC+7)'
            : campaign.timeZone}
        </p>
        <Link className="cf-button cf-button-primary" to={applyHref}>
          {isSignedIn ? 'Bắt đầu ứng tuyển' : 'Đăng nhập để ứng tuyển'}{' '}
          <span aria-hidden="true">→</span>
        </Link>
      </footer>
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
    content = campaigns.length ? (
      <div className="cf-public-list">
        {campaigns.map((campaign) => (
          <CampaignCard
            key={campaign.id}
            campaign={campaign}
            signInPath={signInPath}
            isSignedIn={isSignedIn}
            applyPathForCampaign={applyPathForCampaign}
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
    <main className="cf-shell cf-page" id="main-content">
      <p className="cf-breadcrumb">
        ClubFlow <span aria-hidden="true">/</span> Tuyển thành viên
      </p>
      <section className="cf-page-intro">
        <div className="cf-intro-copy">
          <p className="cf-eyebrow">CƠ HỘI THAM GIA CÂU LẠC BỘ</p>
          <h1>Chiến dịch tuyển thành viên</h1>
          <p className="cf-lead">
            Tìm vị trí phù hợp và xem thông tin ứng tuyển từ câu lạc bộ.
          </p>
        </div>
      </section>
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

function PreviewCampaign({ form }) {
  const positions = form.departments.flatMap((department) =>
    department.positions.map((position) => ({
      ...position,
      departmentName: department.name,
    })),
  );
  return (
    <section className="cf-preview" aria-label="Bản xem trước chiến dịch">
      <p className="cf-preview-label">XEM TRƯỚC · DỮ LIỆU CHƯA LƯU</p>
      <h2>{form.name || 'Tên chiến dịch'}</h2>
      <p className="cf-muted">{form.hostClub || 'Câu lạc bộ tổ chức'}</p>
      <p>{form.description || 'Phần giới thiệu sẽ hiển thị tại đây.'}</p>
      <dl className="cf-campaign-dates">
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
        <div className="cf-preview-positions">
          {positions.map((position) => (
            <article className="cf-preview-position" key={position.id}>
              <div className="cf-position-heading">
                <div>
                  <p className="cf-muted">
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
              <dl>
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
        <p className="cf-muted">Chưa có vị trí.</p>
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
    <fieldset className="cf-editor-card">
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
      <div className="cf-subsection-heading">
        <div>
          <h3>Vị trí tuyển</h3>
          <p>
            Mã vị trí phải được giữ nguyên khi cập nhật dữ liệu đã tham chiếu.
          </p>
        </div>
        <button
          className="cf-button cf-button-secondary"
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
          className="cf-field-error"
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
                  hint="Nhập số nguyên; để trống nếu đang lưu bản nháp."
                />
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
                className="cf-button cf-button-danger"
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
        <p className="cf-muted">Chưa có vị trí trong ban này.</p>
      )}
      <button
        className="cf-button cf-button-danger"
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
      <section className="cf-panel" aria-labelledby="campaign-overview-heading">
        <div className="cf-section-heading">
          <div>
            <p className="cf-section-index">01</p>
            <h2 id="campaign-overview-heading">Thông tin chiến dịch</h2>
          </div>
          <p>Dấu * là bắt buộc để công bố; bản nháp có thể chưa hoàn chỉnh.</p>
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
          <p className="cf-readonly-line">
            <strong>Mã chiến dịch:</strong> {currentCampaignId}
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

      <section className="cf-panel" aria-labelledby="campaign-dates-heading">
        <div className="cf-section-heading">
          <div>
            <p className="cf-section-index">02</p>
            <h2 id="campaign-dates-heading">Thời gian &amp; hướng dẫn</h2>
          </div>
          <p>Ngày phỏng vấn được lưu cùng khung giờ và thời lượng.</p>
        </div>
        <div className="cf-field-grid cf-field-grid-dates">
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
            label="Ngày phỏng vấn dự kiến"
            type="date"
            value={form.interviewDate}
            onChange={(value) => updateField('interviewDate', value)}
            error={errors.interviewDate}
            hint="Chọn ngày cùng với khung giờ và thời lượng phỏng vấn."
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

      <section className="cf-panel" aria-labelledby="departments-heading">
        <div className="cf-section-heading">
          <div>
            <p className="cf-section-index">03</p>
            <h2 id="departments-heading">Ban &amp; vị trí tuyển</h2>
          </div>
          <button
            className="cf-button cf-button-secondary"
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
          <p className="cf-field-error" id="departments-error" role="alert">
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
          <p className="cf-empty-inline">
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
  reviewPath,
  schedulePath,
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
    let savedCampaignId = currentId;
    try {
      const payload = campaignPayload(form, !currentId);
      const campaignResponse = await requestApi(
        api,
        currentId
          ? `/api/executive/campaigns/${encodeURIComponent(currentId)}`
          : '/api/executive/campaigns',
        { method: currentId ? 'PATCH' : 'POST', body: payload },
      );
      savedCampaignId = campaignResponse.campaign.id;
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

  if (loadStatus === 'loading') {
    return (
      <main className="cf-shell cf-page" id="main-content">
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
      <main className="cf-shell cf-page" id="main-content">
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
    <main className="cf-shell cf-page" id="main-content">
      <p className="cf-breadcrumb">
        ClubFlow <span aria-hidden="true">/</span> Quản lý chiến dịch{' '}
        <span aria-hidden="true">/</span> {currentId || 'Tạo mới'}
      </p>
      <section className="cf-page-intro">
        <div className="cf-intro-copy">
          <p className="cf-eyebrow">QUẢN LÝ CHIẾN DỊCH</p>
          <h1>
            {currentId
              ? 'Chỉnh sửa chiến dịch'
              : 'Tạo chiến dịch tuyển thành viên'}
          </h1>
          <p className="cf-lead">
            Soạn nội dung, thêm ban và vị trí, xem trước rồi lưu bản nháp hoặc
            công bố.
          </p>
        </div>
        <span
          className={
            status === 'Published' ? 'cf-status-pill' : 'cf-draft-pill'
          }
        >
          {status === 'Published'
            ? 'Đã công bố'
            : currentId
              ? 'Bản nháp'
              : 'Chưa lưu'}
        </span>
      </section>

      <form
        className="cf-form"
        onSubmit={(event) => {
          event.preventDefault();
          saveCampaign(false);
        }}
      >
        <div className="cf-editor-layout">
          <div className="cf-editor-column">
            {scheduleConfirmed ? (
              <p className="cf-readonly-banner" role="status">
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
            <section
              className="cf-panel cf-publish-panel"
              aria-labelledby="publish-heading"
            >
              <div className="cf-section-heading">
                <div>
                  <p className="cf-section-index">04</p>
                  <h2 id="publish-heading">Kiểm tra trước khi công bố</h2>
                </div>
                <p>Ngày phỏng vấn được lưu cùng khung giờ và thời lượng.</p>
              </div>
              <ul className="cf-check-list">
                <li>
                  Thông tin chiến dịch và hướng dẫn ứng tuyển cần có nội dung.
                </li>
                <li>
                  Ngày mở đơn không sau ngày đóng đơn; ngày phỏng vấn sau ngày
                  đóng đơn.
                </li>
                <li>
                  Mỗi ban có ít nhất một vị trí với chỉ tiêu dương, mô tả và yêu
                  cầu.
                </li>
              </ul>
              {message ? (
                <p
                  ref={messageRef}
                  tabIndex={-1}
                  className={`cf-notice ${message.kind === 'success' ? 'cf-notice-success' : message.kind === 'warning' ? 'cf-notice-warning' : 'cf-notice-error'}`}
                  role={message.kind === 'error' ? 'alert' : 'status'}
                >
                  {message.text}
                </p>
              ) : null}
              <div className="cf-action-row">
                <button
                  className="cf-button cf-button-secondary"
                  type="submit"
                  disabled={busy || scheduleConfirmed}
                >
                  {busy
                    ? 'Đang lưu…'
                    : status === 'Published'
                      ? 'Lưu thay đổi'
                      : 'Lưu bản nháp'}
                </button>
                <button
                  className="cf-button cf-button-primary"
                  type="button"
                  disabled={busy || scheduleConfirmed}
                  onClick={() => saveCampaign(true)}
                >
                  {busy ? 'Đang xử lý…' : 'Công bố chiến dịch'}
                </button>
              </div>
              {savedId && !campaignId && getCampaignPath?.(savedId) ? (
                <Link className="cf-saved-link" to={getCampaignPath(savedId)}>
                  Mở chiến dịch vừa lưu <span aria-hidden="true">→</span>
                </Link>
              ) : null}
            </section>
          </div>
          <aside
            className="cf-side-column"
            aria-label="Tổng quan và bản xem trước"
          >
            <section className="cf-panel cf-overview-panel">
              <p className="cf-eyebrow">TỔNG QUAN</p>
              <h2>Hành trình tuyển thành viên</h2>
              <ol className="cf-steps">
                <li className="cf-step-active">
                  <span className="cf-step-dot">1</span>
                  <div>
                    <strong aria-current="step">Tạo chiến dịch</strong>
                    <p>Thiết lập nội dung và vị trí</p>
                  </div>
                </li>
                <li>
                  <span className="cf-step-dot">2</span>
                  <div>
                    {reviewPath ? (
                      <Link className="cf-journey-link" to={reviewPath}>
                        Duyệt đơn ứng tuyển
                      </Link>
                    ) : (
                      <strong>Duyệt đơn ứng tuyển</strong>
                    )}
                    <p>Xem và quyết định từng đơn</p>
                  </div>
                </li>
                <li>
                  <span className="cf-step-dot">3</span>
                  <div>
                    {schedulePath ? (
                      <Link className="cf-journey-link" to={schedulePath}>
                        Xếp lịch phỏng vấn
                      </Link>
                    ) : (
                      <strong>Xếp lịch phỏng vấn</strong>
                    )}
                    <p>Tạo và kiểm tra lịch nháp</p>
                  </div>
                </li>
              </ol>
              <dl className="cf-summary-facts">
                <div>
                  <dt>Số vị trí</dt>
                  <dd>
                    {form.departments.reduce(
                      (total, department) =>
                        total + department.positions.length,
                      0,
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Tổng chỉ tiêu đã nhập</dt>
                  <dd>
                    {form.departments
                      .flatMap((department) => department.positions)
                      .reduce(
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
            </section>
            <button
              className="cf-button cf-button-link"
              type="button"
              aria-expanded={previewOpen}
              onClick={() => setPreviewOpen((value) => !value)}
            >
              {previewOpen ? 'Ẩn bản xem trước' : 'Xem trước chiến dịch'}{' '}
              <span aria-hidden="true">↗</span>
            </button>
            {previewOpen ? <PreviewCampaign form={form} /> : null}
            {interviewSetupPath ? (
              <Link className="cf-next-card" to={interviewSetupPath}>
                <span className="cf-eyebrow">THIẾT LẬP RIÊNG</span>
                <strong>Thiết lập phỏng vấn</strong>
                <span>Chọn ngày, khung giờ, người phỏng vấn và phòng.</span>
              </Link>
            ) : null}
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
    <section className="cf-interviewer-card">
      <div className="cf-interviewer-heading">
        <div>
          <h3>{interviewer.name}</h3>
          <p>Mã: {interviewer.id}</p>
        </div>
        <span>{interviewer.positionIds.length} vị trí được phân công</span>
      </div>
      <fieldset className="cf-qualification-fieldset">
        <legend>Vị trí đủ chuyên môn</legend>
        {interviewer.positionIds.length === 0 ? (
          <p className="cf-muted">Chưa chọn vị trí.</p>
        ) : null}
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
              <label className="cf-checkbox-option" key={position.id}>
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
                    <span className="cf-field-error" id={positionErrorId}>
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
            className="cf-field-error"
            id={`interviewer-${interviewerIndex}-positions-error`}
            role="alert"
          >
            {errors[`interviewers.${interviewerIndex}.positionIds`]}
          </p>
        ) : null}
        {interviewer._positions.length === 0 ? (
          <p className="cf-empty-inline">
            Chiến dịch chưa có vị trí để phân công.
          </p>
        ) : null}
      </fieldset>
      <div className="cf-subsection-heading">
        <div>
          <h4>Thời gian sẵn sàng</h4>
          <p>Có thể thêm nhiều khoảng; các khoảng không được chồng lấn.</p>
        </div>
        <button
          className="cf-button cf-button-secondary"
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
              <div className="cf-field-grid cf-time-grid">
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
                          index === rangeIndex ? { ...item, end: value } : item,
                      ),
                    })
                  }
                  error={errors[endPath]}
                />
                {errors[rangePath] ? (
                  <p className="cf-field-error" role="alert">
                    {errors[rangePath]}
                  </p>
                ) : null}
              </div>
              <button
                className="cf-button cf-button-danger"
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
        <p className="cf-empty-inline">Chưa khai báo thời gian sẵn sàng.</p>
      )}
      {errors[`interviewers.${interviewerIndex}.availability`] ? (
        <p
          className="cf-field-error"
          id={`interviewer-${interviewerIndex}-availability-error`}
          role="alert"
        >
          {errors[`interviewers.${interviewerIndex}.availability`]}
        </p>
      ) : null}
    </section>
  );
}

export function InterviewSetupPage({
  api,
  campaignId,
  initialInterviewDate = '',
  campaignPath,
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
      <main className="cf-shell cf-page" id="main-content">
        <StatePanel
          title="Đang tải thiết lập"
          message="Đang lấy danh sách người phỏng vấn, vị trí và phòng."
          headingLevel="h1"
        />
      </main>
    );
  if (status === 'error')
    return (
      <main className="cf-shell cf-page" id="main-content">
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
    <main className="cf-shell cf-page" id="main-content">
      <p className="cf-breadcrumb">
        {campaignPath ? (
          <Link to={campaignPath}>Chiến dịch</Link>
        ) : (
          <span>Chiến dịch</span>
        )}{' '}
        <span aria-hidden="true">/</span> Thiết lập phỏng vấn
      </p>
      <section className="cf-page-intro">
        <div className="cf-intro-copy">
          <p className="cf-eyebrow">THIẾT LẬP CHIẾN DỊCH</p>
          <h1>Thiết lập phỏng vấn</h1>
          <p className="cf-lead">
            Chọn một ngày và thời lượng chung; phân công chuyên môn, thời gian
            rảnh và phòng từ danh mục hiện có.
          </p>
        </div>
        <span className="cf-campaign-id-pill">
          Mã chiến dịch: {setup.campaignId}
        </span>
      </section>

      <form
        className="cf-form"
        onSubmit={(event) => {
          event.preventDefault();
          saveSetup();
        }}
      >
        {scheduleConfirmed ? (
          <p className="cf-readonly-banner" role="status">
            Lịch phỏng vấn đã xác nhận. Thiết lập hiện chỉ xem được.
          </p>
        ) : null}
        <fieldset
          className="cf-editor-lock"
          disabled={busy || scheduleConfirmed}
        >
          <div className="cf-setup-layout">
            <section
              className="cf-panel"
              aria-labelledby="interview-window-heading"
            >
              <div className="cf-section-heading">
                <div>
                  <p className="cf-section-index">01</p>
                  <h2 id="interview-window-heading">Ngày và khung giờ</h2>
                </div>
                <p>Mọi cuộc phỏng vấn dùng cùng thời lượng.</p>
              </div>
              <div className="cf-field-grid cf-field-grid-dates">
                <Field
                  id="setup-interview-date"
                  fieldPath="interviewDate"
                  label="Ngày phỏng vấn"
                  type="date"
                  value={setup.interviewDate ?? ''}
                  onChange={(value) => updateSetup('interviewDate', value)}
                  error={errors.interviewDate}
                />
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
                <div className="cf-field">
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
              </div>
            </section>

            <section className="cf-panel" aria-labelledby="rooms-heading">
              <div className="cf-section-heading">
                <div>
                  <p className="cf-section-index">02</p>
                  <h2 id="rooms-heading">Phòng phỏng vấn</h2>
                </div>
                <p>Chọn trong danh mục phòng hiện có.</p>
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
                      <label
                        className={`cf-room-card${checked ? ' is-selected' : ''}`}
                        key={room.id}
                      >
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
                        <span className="cf-room-copy">
                          <strong>{room.name}</strong>
                          <span>
                            {room.availability?.length
                              ? room.availability
                                  .map((range) => `${range.start}–${range.end}`)
                                  .join(', ')
                              : 'Chưa khai báo thời gian sẵn sàng'}
                          </span>
                          {roomError ? (
                            <span className="cf-field-error" id={roomErrorId}>
                              {roomError}
                            </span>
                          ) : null}
                        </span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="cf-empty-inline">
                  Danh mục phòng hiện trống. Có thể lưu bản nháp với lựa chọn
                  phòng rỗng.
                </p>
              )}
              {errors.roomIds ? (
                <p
                  className="cf-field-error"
                  id="setup-room-ids-error"
                  role="alert"
                >
                  {errors.roomIds}
                </p>
              ) : null}
            </section>

            <section
              className="cf-panel"
              aria-labelledby="interviewers-heading"
            >
              <div className="cf-section-heading">
                <div>
                  <p className="cf-section-index">03</p>
                  <h2
                    id="interviewers-heading"
                    aria-describedby={
                      errors.interviewers ? 'interviewers-error' : undefined
                    }
                  >
                    Người phỏng vấn và chuyên môn
                  </h2>
                </div>
                <p>Chỉ chọn các vị trí thuộc chiến dịch này.</p>
              </div>
              {positions.length === 0 ? (
                <p className="cf-empty-inline">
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
                <p className="cf-empty-inline">
                  Danh mục người phỏng vấn hiện trống. Không thể thêm người mới
                  từ thiết lập chiến dịch.
                </p>
              )}
              {errors.interviewers ? (
                <p
                  className="cf-field-error"
                  id="interviewers-error"
                  role="alert"
                >
                  {errors.interviewers}
                </p>
              ) : null}
            </section>
          </div>
        </fieldset>

        <section
          className="cf-panel cf-save-panel"
          aria-labelledby="save-setup-heading"
        >
          <div className="cf-section-heading">
            <div>
              <p className="cf-section-index">04</p>
              <h2 id="save-setup-heading">Lưu thiết lập</h2>
            </div>
            <p>
              Lưu thay đổi chỉ cập nhật cấu hình và kiểm tra lại lịch nháp hiện
              có.
            </p>
          </div>
          {message ? (
            <p
              ref={messageRef}
              tabIndex={-1}
              className={`cf-notice ${message.kind === 'success' ? 'cf-notice-success' : message.kind === 'warning' ? 'cf-notice-warning' : 'cf-notice-error'}`}
              role={message.kind === 'error' ? 'alert' : 'status'}
            >
              {message.text}
            </p>
          ) : null}
          <div className="cf-action-row">
            {campaignPath ? (
              <Link className="cf-button cf-button-secondary" to={campaignPath}>
                Quay lại chiến dịch
              </Link>
            ) : (
              <span className="cf-muted">Mã chiến dịch: {campaignId}</span>
            )}
            <Link
              className="cf-button cf-button-secondary"
              to={campaignUiRoutes.schedule(campaignId)}
            >
              Mở lịch phỏng vấn
            </Link>
            <button
              className="cf-button cf-button-primary"
              type="submit"
              disabled={busy || scheduleConfirmed || !isDirty}
            >
              {busy ? 'Đang lưu…' : 'Lưu thiết lập'}
            </button>
          </div>
        </section>
        <UnsavedChangesPrompt blocker={blocker} />
      </form>
    </main>
  );
}
