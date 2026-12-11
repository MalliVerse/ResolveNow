# ResolveNow – Complaint & Service Request Management

A full-stack web application where employees raise complaints and admins resolve
them within clear time targets (SLA), with assignments, discussion threads,
history tracking and notifications.

**Tech stack:** Java 21, Spring Boot 3, Spring Security (JWT), Spring Data JPA, MySQL, React (Vite)

## Screenshots

| Login | Employee dashboard |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Employee](docs/screenshots/employee-dashboard.png) |

| Admin dashboard | Notifications |
|---|---|
| ![Admin](docs/screenshots/admin-dashboard.png) | ![Notifications](docs/screenshots/complaint-notification.png) |

## Features

**Employee portal**
- Submit, edit and delete complaints while they are still open
- Track status, SLA time left, discussion thread and full history
- Confirm-close or reopen a resolved complaint
- Notifications for every update and reply

**Admin portal**
- Analytics dashboard: status, priority and category charts, 7-day trend, team workload,
  resolution rate, average resolution time and SLA compliance
- Search and filter by status, priority, category, assignee, overdue and dates, with sorting
- Assign or reassign complaints, change status and priority
- Internal notes that employees cannot see

**Platform**
- JWT authentication with role-based access (Employee / Admin)
- SLA tracking: Critical 4h, High 24h, Medium 72h, Low 120h. A scheduler checks every
  5 minutes and sends a notification once when a complaint breaches its SLA
- Notification bell with unread count
- Responsive design for desktop and mobile

## How to run

**Requirements:** Java 21, Maven, Node.js, MySQL

### 1. Database
Create the database in MySQL:

```sql
CREATE DATABASE resolvenow;
```

Tables are created automatically on the first start.

### 2. Backend
Set these environment variables with your own values, then start the app:

```powershell
$env:DB_USERNAME="your_mysql_user"
$env:DB_PASSWORD="your_mysql_password"
$env:ADMIN_REGISTRATION_SECRET="your_admin_key"
$env:JWT_SECRET="a_long_random_base64_string"
mvn spring-boot:run
```

Generate a `JWT_SECRET` once with:

```powershell
[Convert]::ToBase64String([byte[]](1..48 | ForEach-Object { Get-Random -Maximum 256 }))
```

The backend runs at http://localhost:8080.

### 3. Frontend
In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

### 4. First use
1. Register an admin at `/admin-register` using your `ADMIN_REGISTRATION_SECRET`.
2. Register an employee at `/register`.
3. Log in as the employee and submit a complaint.
4. Log in as the admin to assign it, change its status and reply.

## API overview

All endpoints except `/api/auth/**` need `Authorization: Bearer <token>`.

| Method | Path | Who |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/admin/register`, `/api/auth/login` | public |
| GET | `/api/complaints?q&status&priority&category&assignee&overdue&from&to&sort` | admin: all, employee: own |
| POST / GET / PUT / DELETE | `/api/complaints[/{id}]` | owner or admin |
| PUT | `/api/complaints/{id}/status` | admin; employee can reopen or close a resolved one |
| PUT | `/api/complaints/{id}/priority` | admin |
| PUT | `/api/complaints/{id}/assignee` | admin |
| GET / POST | `/api/complaints/{id}/comments` | owner or admin (internal notes: admin only) |
| GET | `/api/complaints/{id}/history` | owner or admin |
| GET / PUT | `/api/notifications`, `/unread-count`, `/{id}/read`, `/read-all` | current user |
| GET | `/api/admin/analytics`, `/api/admin/staff` | admin |

Errors are returned as JSON: `{"message": "..."}`.

## Project structure

```
src/main/java/com/resolvenow
 ├─ config/       Security and JWT filter
 ├─ controller/   REST controllers
 ├─ service/      Business logic (complaints, SLA, notifications, analytics)
 ├─ entity/       JPA entities
 ├─ repository/   Spring Data repositories
 ├─ dto/          Request and response objects
 └─ exception/    Global error handling
frontend/src
 ├─ pages/        Login, dashboards, complaint list and detail, notifications
 ├─ components/   Layout, charts, badges, notification bell
 └─ services/     API client
```

## Author

Bandral Veerabadhra Mallikarjuna