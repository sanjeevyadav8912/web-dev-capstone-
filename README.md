# Smart Learning Management System (LMS)

A full-stack LMS where admins (instructors) publish courses, resources and assignments, and students enroll, learn, submit work and track progress.

**Live app:** `<add deployed URL>` · **Repo:** `<add GitHub URL>`

## Features
**Core (theme requirements)**
- Student and admin authentication (JWT, bcrypt) with role-based access
- Admin: create / edit / delete courses
- Admin: upload notes, PDFs and files (or add links) as learning resources
- Student: browse and enroll in courses; resources unlock only after enrolling
- Assignments: admins create them; students submit text and/or a file; admins grade with feedback
- Student progress dashboard (per-course progress, pending work, grades, average score)

**Extra features beyond the brief**
1. **Resource completion tracking:** students tick resources off and get a live per-course progress bar
2. **Late-submission detection and overdue badges:** submissions after the due date are flagged for students and admins
3. **Search, category filter and pagination** on the course catalogue
4. **Admin dashboard** with a "needs grading" queue

## Tech stack
React 18 (Vite, React Router) · Node.js + Express · MongoDB + Mongoose · JWT + bcryptjs · Multer (file uploads)

## Project structure
```
server/src
  app.js, server.js, seed.js
  models/       User, Course (embedded resources), Enrollment, Assignment, Submission
  controllers/  auth, course, enrollment, assignment, dashboard
  routes/       thin routers: URL -> middleware -> controller
  middleware/   auth (protect, restrictTo), upload (multer), errorHandler
client/src
  pages/        Auth, Courses, CourseDetail, Dashboard
  components/   CourseForm, Resources, Assignments
  api.js, AuthContext.jsx, App.jsx
```

## Database schema
| Collection | Key fields | Notes |
|---|---|---|
| User | name, email (unique), password (hashed, `select:false`), role `student\|admin` | |
| Course | title, description, category, instructor, createdBy→User, **resources[]** (title, kind `file\|link`, url, originalName) | resources are embedded: always read with their course |
| Enrollment | student→User, course→Course, completedResources[] | unique index (student, course); progress = completed / total resources |
| Assignment | course→Course, title, description, dueDate, maxMarks | |
| Submission | assignment, course, student, text, fileUrl, isLate, marks (null until graded), feedback | unique index (assignment, student): one submission per student, editable until graded |

## Setup
Requires Node 18+ and MongoDB (local or Atlas).
```bash
cp server/.env.example server/.env     # set MONGO_URI and JWT_SECRET
npm --prefix server install
npm --prefix client install
npm run seed                           # demo data (WIPES the DB)
npm run dev:server                     # terminal 1 -> http://localhost:5000
npm run dev:client                     # terminal 2 -> http://localhost:5173
```
Demo logins after seeding: `admin@lms.com / Admin@123`, `student@lms.com / Student@123`.
Anyone registering with `ADMIN_EMAIL` becomes an admin; every other signup is a student (role is never read from the request).

## API reference
All routes except register/login need `Authorization: Bearer <token>`. Errors return `{ "message": "..." }` with 400 / 401 / 403 / 404 / 409.

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | /api/auth/register | public | `{name,email,password}` → token + user |
| POST | /api/auth/login | public | `{email,password}` → token + user |
| GET | /api/auth/me | any | current user |
| GET | /api/courses?q=&category=&page=&limit= | any | search / filter / paginate |
| POST | /api/courses | admin | create course |
| GET | /api/courses/:id | any | course; resources only if admin or enrolled |
| PUT / DELETE | /api/courses/:id | admin | update / delete (cascades enrollments, assignments, submissions, files) |
| POST | /api/courses/:id/resources | admin | multipart: `title` + `file` **or** `link` |
| DELETE | /api/courses/:id/resources/:rid | admin | remove resource |
| POST / DELETE | /api/courses/:id/enroll | student | enroll / unenroll |
| PUT | /api/courses/:id/resources/:rid/complete | student | toggle completion |
| GET | /api/courses/:id/assignments | enrolled / admin | list assignments |
| POST | /api/courses/:id/assignments | admin | `{title,description,dueDate,maxMarks}` |
| PUT / DELETE | /api/assignments/:id | admin | update / delete |
| POST | /api/assignments/:id/submit | student | multipart: `text` and/or `file`; flags late; blocked once graded |
| GET | /api/assignments/:id/submissions | admin | all submissions |
| GET | /api/submissions/me | student | my submissions |
| PUT | /api/submissions/:id/grade | admin | `{marks,feedback}` (0..maxMarks) |
| GET | /api/enrollments/me | student | my enrollments with progress |
| GET | /api/dashboard/student | student | stats, courses, pending, recent grades |
| GET | /api/dashboard/admin | admin | stats, grading queue |

## Authentication flow
1. Register hashes the password with bcrypt (10 rounds) and returns a signed JWT (`id`, `role`, expiry from env).
2. The client stores the token and sends it as a Bearer header; `protect` verifies it and loads the user.
3. `restrictTo('admin')` / `restrictTo('student')` enforce roles per route; the UI also hides actions by role, but the **server is the authority**.
4. Login gives the same generic error for unknown email and wrong password.

## Validation and error handling
- Backend: field validation in controllers and Mongoose schemas, ObjectId cast errors, duplicate-key (409), file type/size limits (10 MB; pdf, office, txt, zip, png/jpg), one central error handler that never leaks stack traces.
- Frontend: the same rules checked before submitting, API errors shown inline.

## Deployment (Render + MongoDB Atlas)
1. Create a free MongoDB Atlas cluster, allow network access, and copy the connection string.
2. Push the repo to GitHub. On Render, create a **Web Service** from it:
   - Build command: `npm run build`
   - Start command: `npm start`
   - Env vars: `MONGO_URI`, `JWT_SECRET` (long random), `ADMIN_EMAIL`, `NODE_ENV=production`
3. Express serves the built React app, so one URL hosts everything. Run `npm run seed` once locally against the Atlas URI if you want demo data.
4. **Uploads:** Render's disk is ephemeral. Attach a persistent disk and set `UPLOAD_DIR` to its mount path, or swap Multer for S3/Cloudinary storage.

## Viva notes
- Why embed resources in Course but keep Enrollment/Submission separate? Resources are always read with their course; enrollments and submissions grow unboundedly and are queried independently.
- Why unique compound indexes? They enforce "one enrollment / one submission per student" at the DB level, even under concurrent requests.
- Why random upload filenames and `Content-Disposition: attachment`? They prevent path tricks and stop uploaded HTML/SVG from executing in the app's origin.
- Known limits: files are served by direct URL (unguessable names, but not per-request authorised); no refresh tokens; no rate limiting. Next steps would be signed download URLs, `helmet` and `express-rate-limit`.
