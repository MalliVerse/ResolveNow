import { Link } from "react-router-dom";
import api from "../services/api";
import useRemote from "../hooks/useRemote";
import ComplaintList from "../components/ComplaintList";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import StatCard from "../components/StatCard";
import { isDone, session } from "../utils/format";

function EmployeeDashboard() {
  const { name } = session();

  const complaints = useRemote(() => api.get("/api/complaints").then((r) => r.data), []);

  const list = complaints.data || [];
  const open = list.filter((c) => c.status === "OPEN").length;
  const inProgress = list.filter((c) => c.status === "IN_PROGRESS").length;
  const resolved = list.filter((c) => isDone(c.status)).length;
  const awaiting = list.filter((c) => c.status === "RESOLVED").length;
  const overdue = list.filter((c) => !isDone(c.status) && c.slaStatus === "BREACHED").length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Welcome back, {name.split(" ")[0] || "there"}</h1>
          <p className="muted">Here is where your complaints stand today.</p>
        </div>
        <Link to="/employee/new" className="btn btn-primary">
          <Icon name="plus" size={16} /> New complaint
        </Link>
      </div>

      {complaints.error && <p className="banner banner-error">{complaints.error}</p>}

      <div className="stat-grid">
        <StatCard label="Total submitted" value={list.length} icon="list" to="/employee/complaints" />
        <StatCard label="Open" value={open} tone="info" icon="inbox" to="/employee/complaints?status=OPEN" />
        <StatCard label="In progress" value={inProgress} tone="warn" icon="clock" to="/employee/complaints?status=IN_PROGRESS" />
        <StatCard label="Resolved" value={resolved} tone="success" icon="check" to="/employee/complaints?status=RESOLVED" />
      </div>

      {(awaiting > 0 || overdue > 0) && (
        <section className="card callout">
          <Icon name="alert" size={20} />
          <div>
            {awaiting > 0 && (
              <p>
                <strong>{awaiting}</strong> resolved complaint{awaiting === 1 ? " is" : "s are"} waiting
                for your confirmation.{" "}
                <Link to="/employee/complaints?status=RESOLVED">Review</Link>
              </p>
            )}
            {overdue > 0 && (
              <p>
                <strong>{overdue}</strong> complaint{overdue === 1 ? " has" : "s have"} passed the target
                resolution time.{" "}
                <Link to="/employee/complaints?overdue=true">View</Link>
              </p>
            )}
          </div>
        </section>
      )}

      <section className="card">
        <div className="card-head">
          <h3>Recent complaints</h3>
          <Link to="/employee/complaints" className="link-btn">View all</Link>
        </div>

        {!complaints.loading && list.length === 0 && !complaints.error && (
          <EmptyState title="No complaints yet">
            When something goes wrong, submit a complaint and we will take care of it.
          </EmptyState>
        )}

        {list.length > 0 && <ComplaintList complaints={list.slice(0, 5)} />}
      </section>
    </>
  );
}

export default EmployeeDashboard;
