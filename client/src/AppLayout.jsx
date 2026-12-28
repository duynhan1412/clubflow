import { useEffect, useRef } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useMatch,
  useNavigate,
} from 'react-router-dom';
import { ROLE_HOMES, useAuth } from './auth/AuthContext.jsx';
import { useCampaignProgress } from './campaignProgress.js';
import { useApiResource } from './components/AsyncState.jsx';
import { StepMark } from './components/StepMark.jsx';
import { ThemeToggle } from './components/ThemeToggle.jsx';

function useExecutiveCampaignId(enabled) {
  const match = useMatch('/executive/campaigns/:campaignId/*');
  const routeId = match?.params.campaignId;
  // The public collection names the current campaign when the URL has no campaign context.
  const { data } = useApiResource(
    enabled && !routeId ? '/api/campaigns' : null,
  );
  // A campaign being created has no steps yet.
  if (!enabled || routeId === 'new') return null;
  return routeId ?? data?.campaigns?.[0]?.id ?? null;
}

const LINKS = {
  Applicant: [
    { to: '/', label: 'Chiến dịch', end: true },
    { to: '/applicant', label: 'Đơn của tôi', end: true },
    { to: '/applicant/notifications', label: 'Thông báo' },
  ],
  Interviewer: [{ to: '/interviewer', label: 'Lịch phỏng vấn của tôi' }],
  Executive: [{ to: '/executive', label: 'Tổng quan', end: true }],
};
const SIGNED_OUT_LINKS = [
  { to: '/', label: 'Chiến dịch', end: true },
  { to: '/signin', label: 'Đăng nhập' },
];

const ROLE_LABELS = {
  Executive: 'Ban điều hành',
  Applicant: 'Ứng viên',
  Interviewer: 'Người phỏng vấn',
};

function BrandMark() {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M22.5 8.2A10.2 10.2 0 1 0 22.5 19.8"
        stroke="currentColor"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <circle cx="20.4" cy="14" r="3.1" fill="currentColor" />
    </svg>
  );
}

function WorkspaceSteps({ progress }) {
  return (
    <>
      <p className="app-nav__campaign">{progress.campaign?.name}</p>
      <ol>
        {progress.steps.map((step) => (
          <li key={step.key}>
            <NavLink to={step.to} end={step.key === 'campaign'}>
              <StepMark state={step.state} number={step.number} />
              <span>
                {step.label}
                <span className="app-step__detail">{step.detail}</span>
              </span>
            </NavLink>
          </li>
        ))}
      </ol>
    </>
  );
}

export function AppLayout() {
  const { status, user, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const navRef = useRef(null);
  const role = status === 'signedIn' ? user?.role : null;
  const progress = useCampaignProgress(
    useExecutiveCampaignId(role === 'Executive'),
  );
  const links =
    status === 'checking'
      ? SIGNED_OUT_LINKS.slice(0, 1)
      : (LINKS[role] ?? SIGNED_OUT_LINKS);

  // On small screens the workspace steps scroll sideways; keep the open one visible.
  const hasSteps = Boolean(progress);
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector('[aria-current="page"]');
    if (current)
      nav.scrollLeft =
        current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
  }, [pathname, hasSteps]);

  async function handleSignOut() {
    // Leave the protected page first so route protection does not redirect to sign-in.
    await navigate('/', { replace: true });
    await signOut();
  }

  // The session check must not swap the layout under an Executive who reloads a page.
  const workspace =
    role === 'Executive' ||
    (status === 'checking' && pathname.startsWith('/executive'));
  return (
    <div className={`app-frame${workspace ? ' app-frame--workspace' : ''}`}>
      <a className="app-skip-link" href="#main-content">
        Bỏ qua điều hướng
      </a>
      <header className="app-header">
        <div className="app-header__inner">
          <Link className="app-brand" to={role ? ROLE_HOMES[role] : '/'}>
            <BrandMark />
            <span>ClubFlow</span>
          </Link>
          <nav
            ref={navRef}
            className={`app-nav${workspace ? ' app-nav--workspace' : ''}`}
            aria-label="Điều hướng chính"
          >
            <ul>
              {links.map((link) => (
                <li key={link.to}>
                  <NavLink to={link.to} end={link.end}>
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            {progress ? <WorkspaceSteps progress={progress} /> : null}
          </nav>
          <div className="app-account">
            {role ? (
              <p className="app-account__name">
                <span>{user.name}</span>
                <span className="app-account__role">
                  {ROLE_LABELS[role] ?? role}
                </span>
              </p>
            ) : null}
            <div className="app-account__actions">
              {role ? (
                <button
                  type="button"
                  className="app-button app-button--secondary"
                  onClick={handleSignOut}
                >
                  Đăng xuất
                </button>
              ) : null}
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>
      <Outlet context={progress} />
    </div>
  );
}
