import { Link, NavLink, Outlet, useMatch, useNavigate } from 'react-router-dom';
import { ROLE_HOMES, useAuth } from './auth/AuthContext.jsx';
import { useApiResource } from './components/AsyncState.jsx';
import { executiveRoutes } from './routes.js';

function useExecutiveCampaignId(enabled) {
  const match = useMatch('/executive/campaigns/:campaignId/*');
  const routeId =
    match?.params.campaignId && match.params.campaignId !== 'new'
      ? match.params.campaignId
      : null;
  // The public collection names the current campaign when the URL has no campaign context.
  const { data } = useApiResource(
    enabled && !routeId ? '/api/campaigns' : null,
  );
  return routeId ?? data?.campaigns?.[0]?.id ?? null;
}

function navLinksFor(role, campaignId) {
  if (role === 'Applicant') {
    return [
      { to: '/', label: 'Chiến dịch', end: true },
      { to: '/applicant', label: 'Đơn của tôi', end: true },
      { to: '/applicant/notifications', label: 'Thông báo' },
    ];
  }
  if (role === 'Interviewer') {
    return [{ to: '/interviewer', label: 'Lịch phỏng vấn của tôi' }];
  }
  if (role === 'Executive') {
    const links = [{ to: '/executive', label: 'Tổng quan', end: true }];
    if (campaignId) {
      links.push(
        {
          to: executiveRoutes.campaign(campaignId),
          label: 'Chiến dịch',
          end: true,
        },
        {
          to: executiveRoutes.interviewSetup(campaignId),
          label: 'Thiết lập phỏng vấn',
        },
        { to: executiveRoutes.review(campaignId), label: 'Duyệt đơn' },
        { to: executiveRoutes.schedule(campaignId), label: 'Xếp lịch' },
        { to: executiveRoutes.results(campaignId), label: 'Kết quả' },
      );
    }
    return links;
  }
  return [
    { to: '/', label: 'Chiến dịch', end: true },
    { to: '/signin', label: 'Đăng nhập' },
  ];
}

const ROLE_LABELS = {
  Executive: 'Ban điều hành',
  Applicant: 'Ứng viên',
  Interviewer: 'Người phỏng vấn',
};

export function AppLayout() {
  const { status, user, signOut } = useAuth();
  const navigate = useNavigate();
  const role = status === 'signedIn' ? user?.role : null;
  const campaignId = useExecutiveCampaignId(role === 'Executive');
  const links =
    status === 'checking'
      ? [{ to: '/', label: 'Chiến dịch', end: true }]
      : navLinksFor(role, campaignId);

  async function handleSignOut() {
    // Leave the protected page first so route protection does not redirect to sign-in.
    await navigate('/', { replace: true });
    await signOut();
  }

  return (
    <div className="app-frame">
      <a className="app-skip-link" href="#main-content">
        Bỏ qua điều hướng
      </a>
      <header className="app-header">
        <div className="app-header__inner">
          <Link className="app-brand" to={role ? ROLE_HOMES[role] : '/'}>
            <span className="app-brand__mark" aria-hidden="true">
              C
            </span>
            <span>ClubFlow</span>
          </Link>
          <nav className="app-nav" aria-label="Điều hướng chính">
            <ul>
              {links.map((link) => (
                <li key={link.to}>
                  <NavLink to={link.to} end={link.end}>
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          {role ? (
            <div className="app-account">
              <p className="app-account__name">
                <span>{user.name}</span>
                <span className="app-account__role">
                  {ROLE_LABELS[role] ?? role}
                </span>
              </p>
              <button
                type="button"
                className="app-button app-button--secondary"
                onClick={handleSignOut}
              >
                Đăng xuất
              </button>
            </div>
          ) : null}
        </div>
      </header>
      <Outlet />
      <footer className="app-footer">
        <div className="app-footer__inner">
          <p>ClubFlow · Tuyển thành viên câu lạc bộ</p>
        </div>
      </footer>
    </div>
  );
}
