# ResolveNow – Complaint & Service Request Management

Spring Boot 3 (Java 21, MySQL, JWT) backend + React (Vite) frontend.

## Run

**Backend** (set the same environment variables you used before):

```
DB_PASSWORD=...  JWT_SECRET=<base64 string, 32+ bytes>  ADMIN_REGISTRATION_SECRET=...
mvn spring-boot:run          # http://localhost:8080
```

`DB_USERNAME` defaults to `resolvenow_app`. Hibernate (`ddl-auto=update`) adds the new
tables and columns automatically; existing complaints are given SLA targets at startup.

**Frontend**

```
cd frontend
npm install
npm run dev                  # http://localhost:5173
```
Set `VITE_API_URL` if the backend is not on `http://localhost:8080`.

## Features

* Roles: **Employee** (`/employee`) and **Admin** (`/admin`), JWT auth, role-based routes and API.
* Employee: dashboard, submit/edit/delete (while open) complaints, discussion thread, history,
  confirm-close or reopen a resolved complaint, notifications.
* Admin: analytics dashboard (status, priority, category, 7-day trend, workload, resolution rate,
  average resolution time, SLA compliance), needs-attention list, all-complaints table with
  search + filters (status, priority, category, assignee, overdue, dates, sort),
  assign / reassign, change status and priority, internal notes, full history.
* Notifications: bell with unread count (polls every 30s), notification page, triggered by new
  complaints, assignments, status/priority changes, comments and SLA breaches.
* SLA: target resolution counted from creation – Critical 4h, High 24h, Medium 72h, Low 120h.
  Status is ON_TRACK / AT_RISK (<25% time left) / BREACHED / MET. A scheduler checks every
  5 minutes and notifies once per breached complaint.
* Premium responsive UI (sidebar becomes a drawer on mobile).

## New API (all require `Authorization: Bearer <token>`)

| Method | Path | Who |
|---|---|---|
| GET | `/api/complaints?q&status&priority&category&assignee&overdue&from&to&sort` | admin: all, employee: own |
| POST / GET / PUT / DELETE | `/api/complaints[/{id}]` | owner or admin (employees: only while OPEN for edit/delete) |
| PUT | `/api/complaints/{id}/status` `{status}` | admin; employee only RESOLVED→OPEN/CLOSED |
| PUT | `/api/complaints/{id}/priority` `{priority}` | admin |
| PUT | `/api/complaints/{id}/assignee` `{assigneeId}` (null = unassign) | admin |
| GET / POST | `/api/complaints/{id}/comments` `{message, internal}` | internal notes: admin only |
| GET | `/api/complaints/{id}/history` | owner or admin |
| GET | `/api/notifications`, `/unread-count`; PUT `/{id}/read`, `/read-all` | current user |
| GET | `/api/admin/analytics`, `/api/admin/staff` | admin |

Errors are always JSON: `{"message": "..."}` (401 for bad/missing token, 403 forbidden).

## Notes

* Timestamps are server-local `LocalDateTime`; run browser and server in the same time zone.
* Run `mvn test` for the SLA unit tests (the existing `AppTest` needs a live MySQL and env vars).
