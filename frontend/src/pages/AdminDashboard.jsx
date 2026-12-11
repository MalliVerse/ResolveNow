import { Link } from "react-router-dom";
import api from "../services/api";
import useRemote from "../hooks/useRemote";
import { BarList, Donut, TrendChart } from "../components/Charts";
import { PRIORITY_COLORS, STATUS_COLORS } from "../utils/chartColors";
import ComplaintList from "../components/ComplaintList";
import EmptyState from "../components/EmptyState";
import StatCard from "../components/StatCard";
import { PRIORITIES, STATUSES, isDone, label, session } from "../utils/format";

function AdminDashboard() {
  const { name } = session();

  const analytics = useRemote(() => api.get("/api/admin/analytics").then((r) => r.data), []);
  const complaints = useRemote(
    () => api.get("/api/complaints", { params: { sort: "sla" } }).then((r) => r.data),
    []
  );

  const a = analytics.data;

  const attention = (complaints.data || [])
    .filter((c) => !isDone(c.status) && (c.slaStatus !== "ON_TRACK" || !c.assignedTo))
    .slice(0, 6);

  const hours = (value) => (value == null ? "—" : `${value}h`);
  const percent = (value) => (value == null ? "—" : `${value}%`);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Admin dashboard</h1>
          <p className="muted">Welcome, {name.split(" ")[0] || "Admin"}. Here is the state of all complaints.</p>
        </div>
        <Link to="/admin/complaints" className="btn btn-primary">Manage complaints</Link>
      </div>

      {(analytics.error || complaints.error) && (
        <p className="banner banner-error">{analytics.error || complaints.error}</p>
      )}

      {!a && !analytics.error && <p className="muted">Loading analytics…</p>}

      {a && (
        <>
          <div className="stat-grid stat-grid-6">
            <StatCard label="Total" value={a.total} icon="list" to="/admin/complaints" />
            <StatCard label="Open" value={a.open} tone="info" icon="inbox" to="/admin/complaints?status=OPEN" />
            <StatCard label="In progress" value={a.inProgress} tone="warn" icon="clock" to="/admin/complaints?status=IN_PROGRESS" />
            <StatCard label="Resolved / closed" value={a.resolved + a.closed} tone="success" icon="check" to="/admin/complaints?status=RESOLVED" />
            <StatCard label="Overdue (SLA)" value={a.overdue} tone="danger" icon="alert" hint={`${a.atRisk} at risk`} to="/admin/complaints?overdue=true" />
            <StatCard label="Unassigned" value={a.unassigned} tone="violet" icon="users" to="/admin/complaints?assignee=unassigned" />
          </div>

          <div className="kpi-row">
            <div className="kpi">
              <span>Resolution rate</span>
              <strong>{percent(a.resolutionRate)}</strong>
            </div>
            <div className="kpi">
              <span>Avg. resolution time</span>
              <strong>{hours(a.averageResolutionHours)}</strong>
            </div>
            <div className="kpi">
              <span>SLA compliance</span>
              <strong>{percent(a.slaCompliance)}</strong>
            </div>
          </div>

          <div className="grid-2">
            <section className="card">
              <div className="card-head"><h3>Last 7 days</h3></div>
              <TrendChart points={a.trend} />
            </section>

            <section className="card">
              <div className="card-head"><h3>By status</h3></div>
              <Donut
                segments={STATUSES.map((s) => ({
                  label: label(s),
                  value: a.byStatus[s] || 0,
                  color: STATUS_COLORS[s],
                }))}
              />
            </section>
          </div>

          <div className="grid-3">
            <section className="card">
              <div className="card-head"><h3>By priority</h3></div>
              <BarList
                items={PRIORITIES.slice().reverse().map((p) => ({
                  label: label(p),
                  value: a.byPriority[p] || 0,
                  color: PRIORITY_COLORS[p],
                }))}
              />
            </section>

            <section className="card">
              <div className="card-head"><h3>By category</h3></div>
              <BarList items={Object.entries(a.byCategory).map(([key, value]) => ({ label: key, value }))} />
            </section>

            <section className="card">
              <div className="card-head"><h3>Team workload</h3></div>
              <BarList
                emptyText="No admins yet"
                items={a.workload.map((w) => ({ label: `${w.name} (${w.total} total)`, value: w.active, color: "#8b5cf6" }))}
              />
              <p className="muted small">Active = assigned and not yet resolved.</p>
            </section>
          </div>
        </>
      )}

      <section className="card">
        <div className="card-head">
          <h3>Needs attention</h3>
          <Link to="/admin/complaints?sort=sla" className="link-btn">View all</Link>
        </div>

        {!complaints.loading && attention.length === 0 && !complaints.error && (
          <EmptyState icon="check" title="Nothing needs attention">
            Every open complaint is assigned and on track.
          </EmptyState>
        )}

        {attention.length > 0 && <ComplaintList complaints={attention} showOwner showAssignee />}
      </section>
    </>
  );
}

export default AdminDashboard;
