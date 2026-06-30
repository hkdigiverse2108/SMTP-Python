# Project Report: Competitive Exam Platform

## 1. Executive Summary

The **Competitive Exam Platform** is a full-stack web application designed for school students to prepare for competitive examinations. The platform supports multiple roles: **Super Admin** (managing the overall platform, content, schools, exams, payments, and videos), **School Admin** (managing students and results for their specific school), and **Students** (registering, watching video lectures with checkpoint quizzes, making payments, and attempting exams under time constraints).

The application is structured as a monorepo consisting of:

1. **FastAPI Backend**: Located in `/backend`, serving RESTful APIs with asynchronous database operations and JWT security.
2. **React Frontend**: Located in `/frontend`, built with React 19, TypeScript, Vite, and Tailwind CSS.
3. **Orchestrator script**: Located at `/main.py`, managing environment variables, port checks, building the frontend, and running both servers simultaneously during development.

---

## 2. Technical Stack & Architecture

### 2.1 Backend (Python FastAPI)

- **Framework**: [FastAPI](https://fastapi.tiangolo.com/) (v0.110.0+) for asynchronous, high-performance REST APIs.
- **Server**: [Uvicorn](https://www.uvicorn.org/) ASGI server.
- **Database ODM**: [Beanie](https://roman-right.github.io/beanie/) (v1.30.0), an async Python Object Document Mapper (ODM) for MongoDB based on [Motor](https://motor.readthedocs.io/).
- **Data Validation**: [Pydantic v2](https://docs.pydantic.dev/) for data schemas and validation.
- **Security & Auth**: `python-jose` for JWT token handling and `passlib[bcrypt]` for password hashing.
- **Other Utilities**:
  - `slowapi` for rate-limiting.
  - `python-multipart` for handling file uploads.
  - `aiofiles` for asynchronous file actions.
  - `pytest` + `httpx` for unit/integration testing.

### 2.2 Frontend (React + TypeScript)

- **Build System & Dev Server**: [Vite](https://vite.dev/) (v8.0.12).
- **Language**: [TypeScript](https://www.typescriptlang.org/) for static typing and safety.
- **Routing**: [React Router DOM](https://reactrouter.com/) (v7.18.0) for client-side role-based routing.
- **State Management**: [Zustand](https://zustand-demo.pmnd.rs/) (v5.0.14) for global client-side state (authentication, user profile).
- **API Client**: [Axios](https://axios-http.com/) (v1.18.0) with custom request/response interceptors.
- **Server State & Caching**: [TanStack React Query](https://tanstack.com/query) (v5.101.0) for fetching, caching, and synchronizing server state.
- **Forms & Validation**: [React Hook Form](https://react-hook-form.com/) combined with [Zod](https://zod.dev/) for schema-based client-side validation.
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) (v4.0+) for utility-first styling.
- **UI Components**: Headless components styled with Tailwind CSS, drawing patterns from `shadcn/ui` and utilizing icons from `lucide-react`.

---

## 3. Orchestration & Connection Flows

```mermaid
graph TD
    A[main.py Orchestrator] -->|1. Scans Ports| B{Port Check}
    B -->|Occupied| C[Allocate Next Free Port & Update .env]
    B -->|Free| D[Use Default Ports]
    C --> E[npm run build]
    D --> E
    E --> F[Start Frontend Preview Server]
    E --> G[Start FastAPI Backend Server]
    F <-->|Axios API Calls with JWT| G
```

### 3.1 Local Orchestration (`main.py`)

To simplify local development and avoid manual configuration issues, the `/main.py` script performs the following tasks on startup:

1. **Port Checks**: Scans if the configured backend port (`5555`) and frontend port (`5003`) are free.
2. **Environment Synchronization**: If a port is occupied, it finds a free one and updates both `backend/.env` and `frontend/.env` variables dynamically to match.
3. **Frontend Compilation**: Runs `npm run build` in the `/frontend` folder to compile the static application using Vite.
4. **Subprocess Management**: Spawns the frontend preview server and the FastAPI backend server as child subprocesses, monitoring their lifespans. If either exits unexpectedly, the script shuts down both cleanly.

### 3.2 Authentication & API Authorization Flow

- **JWT Security**: The system relies on JSON Web Tokens.
- **Axios Interceptors (`frontend/src/api/client.ts`)**:
  - **Request Interceptor**: Reads the token from `localStorage` and appends it to the `Authorization: Bearer <token>` header of every outgoing request.
  - **Response Interceptor (401 Handler)**: If the backend returns a `401 Unauthorized` response, the interceptor clears client storage and redirects the user to `/login` (except on login paths).
  - **ID Mapping**: Automatically transforms MongoDB `_id` keys to `id` recursively across all response payloads, avoiding mapping boilerplate in individual components.
- **Route Protection (`frontend/src/components/layout/ProtectedRoute.tsx`)**: An outlet-based component checks the user's role against authorized roles before rendering dashboard views. Unauthenticated or unauthorized actions result in redirection to `/login` or a `/unauthorized` fallback.

---

## 4. Backend Database Models & Schemas

All MongoDB collection models inherit from `BaseDocument` (defined in `backend/app/models/base.py`), enforcing the following global properties:

- `isActive`: A boolean flag defaulting to `True`. The system uses **soft deletion** — documents are marked `isActive = False` instead of being hard-deleted.
- `createdAt` & `updatedAt`: Auto-populated timestamps tracking creation and updates.
- `revision_id` is disabled (`use_revision = False`) to prevent version conflicts, functioning like `versionKey: false` in Mongoose.

### 4.1 Collection Details

| Collection            | Model Class            | Key Fields                                                                                                                                    | Purpose                                                        |
| :-------------------- | :--------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------- |
| **users**             | `User`                 | `name`, `mobile`, `email`, `dob`, `password`, `role` (super_admin, school_admin), `schoolId`, `isActive`, timestamps                          | Stores administrator accounts.                                 |
| **schools**           | `School`               | `name`, `address`, `principalName`, `contactPrimary`, `contactSecondary`, `isActive`, timestamps                                              | Registers schools participating in exams.                      |
| **students**          | `User` (Shared schema) | `name`, `mobile`, `email`, `dob`, `otr` (8-digit unique code), `role` (student), `schoolId`, `standard`, `division`, `rollNo`                 | Stores student profiles. Logins utilize OTR and Date of Birth. |
| **exams**             | `Exam`                 | `title`, `type` (mock/main), `fee`, `startDate`, `endDate`, `totalQuestions`, `positiveMark`, `negativeMark`, `language`, `isResultPublished` | Configures test constraints and pricing.                       |
| **questions**         | `Question`             | `examId`, `subject`, `categoryType` (easy/medium/hard), `questionText_en`, `questionText_gu`, `options[]`, `correctOption`                    | Stores questions with bilingual support.                       |
| **exam_attempts**     | `ExamAttempt`          | `examId`, `studentId`, `answers[]` (questionId, selectedOption), `score`, `timeTaken`, `submittedAt`                                          | Records completed tests and calculations.                      |
| **payments**          | `Payment`              | `studentId`, `examId`, `amount`, `method` (online/cash), `status` (pending/approved/rejected), `gatewayRef`, `approvedBy`                     | Tracks mock payments and cash approval states.                 |
| **videos**            | `Video`                | `title`, `youtubeUrl`, `description`, `checkpoints[]` (timeInSeconds, questions[])                                                            | Video lecture bank with timing-trigger questions.              |
| **video_progress**    | `VideoProgress`        | `videoId`, `studentId`, `watchedSeconds`, `isCompleted`                                                                                       | Monitors how far a student has watched a lecture.              |
| **banners**           | `Banner`               | `imageUrl`, `title`, `order`                                                                                                                  | Hero slider assets on the landing page.                        |
| **faqs**              | `FAQ`                  | `question`, `answer`, `order`                                                                                                                 | Accordion elements for support page.                           |
| **about_us**          | `AboutUs`              | `content` (HTML/Rich-Text)                                                                                                                    | Main about page text content.                                  |
| **contact_inquiries** | `ContactInquiry`       | `name`, `email`, `phone`, `message`, `isRead`                                                                                                 | Captures contact forms submitted by guests.                    |

---

## 5. Frontend UI Structure & Design System

### 5.1 Directory Organization

The frontend uses standard React folder structure:

- `src/api/`: Contains `client.ts` (Axios configuration) and `common.ts` (standard helper calls).
- `src/components/`:
  - `common/`: Core building blocks (`DataTable`, `Pagination`, `SearchInput`, `Modal`, `ConfirmDialog`, `Badge`, `Loader`, `FormField`, `PageHeader`, `EmptyState`, `StatusBadge`).
  - `layout/`: App Shell wrappers (`Navbar`, `Sidebar`, `AdminLayout`, `SchoolLayout`, `StudentLayout`).
- `src/pages/`: Modular page files segregated by user roles.
- `src/hooks/`: Reusable hooks (e.g., `usePagination` using TanStack Query).
- `src/store/`: Zustand stores for central state (`auth.ts`).

### 5.2 Responsive Layout Breakdown

- **Mobile (default)**: Primary design target with bottom navigation drawers for student pages and collapsible burger-menus for administration layouts.
- **Tablets (`md` - 768px+) & Laptops/Desktops (`lg` - 1024px+)**: Standard multi-column grid systems, persistent sidebar controls, and expanded desktop header bars.
- **Color Palette Tokens (`src/index.css`)**:
  - Primary Accent: `#1F4E79` (Deep Blue)
  - Secondary Accent: `#2E75B6` (Medium Blue)
  - Backgrounds: `#F8FAFC` (Slate grey) / Highlight: `#EBF3FB` (Light Blue)
  - Semantic Colors: Success (`#375623`), Warning (`#833C00`), Danger (`#C00000`).

---

## 6. Implementation Status Matrix

All core routers in `backend/app/routers/` and pages in `frontend/src/pages/` are fully structured. Here is a matrix of the core user flows:

| Module / Flow          | Backend Router | Frontend Page(s)                                              | Status                                                                           |
| :--------------------- | :------------- | :------------------------------------------------------------ | :------------------------------------------------------------------------------- |
| **Authentication**     | `/auth/*`      | `/login`, `/student-login`                                    | **Complete** (Supports credentials for Admin, OTR for Students)                  |
| **Schools Management** | `/schools/*`   | `admin/Schools.tsx`                                           | **Complete** (Full CRUD)                                                         |
| **School Admin Users** | `/users/*`     | `admin/Users.tsx`                                             | **Complete** (Creates admin credentials and sends emails)                        |
| **Student Registry**   | `/students/*`  | `admin/Students.tsx`, `school/Students.tsx`                   | **Complete** (List, Add, Edit, CSV Exporter)                                     |
| **Exams Configurator** | `/exams/*`     | `admin/Exams.tsx`                                             | **Complete** (Type definition, date ranges, settings)                            |
| **Question Bank**      | `/questions/*` | `admin/Questions.tsx`                                         | **Complete** (Bilingual fields, mock bulk upload JSON/CSV)                       |
| **Exam Engine**        | `/attempts/*`  | `student/Attempt.tsx`                                         | **Complete** (Randomization, timer sync, score save)                             |
| **Payments Portal**    | `/payments/*`  | `admin/Payments.tsx`                                          | **Complete** (Initiate mockup payment, webhook simulation, manual/bulk approval) |
| **Results & Rankings** | `/results/*`   | `admin/Results.tsx`, `school/Results.tsx`                     | **Complete** (Leaderboard sorting, overall & school scoreboards)                 |
| **Video Lectures**     | `/videos/*`    | `admin/Videos.tsx`, `student/Videos.tsx`, `student/Watch.tsx` | **Complete** (Checkpoints trigger quiz cards at set seconds)                     |
| **CMS Pages**          | `/content/*`   | `admin/Content.tsx`, `/faq`, `/about`, `/contact`             | **Complete** (Banners slider, inquiries inbox, FAQ accordion, about update)      |
| **Dashboards**         | `/dashboard/*` | `admin/Dashboard.tsx`, `school/Dashboard.tsx`                 | **Complete** (Overview cards, aggregation counts)                                |

---

## 7. Recommended Next Steps

While the architecture is complete and the layout is fully structured, the following tasks are recommended for production readiness:

1. **Verify Database Seeding & Mock Data**: Run and inspect `backend/app/seed.py` to ensure it populates initial test schools, exams, questions, and admin logins.
2. **Setup Real SMTP Credentials**: Update the `backend/.env` file with functional SMTP settings (e.g., Gmail App Password) to verify OTR and credential email dispatching when registering admins/students.
3. **Validate Question Bulk Uploading**: Confirm the CSV and JSON file structure formats required by `POST /questions/bulk-upload` and test it with a sample file containing bilingual questions.
4. **Implement Real Payment Integration**: Transition from mock webhooks to a live gateway integration (such as Razorpay or Stripe) within `backend/app/routers/payments.py`.
5. **Interactive Testing of Video Checkpoints**: Conduct a manual test of a video playback in `student/Watch.tsx` to verify that video suspension behaves correctly when reaching quiz checkpoints.
