import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { AsyncState } from '../components/AsyncState.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { ShellMain } from '../components/ShellMain.jsx';
import { NotAllowed } from '../pages/NotAllowed.jsx';

/**
 * Protects a route for one role. `ownsMain` marks children that render their own
 * <main>; the guard's own states are then wrapped in the shell main instead.
 */
export function RequireRole({ role, ownsMain = false, children }) {
  const { status, user, sessionError, retrySession, expired } = useAuth();
  const location = useLocation();
  const wrap = (content) =>
    ownsMain ? <ShellMain>{content}</ShellMain> : content;

  if (status === 'checking') {
    return wrap(
      <>
        <PageHeader
          title={
            sessionError
              ? 'Không kiểm tra được phiên đăng nhập'
              : 'Đang kiểm tra phiên đăng nhập'
          }
        />
        <AsyncState
          status={sessionError ? 'error' : 'loading'}
          error={sessionError}
          onRetry={retrySession}
          loadingLabel="Đang kiểm tra phiên đăng nhập…"
        />
      </>,
    );
  }
  if (status === 'signedOut') {
    const next = `${location.pathname}${location.search}`;
    const reason = expired ? '&reason=expired' : '';
    return (
      <Navigate
        to={`/signin?next=${encodeURIComponent(next)}${reason}`}
        replace
      />
    );
  }
  if (user?.role !== role) return wrap(<NotAllowed />);
  return children;
}
