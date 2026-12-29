import { Link, useOutletContext } from 'react-router-dom';
import { AsyncState, useApiResource } from '../../components/AsyncState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { StepMark } from '../../components/StepMark.jsx';
import {
  formatCalendarDate,
  formatShortDate,
} from '../../components/format.js';
import { executiveRoutes, publicRoutes } from '../../routes.js';
import './executive-home.css';

const hasNoCampaigns = (data) => !data?.campaigns?.length;

function NextStep({ progress }) {
  if (!progress?.next)
    return (
      <AsyncState
        status={progress?.error ? 'error' : 'loading'}
        error={progress?.error}
        onRetry={progress?.retry}
        loadingLabel="Đang kiểm tra tiến độ chiến dịch…"
      />
    );
  const { title, text, to, action } = progress.next;
  return (
    <section className="exec-next" aria-labelledby="exec-next-heading">
      <p className="exec-next__label">Việc tiếp theo</p>
      <h3 id="exec-next-heading">{title}</h3>
      <p className="exec-next__text">{text}</p>
      <Link className="app-button" to={to}>
        {action}
      </Link>
    </section>
  );
}

function CampaignOverview({ campaign, progress }) {
  return (
    <article
      className="app-card app-stack app-stack--page"
      aria-labelledby={`campaign-${campaign.id}-heading`}
    >
      <div className="app-section-heading">
        <div>
          <h2 id={`campaign-${campaign.id}-heading`}>{campaign.name}</h2>
          <p className="app-muted">{campaign.hostClub}</p>
        </div>
        <span className="app-badge app-badge--published">Đã công bố</span>
      </div>
      <NextStep progress={progress} />
      {progress ? (
        <section className="app-stack" aria-labelledby="exec-steps-heading">
          <h3 id="exec-steps-heading">Các bước của chiến dịch</h3>
          <ol className="exec-steps">
            {progress.steps.map((step) => (
              <li key={step.key}>
                <Link to={step.to}>
                  <StepMark state={step.state} number={step.number} />
                  <span>
                    <strong>{step.label}</strong>
                    <span className="exec-steps__detail">{step.detail}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      <dl className="app-facts">
        <div>
          <dt>Mở đơn</dt>
          <dd>{formatCalendarDate(campaign.opensOn)}</dd>
        </div>
        <div>
          <dt>Đóng đơn</dt>
          <dd>{formatCalendarDate(campaign.closesOn)}</dd>
        </div>
        <div>
          <dt>Ngày phỏng vấn</dt>
          <dd>{formatCalendarDate(campaign.interviewDate)}</dd>
        </div>
        <div>
          <dt>Mã chiến dịch</dt>
          <dd>{campaign.id}</dd>
        </div>
      </dl>
      <p>
        <Link to={publicRoutes.campaign(campaign.id)}>
          Xem trang công khai của chiến dịch
        </Link>
      </p>
    </article>
  );
}

function campaignPeriod({ opensOn, closesOn }) {
  if (!opensOn && !closesOn) return 'Chưa đặt ngày nhận đơn';
  return `Nhận đơn ${opensOn ? formatShortDate(opensOn) : 'chưa đặt'}–${closesOn ? formatShortDate(closesOn) : 'chưa đặt'}`;
}

/** Drafts and earlier campaigns; the current one has its own overview above. */
function OtherCampaigns({ currentId }) {
  const resource = useApiResource('/api/executive/campaigns');
  const campaigns = (resource.data?.campaigns ?? []).filter(
    ({ id }) => id !== currentId,
  );
  if (resource.status === 'success' && !campaigns.length) return null;
  return (
    <section className="app-stack" aria-labelledby="other-campaigns-heading">
      <h2 id="other-campaigns-heading">Chiến dịch khác</h2>
      <AsyncState
        status={resource.status}
        error={resource.error}
        onRetry={resource.retry}
        loadingLabel="Đang tải các chiến dịch khác…"
      >
        <ul className="exec-campaigns">
          {campaigns.map((campaign) => {
            const draft = campaign.status === 'Draft';
            return (
              <li key={campaign.id}>
                <Link to={executiveRoutes.campaign(campaign.id)}>
                  <span className="exec-campaigns__name">
                    <strong>{campaign.name || campaign.id}</strong>
                    <span className="app-muted">
                      {campaignPeriod(campaign)}
                    </span>
                  </span>
                  <span
                    className={`app-badge app-badge--${draft ? 'draft' : 'published'}`}
                  >
                    {draft ? 'Bản nháp' : 'Đã công bố'}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </AsyncState>
    </section>
  );
}

export function ExecutiveHomePage() {
  // The shell already tracks the current campaign's progress for its navigation.
  const progress = useOutletContext();
  const resource = useApiResource('/api/campaigns', {
    isEmpty: hasNoCampaigns,
  });

  return (
    <div className="app-stack app-stack--page">
      <PageHeader
        title="Tổng quan Ban điều hành"
        aside={
          <Link
            className="app-button app-button--secondary"
            to={executiveRoutes.newCampaign}
          >
            Tạo chiến dịch mới
          </Link>
        }
      />
      <AsyncState
        status={resource.status}
        error={resource.error}
        onRetry={resource.retry}
        loadingLabel="Đang tải chiến dịch hiện tại…"
        emptyTitle="Chưa có chiến dịch được công bố"
        emptyMessage="Tạo chiến dịch mới, hoàn thiện nội dung và công bố để bắt đầu nhận đơn."
      >
        {resource.data?.campaigns?.map((campaign, index) => (
          <CampaignOverview
            key={campaign.id}
            campaign={campaign}
            progress={index === 0 ? progress : null}
          />
        ))}
      </AsyncState>
      {resource.status === 'loading' ? null : (
        <OtherCampaigns currentId={resource.data?.campaigns?.[0]?.id} />
      )}
    </div>
  );
}
