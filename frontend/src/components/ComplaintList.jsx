import { Link } from "react-router-dom";
import { PriorityBadge, SlaBadge, StatusBadge } from "./Badges";
import { formatDate, session, basePath } from "../utils/format";

export default function ComplaintList({ complaints, showOwner = false, showAssignee = false }) {
  const prefix = basePath(session().role);

  return (
    <div className="clist">
      {complaints.map((complaint) => (
        <Link
          key={complaint.id}
          to={`${prefix}/complaints/${complaint.id}`}
          className="crow"
        >
          <div className="crow-main">
            <span className="crow-id">#{complaint.id}</span>
            <div className="crow-text">
              <strong>{complaint.title}</strong>
              <span className="muted small">
                {complaint.category} · {formatDate(complaint.createdAt)}
                {showOwner && complaint.createdBy ? ` · ${complaint.createdBy.name}` : ""}
                {showAssignee
                  ? ` · ${complaint.assignedTo ? complaint.assignedTo.name : "Unassigned"}`
                  : ""}
              </span>
            </div>
          </div>
          <div className="crow-badges">
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
            <SlaBadge complaint={complaint} />
          </div>
        </Link>
      ))}
    </div>
  );
}
