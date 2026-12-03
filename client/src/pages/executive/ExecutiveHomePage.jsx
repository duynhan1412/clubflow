import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.jsx';
import { AsyncState, useApiResource } from '../../components/AsyncState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { formatCalendarDate } from '../../components/format.js';
import { executiveRoutes, publicRoutes } from '../../routes.js';
import './executive-home.css';

const hasNoCampaigns = (data) => !data?.campaigns?.length;

function CampaignTasks({ campaign }) {
  const tasks = [
    {
      to: executiveRoutes.campaign(campaign.id),
      title: 'Chỉnh sửa chiến dịch',
      text: 'Nội dung, ban, vị trí và công bố.',
    },
    {
      to: executiveRoutes.interviewSetup(campaign.id),
      title: 'Thiết lập phỏng vấn',
      text: 'Ngày, thời lượng, người phỏng vấn và phòng.',
    },
    {
      to: executiveRoutes.review(campaign.id),
      title: 'Duyệt đơn ứng tuyển',
      text: 'Lọc, xem chi tiết và quyết định từng đơn.',
    },
    {
      to: executiveRoutes.schedule(campaign.id),
      title: 'Xếp lịch phỏng vấn',
      text: 'Tạo, sửa và xác nhận lịch.',
    },
    {
      to: executiveRoutes.results(campaign.id),
      title: 'Kết quả',
      text: 'Ghi nhận Pass/Fail và công bố cho ứng viên.',
    },
  ];
  return (
    <article
      className="app-card app-stack"
      aria-labelledby={`campaign-${campaign.id}-heading`}
    >
      <div className="exec-campaign__heading">
        <p className="app-muted">{campaign.hostClub}</p>
        <h2 id={`campaign-${campaign.id}-heading`}>{campaign.name}</h2>
        <span className="app-badge app-badge--published">
          {campaign.status}
        </span>
      </div>
      <dl className="app-facts">
        <div>
          <dt>Nhận đơn</dt>
          <dd>
            {formatCalendarDate(campaign.opensOn)} –{' '}
            {formatCalendarDate(campaign.closesOn)}
          </dd>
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
      <h3>Công việc của chiến dịch</h3>
      <ul className="exec-tasks">
        {tasks.map((task) => (
          <li key={task.to}>
            <Link className="exec-task" to={task.to}>
              <strong>{task.title}</strong>
              <span>{task.text}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p>
        <Link to={publicRoutes.campaign(campaign.id)}>
          Xem trang công khai của chiến dịch
        </Link>
      </p>
    </article>
  );
}

export function ExecutiveHomePage() {
  const { user } = useAuth();
  const resource = useApiResource('/api/campaigns', {
    isEmpty: hasNoCampaigns,
  });

  return (
    <div className="app-stack">
      <PageHeader title="Tổng quan Ban điều hành" eyebrow={user?.name}>
        <p>Chọn công việc cho chiến dịch hiện tại hoặc tạo chiến dịch mới.</p>
        <p>
          <Link className="app-button" to={executiveRoutes.newCampaign}>
            Tạo chiến dịch mới
          </Link>
        </p>
      </PageHeader>
      <section className="app-stack" aria-label="Chiến dịch hiện tại">
        <AsyncState
          status={resource.status}
          error={resource.error}
          onRetry={resource.retry}
          loadingLabel="Đang tải chiến dịch hiện tại…"
          emptyTitle="Chưa có chiến dịch được công bố"
          emptyMessage="Tạo chiến dịch mới, hoàn thiện nội dung và công bố để bắt đầu nhận đơn."
        >
          {resource.data?.campaigns?.map((campaign) => (
            <CampaignTasks key={campaign.id} campaign={campaign} />
          ))}
        </AsyncState>
      </section>
    </div>
  );
}
