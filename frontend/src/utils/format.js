export const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];
export const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
export const CATEGORIES = ["IT", "HR", "Facilities", "Finance", "Security", "Other"];

const LABELS = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

export const label = (value) => LABELS[value] || value || "";

export const isDone = (status) => status === "RESOLVED" || status === "CLOSED";

// The backend sends LocalDateTime strings without a zone and with up to
// 6 fractional digits. Trim to milliseconds so every browser parses them.
export function parseDate(value) {
  if (!value) return null;
  const date = new Date(String(value).replace(/(\.\d{3})\d+/, "$1"));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTime(value) {
  const date = parseDate(value);
  if (!date) return "—";
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDate(value) {
  const date = parseDate(value);
  if (!date) return "—";
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function timeAgo(value) {
  const date = parseDate(value);
  if (!date) return "";

  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return formatDate(value);
}

export function formatDuration(totalMinutes) {
  const minutes = Math.abs(Math.round(totalMinutes));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

// Text for the SLA badge of one complaint
export function slaText(complaint) {
  const { slaStatus, slaMinutesRemaining, status } = complaint;

  if (isDone(status)) {
    return slaStatus === "MET" ? "SLA met" : "SLA missed";
  }

  if (slaMinutesRemaining == null) return "No SLA";

  if (slaMinutesRemaining < 0) {
    return `Overdue ${formatDuration(slaMinutesRemaining)}`;
  }

  return `${formatDuration(slaMinutesRemaining)} left`;
}

export function initials(name) {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export function session() {
  return {
    token: localStorage.getItem("token"),
    role: localStorage.getItem("role"),
    name: localStorage.getItem("name") || "",
    email: localStorage.getItem("email") || "",
    id: localStorage.getItem("id"),
  };
}

export const basePath = (role) => (role === "ADMIN" ? "/admin" : "/employee");
