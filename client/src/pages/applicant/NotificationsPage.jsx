import { Link } from 'react-router-dom';
import { AsyncState, useApiResource } from '../../components/AsyncState.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { formatDateTime } from '../../components/format.js';
import { applicantRoutes } from '../../routes.js';
import './applicant.css';

const hasNoNotifications = (data) => !data?.notifications?.length;

export function NotificationsPage() {
  const resource = useApiResource('/api/me/notifications', {
    isEmpty: hasNoNotifications,
  });

  return (
    <div className="app-stack">
      <PageHeader title="Thông báo" eyebrow="Kết quả ứng tuyển">
        <p>
          Mỗi đơn nhận một thông báo riêng khi câu lạc bộ công bố kết quả. Thông
          báo chỉ hiển thị trong ClubFlow.
        </p>
        <p>
          <Link to={applicantRoutes.home}>← Quay lại đơn của tôi</Link>
        </p>
      </PageHeader>
      <section className="app-stack" aria-labelledby="notifications-heading">
        <h2 id="notifications-heading">Thông báo mới nhất</h2>
        <AsyncState
          status={resource.status}
          error={resource.error}
          onRetry={resource.retry}
          loadingLabel="Đang tải thông báo…"
          emptyTitle="Chưa có thông báo"
          emptyMessage="Bạn sẽ nhận thông báo tại đây khi kết quả của một đơn được công bố."
        >
          <ol className="app-list">
            {resource.data?.notifications?.map((notification) => (
              <li key={notification.id} className="app-card notification-card">
                <h3>{notification.positionTitle}</h3>
                <p>{notification.message}</p>
                <p className="app-muted">
                  <time dateTime={notification.createdAt}>
                    {formatDateTime(notification.createdAt)}
                  </time>
                  {' · '}
                  <Link
                    to={applicantRoutes.application(notification.applicationId)}
                  >
                    Xem đơn {notification.applicationId}
                  </Link>
                </p>
              </li>
            ))}
          </ol>
        </AsyncState>
      </section>
    </div>
  );
}
