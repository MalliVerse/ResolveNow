import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import useRemote from "../hooks/useRemote";
import useToast from "../hooks/useToast";
import { PriorityBadge, SlaBadge, StatusBadge } from "../components/Badges";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import Modal from "../components/Modal";
import Timeline from "../components/Timeline";
import {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  basePath,
  formatDateTime,
  initials,
  isDone,
  label,
  parseDate,
  session,
  slaText,
  timeAgo,
} from "../utils/format";

function slaProgress(c) {
  const created = parseDate(c.createdAt);
  const due = parseDate(c.slaDueAt);
  if (!created || !due) return 0;

  const total = (due - created) / 60000;
  if (total <= 0) return 100;

  let elapsed;
  if (isDone(c.status)) {
    const resolved = parseDate(c.resolvedAt);
    elapsed = resolved ? (resolved - created) / 60000 : total;
  } else {
    elapsed = total - (c.slaMinutesRemaining ?? 0);
  }

  return Math.max(0, Math.min(100, (elapsed / total) * 100));
}

function Comments({ complaint, isAdmin, comments, onPosted }) {
  const [message, setMessage] = useState("");
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const locked = !isAdmin && complaint.status === "CLOSED";

  const send = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    setBusy(true);
    setError("");

    try {
      await api.post(`/api/complaints/${complaint.id}/comments`, {
        message,
        internal: isAdmin && internal,
      });
      setMessage("");
      setInternal(false);
      onPosted();
    } catch (err) {
      setError(errorMessage(err, "Unable to post comment."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card">
      <div className="card-head"><h3>Discussion</h3></div>

      {comments.length === 0 ? (
        <p className="muted small">No comments yet. Start the conversation below.</p>
      ) : (
        <ul className="comments">
          {comments.map((comment) => (
            <li key={comment.id} className={`comment ${comment.internal ? "internal" : ""}`}>
              <span className={`avatar ${comment.authorRole === "ADMIN" ? "avatar-staff" : ""}`}>
                {initials(comment.authorName)}
              </span>
              <div className="comment-body">
                <div className="comment-meta">
                  <strong>{comment.authorName}</strong>
                  {comment.authorRole === "ADMIN" && <span className="tag">Staff</span>}
                  {comment.internal && (
                    <span className="tag tag-internal"><Icon name="lock" size={11} /> Internal note</span>
                  )}
                  <span className="muted small" title={formatDateTime(comment.createdAt)}>
                    {timeAgo(comment.createdAt)}
                  </span>
                </div>
                <p>{comment.message}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {locked ? (
        <p className="muted small">This complaint is closed and no longer accepts comments.</p>
      ) : (
        <form onSubmit={send} className="composer">
          <textarea
            placeholder={internal ? "Write an internal note (staff only)…" : "Write a comment…"}
            value={message}
            maxLength={2000}
            rows={3}
            onChange={(e) => setMessage(e.target.value)}
            aria-label="Comment"
          />
          {error && <p className="banner banner-error">{error}</p>}
          <div className="composer-foot">
            {isAdmin ? (
              <label className="check">
                <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
                <span>Internal note (hidden from the employee)</span>
              </label>
            ) : (
              <span />
            )}
            <button type="submit" className="btn btn-primary" disabled={busy || !message.trim()}>
              <Icon name="send" size={15} /> {busy ? "Sending…" : internal ? "Add note" : "Send"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

function EditModal({ complaint, onClose, onSaved }) {
  const [title, setTitle] = useState(complaint.title);
  const [description, setDescription] = useState(complaint.description);
  const [category, setCategory] = useState(complaint.category);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      await api.put(`/api/complaints/${complaint.id}`, { title, description, category });
      onSaved();
    } catch (err) {
      setError(errorMessage(err, "Unable to save changes."));
      setBusy(false);
    }
  };

  return (
    <Modal title="Edit complaint" onClose={onClose}>
      <form onSubmit={save} className="form">
        <label htmlFor="edit-title">Title</label>
        <input id="edit-title" value={title} maxLength={150} onChange={(e) => setTitle(e.target.value)} required />

        <label htmlFor="edit-category">Category</label>
        <select id="edit-category" value={category} onChange={(e) => setCategory(e.target.value)}>
          {(CATEGORIES.includes(category) ? CATEGORIES : [category, ...CATEGORIES]).map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <label htmlFor="edit-description">Description</label>
        <textarea id="edit-description" rows={7} value={description} maxLength={2000} onChange={(e) => setDescription(e.target.value)} required />

        {error && <p className="banner banner-error">{error}</p>}

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
        </div>
      </form>
    </Modal>
  );
}

function DetailInner({ id }) {
  const navigate = useNavigate();
  const { notify } = useToast();
  const { role } = session();
  const isAdmin = role === "ADMIN";
  const prefix = basePath(role);

  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const complaintReq = useRemote(() => api.get(`/api/complaints/${id}`).then((r) => r.data), [id]);
  const commentsReq = useRemote(() => api.get(`/api/complaints/${id}/comments`).then((r) => r.data), [id]);
  const historyReq = useRemote(() => api.get(`/api/complaints/${id}/history`).then((r) => r.data), [id]);
  const staffReq = useRemote(
    () => (isAdmin ? api.get("/api/admin/staff").then((r) => r.data) : Promise.resolve([])),
    [isAdmin]
  );

  const complaint = complaintReq.data;

  if (complaintReq.error && !complaint) {
    return (
      <section className="card">
        <EmptyState icon="alert" title="Complaint not available">
          {complaintReq.error}
        </EmptyState>
        <div className="center">
          <Link to={`${prefix}/complaints`} className="btn btn-primary">Back to complaints</Link>
        </div>
      </section>
    );
  }

  if (!complaint) {
    return <p className="muted">Loading complaint…</p>;
  }

  const refreshAll = () => {
    complaintReq.reload();
    historyReq.reload();
  };

  const act = async (request, success) => {
    setBusy(true);
    try {
      await request();
      notify(success);
      refreshAll();
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const setStatus = (status) =>
    act(() => api.put(`/api/complaints/${id}/status`, { status }), `Status set to ${label(status)}`);

  const setPriority = (priority) =>
    act(() => api.put(`/api/complaints/${id}/priority`, { priority }), `Priority set to ${label(priority)}`);

  const setAssignee = (value) =>
    act(
      () => api.put(`/api/complaints/${id}/assignee`, { assigneeId: value ? Number(value) : null }),
      value ? "Complaint assigned" : "Complaint unassigned"
    );

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/api/complaints/${id}`);
      notify("Complaint deleted");
      navigate(`${prefix}/complaints`);
    } catch (err) {
      notify(errorMessage(err), "error");
      setBusy(false);
      setConfirmDelete(false);
    }
  };

  const canEdit = isAdmin || complaint.status === "OPEN";
  const canDelete = isAdmin || complaint.status === "OPEN";
  const progress = slaProgress(complaint);
  const tone =
    complaint.slaStatus === "BREACHED" ? "danger" : complaint.slaStatus === "AT_RISK" ? "warn" : "ok";

  return (
    <>
      <Link to={`${prefix}/complaints`} className="back-link">
        <Icon name="back" size={16} /> Back to complaints
      </Link>

      <div className="detail-head">
        <div>
          <span className="muted small">Complaint #{complaint.id} · {complaint.category}</span>
          <h1>{complaint.title}</h1>
          <div className="badge-row">
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
            <SlaBadge complaint={complaint} />
          </div>
        </div>

        <div className="head-actions">
          {canEdit && (
            <button className="btn btn-ghost" onClick={() => setEditing(true)} disabled={busy}>
              <Icon name="edit" size={15} /> Edit
            </button>
          )}
          {canDelete && (
            <button className="btn btn-danger-ghost" onClick={() => setConfirmDelete(true)} disabled={busy}>
              <Icon name="trash" size={15} /> Delete
            </button>
          )}
        </div>
      </div>

      {!isAdmin && complaint.status === "RESOLVED" && (
        <section className="card callout">
          <Icon name="check" size={20} />
          <div>
            <p><strong>This complaint was marked resolved.</strong> Is the problem fixed?</p>
            <div className="btn-row">
              <button className="btn btn-primary" disabled={busy} onClick={() => setStatus("CLOSED")}>
                Yes, close it
              </button>
              <button className="btn btn-ghost" disabled={busy} onClick={() => setStatus("OPEN")}>
                No, reopen it
              </button>
            </div>
          </div>
        </section>
      )}

      <div className="detail-grid">
        <div className="detail-main">
          <section className="card">
            <div className="card-head"><h3>Description</h3></div>
            <p className="description">{complaint.description}</p>
          </section>

          <Comments
            complaint={complaint}
            isAdmin={isAdmin}
            comments={commentsReq.data || []}
            onPosted={() => {
              commentsReq.reload();
              historyReq.reload();
            }}
          />
        </div>

        <aside className="detail-side">
          {isAdmin && (
            <section className="card">
              <div className="card-head"><h3>Manage</h3></div>
              <div className="form">
                <label htmlFor="m-status">Status</label>
                <select id="m-status" value={complaint.status} disabled={busy} onChange={(e) => setStatus(e.target.value)}>
                  {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                </select>

                <label htmlFor="m-priority">Priority</label>
                <select id="m-priority" value={complaint.priority} disabled={busy} onChange={(e) => setPriority(e.target.value)}>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{label(p)}</option>)}
                </select>

                <label htmlFor="m-assignee">Assigned to</label>
                <select
                  id="m-assignee"
                  value={complaint.assignedTo ? String(complaint.assignedTo.id) : ""}
                  disabled={busy}
                  onChange={(e) => setAssignee(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {(staffReq.data || []).map((member) => (
                    <option key={member.id} value={member.id}>{member.name}</option>
                  ))}
                </select>
              </div>
            </section>
          )}

          <section className="card">
            <div className="card-head"><h3>SLA</h3></div>
            <div className={`sla-box sla-${tone}`}>
              <strong>{slaText(complaint)}</strong>
              <div className="progress"><div style={{ width: `${progress}%` }} /></div>
            </div>
            <dl className="facts">
              <div><dt>Due</dt><dd>{formatDateTime(complaint.slaDueAt)}</dd></div>
              {complaint.resolvedAt && <div><dt>Resolved</dt><dd>{formatDateTime(complaint.resolvedAt)}</dd></div>}
            </dl>
          </section>

          <section className="card">
            <div className="card-head"><h3>Details</h3></div>
            <dl className="facts">
              <div><dt>Submitted by</dt><dd>{complaint.createdBy?.name || "—"}</dd></div>
              <div><dt>Assigned to</dt><dd>{complaint.assignedTo?.name || "Unassigned"}</dd></div>
              <div><dt>Created</dt><dd>{formatDateTime(complaint.createdAt)}</dd></div>
              <div><dt>Last updated</dt><dd>{formatDateTime(complaint.updatedAt)}</dd></div>
            </dl>
          </section>

          <section className="card">
            <div className="card-head"><h3>History</h3></div>
            <Timeline entries={historyReq.data || []} />
          </section>
        </aside>
      </div>

      {editing && (
        <EditModal
          complaint={complaint}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            notify("Changes saved");
            refreshAll();
          }}
        />
      )}

      {confirmDelete && (
        <Modal
          title="Delete complaint?"
          onClose={() => setConfirmDelete(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setConfirmDelete(false)} disabled={busy}>Cancel</button>
              <button className="btn btn-danger" onClick={remove} disabled={busy}>
                {busy ? "Deleting…" : "Delete permanently"}
              </button>
            </>
          }
        >
          <p>
            This permanently removes complaint #{complaint.id} together with its comments and
            history. This cannot be undone.
          </p>
        </Modal>
      )}
    </>
  );
}

function ComplaintDetail() {
  const { id } = useParams();
  return <DetailInner key={id} id={id} />;
}

export default ComplaintDetail;
