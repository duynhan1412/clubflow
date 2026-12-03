// C11 — Executive interview results: record Pass/Fail per Shortlisted application, then publish.
import { useState } from 'react';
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
import { RESULT_LABELS, formatDateTime } from '../../components/format.js';
import { executiveRoutes } from '../../routes.js';
import {
  AssessmentView,
  ResultBadge,
  describeError,
  localizeFieldErrors,
  summaryError,
  useFocusRequest,
} from '../shared/applicationUi.jsx';
import './results.css';

const NEVER_EMPTY = () => false;
const PAGE_SIZE = 50;
const RESULT_VALUES = ['Pass', 'Fail'];

const RESULT_ERROR_MESSAGES = {
  APPLICATION_NOT_SHORTLISTED:
    'Đơn này không ở trạng thái Shortlisted nên không thể ghi kết quả.',
  RESULT_ALREADY_PUBLISHED:
    'Kết quả của đơn này đã được công bố và không thể thay đổi.',
  APPLICATION_NOT_FOUND: 'Không tìm thấy đơn này.',
};
const RESULT_FIELD_MESSAGES = { result: 'Chọn Đạt hoặc Không đạt.' };

function isListEmpty(data) {
  return (data?.applications ?? []).length === 0;
}

export function ResultsPage({ campaignId }) {
  const encodedCampaign = encodeURIComponent(campaignId);
  const schedule = useApiResource(
    `/api/executive/campaigns/${encodedCampaign}/schedule`,
    { isEmpty: NEVER_EMPTY },
  );
  const confirmed = schedule.data?.schedule?.status === 'Confirmed';

  return (
    <div className="results-page">
      <PageHeader title="Kết quả phỏng vấn" eyebrow="Ban điều hành">
        <p className="results-page__lead">
          Ghi Đạt hoặc Không đạt cho từng đơn Shortlisted sau buổi phỏng vấn,
          rồi công bố cho ứng viên.
        </p>
      </PageHeader>

      <AsyncState
        status={
          schedule.status === 'error'
            ? 'error'
            : schedule.status === 'loading'
              ? 'loading'
              : 'success'
        }
        error={schedule.error}
        onRetry={schedule.retry}
        loadingLabel="Đang kiểm tra trạng thái lịch phỏng vấn…"
      >
        {confirmed ? (
          <ResultsWorkspace
            campaignId={campaignId}
            confirmedAt={schedule.data.schedule.confirmedAt}
          />
        ) : (
          <section
            className="results-section app-card"
            aria-labelledby="results-closed-heading"
          >
            <h2 id="results-closed-heading">Chưa thể ghi kết quả</h2>
            <p>
              Kết quả chỉ mở sau khi Ban điều hành xác nhận lịch phỏng vấn.{' '}
              {schedule.data?.schedule
                ? 'Lịch hiện vẫn là bản nháp.'
                : 'Chiến dịch này chưa có lịch phỏng vấn được lưu.'}
            </p>
            <p>
              <Link
                className="app-button app-button--secondary"
                to={executiveRoutes.schedule(campaignId)}
              >
                Mở lịch phỏng vấn
              </Link>
            </p>
          </section>
        )}
      </AsyncState>
    </div>
  );
}

function ResultsWorkspace({ campaignId, confirmedAt }) {
  const api = useApi();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const encodedCampaign = encodeURIComponent(campaignId);
  const pageNumber = Number(searchParams.get('page'));
  const page = Number.isInteger(pageNumber) && pageNumber >= 1 ? pageNumber : 1;

  const query = new URLSearchParams({
    status: 'Shortlisted',
    pageSize: String(PAGE_SIZE),
  });
  if (page > 1) query.set('page', String(page));
  const list = useApiResource(
    `/api/executive/campaigns/${encodedCampaign}/applications?${query}`,
    { isEmpty: isListEmpty },
  );

  // Results recorded in this session, keyed by application ID, until the list is reloaded.
  const [recorded, setRecorded] = useState({});
  const applications = list.data?.applications ?? [];
  const pagination = list.data?.pagination ?? null;
  const rows = applications.map((row) => ({
    ...row,
    result: recorded[row.id] ?? row.result,
  }));
  const waiting = rows.filter(
    (row) => row.result && !row.result.publishedAt,
  ).length;

  function reloadList() {
    setRecorded({});
    list.reload();
  }

  function pageLink(target) {
    const next = new URLSearchParams(searchParams);
    if (target > 1) next.set('page', String(target));
    else next.delete('page');
    const text = next.toString();
    return { pathname: location.pathname, search: text ? `?${text}` : '' };
  }

  return (
    <>
      <section
        className="results-section app-card"
        aria-labelledby="results-rules-heading"
      >
        <h2 id="results-rules-heading">Cách ghi và công bố kết quả</h2>
        <ul className="results-rules">
          <li>
            Lịch phỏng vấn đã được xác nhận
            {confirmedAt ? ` lúc ${formatDateTime(confirmedAt)}` : ''}.
          </li>
          <li>
            Mỗi đơn có kết quả riêng: một sinh viên ứng tuyển hai vị trí có thể
            Đạt ở đơn này và Không đạt ở đơn kia.
          </li>
          <li>
            Kết quả đã lưu có thể sửa cho đến khi công bố. Sau khi công bố, kết
            quả không thể thay đổi.
          </li>
          <li>
            Khi công bố, mỗi ứng viên nhận một thông báo trong ứng dụng cho từng
            đơn được công bố.
          </li>
        </ul>
      </section>

      <section
        className="results-section"
        aria-labelledby="results-list-heading"
      >
        <h2 id="results-list-heading">Đơn trong vòng phỏng vấn</h2>
        <AsyncState
          status={list.status}
          error={list.error}
          onRetry={list.retry}
          loadingLabel="Đang tải các đơn Shortlisted…"
          emptyTitle="Không có đơn Shortlisted"
          emptyMessage="Chỉ đơn Shortlisted mới nhận kết quả phỏng vấn."
        >
          <ol className="results-list">
            {rows.map((row) => (
              <li key={row.id}>
                <ResultRow
                  api={api}
                  row={row}
                  onRecorded={(result) =>
                    setRecorded((current) => ({ ...current, [row.id]: result }))
                  }
                  onStale={reloadList}
                />
              </li>
            ))}
          </ol>
          {pagination && pagination.totalPages > 1 ? (
            <nav
              className="results-pager"
              aria-label="Phân trang đơn Shortlisted"
            >
              {pagination.page > 1 ? (
                <Link
                  className="app-button app-button--secondary"
                  to={pageLink(pagination.page - 1)}
                >
                  Trang trước
                </Link>
              ) : null}
              <p className="results-pager__current" aria-current="page">
                Trang {pagination.page}/{pagination.totalPages}
              </p>
              {pagination.page < pagination.totalPages ? (
                <Link
                  className="app-button app-button--secondary"
                  to={pageLink(pagination.page + 1)}
                >
                  Trang sau
                </Link>
              ) : null}
            </nav>
          ) : null}
        </AsyncState>
      </section>

      <PublishPanel
        api={api}
        campaignId={campaignId}
        waiting={list.status === 'success' ? waiting : null}
        onPublished={reloadList}
      />
    </>
  );
}

function ResultRow({ api, row, onRecorded, onStale }) {
  const detail = useApiResource(
    `/api/executive/applications/${encodeURIComponent(row.id)}`,
    { isEmpty: NEVER_EMPTY },
  );
  const requestFocus = useFocusRequest();
  const [choice, setChoice] = useState(row.result?.value ?? '');
  const [state, setState] = useState({
    status: 'idle',
    error: null,
    fieldErrors: {},
  });
  const published = Boolean(row.result?.publishedAt);
  const headingId = `result-row-${row.id}`;
  const fieldKey = `${row.id}-result`;
  const fieldId = `field-${fieldKey}`;
  const errorId = fieldErrorId(fieldKey);
  const alertId = `result-row-${row.id}-alert`;
  const fieldError = state.fieldErrors[fieldKey];

  async function save(event) {
    event.preventDefault();
    if (state.status === 'saving') return;
    if (!RESULT_VALUES.includes(choice)) {
      setState({
        status: 'error',
        error: null,
        fieldErrors: { [fieldKey]: RESULT_FIELD_MESSAGES.result },
      });
      requestFocus(fieldId);
      return;
    }
    setState({ status: 'saving', error: null, fieldErrors: {} });
    try {
      const response = await api(
        `/api/executive/applications/${encodeURIComponent(row.id)}/result`,
        {
          method: 'PUT',
          body: { result: choice },
        },
      );
      onRecorded(response.result);
      setState({ status: 'saved', error: null, fieldErrors: {} });
    } catch (error) {
      const fieldErrors = localizeFieldErrors(error.fieldErrors, {
        keys: { result: fieldKey },
        messages: RESULT_FIELD_MESSAGES,
      });
      setState({ status: 'error', error, fieldErrors });
      if (
        error.code === 'RESULT_ALREADY_PUBLISHED' ||
        error.code === 'APPLICATION_NOT_SHORTLISTED'
      )
        onStale();
      requestFocus(fieldErrors[fieldKey] ? fieldId : alertId);
    }
  }

  const assessment =
    detail.status === 'success'
      ? (detail.data?.application?.assessment ?? null)
      : null;

  return (
    <article className="results-row app-card" aria-labelledby={headingId}>
      <div className="results-row__head">
        <h3 id={headingId}>
          <span className="results-row__id">{row.id}</span> {row.applicantName}
        </h3>
        <p className="results-row__position">{row.positionTitle}</p>
      </div>

      <section
        className="results-row__assessment"
        aria-labelledby={`${headingId}-assessment`}
      >
        <h4 id={`${headingId}-assessment`}>Đánh giá phỏng vấn</h4>
        <AsyncState
          status={
            detail.status === 'error'
              ? 'error'
              : detail.status === 'loading'
                ? 'loading'
                : 'success'
          }
          error={detail.error}
          onRetry={detail.retry}
          loadingLabel={`Đang tải đánh giá đơn ${row.id}…`}
        >
          {assessment ? (
            <AssessmentView assessment={assessment} />
          ) : (
            <p>Chưa có đánh giá cho đơn này.</p>
          )}
        </AsyncState>
      </section>

      <section
        className="results-row__result"
        aria-labelledby={`${headingId}-result`}
      >
        <h4 id={`${headingId}-result`}>Kết quả</h4>
        <p className="results-row__state">
          {row.result ? (
            <>
              <ResultBadge value={row.result.value} />{' '}
              {published
                ? `Đã công bố lúc ${formatDateTime(row.result.publishedAt)}.`
                : `Đã lưu${row.result.recordedAt ? ` lúc ${formatDateTime(row.result.recordedAt)}` : ''}, chưa công bố.`}
            </>
          ) : (
            'Chưa ghi kết quả.'
          )}
        </p>

        {published ? (
          <p className="results-row__hint">
            Kết quả đã công bố nên chỉ xem, không thể thay đổi.
          </p>
        ) : (
          <>
            {fieldError ? (
              <ErrorSummary
                error={summaryError(
                  describeError(state.error ?? { code: 'VALIDATION_FAILED' }),
                  state.fieldErrors,
                )}
                fieldLabels={{ [fieldKey]: `Kết quả đơn ${row.id}` }}
              />
            ) : null}
            <form className="results-form" onSubmit={save} noValidate>
              <fieldset
                className="results-form__choices"
                aria-describedby={fieldError ? errorId : undefined}
              >
                <legend>Kết quả cho đơn {row.id}</legend>
                {RESULT_VALUES.map((value, index) => (
                  <div className="results-form__choice" key={value}>
                    <input
                      id={
                        index === 0
                          ? fieldId
                          : `${fieldId}-${value.toLowerCase()}`
                      }
                      type="radio"
                      name={`result-${row.id}`}
                      value={value}
                      checked={choice === value}
                      onChange={() => {
                        setChoice(value);
                        if (state.status === 'saved')
                          setState({
                            status: 'idle',
                            error: null,
                            fieldErrors: {},
                          });
                      }}
                    />
                    <label
                      htmlFor={
                        index === 0
                          ? fieldId
                          : `${fieldId}-${value.toLowerCase()}`
                      }
                    >
                      {RESULT_LABELS[value]}
                    </label>
                  </div>
                ))}
                <FieldError name={fieldKey} message={fieldError} />
              </fieldset>
              <button
                type="submit"
                className="app-button"
                disabled={state.status === 'saving'}
              >
                {state.status === 'saving' ? 'Đang lưu…' : 'Lưu kết quả'}
              </button>
            </form>
          </>
        )}
        <p className="results-row__hint" role="status" aria-live="polite">
          {state.status === 'saved'
            ? `Đã lưu kết quả đơn ${row.id}. Kết quả chưa hiển thị cho ứng viên đến khi công bố.`
            : ''}
        </p>
        {state.status === 'error' && state.error && !fieldError ? (
          <p
            id={alertId}
            className="app-field__error results-alert"
            role="alert"
            tabIndex={-1}
          >
            {describeError(state.error, RESULT_ERROR_MESSAGES)}
          </p>
        ) : null}
      </section>
    </article>
  );
}

const PUBLISH_ERROR_MESSAGES = {
  SCHEDULE_NOT_CONFIRMED:
    'Lịch phỏng vấn chưa được xác nhận nên chưa thể công bố kết quả.',
  CAMPAIGN_NOT_FOUND: 'Không tìm thấy chiến dịch này.',
};

function PublishPanel({ api, campaignId, waiting, onPublished }) {
  const requestFocus = useFocusRequest();
  const [step, setStep] = useState('idle'); // idle | confirming | publishing
  const [error, setError] = useState(null);
  const [outcome, setOutcome] = useState(null);

  function startConfirm() {
    setStep('confirming');
    setError(null);
    setOutcome(null);
    requestFocus('results-publish-confirm');
  }

  function cancel() {
    setStep('idle');
    setError(null);
    requestFocus('results-publish-start');
  }

  async function publish() {
    if (step === 'publishing') return;
    setStep('publishing');
    setError(null);
    try {
      const response = await api(
        `/api/executive/campaigns/${encodeURIComponent(campaignId)}/results/publish`,
        {
          method: 'POST',
        },
      );
      setOutcome(response);
      setStep('idle');
      onPublished();
      requestFocus('results-publish-outcome');
    } catch (publishError) {
      setError(publishError);
      setStep('confirming');
      requestFocus('results-publish-error');
    }
  }

  return (
    <section
      className="results-section app-card"
      aria-labelledby="results-publish-heading"
    >
      <h2 id="results-publish-heading">Công bố kết quả</h2>
      <p>
        {waiting === null
          ? ''
          : waiting > 0
            ? `Có ${waiting} kết quả đã lưu đang chờ công bố trong danh sách trên. `
            : 'Chưa có kết quả nào đã lưu đang chờ công bố trong danh sách trên. '}
        Công bố sẽ gửi mọi kết quả đã lưu nhưng chưa công bố của chiến dịch cùng
        lúc.
      </p>

      {step === 'idle' ? (
        <button
          id="results-publish-start"
          type="button"
          className="app-button"
          onClick={startConfirm}
        >
          Công bố kết quả
        </button>
      ) : (
        <div
          id="results-publish-confirm"
          className="results-confirm"
          role="group"
          aria-labelledby="results-confirm-heading"
          tabIndex={-1}
        >
          <h3 id="results-confirm-heading">Xác nhận công bố</h3>
          <p>
            Sau khi công bố, ứng viên thấy kết quả của từng đơn và nhận thông
            báo trong ứng dụng. Kết quả đã công bố không thể thay đổi.
          </p>
          <div className="results-confirm__actions">
            <button
              type="button"
              className="app-button"
              onClick={publish}
              aria-disabled={step === 'publishing' || undefined}
            >
              {step === 'publishing' ? 'Đang công bố…' : 'Xác nhận công bố'}
            </button>
            <button
              type="button"
              className="app-button app-button--secondary"
              onClick={cancel}
              disabled={step === 'publishing'}
            >
              Hủy
            </button>
          </div>
          {error ? (
            <p
              id="results-publish-error"
              className="app-field__error results-alert"
              role="alert"
              tabIndex={-1}
            >
              {describeError(error, PUBLISH_ERROR_MESSAGES)} Bạn có thể bấm Xác
              nhận công bố để thử lại.
            </p>
          ) : null}
        </div>
      )}

      {outcome ? (
        <div
          id="results-publish-outcome"
          className="results-outcome"
          role="status"
          tabIndex={-1}
        >
          {outcome.publishedApplicationIds.length > 0 ? (
            <>
              <p>
                Đã công bố {outcome.publishedApplicationIds.length} kết quả:{' '}
                {outcome.publishedApplicationIds.join(', ')}.
              </p>
              <p>
                Đã tạo {outcome.notificationsCreated} thông báo trong ứng dụng
                cho ứng viên.
              </p>
            </>
          ) : (
            <p>Không có kết quả nào đang chờ công bố; không có thay đổi.</p>
          )}
        </div>
      ) : null}
    </section>
  );
}
