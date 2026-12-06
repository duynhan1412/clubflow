import {
  createBrowserRouter,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import {
  CampaignEditorPage,
  CampaignLandingPage,
  InterviewSetupPage,
  campaignUiRoutes,
} from '../features/campaigns/index.jsx';
import { SchedulePage } from '../features/schedules/index.jsx';
import { AppLayout } from './AppLayout.jsx';
import { useApi, useAuth } from './auth/AuthContext.jsx';
import { RequireRole } from './auth/RequireRole.jsx';
import { ShellMain } from './components/ShellMain.jsx';
import { NotFound, RouteError } from './pages/NotFound.jsx';
import { SignInPage } from './pages/SignInPage.jsx';
import { ApplicantHomePage } from './pages/applicant/ApplicantHomePage.jsx';
import { ApplicationDetailPage } from './pages/applicant/ApplicationDetailPage.jsx';
import { ApplyPage } from './pages/applicant/ApplyPage.jsx';
import { NotificationsPage } from './pages/applicant/NotificationsPage.jsx';
import { ExecutiveHomePage } from './pages/executive/ExecutiveHomePage.jsx';
import { ResultsPage } from './pages/executive/ResultsPage.jsx';
import { ReviewPage } from './pages/executive/ReviewPage.jsx';
import { InterviewerHomePage } from './pages/interviewer/InterviewerHomePage.jsx';
import { applicantRoutes, executiveRoutes, publicRoutes } from './routes.js';

// Adapters translate route params into the props of Nhân's modules and the shared pages.

function LandingRoute() {
  const { campaignId } = useParams();
  const { status, api } = useAuth();
  return (
    <CampaignLandingPage
      key={campaignId ?? 'current'}
      api={api}
      campaignId={campaignId}
      signInPath={publicRoutes.signIn}
      isSignedIn={status === 'signedIn'}
      applyPathForCampaign={(id) => applicantRoutes.apply(id)}
    />
  );
}

function CampaignEditorRoute() {
  const { campaignId } = useParams();
  const api = useApi();
  const navigate = useNavigate();
  return (
    <CampaignEditorPage
      key={campaignId ?? 'new'}
      api={api}
      campaignId={campaignId}
      onNavigate={(path) => navigate(path)}
      getCampaignPath={campaignUiRoutes.campaign}
      getInterviewSetupPath={campaignUiRoutes.interviewSetup}
      reviewPath={campaignId ? executiveRoutes.review(campaignId) : undefined}
      schedulePath={
        campaignId ? executiveRoutes.schedule(campaignId) : undefined
      }
    />
  );
}

function InterviewSetupRoute() {
  const { campaignId } = useParams();
  const [searchParams] = useSearchParams();
  const api = useApi();
  return (
    <InterviewSetupPage
      key={campaignId}
      api={api}
      campaignId={campaignId}
      initialInterviewDate={searchParams.get('interviewDate') ?? undefined}
      campaignPath={executiveRoutes.campaign(campaignId)}
    />
  );
}

function ScheduleRoute() {
  const { campaignId } = useParams();
  const api = useApi();
  return (
    <SchedulePage
      key={campaignId}
      api={api}
      campaignId={campaignId}
      campaignPath={executiveRoutes.campaign(campaignId)}
      interviewSetupPath={executiveRoutes.interviewSetup(campaignId)}
    />
  );
}

function ReviewRoute() {
  const { campaignId } = useParams();
  return <ReviewPage key={campaignId} campaignId={campaignId} />;
}

function ResultsRoute() {
  const { campaignId } = useParams();
  return <ResultsPage key={campaignId} campaignId={campaignId} />;
}

function ApplyRoute() {
  const { campaignId } = useParams();
  const [searchParams] = useSearchParams();
  return (
    <ApplyPage
      key={campaignId}
      campaignId={campaignId}
      initialPositionId={searchParams.get('positionId') ?? ''}
    />
  );
}

function ApplicationDetailRoute() {
  const { applicationId } = useParams();
  return (
    <ApplicationDetailPage key={applicationId} applicationId={applicationId} />
  );
}

/** Our pages sit inside the shell main; Nhân's modules render their own main. */
function shellPage(element) {
  return <ShellMain>{element}</ShellMain>;
}

function protectedPage(role, element) {
  return shellPage(<RequireRole role={role}>{element}</RequireRole>);
}

function protectedModule(role, element) {
  return (
    <RequireRole role={role} ownsMain>
      {element}
    </RequireRole>
  );
}

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          { path: '/', element: <LandingRoute /> },
          { path: '/campaigns/:campaignId', element: <LandingRoute /> },
          { path: '/signin', element: shellPage(<SignInPage />) },
          {
            path: '/campaigns/:campaignId/apply',
            element: protectedPage('Applicant', <ApplyRoute />),
          },
          {
            path: '/applicant',
            element: protectedPage('Applicant', <ApplicantHomePage />),
          },
          {
            path: '/applicant/applications/:applicationId',
            element: protectedPage('Applicant', <ApplicationDetailRoute />),
          },
          {
            path: '/applicant/notifications',
            element: protectedPage('Applicant', <NotificationsPage />),
          },
          {
            path: '/executive',
            element: protectedPage('Executive', <ExecutiveHomePage />),
          },
          {
            path: '/executive/campaigns/new',
            element: protectedModule('Executive', <CampaignEditorRoute />),
          },
          {
            path: '/executive/campaigns/:campaignId',
            element: protectedModule('Executive', <CampaignEditorRoute />),
          },
          {
            path: '/executive/campaigns/:campaignId/interview-setup',
            element: protectedModule('Executive', <InterviewSetupRoute />),
          },
          {
            path: '/executive/campaigns/:campaignId/applications',
            element: protectedPage('Executive', <ReviewRoute />),
          },
          {
            path: '/executive/campaigns/:campaignId/schedule',
            element: protectedModule('Executive', <ScheduleRoute />),
          },
          {
            path: '/executive/campaigns/:campaignId/results',
            element: protectedPage('Executive', <ResultsRoute />),
          },
          {
            path: '/interviewer',
            element: protectedPage('Interviewer', <InterviewerHomePage />),
          },
          { path: '*', element: shellPage(<NotFound />) },
        ],
      },
    ],
  },
]);
