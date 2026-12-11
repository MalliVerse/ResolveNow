import { isDone, label, slaText } from "../utils/format";

export function StatusBadge({ status }) {
  return <span className={`badge status-${status}`}>{label(status)}</span>;
}

export function PriorityBadge({ priority }) {
  return (
    <span className={`badge priority-${priority}`}>
      <span className="dot" />
      {label(priority)}
    </span>
  );
}

export function SlaBadge({ complaint }) {
  const tone =
    complaint.slaStatus === "BREACHED"
      ? "breached"
      : complaint.slaStatus === "AT_RISK"
        ? "at-risk"
        : "ok";

  return (
    <span className={`badge sla-${tone}`} title={isDone(complaint.status) ? "Final SLA result" : "Time until the SLA target"}>
      {slaText(complaint)}
    </span>
  );
}
