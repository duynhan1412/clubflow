import { Link } from 'react-router-dom';
import { ROLE_HOMES, useAuth } from '../auth/AuthContext.jsx';
import { PageHeader } from '../components/PageHeader.jsx';

export function NotAllowed() {
  const { user } = useAuth();
  const home = ROLE_HOMES[user?.role] ?? '/';
  return (
    <div className="app-stack">
      <PageHeader
        title="Bạn không có quyền mở trang này"
        eyebrow="Truy cập bị từ chối"
      >
        <p>
          Trang này dành cho vai trò khác. Bạn đang đăng nhập với tên{' '}
          <strong>{user?.name}</strong>.
        </p>
      </PageHeader>
      <p>
        <Link className="app-button" to={home}>
          Về trang của tôi
        </Link>
      </p>
    </div>
  );
}
