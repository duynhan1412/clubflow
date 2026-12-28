// C10 — Interviewer home: confirmed assigned interviews, CV access and one assessment per interview.
import { useState } from 'react';
import { useApi } from '../../auth/AuthContext.jsx';
import {
  AsyncState,
  ErrorSummary,
  FieldError,
  fieldErrorId as sharedFieldErrorId,
  fieldId as sharedFieldId,
  useApiResource,
} from '../../components/AsyncState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { formatCalendarDate } from '../../components/format.js';
import {
  AssessmentView,
  CvButton,
  RECOMMENDATION_LABELS,
  describeError,
  localizeFieldErrors,
  summaryError,
  useFocusRequest,
} from '../shared/applicationUi.jsx';
import './interviewer.css';

const RECOMMENDATIONS = ['Recommend', 'Consider', 'Do not recommend'];
const RATINGS = ['1', '2', '3', '4', '5'];
const FIELD_ORDER = ['rating', 'recommendation', 'comments'];
const FIELD_MESSAGES = {
  rating: 'Chọn điểm từ 1 đến 5.',
  recommendation: 'Chọn một mức đề xuất.',
  comments: 'Viết nhận xét từ 1 đến 1000 ký tự.',
};
const ASSESSMENT_ERROR_MESSAGES = {
  APPLICATION_NOT_FOUND:
    'Buổi phỏng vấn này không còn trong lịch được phân công cho bạn.',
  ASSESSMENT_ALREADY_SUBMITTED:
    'Đánh giá cho buổi phỏng vấn này đã được gửi trước đó.',
};

function isInterviewListEmpty(data) {
  return (data?.interviews ?? []).length === 0;
}

function groupByDate(interviews) {
  const groups = new Map();
  for (const interview of interviews) {
    if (!groups.has(interview.date)) groups.set(interview.date, []);
    groups.get(interview.date).push(interview);
  }
  return [...groups.entries()];
}

export function InterviewerHomePage() {
  const api = useApi();
  const interviews = useApiResource('/api/me/interviews', {
    isEmpty: isInterviewListEmpty,
  });
  // Page-level so the request survives the list reload that replaces the form.
  const requestFocus = useFocusRequest();
  // Assessments submitted in this session, keyed by application ID.
  const [submitted, setSubmitted] = useState({});
  // Application IDs whose PUT returned ASSESSMENT_ALREADY_SUBMITTED.
  const [alreadySubmitted, setAlreadySubmitted] = useState({});

  function handleAlreadySubmitted(applicationId) {
    setAlreadySubmitted((current) => ({ ...current, [applicationId]: true }));
    requestFocus(`interview-${applicationId}-already`);
    interviews.reload();
  }

  const list = interviews.data?.interviews ?? [];

  return (
    <div className="app-stack app-stack--page">
      <PageHeader title="Lịch phỏng vấn của tôi">
        <p>
          Danh sách chỉ gồm các buổi phỏng vấn đã được Ban điều hành xác nhận và
          phân công cho bạn. Mỗi buổi nhận một đánh giá; sau khi gửi, đánh giá
          không thể sửa.
        </p>
      </PageHeader>

      <AsyncState
        status={interviews.status}
        error={interviews.error}
        onRetry={interviews.retry}
        loadingLabel="Đang tải lịch phỏng vấn…"
        emptyTitle="Chưa có buổi phỏng vấn nào"
        emptyMessage="Buổi phỏng vấn sẽ xuất hiện ở đây sau khi Ban điều hành xác nhận lịch phỏng vấn và phân công bạn."
      >
        {groupByDate(list).map(([date, items]) => (
          <section
            key={date}
            className="app-stack"
            aria-labelledby={`interview-day-${date}`}
          >
            <h2 id={`interview-day-${date}`}>{formatCalendarDate(date)}</h2>
            <ol className="app-list interviewer-list">
              {items.map((interview) => (
                <li key={interview.applicationId}>
                  <InterviewCard
                    api={api}
                    interview={interview}
                    assessment={
                      submitted[interview.applicationId] ?? interview.assessment
                    }
                    justSubmitted={Boolean(submitted[interview.applicationId])}
                    alreadySubmitted={Boolean(
                      alreadySubmitted[interview.applicationId],
                    )}
                    onSubmitted={(assessment) => {
                      setSubmitted((current) => ({
                        ...current,
                        [interview.applicationId]: assessment,
                      }));
                      requestFocus(
                        `interview-${interview.applicationId}-assessment`,
                      );
                    }}
                    onAlreadySubmitted={() =>
                      handleAlreadySubmitted(interview.applicationId)
                    }
                  />
                </li>
              ))}
            </ol>
          </section>
        ))}
      </AsyncState>
    </div>
  );
}

function InterviewCard({
  api,
  interview,
  assessment,
  justSubmitted,
  alreadySubmitted,
  onSubmitted,
  onAlreadySubmitted,
}) {
  const id = interview.applicationId;
  const headingId = `interview-${id}`;

  return (
    <article className="interview-card app-card" aria-labelledby={headingId}>
      <div className="interview-card__info">
        <div className="interview-card__head">
          <p className="interview-card__time">
            <time dateTime={`${interview.date}T${interview.start}`}>
              {interview.start}
            </time>
            –
            <time dateTime={`${interview.date}T${interview.end}`}>
              {interview.end}
            </time>
          </p>
          <h3 id={headingId}>{interview.applicantName}</h3>
        </div>
        <dl className="app-facts">
          <div>
            <dt>Ngày</dt>
            <dd>{formatCalendarDate(interview.date)}</dd>
          </div>
          <div>
            <dt>Phòng</dt>
            <dd>{interview.roomName}</dd>
          </div>
          <div>
            <dt>Vị trí</dt>
            <dd>{interview.positionTitle}</dd>
          </div>
          <div>
            <dt>Mã đơn</dt>
            <dd>{id}</dd>
          </div>
        </dl>
        <CvButton
          api={api}
          applicationId={id}
          cvFilename={interview.cvFilename}
        />
      </div>

      <section
        className="interview-card__assessment"
        aria-labelledby={`${headingId}-assessment`}
      >
        <h4 id={`${headingId}-assessment`} tabIndex={-1}>
          {assessment ? 'Đánh giá đã gửi' : 'Đánh giá buổi phỏng vấn'}
        </h4>
        {assessment ? (
          <>
            {justSubmitted ? (
              <p className="app-notice app-notice--success" role="status">
                Đã gửi đánh giá cho đơn {id}.
              </p>
            ) : null}
            {alreadySubmitted && !justSubmitted ? (
              <p
                id={`interview-${id}-already`}
                className="app-notice app-notice--warning"
                role="status"
                tabIndex={-1}
              >
                Đánh giá cho đơn này đã được gửi trước đó; đây là bản đã lưu.
              </p>
            ) : null}
            <AssessmentView assessment={assessment} />
          </>
        ) : (
          <AssessmentForm
            api={api}
            applicationId={id}
            onSubmitted={onSubmitted}
            onAlreadySubmitted={onAlreadySubmitted}
          />
        )}
      </section>
    </article>
  );
}

function validate(values) {
  const errors = {};
  if (!RATINGS.includes(values.rating)) errors.rating = FIELD_MESSAGES.rating;
  if (!RECOMMENDATIONS.includes(values.recommendation))
    errors.recommendation = FIELD_MESSAGES.recommendation;
  const commentLength = values.comments.trim().length;
  if (commentLength < 1 || commentLength > 1000)
    errors.comments = FIELD_MESSAGES.comments;
  return errors;
}

function AssessmentForm({
  api,
  applicationId,
  onSubmitted,
  onAlreadySubmitted,
}) {
  const requestFocus = useFocusRequest();
  const [values, setValues] = useState({
    rating: '',
    recommendation: '',
    comments: '',
  });
  const [state, setState] = useState({
    status: 'idle',
    error: null,
    fieldErrors: {},
  });
  const prefix = `${applicationId}-`;
  const fieldId = (name) => sharedFieldId(`${prefix}${name}`);
  const errorId = (name) => sharedFieldErrorId(`${prefix}${name}`);
  const alertId = `assessment-${applicationId}-alert`;
  const { fieldErrors } = state;
  const submitting = state.status === 'submitting';

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function focusFirstInvalid(errors) {
    const first = FIELD_ORDER.find((name) => errors[name]);
    requestFocus(first ? fieldId(first) : alertId);
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting) return;
    const clientErrors = validate(values);
    if (Object.keys(clientErrors).length > 0) {
      setState({ status: 'error', error: null, fieldErrors: clientErrors });
      focusFirstInvalid(clientErrors);
      return;
    }
    setState({ status: 'submitting', error: null, fieldErrors: {} });
    try {
      const response = await api(
        `/api/me/interviews/${encodeURIComponent(applicationId)}/assessment`,
        {
          method: 'PUT',
          body: {
            rating: Number(values.rating),
            recommendation: values.recommendation,
            comments: values.comments,
          },
        },
      );
      onSubmitted(response.assessment);
    } catch (error) {
      if (error.code === 'ASSESSMENT_ALREADY_SUBMITTED') {
        onAlreadySubmitted();
        setState({ status: 'error', error, fieldErrors: {} });
        return;
      }
      const serverErrors = localizeFieldErrors(error.fieldErrors, {
        messages: FIELD_MESSAGES,
      });
      setState({ status: 'error', error, fieldErrors: serverErrors });
      focusFirstInvalid(serverErrors);
    }
  }

  const summaryFieldErrors = Object.fromEntries(
    Object.entries(fieldErrors).map(([name, message]) => [
      `${prefix}${name}`,
      message,
    ]),
  );
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  const describedBy = (name, hint) =>
    [hint, fieldErrors[name] ? errorId(name) : null]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <>
      {hasFieldErrors ? (
        <ErrorSummary
          error={summaryError(
            describeError(state.error ?? { code: 'VALIDATION_FAILED' }),
            summaryFieldErrors,
          )}
          fieldLabels={{
            [`${prefix}rating`]: 'Điểm đánh giá',
            [`${prefix}recommendation`]: 'Đề xuất',
            [`${prefix}comments`]: 'Nhận xét',
          }}
        />
      ) : null}
      <form className="assessment-form" onSubmit={submit} noValidate>
        <fieldset
          className="assessment-form__rating"
          aria-describedby={describedBy('rating')}
        >
          <legend>Điểm đánh giá (1 = thấp nhất, 5 = cao nhất)</legend>
          <div className="assessment-form__options">
            {RATINGS.map((rating, index) => {
              const inputId =
                index === 0
                  ? fieldId('rating')
                  : `${fieldId('rating')}-${rating}`;
              return (
                <label className="app-choice" key={rating}>
                  <input
                    id={inputId}
                    type="radio"
                    name={`rating-${applicationId}`}
                    value={rating}
                    checked={values.rating === rating}
                    onChange={() => update('rating', rating)}
                  />
                  {rating}
                </label>
              );
            })}
          </div>
          <FieldError name={`${prefix}rating`} message={fieldErrors.rating} />
        </fieldset>

        <div className="app-field">
          <label htmlFor={fieldId('recommendation')}>Đề xuất</label>
          <select
            id={fieldId('recommendation')}
            name="recommendation"
            value={values.recommendation}
            aria-invalid={Boolean(fieldErrors.recommendation) || undefined}
            aria-describedby={describedBy('recommendation')}
            onChange={(event) => update('recommendation', event.target.value)}
          >
            <option value="">Chọn mức đề xuất</option>
            {RECOMMENDATIONS.map((value) => (
              <option key={value} value={value}>
                {RECOMMENDATION_LABELS[value]}
              </option>
            ))}
          </select>
          <FieldError
            name={`${prefix}recommendation`}
            message={fieldErrors.recommendation}
          />
        </div>

        <div className="app-field">
          <label htmlFor={fieldId('comments')}>Nhận xét</label>
          <textarea
            id={fieldId('comments')}
            name="comments"
            rows={5}
            maxLength={1000}
            value={values.comments}
            aria-invalid={Boolean(fieldErrors.comments) || undefined}
            aria-describedby={describedBy(
              'comments',
              `${fieldId('comments')}-hint`,
            )}
            onChange={(event) => update('comments', event.target.value)}
          />
          <p id={`${fieldId('comments')}-hint`} className="app-field__hint">
            Từ 1 đến 1000 ký tự ({values.comments.length}/1000).
          </p>
          <FieldError
            name={`${prefix}comments`}
            message={fieldErrors.comments}
          />
        </div>

        <button
          type="submit"
          className="app-button"
          aria-disabled={submitting || undefined}
        >
          {submitting ? 'Đang gửi đánh giá…' : 'Gửi đánh giá'}
        </button>
        <p className="assessment-form__status" role="status" aria-live="polite">
          {submitting ? 'Đang gửi đánh giá…' : ''}
        </p>
        {state.status === 'error' && state.error && !hasFieldErrors ? (
          <p
            id={alertId}
            className="app-field__error assessment-form__alert"
            role="alert"
            tabIndex={-1}
          >
            {describeError(state.error, ASSESSMENT_ERROR_MESSAGES)}
          </p>
        ) : null}
      </form>
    </>
  );
}
