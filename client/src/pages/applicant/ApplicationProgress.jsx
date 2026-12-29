import { StepMark } from '../../components/StepMark.jsx';

const REVIEW_STEPS = {
  Submitted: { state: 'current', detail: 'Đang chờ xét' },
  Shortlisted: { state: 'done', detail: 'Vào phỏng vấn' },
  Rejected: { state: 'failed', detail: 'Không được chọn' },
};
const RESULT_STEPS = {
  Pass: { state: 'done', detail: 'Đạt' },
  Fail: { state: 'failed', detail: 'Không đạt' },
};

/** Where one application stands, from the fields its owner may already see. */
export function ApplicationProgress({ application }) {
  const { status, interview, result } = application;
  const rejected = status === 'Rejected';
  const waiting = { state: 'todo', detail: rejected ? 'Không áp dụng' : '' };
  const steps = [
    { label: 'Nộp đơn', state: 'done', detail: 'Đã nhận' },
    { label: 'Xét đơn', ...REVIEW_STEPS[status] },
    {
      label: 'Phỏng vấn',
      ...(interview
        ? { state: 'done', detail: 'Đã có lịch' }
        : status === 'Shortlisted'
          ? { state: 'current', detail: 'Chờ xác nhận lịch' }
          : waiting),
    },
    {
      label: 'Kết quả',
      ...(RESULT_STEPS[result] ??
        (interview ? { state: 'current', detail: 'Chờ công bố' } : waiting)),
    },
  ];
  return (
    <ol className="application-progress" aria-label="Tiến trình của đơn">
      {steps.map((step, index) => (
        <li key={step.label}>
          <StepMark state={step.state} number={index + 1} />
          <span>
            <strong>{step.label}</strong>
            <span className="app-muted">{step.detail}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
