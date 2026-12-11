import { useNavigate } from "react-router-dom";
import api from "../services/api";
import useRemote from "../hooks/useRemote";
import EmptyState from "../components/EmptyState";
import { basePath, formatDateTime, session } from "../utils/format";

function NotificationsPage() {
  const navigate = useNavigate();
  const prefix = basePath(session().role);

  const notifications = useRemote(
    () => api.get("/api/notifications").then((r) => r.data),
    []
  );

  const list = notifications.data || [];
  const unread = list.filter((n) => !n.read).length;

  const open = async (item) => {
    if (!item.read) {
      try {
        await api.put(`/api/notifications/${item.id}/read`);
      } catch {
        // Ignore; navigation still works.
      }
    }

    if (item.complaintId) {
      navigate(`${prefix}/complaints/${item.complaintId}`);
    } else {
      notifications.reload();
    }
  };

  const markAll = async () => {
    try {
      await api.put("/api/notifications/read-all");
    } finally {
      notifications.reload();
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Notifications</h1>
          <p className="muted">
            {unread > 0 ? `${unread} unread` : "You are all caught up."}
          </p>
        </div>
        {unread > 0 && (
          <button className="btn btn-ghost" onClick={markAll}>Mark all as read</button>
        )}
      </div>

      <section className="card">
        {notifications.error && <p className="banner banner-error">{notifications.error}</p>}

        {!notifications.loading && !notifications.error && list.length === 0 && (
          <EmptyState icon="bell" title="No notifications yet">
            Updates about your complaints will show up here.
          </EmptyState>
        )}

        {list.length > 0 && (
          <ul className="notif-list">
            {list.map((item) => (
              <li key={item.id}>
                <button className={`notif ${item.read ? "" : "unread"}`} onClick={() => open(item)}>
                  <span className="notif-dot" />
                  <span className="notif-text">
                    {item.message}
                    <span className="muted small">{formatDateTime(item.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default NotificationsPage;
