import { useEffect, useRef, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { ROLE_HOMES, useAuth } from '../auth/AuthContext.jsx';
import {
  ErrorSummary,
  FieldError,
  fieldErrorId,
  fieldId,
} from '../components/AsyncState.jsx';
import { PageHeader } from '../components/PageHeader.jsx';

const FIELD_LABELS = { email: 'Email', password: 'Mật khẩu' };

/** Returns `next` only when the signed-in role may open it. */
export function allowedReturnPath(next, role) {
  if (
    typeof next !== 'string' ||
    !next.startsWith('/') ||
    next.startsWith('//')
  )
    return null;
  const pathname = next.split(/[?#]/)[0];
  const within = (prefix) =>
    pathname === prefix || pathname.startsWith(`${prefix}/`);
  if (role === 'Executive' && within('/executive')) return next;
  if (role === 'Interviewer' && within('/interviewer')) return next;
  if (
    role === 'Applicant' &&
    (within('/applicant') || /^\/campaigns\/[^/]+\/apply$/.test(pathname))
  )
    return next;
  return null;
}

function validate(values) {
  const fieldErrors = {};
  if (!values.email.trim()) fieldErrors.email = 'Nhập email của bạn.';
  if (!values.password) fieldErrors.password = 'Nhập mật khẩu.';
  return fieldErrors;
}

export function SignInPage() {
  const { status, user, signIn } = useAuth();
  const [searchParams] = useSearchParams();
  // C1's public Apply link uses `returnTo`; route protection uses `next`.
  const next = searchParams.get('next') ?? searchParams.get('returnTo');
  const [values, setValues] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const summaryRef = useRef(null);

  useEffect(() => {
    if (error) summaryRef.current?.focus();
  }, [error]);

  if (status === 'signedIn' && user) {
    return (
      <Navigate
        to={allowedReturnPath(next, user.role) ?? ROLE_HOMES[user.role] ?? '/'}
        replace
      />
    );
  }

  function update(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    const fieldErrors = validate(values);
    if (Object.keys(fieldErrors).length) {
      setError({
        code: 'VALIDATION_FAILED',
        message: 'Vui lòng kiểm tra các trường được đánh dấu.',
        fieldErrors,
      });
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await signIn(values.email.trim(), values.password);
      // The signed-in state above redirects to `next` or the role home.
    } catch (caught) {
      if (caught.code === 'INVALID_CREDENTIALS') {
        setError({
          code: caught.code,
          message: 'Email hoặc mật khẩu không đúng. Vui lòng thử lại.',
          fieldErrors: {},
        });
        setValues((current) => ({ ...current, password: '' }));
      } else {
        setError(caught);
      }
      setSubmitting(false);
    }
  }

  const fieldErrors = error?.fieldErrors ?? {};
  const describedBy = (name) =>
    fieldErrors[name] ? fieldErrorId(name) : undefined;

  return (
    <div className="signin-page app-stack app-stack--page">
      <PageHeader title="Đăng nhập">
        <p>
          Đăng nhập bằng tài khoản ClubFlow để ứng tuyển, duyệt đơn hoặc xem
          lịch phỏng vấn.
        </p>
      </PageHeader>
      {searchParams.get('reason') === 'expired' && !error ? (
        <p className="app-notice app-notice--warning" role="status">
          Phiên đăng nhập đã hết hạn hoặc không còn hợp lệ. Vui lòng đăng nhập
          lại để tiếp tục.
        </p>
      ) : null}
      <form
        className="app-card app-form"
        onSubmit={handleSubmit}
        noValidate
        aria-busy={submitting}
      >
        <ErrorSummary
          ref={summaryRef}
          error={error}
          fieldLabels={FIELD_LABELS}
        />
        <div className="app-field">
          <label htmlFor={fieldId('email')}>Email</label>
          <input
            id={fieldId('email')}
            name="email"
            type="email"
            autoComplete="username"
            inputMode="email"
            value={values.email}
            onChange={update}
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={describedBy('email')}
            required
          />
          <FieldError name="email" message={fieldErrors.email} />
        </div>
        <div className="app-field">
          <label htmlFor={fieldId('password')}>Mật khẩu</label>
          <input
            id={fieldId('password')}
            name="password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={update}
            aria-invalid={fieldErrors.password ? true : undefined}
            aria-describedby={describedBy('password')}
            required
          />
          <FieldError name="password" message={fieldErrors.password} />
        </div>
        <button type="submit" className="app-button" disabled={submitting}>
          {submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
    </div>
  );
}
