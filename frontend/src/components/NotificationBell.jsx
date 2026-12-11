import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import Icon from "./Icon";
import { basePath, session, timeAgo } from "../utils/format";

export default function NotificationBell() {
  const [count, setCount] = useState(0);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const wrapper = useRef(null);
  const navigate = useNavigate();
  const prefix = basePath(session().role);

  const refreshCount = useCallback(async () => {
    try {
      const response = await api.get("/api/notifications/unread-count");
      setCount(response.data.count);
    } catch {
      // The bell is not critical; ignore temporary failures.
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const poll = () => {
      api
        .get("/api/notifications/unread-count")
        .then((response) => {
          if (!cancelled) setCount(response.data.count);
        })
        .catch(() => {
          // The bell is not critical; ignore temporary failures.
        });
    };

    poll();
    const timer = setInterval(poll, 30000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const onClick = (event) => {
      if (wrapper.current && !wrapper.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const toggle = async () => {
    const next = !open;
    setOpen(next);

    if (next) {
      try {
        const response = await api.get("/api/notifications");
        setItems(response.data.slice(0, 8));
      } catch {
        setItems([]);
      }
      refreshCount();
    }
  };

  const openItem = async (item) => {
    setOpen(false);

    if (!item.read) {
      try {
        await api.put(`/api/notifications/${item.id}/read`);
      } catch {
        // Ignore; the notification stays unread.
      }
      refreshCount();
    }

    if (item.complaintId) {
      navigate(`${prefix}/complaints/${item.complaintId}`);
    }
  };

  const markAll = async () => {
    try {
      await api.put("/api/notifications/read-all");
      setItems((current) => current.map((item) => ({ ...item, read: true })));
      setCount(0);
    } catch {
      // Ignore.
    }
  };

  return (
    <div className="bell" ref={wrapper}>
      <button
        className="icon-btn"
        onClick={toggle}
        aria-label={`Notifications${count > 0 ? `, ${count} unread` : ""}`}
        aria-expanded={open}
      >
        <Icon name="bell" size={20} />
        {count > 0 && <span className="bell-count">{count > 99 ? "99+" : count}</span>}
      </button>

      {open && (
        <div className="bell-panel">
          <div className="bell-head">
            <strong>Notifications</strong>
            {count > 0 && (
              <button className="link-btn" onClick={markAll}>
                Mark all read
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="muted small bell-empty">You are all caught up.</p>
          ) : (
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    className={`bell-item ${item.read ? "" : "unread"}`}
                    onClick={() => openItem(item)}
                  >
                    <span>{item.message}</span>
                    <span className="muted small">{timeAgo(item.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button
            className="bell-foot"
            onClick={() => {
              setOpen(false);
              navigate(`${prefix}/notifications`);
            }}
          >
            View all notifications
          </button>
        </div>
      )}
    </div>
  );
}
