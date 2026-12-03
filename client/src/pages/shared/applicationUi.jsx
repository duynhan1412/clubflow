// UI helpers shared by the Executive review/results pages and the Interviewer page.
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  RESULT_LABELS,
  formatDateTime,
  statusBadgeClass,
} from '../../components/format.js';
import './applicationUi.css';

// Filter and statistics labels; badges show the contract value like the applicant pages.
export const STATUS_LABELS = {
  Submitted: 'Submitted — chờ xét',
  Shortlisted: 'Shortlisted — vào phỏng vấn',
  Rejected: 'Rejected — không chọn',
};

export const RECOMMENDATION_LABELS = {
  Recommend: 'Đề xuất chọn',
  Consider: 'Cân nhắc',
  'Do not recommend': 'Không đề xuất',
};

export function StatusBadge({ status }) {
  return <span className={statusBadgeClass(status)}>{status}</span>;
}

export function ResultBadge({ value }) {
  return (
    <span className={statusBadgeClass(value)}>
      {RESULT_LABELS[value] ?? value}
    </span>
  );
}

const COMMON_ERROR_MESSAGES = {
  NETWORK_ERROR: 'Không thể kết nối máy chủ. Vui lòng thử lại.',
  MOCK_UNAVAILABLE: 'Dịch vụ tạm thời không khả dụng. Vui lòng thử lại.',
  CAMPAIGN_LOCKED:
    'Lịch phỏng vấn đã được xác nhận nên dữ liệu xét duyệt đã khóa.',
  SCHEDULE_NOT_CONFIRMED: 'Lịch phỏng vấn chưa được xác nhận.',
  VALIDATION_FAILED: 'Vui lòng kiểm tra các trường được đánh dấu.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
};

// Vietnamese message for an ApiError; per-screen overrides win over the common map.
export function describeError(error, overrides = {}) {
  const code = error?.code;
  return (
    overrides[code] ??
    COMMON_ERROR_MESSAGES[code] ??
    error?.message ??
    'Đã xảy ra lỗi. Vui lòng thử lại.'
  );
}

// Builds the object ErrorSummary expects. `fieldErrors` keys must match `field-<key>` control ids.
export function summaryError(message, fieldErrors) {
  return { message, fieldErrors, applicationIds: [] };
}

// Maps server field paths to local field keys and Vietnamese messages; unknown paths keep the server text.
export function localizeFieldErrors(
  fieldErrors,
  { keys = {}, messages = {} } = {},
) {
  const result = {};
  for (const [path, message] of Object.entries(fieldErrors ?? {})) {
    const key = keys[path] ?? path;
    result[key] = messages[path] ?? message;
  }
  return result;
}

// Returns a function that focuses the first existing element among the given ids. The request stays
// pending across renders until a target exists, so it survives router updates committed later.
export function useFocusRequest() {
  const pending = useRef(null);
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!pending.current) return;
    for (const id of pending.current) {
      const element = id ? document.getElementById(id) : null;
      if (element) {
        pending.current = null;
        element.focus();
        return;
      }
    }
  });
  return useCallback((...ids) => {
    pending.current = ids;
    setTick((tick) => tick + 1);
  }, []);
}

const CV_ERROR_MESSAGES = {
  APPLICATION_NOT_FOUND:
    'Không tìm thấy CV của đơn này trong phạm vi bạn được xem.',
};

// Opens a CV PDF through the authenticated client; a plain href would not carry the Bearer token.
export function CvButton({ api, applicationId, cvFilename }) {
  const [state, setState] = useState({ status: 'idle', error: null });
  const busy = state.status === 'loading';

  async function openCv() {
    if (busy) return;
    // Open the tab synchronously inside the click so popup blockers allow it.
    const popup = window.open('', '_blank');
    setState({ status: 'loading', error: null });
    try {
      const blob = await api(
        `/api/applications/${encodeURIComponent(applicationId)}/cv`,
        { responseType: 'blob' },
      );
      const pdf =
        blob.type === 'application/pdf'
          ? blob
          : new Blob([blob], { type: 'application/pdf' });
      const url = URL.createObjectURL(pdf);
      if (popup && !popup.closed) {
        popup.opener = null;
        popup.location.href = url;
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.click();
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setState({ status: 'idle', error: null });
    } catch (error) {
      popup?.close();
      setState({ status: 'error', error });
    }
  }

  return (
    <div className="cv-open">
      <button
        type="button"
        className="app-button app-button--secondary"
        onClick={openCv}
        aria-disabled={busy || undefined}
      >
        {busy
          ? 'Đang mở CV…'
          : state.status === 'error'
            ? 'Thử mở lại CV'
            : 'Mở CV (PDF)'}
      </button>
      {cvFilename ? <span className="cv-open__file">{cvFilename}</span> : null}
      <p className="cv-open__status" role="status" aria-live="polite">
        {busy ? 'Đang tải CV…' : ''}
      </p>
      {state.status === 'error' ? (
        <p className="cv-open__error" role="alert">
          {describeError(state.error, CV_ERROR_MESSAGES)}
        </p>
      ) : null}
    </div>
  );
}

// Read-only interviewer assessment.
export function AssessmentView({ assessment }) {
  return (
    <dl className="app-facts assessment-view">
      <div>
        <dt>Người phỏng vấn</dt>
        <dd>{assessment.interviewerName}</dd>
      </div>
      <div>
        <dt>Điểm</dt>
        <dd>{assessment.rating}/5</dd>
      </div>
      <div>
        <dt>Đề xuất</dt>
        <dd>
          {RECOMMENDATION_LABELS[assessment.recommendation] ??
            assessment.recommendation}
        </dd>
      </div>
      <div className="assessment-view__wide">
        <dt>Nhận xét</dt>
        <dd className="assessment-view__comments">{assessment.comments}</dd>
      </div>
      <div>
        <dt>Gửi lúc</dt>
        <dd>
          <time dateTime={assessment.submittedAt}>
            {formatDateTime(assessment.submittedAt)}
          </time>
        </dd>
      </div>
    </dl>
  );
}
