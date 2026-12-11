import Icon from "./Icon";
import { formatDateTime } from "../utils/format";

const ICONS = {
  CREATED: "plus",
  UPDATED: "edit",
  STATUS_CHANGED: "refresh",
  PRIORITY_CHANGED: "trending",
  ASSIGNED: "user",
  COMMENT_ADDED: "send",
  SLA_BREACHED: "alert",
};

export default function Timeline({ entries }) {
  if (entries.length === 0) {
    return <p className="muted small">No activity yet.</p>;
  }

  return (
    <ol className="timeline">
      {entries.map((entry) => (
        <li key={entry.id} className={`tl-item tl-${entry.action}`}>
          <span className="tl-icon">
            <Icon name={ICONS[entry.action] || "clock"} size={14} />
          </span>
          <div>
            <p>{entry.details}</p>
            <span className="muted small">
              {entry.actorName} · {formatDateTime(entry.createdAt)}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}
