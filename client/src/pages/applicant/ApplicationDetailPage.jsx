import { Link } from 'react-router-dom';
import { AsyncState, useApiResource } from '../../components/AsyncState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import {
  RESULT_LABELS,
  formatCalendarDate,
  formatDateTime,
  formatInterview,
  statusBadgeClass,
} from '../../components/format.js';
import { applicantRoutes, publicRoutes } from '../../routes.js';
import { ApplicationProgress } from './ApplicationProgress.jsx';
import './applicant.css';

function TextBlock({ title, value, emptyText = 'Không có' }) {
  return (
    <div className="applicant-text-block">
      <h3>{title}</h3>
      <p className={value ? 'applicant-prewrap' : 'app-muted'}>
        {value || emptyText}
      </p>
    </div>
  );
}

function AvailabilityList({ campaignId, slotIds }) {
  const campaign = useApiResource(
    campaignId ? `/api/campaigns/${encodeURIComponent(campaignId)}` : null,
  );
  const slots = campaign.data?.campaign?.availabilitySlots ?? [];
  const byId = new Map(slots.map((slot) => [slot.id, slot]));
  if (!slotIds?.length)
    return <p className="app-muted">Không có khung giờ nào được chọn.</p>;
  return (
    <>
      {campaign.status === 'error' ? (
        <div className="app-notice app-notice--warning" role="alert">
          <p>
            Không tải được giờ của từng khung; đang hiển thị mã khung giờ.{' '}
            {campaign.error?.message}
          </p>
          <button
            type="button"
            className="app-button app-button--secondary"
            onClick={campaign.retry}
          >
            Thử lại
          </button>
        </div>
      ) : null}
      {campaign.data?.campaign?.interviewDate ? (
        <p>
          Ngày phỏng vấn dự kiến:{' '}
          {formatCalendarDate(campaign.data.campaign.interviewDate)}
        </p>
      ) : null}
      <ul className="app-chip-list">
        {slotIds.map((slotId) => {
          const slot = byId.get(slotId);
          return (
            <li key={slotId}>{slot ? `${slot.start}–${slot.end}` : slotId}</li>
          );
        })}
      </ul>
    </>
  );
}

function ApplicationDetail({ application }) {
  const interview = formatInterview(application.interview);
  return (
    <div className="app-stack">
      <section
        className="app-card app-stack"
        aria-labelledby="overview-heading"
      >
        <h2 id="overview-heading">Tổng quan</h2>
        <ApplicationProgress application={application} />
        <dl className="app-facts">
          <div>
            <dt>Chiến dịch</dt>
            <dd>{application.campaignName}</dd>
          </div>
          <div>
            <dt>Vị trí</dt>
            <dd>{application.positionTitle}</dd>
          </div>
          <div>
            <dt>Trạng thái</dt>
            <dd>
              <span className={statusBadgeClass(application.status)}>
                {application.status}
              </span>
            </dd>
          </div>
          <div>
            <dt>Ngày nộp</dt>
            <dd>{formatDateTime(application.submittedAt)}</dd>
          </div>
          <div>
            <dt>Lịch phỏng vấn</dt>
            <dd>{interview ?? 'Chưa có lịch phỏng vấn xác nhận'}</dd>
          </div>
          <div>
            <dt>Kết quả</dt>
            <dd>
              {application.result ? (
                <span className={statusBadgeClass(application.result)}>
                  {RESULT_LABELS[application.result] ?? application.result}
                </span>
              ) : (
                'Chưa công bố'
              )}
            </dd>
          </div>
        </dl>
      </section>

      <section className="app-card app-stack" aria-labelledby="student-heading">
        <h2 id="student-heading">Thông tin sinh viên</h2>
        <dl className="app-facts">
          <div>
            <dt>Họ và tên</dt>
            <dd>{application.student?.name}</dd>
          </div>
          <div>
            <dt>Mã số sinh viên</dt>
            <dd>{application.student?.studentId}</dd>
          </div>
          <div>
            <dt>Ngành học</dt>
            <dd>{application.student?.major}</dd>
          </div>
          <div>
            <dt>Năm học</dt>
            <dd>Năm {application.student?.year}</dd>
          </div>
          <div>
            <dt>Số điện thoại</dt>
            <dd>{application.student?.phone}</dd>
          </div>
          <div>
            <dt>Tệp CV</dt>
            <dd>{application.cvFilename}</dd>
          </div>
        </dl>
      </section>

      <section className="app-card app-stack" aria-labelledby="answers-heading">
        <h2 id="answers-heading">Nội dung đơn</h2>
        <TextBlock title="Kinh nghiệm" value={application.experience} />
        <TextBlock title="Kỹ năng" value={application.skills} />
        <TextBlock title="Lý do ứng tuyển" value={application.statement} />
      </section>

      <section
        className="app-card app-stack"
        aria-labelledby="availability-heading"
      >
        <h2 id="availability-heading">Khung giờ có thể phỏng vấn</h2>
        <AvailabilityList
          campaignId={application.campaignId}
          slotIds={application.availabilitySlotIds}
        />
      </section>
    </div>
  );
}

export function ApplicationDetailPage({ applicationId }) {
  const resource = useApiResource(
    `/api/me/applications/${encodeURIComponent(applicationId)}`,
  );
  const application = resource.data?.application;

  return (
    <div className="app-stack app-stack--page">
      <PageHeader
        title={
          application
            ? `Đơn ${application.id}: ${application.positionTitle}`
            : `Đơn ${applicationId}`
        }
      >
        <p className="app-actions">
          <Link to={applicantRoutes.home}>Quay lại danh sách đơn</Link>
          {application ? (
            <Link to={publicRoutes.campaign(application.campaignId)}>
              Xem chiến dịch
            </Link>
          ) : null}
        </p>
      </PageHeader>
      <AsyncState
        status={resource.status}
        error={resource.error}
        onRetry={resource.retry}
        loadingLabel="Đang tải chi tiết đơn…"
      >
        {application ? <ApplicationDetail application={application} /> : null}
      </AsyncState>
    </div>
  );
}
