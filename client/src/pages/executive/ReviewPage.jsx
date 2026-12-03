// C7 — Executive application review: statistics, filters, list, detail, decisions and CSV export.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useApi } from '../../auth/AuthContext.jsx';
import {
  AsyncState,
  ErrorSummary,
  FieldError,
  fieldErrorId,
  useApiResource,
} from '../../components/AsyncState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { formatCalendarDate, formatDateTime } from '../../components/format.js';
import { executiveRoutes } from '../../routes.js';
import {
  AssessmentView,
  CvButton,
  ResultBadge,
  STATUS_LABELS,
  StatusBadge,
  describeError,
  localizeFieldErrors,
  summaryError,
  useFocusRequest,
} from '../shared/applicationUi.jsx';
import './review.css';

const NEVER_EMPTY = () => false;
const FILTER_KEYS = ['search', 'status', 'positionId', 'sort'];
const DEFAULT_SORT = 'submittedAt';
const SORT_OPTIONS = [
  { value: 'submittedAt', label: 'Ngày nộp: cũ nhất trước' },
  { value: '-submittedAt', label: 'Ngày nộp: mới nhất trước' },
  { value: 'applicantName', label: 'Tên ứng viên: A–Z' },
  { value: '-applicantName', label: 'Tên ứng viên: Z–A' },
];
const STATUS_OPTIONS = ['Submitted', 'Shortlisted', 'Rejected'];

const FILTER_FIELD_KEYS = {
  'query.search': 'review-search',
  'query.status': 'review-status',
  'query.positionId': 'review-position',
  'query.sort': 'review-sort',
  'query.page': 'review-search',
};
const FILTER_FIELD_MESSAGES = {
  'query.search': 'Nhập tối đa 100 ký tự.',
  'query.status': 'Chọn một trạng thái hợp lệ.',
  'query.positionId': 'Chọn một vị trí của chiến dịch này.',
  'query.sort': 'Chọn một cách sắp xếp hợp lệ.',
  'query.page': 'Số trang không hợp lệ; hãy lọc lại.',
};
const FILTER_LABELS = {
  'review-search': 'Tìm theo tên hoặc mã đơn',
  'review-status': 'Trạng thái',
  'review-position': 'Vị trí',
  'review-sort': 'Sắp xếp',
};

function readFilters(params) {
  return {
    search: params.get('search') ?? '',
    status: params.get('status') ?? '',
    positionId: params.get('positionId') ?? '',
    sort: params.get('sort') ?? DEFAULT_SORT,
  };
}

function readPage(params) {
  const page = Number(params.get('page'));
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

function hasActiveFilters(params) {
  return ['search', 'status', 'positionId'].some((key) => params.get(key));
}

// Writes filters into URLSearchParams, omitting defaults.
function applyFilters(params, filters) {
  for (const key of FILTER_KEYS) params.delete(key);
  const search = filters.search.trim();
  if (search) params.set('search', search);
  if (filters.status) params.set('status', filters.status);
  if (filters.positionId) params.set('positionId', filters.positionId);
  if (filters.sort && filters.sort !== DEFAULT_SORT)
    params.set('sort', filters.sort);
  return params;
}

function filterQuery(params) {
  const query = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = params.get(key);
    if (value) query.set(key, value);
  }
  return query;
}

function withQuery(path, query) {
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}

export function ReviewPage({ campaignId }) {
  const api = useApi();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const selected = searchParams.get('selected') ?? '';
  const page = readPage(searchParams);
  const filtersActive = hasActiveFilters(searchParams);
  const encodedCampaign = encodeURIComponent(campaignId);

  const campaign = useApiResource(
    `/api/executive/campaigns/${encodedCampaign}`,
    { isEmpty: NEVER_EMPTY },
  );
  const schedule = useApiResource(
    `/api/executive/campaigns/${encodedCampaign}/schedule`,
    { isEmpty: NEVER_EMPTY },
  );

  const listQuery = filterQuery(searchParams);
  if (page > 1) listQuery.set('page', String(page));
  const listPath = withQuery(
    `/api/executive/campaigns/${encodedCampaign}/applications`,
    listQuery,
  );
  const exportPath = withQuery(
    `/api/executive/campaigns/${encodedCampaign}/applications/export`,
    filterQuery(searchParams),
  );
  const list = useApiResource(listPath, { isEmpty: NEVER_EMPTY });

  const [lockedByServer, setLockedByServer] = useState(false);
  // Detail id opened by a click; only then does the panel take focus (not on reload).
  const [focusDetailId, setFocusDetailId] = useState('');
  const confirmedSchedule =
    schedule.data?.schedule?.status === 'Confirmed'
      ? schedule.data.schedule
      : null;
  const locked = Boolean(confirmedSchedule) || lockedByServer;

  const campaignData = campaign.data?.campaign ?? null;
  const departments = campaignData?.departments ?? [];
  const slotsById = useMemo(
    () =>
      new Map(
        (campaignData?.availabilitySlots ?? []).map((slot) => [slot.id, slot]),
      ),
    [campaignData],
  );

  // Filter draft mirrors the URL; it resets whenever the URL filters change (reset link, back/forward).
  const filterKey = FILTER_KEYS.map((key) => searchParams.get(key) ?? '').join(
    '\u0000',
  );
  const [draft, setDraft] = useState(() => readFilters(searchParams));
  useEffect(() => {
    setDraft(readFilters(searchParams));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  const requestFocus = useFocusRequest();

  const listFieldErrors =
    list.status === 'error' && list.error?.code === 'VALIDATION_FAILED'
      ? localizeFieldErrors(list.error.fieldErrors, {
          keys: FILTER_FIELD_KEYS,
          messages: FILTER_FIELD_MESSAGES,
        })
      : {};
  const hasListFieldErrors = Object.keys(listFieldErrors).length > 0;

  function updateParams(mutate) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      mutate(next);
      return next;
    });
  }

  function submitFilters(event) {
    event.preventDefault();
    if (draft.search.trim().length > 100) {
      requestFocus('field-review-search');
      return;
    }
    updateParams((next) => {
      applyFilters(next, draft);
      next.delete('page');
    });
  }

  function openDetail(applicationId) {
    setFocusDetailId(applicationId);
    updateParams((next) => next.set('selected', applicationId));
  }

  function closeDetail() {
    const closedId = selected;
    setFocusDetailId('');
    updateParams((next) => next.delete('selected'));
    requestFocus(`review-open-${closedId}`, 'review-list-heading');
  }

  function linkWith(mutate) {
    const next = new URLSearchParams(searchParams);
    mutate(next);
    const text = next.toString();
    return { pathname: location.pathname, search: text ? `?${text}` : '' };
  }

  const resetLink = linkWith((next) => {
    for (const key of FILTER_KEYS) next.delete(key);
    next.delete('page');
  });

  const listData = list.status === 'success' ? list.data : null;
  const applications = listData?.applications ?? [];
  const statistics = listData?.statistics ?? null;
  const pagination = listData?.pagination ?? null;
  const draftSearchTooLong = draft.search.trim().length > 100;

  return (
    <div className="review-page">
      <PageHeader
        title="Duyệt đơn ứng tuyển"
        eyebrow={campaignData?.name ?? 'Ban điều hành'}
      >
        <p className="review-page__lead">
          Mỗi đơn được xét riêng theo vị trí. Chỉ đơn Shortlisted được chuyển
          sang xếp lịch phỏng vấn.
        </p>
        <ul className="review-page__links">
          <li>
            <Link to={executiveRoutes.schedule(campaignId)}>
              Xếp lịch phỏng vấn
            </Link>
          </li>
          <li>
            <Link to={executiveRoutes.results(campaignId)}>
              Kết quả phỏng vấn
            </Link>
          </li>
        </ul>
      </PageHeader>

      {schedule.status === 'error' ? (
        <AsyncState
          status="error"
          error={schedule.error}
          onRetry={schedule.retry}
        />
      ) : null}
      {locked ? (
        <p className="review-locked" role="status">
          {confirmedSchedule?.confirmedAt
            ? `Lịch phỏng vấn đã được xác nhận lúc ${formatDateTime(confirmedSchedule.confirmedAt)}. `
            : 'Lịch phỏng vấn đã được xác nhận. '}
          Dữ liệu xét duyệt đã khóa: bạn vẫn xem được đơn nhưng không thể đổi
          trạng thái hay ghi chú nội bộ.
        </p>
      ) : null}

      <section
        className="review-section"
        aria-labelledby="review-stats-heading"
      >
        <h2 id="review-stats-heading">Thống kê toàn chiến dịch</h2>
        {statistics ? (
          <ul className="review-stats">
            <li className="review-stats__card">
              <span>Tổng số đơn</span>
              <strong>{statistics.totalApplications}</strong>
            </li>
            <li className="review-stats__card">
              <span>Ứng viên</span>
              <strong>{statistics.applicants}</strong>
            </li>
            <li className="review-stats__card">
              <span>{STATUS_LABELS.Submitted}</span>
              <strong>{statistics.submitted}</strong>
            </li>
            <li className="review-stats__card review-stats__card--shortlisted">
              <span>{STATUS_LABELS.Shortlisted}</span>
              <strong>{statistics.shortlisted}</strong>
            </li>
            <li className="review-stats__card review-stats__card--rejected">
              <span>{STATUS_LABELS.Rejected}</span>
              <strong>{statistics.rejected}</strong>
            </li>
          </ul>
        ) : list.status === 'error' ? (
          <p className="review-hint">
            Thống kê sẽ hiển thị khi danh sách đơn tải lại thành công.
          </p>
        ) : (
          <AsyncState status="loading" loadingLabel="Đang tải thống kê…" />
        )}
      </section>

      <section
        className="review-section app-card"
        aria-labelledby="review-filter-heading"
      >
        <h2 id="review-filter-heading">Lọc và xuất danh sách</h2>
        {hasListFieldErrors ? (
          <ErrorSummary
            error={summaryError(describeError(list.error), listFieldErrors)}
            fieldLabels={FILTER_LABELS}
          />
        ) : null}
        <form
          className="review-filters"
          role="search"
          onSubmit={submitFilters}
          noValidate
        >
          <div className="app-field">
            <label htmlFor="field-review-search">
              Tìm theo tên hoặc mã đơn
            </label>
            <input
              id="field-review-search"
              name="search"
              type="search"
              value={draft.search}
              maxLength={100}
              aria-invalid={
                draftSearchTooLong ||
                Boolean(listFieldErrors['review-search']) ||
                undefined
              }
              aria-describedby={
                listFieldErrors['review-search']
                  ? fieldErrorId('review-search')
                  : undefined
              }
              onChange={(event) =>
                setDraft({ ...draft, search: event.target.value })
              }
            />
            <FieldError
              name="review-search"
              message={listFieldErrors['review-search']}
            />
          </div>
          <div className="app-field">
            <label htmlFor="field-review-status">Trạng thái</label>
            <select
              id="field-review-status"
              name="status"
              value={draft.status}
              aria-invalid={
                Boolean(listFieldErrors['review-status']) || undefined
              }
              aria-describedby={
                listFieldErrors['review-status']
                  ? fieldErrorId('review-status')
                  : undefined
              }
              onChange={(event) =>
                setDraft({ ...draft, status: event.target.value })
              }
            >
              <option value="">Tất cả trạng thái</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
            <FieldError
              name="review-status"
              message={listFieldErrors['review-status']}
            />
          </div>
          <div className="app-field">
            <label htmlFor="field-review-position">Vị trí</label>
            <select
              id="field-review-position"
              name="positionId"
              value={draft.positionId}
              aria-invalid={
                Boolean(listFieldErrors['review-position']) || undefined
              }
              aria-describedby={
                listFieldErrors['review-position']
                  ? fieldErrorId('review-position')
                  : undefined
              }
              onChange={(event) =>
                setDraft({ ...draft, positionId: event.target.value })
              }
            >
              <option value="">Tất cả vị trí</option>
              {departments.map((department) => (
                <optgroup key={department.id} label={department.name}>
                  {department.positions.map((position) => (
                    <option key={position.id} value={position.id}>
                      {position.title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <FieldError
              name="review-position"
              message={listFieldErrors['review-position']}
            />
          </div>
          <div className="app-field">
            <label htmlFor="field-review-sort">Sắp xếp</label>
            <select
              id="field-review-sort"
              name="sort"
              value={draft.sort}
              aria-invalid={
                Boolean(listFieldErrors['review-sort']) || undefined
              }
              aria-describedby={
                listFieldErrors['review-sort']
                  ? fieldErrorId('review-sort')
                  : undefined
              }
              onChange={(event) =>
                setDraft({ ...draft, sort: event.target.value })
              }
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <FieldError
              name="review-sort"
              message={listFieldErrors['review-sort']}
            />
          </div>
          <div className="review-filters__actions">
            <button type="submit" className="app-button">
              Áp dụng bộ lọc
            </button>
            {filtersActive ? (
              <Link className="app-button app-button--secondary" to={resetLink}>
                Xóa bộ lọc
              </Link>
            ) : null}
          </div>
        </form>
        {campaign.status === 'error' ? (
          <div className="review-inline-state">
            <p>Không tải được danh sách vị trí để lọc.</p>
            <AsyncState
              status="error"
              error={campaign.error}
              onRetry={campaign.retry}
            />
          </div>
        ) : null}
        <ExportCsv
          api={api}
          path={exportPath}
          filename={`${campaignId}-applications.csv`}
        />
      </section>

      <div
        className={
          selected
            ? 'review-layout review-layout--with-detail'
            : 'review-layout'
        }
      >
        <section
          className="review-section review-list"
          aria-labelledby="review-list-heading"
        >
          <h2 id="review-list-heading" tabIndex={-1}>
            Danh sách đơn
          </h2>
          {list.status === 'success' ? (
            applications.length === 0 ? (
              <ListEmpty
                totalApplications={statistics?.totalApplications ?? 0}
                filtersActive={filtersActive}
                resetLink={resetLink}
                firstPageLink={
                  page > 1 ? linkWith((next) => next.delete('page')) : null
                }
              />
            ) : (
              <ApplicationTable
                applications={applications}
                pagination={pagination}
                selected={selected}
                onOpen={openDetail}
              />
            )
          ) : (
            <AsyncState
              status={list.status === 'error' ? 'error' : 'loading'}
              error={list.error}
              onRetry={list.retry}
              loadingLabel="Đang tải danh sách đơn…"
            />
          )}
          {pagination && pagination.totalPages > 1 ? (
            <nav className="review-pager" aria-label="Phân trang danh sách đơn">
              {pagination.page > 1 ? (
                <Link
                  className="app-button app-button--secondary"
                  to={linkWith((next) => {
                    if (pagination.page - 1 > 1)
                      next.set('page', String(pagination.page - 1));
                    else next.delete('page');
                  })}
                >
                  Trang trước
                </Link>
              ) : null}
              <p className="review-pager__current" aria-current="page">
                Trang {pagination.page}/{pagination.totalPages}
              </p>
              {pagination.page < pagination.totalPages ? (
                <Link
                  className="app-button app-button--secondary"
                  to={linkWith((next) =>
                    next.set('page', String(pagination.page + 1)),
                  )}
                >
                  Trang sau
                </Link>
              ) : null}
            </nav>
          ) : null}
        </section>

        {selected ? (
          <ApplicationDetail
            key={selected}
            api={api}
            applicationId={selected}
            campaign={campaignData}
            slotsById={slotsById}
            locked={locked}
            onLocked={() => setLockedByServer(true)}
            onChanged={list.reload}
            focusOnMount={focusDetailId === selected}
            onClose={closeDetail}
          />
        ) : null}
      </div>
    </div>
  );
}

function ApplicationTable({ applications, pagination, selected, onOpen }) {
  return (
    <div className="app-table-wrap">
      <table className="review-table">
        <caption>
          {pagination
            ? `${pagination.totalItems} đơn phù hợp · Trang ${pagination.page}/${Math.max(pagination.totalPages, 1)}`
            : 'Danh sách đơn'}
        </caption>
        <thead>
          <tr>
            <th scope="col">Mã đơn</th>
            <th scope="col">Ứng viên</th>
            <th scope="col">Vị trí</th>
            <th scope="col">Ngày nộp</th>
            <th scope="col">Trạng thái</th>
            <th scope="col">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {applications.map((application) => (
            <tr
              key={application.id}
              className={
                application.id === selected
                  ? 'review-table__row--selected'
                  : undefined
              }
              aria-current={application.id === selected ? 'true' : undefined}
            >
              <th scope="row">{application.id}</th>
              <td className="review-table__name">
                {application.applicantName}
              </td>
              <td className="review-table__position">
                {application.positionTitle}
              </td>
              <td>
                <time dateTime={application.submittedAt}>
                  {formatDateTime(application.submittedAt)}
                </time>
              </td>
              <td>
                <StatusBadge status={application.status} />
              </td>
              <td>
                <button
                  id={`review-open-${application.id}`}
                  type="button"
                  className="app-button app-button--secondary"
                  onClick={() => onOpen(application.id)}
                >
                  Xem chi tiết
                  <span className="app-visually-hidden">
                    {' '}
                    đơn {application.id}
                  </span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ListEmpty({
  totalApplications,
  filtersActive,
  resetLink,
  firstPageLink,
}) {
  if (filtersActive) {
    return (
      <div className="review-empty">
        <h3>Không có đơn phù hợp</h3>
        <p>Không có đơn nào khớp với bộ lọc hiện tại.</p>
        <Link className="app-button app-button--secondary" to={resetLink}>
          Xóa bộ lọc
        </Link>
      </div>
    );
  }
  if (firstPageLink && totalApplications > 0) {
    return (
      <div className="review-empty">
        <h3>Trang này không có đơn</h3>
        <p>Danh sách có ít trang hơn số trang đang mở.</p>
        <Link className="app-button app-button--secondary" to={firstPageLink}>
          Về trang đầu
        </Link>
      </div>
    );
  }
  return (
    <AsyncState
      status="empty"
      emptyTitle="Chưa có đơn ứng tuyển"
      emptyMessage="Đơn sẽ xuất hiện ở đây khi ứng viên nộp đơn cho chiến dịch này."
    />
  );
}

function ExportCsv({ api, path, filename }) {
  const [state, setState] = useState({ status: 'idle', error: null });
  const busy = state.status === 'loading';

  async function download() {
    if (busy) return;
    setState({ status: 'loading', error: null });
    try {
      const blob = await api(path, { responseType: 'blob' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setState({ status: 'done', error: null });
    } catch (error) {
      setState({ status: 'error', error });
    }
  }

  return (
    <div className="review-export">
      <p>
        Tệp CSV chứa mọi đơn khớp bộ lọc đang áp dụng (không gồm ghi chú nội
        bộ).
      </p>
      <button
        type="button"
        className="app-button app-button--secondary"
        onClick={download}
        aria-disabled={busy || undefined}
      >
        {busy
          ? 'Đang xuất CSV…'
          : state.status === 'error'
            ? 'Thử xuất CSV lại'
            : 'Xuất CSV'}
      </button>
      <p className="review-export__status" role="status" aria-live="polite">
        {state.status === 'done'
          ? `Đã tải xuống ${filename}.`
          : busy
            ? 'Đang chuẩn bị tệp CSV…'
            : ''}
      </p>
      {state.status === 'error' ? (
        <p className="app-field__error" role="alert">
          {describeError(state.error)}
        </p>
      ) : null}
    </div>
  );
}

const NOTE_FIELD_MESSAGES = { internalNote: 'Ghi chú tối đa 2000 ký tự.' };
const DECISION_FIELD_MESSAGES = { status: 'Chọn Shortlisted hoặc Rejected.' };
const DETAIL_ERROR_MESSAGES = {
  APPLICATION_NOT_FOUND: 'Không tìm thấy đơn này.',
};

function ApplicationDetail({
  api,
  applicationId,
  campaign,
  slotsById,
  locked,
  focusOnMount,
  onLocked,
  onChanged,
  onClose,
}) {
  const detailPath = `/api/executive/applications/${encodeURIComponent(applicationId)}`;
  const detail = useApiResource(detailPath, { isEmpty: NEVER_EMPTY });
  const application =
    detail.status === 'success' ? (detail.data?.application ?? null) : null;
  const requestFocus = useFocusRequest();
  const headingRef = useRef(null);

  useEffect(() => {
    if (focusOnMount) headingRef.current?.focus();
    // Mount-only: the parent remounts the panel (key) for each selected application.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [noteDraft, setNoteDraft] = useState('');
  const [noteState, setNoteState] = useState({
    status: 'idle',
    error: null,
    fieldErrors: {},
  });
  const [decisionState, setDecisionState] = useState({
    status: 'idle',
    error: null,
    fieldErrors: {},
    message: '',
  });

  const savedNote = application?.internalNote;
  useEffect(() => {
    if (savedNote !== undefined) setNoteDraft(savedNote ?? '');
  }, [savedNote]);

  async function patch(body) {
    const response = await api(detailPath, { method: 'PATCH', body });
    detail.setData(response);
    onChanged?.();
    return response.application;
  }

  async function saveNote(event) {
    event.preventDefault();
    if (locked || noteState.status === 'saving') return;
    if (noteDraft.length > 2000) {
      setNoteState({
        status: 'error',
        error: null,
        fieldErrors: { internalNote: NOTE_FIELD_MESSAGES.internalNote },
      });
      requestFocus('field-internalNote');
      return;
    }
    setNoteState({ status: 'saving', error: null, fieldErrors: {} });
    try {
      await patch({ internalNote: noteDraft });
      setNoteState({ status: 'saved', error: null, fieldErrors: {} });
    } catch (error) {
      if (error.code === 'CAMPAIGN_LOCKED') onLocked();
      const fieldErrors = localizeFieldErrors(error.fieldErrors, {
        messages: NOTE_FIELD_MESSAGES,
      });
      setNoteState({ status: 'error', error, fieldErrors });
      requestFocus(
        fieldErrors.internalNote ? 'field-internalNote' : 'review-note-error',
      );
    }
  }

  async function decide(status) {
    if (locked || decisionState.status === 'saving') return;
    setDecisionState({
      status: 'saving',
      error: null,
      fieldErrors: {},
      message: '',
    });
    try {
      const updated = await patch({ status });
      setDecisionState({
        status: 'saved',
        error: null,
        fieldErrors: {},
        message: `Đã cập nhật đơn ${updated.id}: ${STATUS_LABELS[updated.status] ?? updated.status}. Các đơn khác của ứng viên không thay đổi.`,
      });
    } catch (error) {
      if (error.code === 'CAMPAIGN_LOCKED') onLocked();
      const fieldErrors = localizeFieldErrors(error.fieldErrors, {
        messages: DECISION_FIELD_MESSAGES,
      });
      setDecisionState({ status: 'error', error, fieldErrors, message: '' });
      requestFocus('review-decision-error');
    }
  }

  const otherIds = application?.otherApplicationIds ?? [];

  return (
    <section
      className="review-section review-detail app-card"
      aria-labelledby="review-detail-heading"
    >
      <div className="review-detail__top">
        <h2 id="review-detail-heading" ref={headingRef} tabIndex={-1}>
          Chi tiết đơn {applicationId}
        </h2>
        <button
          type="button"
          className="app-button app-button--secondary"
          onClick={onClose}
        >
          Đóng chi tiết
        </button>
      </div>

      {application ? (
        <div className="review-detail__body">
          <p className="review-detail__status">
            Trạng thái hiện tại: <StatusBadge status={application.status} />
          </p>
          {otherIds.length > 0 ? (
            <p className="review-detail__note">
              Ứng viên còn có đơn {otherIds.join(', ')} — mỗi đơn được xét
              riêng.
            </p>
          ) : null}

          <section aria-labelledby="review-student-heading">
            <h3 id="review-student-heading">Thông tin sinh viên</h3>
            <dl className="app-facts">
              <div>
                <dt>Họ và tên</dt>
                <dd>{application.student.name}</dd>
              </div>
              <div>
                <dt>Mã số sinh viên</dt>
                <dd>{application.student.studentId}</dd>
              </div>
              <div>
                <dt>Ngành</dt>
                <dd>{application.student.major}</dd>
              </div>
              <div>
                <dt>Năm học</dt>
                <dd>Năm {application.student.year}</dd>
              </div>
              <div>
                <dt>Số điện thoại</dt>
                <dd>
                  <a href={`tel:${application.student.phone}`}>
                    {application.student.phone}
                  </a>
                </dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="review-position-heading">
            <h3 id="review-position-heading">Vị trí và thời gian rảnh</h3>
            <dl className="app-facts">
              <div>
                <dt>Vị trí ứng tuyển</dt>
                <dd>{application.positionTitle}</dd>
              </div>
              <div>
                <dt>Ngày nộp</dt>
                <dd>
                  <time dateTime={application.submittedAt}>
                    {formatDateTime(application.submittedAt)}
                  </time>
                </dd>
              </div>
              <div>
                <dt>
                  Khung giờ rảnh
                  {campaign?.interviewDate
                    ? ` (${formatCalendarDate(campaign.interviewDate)})`
                    : ''}
                </dt>
                <dd>
                  {application.availabilitySlotIds.length === 0 ? (
                    'Không có khung giờ nào.'
                  ) : (
                    <ul className="review-slots">
                      {application.availabilitySlotIds.map((slotId) => {
                        const slot = slotsById.get(slotId);
                        return (
                          <li key={slotId}>
                            {slot ? `${slot.start}–${slot.end}` : slotId}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="review-profile-heading">
            <h3 id="review-profile-heading">Hồ sơ</h3>
            <CvButton
              api={api}
              applicationId={application.id}
              cvFilename={application.cvFilename}
            />
            <dl className="app-facts review-facts--wide">
              <div>
                <dt>Kinh nghiệm</dt>
                <dd className="review-text">
                  {application.experience || 'Không khai báo.'}
                </dd>
              </div>
              <div>
                <dt>Kỹ năng</dt>
                <dd className="review-text">
                  {application.skills || 'Không khai báo.'}
                </dd>
              </div>
              <div>
                <dt>Lý do ứng tuyển</dt>
                <dd className="review-text">{application.statement}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="review-note-heading">
            <h3 id="review-note-heading">Ghi chú nội bộ</h3>
            {noteState.status === 'error' &&
            Object.keys(noteState.fieldErrors).length > 0 ? (
              <ErrorSummary
                error={summaryError(
                  describeError(
                    noteState.error ?? { code: 'VALIDATION_FAILED' },
                  ),
                  noteState.fieldErrors,
                )}
                fieldLabels={{ internalNote: 'Ghi chú nội bộ' }}
              />
            ) : null}
            <form className="review-note" onSubmit={saveNote} noValidate>
              <div className="app-field">
                <label htmlFor="field-internalNote">
                  Ghi chú nội bộ (chỉ Executive xem)
                </label>
                <textarea
                  id="field-internalNote"
                  name="internalNote"
                  rows={4}
                  maxLength={2000}
                  value={noteDraft}
                  readOnly={locked}
                  aria-invalid={
                    Boolean(noteState.fieldErrors.internalNote) || undefined
                  }
                  aria-describedby={`review-note-hint${noteState.fieldErrors.internalNote ? ` ${fieldErrorId('internalNote')}` : ''}`}
                  onChange={(event) => {
                    setNoteDraft(event.target.value);
                    if (noteState.status === 'saved')
                      setNoteState({
                        status: 'idle',
                        error: null,
                        fieldErrors: {},
                      });
                  }}
                />
                <p id="review-note-hint" className="app-field__hint">
                  Ứng viên và người phỏng vấn không thấy ghi chú này. Tối đa
                  2000 ký tự ({noteDraft.length}/2000).
                </p>
                <FieldError
                  name="internalNote"
                  message={noteState.fieldErrors.internalNote}
                />
              </div>
              <button
                type="submit"
                className="app-button"
                disabled={locked || noteState.status === 'saving'}
              >
                {noteState.status === 'saving'
                  ? 'Đang lưu ghi chú…'
                  : 'Lưu ghi chú'}
              </button>
              <p className="review-hint" role="status" aria-live="polite">
                {noteState.status === 'saved' ? 'Đã lưu ghi chú.' : ''}
              </p>
              {noteState.status === 'error' &&
              noteState.error &&
              Object.keys(noteState.fieldErrors).length === 0 ? (
                <p
                  id="review-note-error"
                  className="app-field__error"
                  role="alert"
                  tabIndex={-1}
                >
                  {describeError(noteState.error)}
                </p>
              ) : null}
            </form>
          </section>

          <section aria-labelledby="review-decision-heading">
            <h3 id="review-decision-heading">Quyết định xét duyệt</h3>
            <p className="review-hint">
              Quyết định chỉ áp dụng cho đơn {application.id}
              {otherIds.length > 0
                ? `; đơn ${otherIds.join(', ')} giữ nguyên trạng thái.`
                : '.'}
            </p>
            <div className="review-decision">
              <button
                type="button"
                className="app-button"
                disabled={
                  locked ||
                  decisionState.status === 'saving' ||
                  application.status === 'Shortlisted'
                }
                onClick={() => decide('Shortlisted')}
              >
                Shortlist Candidate
              </button>
              <button
                type="button"
                className="app-button app-button--danger"
                disabled={
                  locked ||
                  decisionState.status === 'saving' ||
                  application.status === 'Rejected'
                }
                onClick={() => decide('Rejected')}
              >
                Reject
              </button>
            </div>
            <p className="review-hint" role="status" aria-live="polite">
              {decisionState.status === 'saving'
                ? 'Đang lưu quyết định…'
                : decisionState.message}
            </p>
            {decisionState.status === 'error' ? (
              <div
                id="review-decision-error"
                className="app-field__error review-alert"
                role="alert"
                tabIndex={-1}
              >
                <p>{describeError(decisionState.error)}</p>
                {Object.entries(decisionState.fieldErrors).length > 0 ? (
                  <ul>
                    {Object.entries(decisionState.fieldErrors).map(
                      ([key, message]) => (
                        <li key={key}>{message}</li>
                      ),
                    )}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </section>

          <section aria-labelledby="review-assessment-heading">
            <h3 id="review-assessment-heading">Đánh giá phỏng vấn</h3>
            {application.assessment ? (
              <AssessmentView assessment={application.assessment} />
            ) : (
              <p>Chưa có đánh giá phỏng vấn cho đơn này.</p>
            )}
          </section>

          <section aria-labelledby="review-result-heading">
            <h3 id="review-result-heading">Kết quả</h3>
            {application.result ? (
              <p>
                <ResultBadge value={application.result.value} />{' '}
                {application.result.publishedAt
                  ? `Đã công bố lúc ${formatDateTime(application.result.publishedAt)}.`
                  : 'Đã lưu, chưa công bố cho ứng viên.'}
              </p>
            ) : (
              <p>Chưa ghi kết quả.</p>
            )}
          </section>
        </div>
      ) : (
        <AsyncState
          status={detail.status === 'error' ? 'error' : 'loading'}
          error={
            detail.error
              ? {
                  ...detail.error,
                  message: describeError(detail.error, DETAIL_ERROR_MESSAGES),
                }
              : null
          }
          onRetry={detail.retry}
          loadingLabel={`Đang tải đơn ${applicationId}…`}
        />
      )}
    </section>
  );
}
