import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../services/api";
import useRemote from "../hooks/useRemote";
import ComplaintList from "../components/ComplaintList";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import { CATEGORIES, PRIORITIES, STATUSES, basePath, label, session } from "../utils/format";

const FILTER_KEYS = ["status", "priority", "category", "assignee", "overdue", "from", "to"];

function ComplaintsPage() {
  const { role } = session();
  const isAdmin = role === "ADMIN";
  const prefix = basePath(role);

  const [params, setParams] = useSearchParams();

  const urlQuery = params.get("q") || "";
  const [queryInput, setQueryInput] = useState(urlQuery);
  const [lastUrlQuery, setLastUrlQuery] = useState(urlQuery);

  // Keep the box in sync when the URL changes from outside (top bar search)
  if (urlQuery !== lastUrlQuery) {
    setLastUrlQuery(urlQuery);
    setQueryInput(urlQuery);
  }

  const paramString = params.toString();

  const complaints = useRemote(
    () => {
      const query = {};
      for (const [key, value] of new URLSearchParams(paramString)) {
        if (value) query[key] = value;
      }
      return api.get("/api/complaints", { params: query }).then((r) => r.data);
    },
    [paramString]
  );

  const staff = useRemote(
    () => (isAdmin ? api.get("/api/admin/staff").then((r) => r.data) : Promise.resolve([])),
    [isAdmin]
  );

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setParam("q", queryInput.trim());
  };

  const clearAll = () => {
    setQueryInput("");
    setParams({}, { replace: true });
  };

  const activeFilters =
    FILTER_KEYS.filter((key) => params.get(key)).length + (urlQuery ? 1 : 0);

  const list = complaints.data || [];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{isAdmin ? "All complaints" : "My complaints"}</h1>
          <p className="muted">
            {isAdmin
              ? "Search, filter and manage every complaint."
              : "Track the complaints you have submitted."}
          </p>
        </div>
        {!isAdmin && (
          <Link to={`${prefix}/new`} className="btn btn-primary">
            <Icon name="plus" size={16} /> New complaint
          </Link>
        )}
      </div>

      <section className="card filters">
        <form className="search-row" onSubmit={submitSearch} role="search">
          <div className="search-input">
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="Search by title, description or #ID"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              aria-label="Search complaints"
            />
          </div>
          <button type="submit" className="btn btn-primary">Search</button>
        </form>

        <div className="filter-grid">
          <label className="field">
            <span>Status</span>
            <select value={params.get("status") || ""} onChange={(e) => setParam("status", e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{label(s)}</option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Priority</span>
            <select value={params.get("priority") || ""} onChange={(e) => setParam("priority", e.target.value)}>
              <option value="">All priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{label(p)}</option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Category</span>
            <select value={params.get("category") || ""} onChange={(e) => setParam("category", e.target.value)}>
              <option value="">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>

          {isAdmin && (
            <label className="field">
              <span>Assignee</span>
              <select value={params.get("assignee") || ""} onChange={(e) => setParam("assignee", e.target.value)}>
                <option value="">Anyone</option>
                <option value="me">Assigned to me</option>
                <option value="unassigned">Unassigned</option>
                {(staff.data || []).map((member) => (
                  <option key={member.id} value={member.id}>{member.name}</option>
                ))}
              </select>
            </label>
          )}

          <label className="field">
            <span>Created from</span>
            <input type="date" value={params.get("from") || ""} onChange={(e) => setParam("from", e.target.value)} />
          </label>

          <label className="field">
            <span>Created to</span>
            <input type="date" value={params.get("to") || ""} onChange={(e) => setParam("to", e.target.value)} />
          </label>

          <label className="field">
            <span>Sort by</span>
            <select value={params.get("sort") || "newest"} onChange={(e) => setParam("sort", e.target.value === "newest" ? "" : e.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="priority">Highest priority</option>
              <option value="sla">SLA deadline</option>
            </select>
          </label>

          <label className="check field-check">
            <input
              type="checkbox"
              checked={params.get("overdue") === "true"}
              onChange={(e) => setParam("overdue", e.target.checked ? "true" : "")}
            />
            <span>Overdue only</span>
          </label>
        </div>

        {activeFilters > 0 && (
          <button className="link-btn" onClick={clearAll}>Clear all filters</button>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <h3>{complaints.loading ? "Loading…" : `${list.length} complaint${list.length === 1 ? "" : "s"}`}</h3>
        </div>

        {complaints.error && <p className="banner banner-error">{complaints.error}</p>}

        {!complaints.loading && !complaints.error && list.length === 0 && (
          <EmptyState title={activeFilters > 0 ? "No complaints match your filters" : "No complaints yet"}>
            {activeFilters > 0
              ? "Try removing a filter or searching for something else."
              : isAdmin
                ? "New complaints from employees will appear here."
                : "Submit your first complaint to get started."}
          </EmptyState>
        )}

        {list.length > 0 && (
          <ComplaintList complaints={list} showOwner={isAdmin} showAssignee={isAdmin} />
        )}
      </section>
    </>
  );
}

export default ComplaintsPage;
