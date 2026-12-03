import { Link, useRouteError } from 'react-router-dom';
import { ROLE_HOMES, useAuth } from '../auth/AuthContext.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { ShellMain } from '../components/ShellMain.jsx';

function HomeLink() {
  const { user } = useAuth();
  return (
    <p>
      <Link className="app-button" to={ROLE_HOMES[user?.role] ?? '/'}>
        Về trang chủ
      </Link>
    </p>
  );
}

export function NotFound() {
  return (
    <div className="app-stack">
      <PageHeader title="Không tìm thấy trang" eyebrow="Lỗi 404">
        <p>Đường dẫn không tồn tại hoặc đã thay đổi.</p>
      </PageHeader>
      <HomeLink />
    </div>
  );
}

/** Route error boundary rendered inside the shell. */
export function RouteError() {
  const error = useRouteError();
  return (
    <ShellMain>
      <div className="app-stack">
        <PageHeader title="Trang gặp sự cố" eyebrow="Lỗi hiển thị">
          <p>
            Không thể hiển thị trang này. Vui lòng tải lại hoặc quay về trang
            chủ.
          </p>
        </PageHeader>
        {error?.message ? <p className="app-muted">{error.message}</p> : null}
        <HomeLink />
      </div>
    </ShellMain>
  );
}
