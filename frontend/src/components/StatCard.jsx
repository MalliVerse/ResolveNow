import { Link } from "react-router-dom";
import Icon from "./Icon";

export default function StatCard({ label, value, hint, tone = "primary", icon, to }) {
  const content = (
    <>
      <div className={`stat-icon tone-${tone}`}>
        <Icon name={icon} size={20} />
      </div>
      <div className="stat-body">
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        {hint && <span className="stat-hint">{hint}</span>}
      </div>
    </>
  );

  if (to) {
    return (
      <Link to={to} className="stat-card stat-link">
        {content}
      </Link>
    );
  }

  return <div className="stat-card">{content}</div>;
}
