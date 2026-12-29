import { Link } from 'react-router-dom';
import { AsyncState, useApiResource } from '../../components/AsyncState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import {
  RESULT_LABELS,
  formatDateTime,
  formatInterview,
  statusBadgeClass,
} from '../../components/format.js';
import { applicantRoutes, publicRoutes } from '../../routes.js';
import { ApplicationProgress } from './ApplicationProgress.jsx';
import './applicant.css';

const newestFirst = (applications = []) =>
  applications.toSorted((a, b) => b.submittedAt.localeCompare(a.submittedAt));
const hasNoApplications = (data) => !data?.applications?.length;

function CurrentCampaignLinks() {
  const campaigns = useApiResource('/api/campaigns', {
    isEmpty: (data) => !data?.campaigns?.length,
  });
  const campaign = campaigns.data?.campaigns?.[0];
  return (
    <section
      className="app-card app-stack"
      aria-labelledby="apply-more-heading"
    >
      <h2 id="apply-more-heading">Ứng tuyển thêm vị trí</h2>
      <AsyncState
        status={campaigns.status}
        error={campaigns.error}
        onRetry={campaigns.retry}
        loadingLabel="Đang tải chiến dịch hiện tại…"
        emptyTitle="Chưa có chiến dịch đang công bố"
        emptyMessage="Khi câu lạc bộ công bố chiến dịch mới, bạn có thể ứng tuyển tại đây."
      >
        {campaign ? (
          <>
            <p>
              Mỗi vị trí được xét riêng. Bạn có thể xem các vị trí của{' '}
              <strong>{campaign.name}</strong> và nộp đơn cho vị trí khác.
            </p>
            <div className="app-actions">
              <Link
                className="app-button"
                to={applicantRoutes.apply(campaign.id)}
              >
                Nộp đơn mới
              </Link>
              <Link
                className="app-button app-button--secondary"
                to={publicRoutes.campaign(campaign.id)}
              >
                Xem các vị trí
              </Link>
            </div>
          </>
        ) : null}
      </AsyncState>
    </section>
  );
}

function ApplicationCard({ application }) {
  const interview = formatInterview(application.interview);
  return (
    <li className="app-card applicant-card">
      <div className="app-section-heading">
        <div>
          <h3>{application.positionTitle}</h3>
          <p className="app-muted">
            Đơn {application.id} của {application.campaignName}
          </p>
        </div>
        <span className={statusBadgeClass(application.status)}>
          {application.status}
        </span>
      </div>
      <ApplicationProgress application={application} />
      <dl className="app-facts">
        <div>
          <dt>Ngày nộp</dt>
          <dd>{formatDateTime(application.submittedAt)}</dd>
        </div>
        <div>
          <dt>Lịch phỏng vấn</dt>
          <dd>{interview ?? 'Chưa có lịch phỏng vấn xác nhận'}</dd>
        </div>
        {application.result ? (
          <div>
            <dt>Kết quả</dt>
            <dd>
              <span className={statusBadgeClass(application.result)}>
                {RESULT_LABELS[application.result] ?? application.result}
              </span>
            </dd>
          </div>
        ) : null}
      </dl>
      <p>
        <Link
          className="app-button app-button--secondary"
          to={applicantRoutes.application(application.id)}
        >
          Xem chi tiết
          <span className="app-visually-hidden"> đơn {application.id}</span>
        </Link>
      </p>
    </li>
  );
}

export function ApplicantHomePage() {
  const applications = useApiResource('/api/me/applications', {
    isEmpty: hasNoApplications,
  });

  return (
    <div className="app-stack app-stack--page">
      <PageHeader title="Đơn ứng tuyển của tôi">
        <p>
          Theo dõi trạng thái, lịch phỏng vấn đã xác nhận và kết quả của từng
          đơn.
        </p>
      </PageHeader>
      <section className="app-stack" aria-labelledby="applications-heading">
        <h2 id="applications-heading">Danh sách đơn</h2>
        <AsyncState
          status={applications.status}
          error={applications.error}
          onRetry={applications.retry}
          loadingLabel="Đang tải đơn ứng tuyển…"
          emptyTitle="Bạn chưa nộp đơn nào"
          emptyMessage="Chọn một vị trí trong chiến dịch đang mở để bắt đầu ứng tuyển."
          emptyAction={
            <Link className="app-button" to={publicRoutes.home}>
              Xem chiến dịch tuyển thành viên
            </Link>
          }
        >
          <ul className="app-list">
            {newestFirst(applications.data?.applications).map((application) => (
              <ApplicationCard key={application.id} application={application} />
            ))}
          </ul>
        </AsyncState>
      </section>
      <CurrentCampaignLinks />
    </div>
  );
}
