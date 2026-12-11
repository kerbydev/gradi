# Gradi

Gradi is a student-first academic grade tracker, target grade predictor, and GWA calculator built with React, TypeScript, Tailwind CSS, Vite, and Supabase (protected with Row Level Security). It is pre-configured for the Philippine `1.00–5.00` grading scale (default preset: MSU-IIT).

---

## 1. What You Need to Install

1. **Node.js (includes npm)**
   - Install Node.js LTS (v18 or newer; v20+ recommended) from <https://nodejs.org/>.
   - Verify in a terminal:
     ```bash
     node -v
     npm -v
     ```

2. **Project dependencies**
   - Open a terminal in the project root folder (where `package.json` is located) and run:
     ```bash
     npm install
     ```
   - This installs `react`, `react-dom`, `lucide-react`, `@supabase/supabase-js`, `vite`, `typescript`, `tailwindcss`, `@tailwindcss/vite`, and `vitest`.

---

## 2. Environment & Supabase Setup

1. **Environment file (`.env`)**
   - Make sure a `.env` file exists in the project root with:
     ```env
     VITE_SUPABASE_URL=your_supabase_project_url
     VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
     ```
   - Never commit `.env` to Git (it is ignored by `.gitignore`).
   - Never put a Supabase `service_role` or secret key in `.env`.

2. **Database schema (only needed for a new Supabase project)**
   - Open your Supabase dashboard → **SQL Editor**.
   - Run the contents of `database/Gradi_Database_Setup.sql`. It creates all tables, triggers, RPCs, and Row Level Security policies.
   - If your Supabase project already has the schema applied, skip this step.

---

## 3. Running & Verifying the App

Start the local development server:

```bash
npm run dev
```

Other useful commands:

| Command | Purpose |
| :--- | :--- |
| `npm run typecheck` | Checks TypeScript types (`tsc --noEmit`) |
| `npm test` | Runs unit tests (`vitest run`) |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run preview` | Previews the production build locally |

---

## 4. How to Navigate Gradi

### Signing In & Account Recovery
- Open the app to reach **Sign In** (`#/login`).
- New users can click **Create an account** (`#/register`). If email confirmation is enabled in Supabase, check your inbox before signing in.
- Use **Forgot password?** (`#/forgot-password`) to receive a password reset link by email.

### Main Navigation (Left Sidebar on Desktop / Bottom Bar on Mobile)
1. **Home** (`#/dashboard`)
   - Shows your Semester GWA, Cumulative GWA, units, task progress, upcoming/overdue deadlines (next 14 days), subject cards, and a performance bar chart.
   - If you have no semesters yet, click **Add semester** to get started.
2. **Subjects** (`#/subjects`)
   - Lists all classes in the currently selected semester.
   - Click **Add subject** to add a course:
     - **Assessments mode**: Track quizzes, labs, and exams.
       - *Category weighting*: Groups like Quizzes (`20%`) + Exams (`50%`). If all items inside a category have weight `0`, they are weighted equally.
       - *Individual weighting*: Each assessment has its own `%` of the final grade.
     - **Manual mode**: Enter your final `1.00–5.00` grade or status directly.
   - Click any subject card to open its **Subject Workspace** (`#/subjects/:id`).
3. **Inside a Subject Workspace** (`#/subjects/:id`)
   - **Scores & Progress**: View Current Average, Earned Contribution, and the Syllabus Graded progress bar. Add/edit categories and scores (raw points like `45/50` or direct `%`), or create a category directly inside the Add Score modal.
   - **Grade Goal**: Enter a target percentage (e.g., `90%`) to see the exact average needed on remaining coursework, or test hypothetical "What-If" scores on uncompleted tasks (preview only — never saved to your database).
   - **Final Grade & Scale**: Save your official final grade by auto-converting your average, picking a numeric grade (`1.00–5.00`), or choosing a status (`INC`, `IP`, `DR`, `WDRW`). Expand **Grading scale rules** to customize percentage-to-grade ranges.
4. **Tasks** (`#/assessments`)
   - Shows all upcoming and overdue assessments for the selected semester, with filter tabs and quick score logging.
5. **GWA** (`#/gwa`)
   - Calculates unit-weighted **Semester GWA** and **Cumulative GWA** across all semesters.
   - Non-numeric statuses (`INC`, `IP`, `DR`, `WDRW`) and excluded subjects are automatically left out of GWA and listed below with the reason.
   - Toggle **Test What-If grades** to simulate hypothetical final grades without saving them.
6. **History** (`#/history` and `#/analytics`)
   - **History tab**: Compare any two semesters side-by-side and browse past semesters grouped by academic year.
   - **Analytics tab**: View your GWA trend line chart and subject performance bar chart.

### Top Bar Controls
- **Semester Switcher Dropdown**: Switch which semester you are viewing across Home, Subjects, and Tasks.
- **Calendar Icon Button**: Opens **Manage semesters** (`#/semesters`) to add, edit, activate, archive, or delete semesters.

### Profile, Grading Scale & Data Controls (`#/settings`)
Click your profile card at the bottom of the sidebar to open **Settings**:
- Update full name, university (default `MSU-IIT`), program, year level, and GWA decimal places (`2`, `3`, or `4`).
- Change your active semester or password.
- Edit your default grading scale rules or restore MSU-IIT defaults.
- Export all your data as a JSON backup.
- Reset all Gradi data (requires typing `DELETE MY DATA`; keeps your login account).

---

## 5. Routes Reference

**Public Routes**
- `#/login` — Sign in
- `#/register` — Create account
- `#/forgot-password` — Request password reset link
- `#/reset-password` — Set a new password from recovery link

**Protected Routes (require sign-in)**
- `#/dashboard` — Home overview
- `#/semesters` — Manage semesters
- `#/subjects` — Subjects list for active semester
- `#/subjects/:id` — Subject Workspace (`Scores & Progress`, `Grade Goal`, `Final Grade & Scale`)
- `#/assessments` — Tasks & Deadlines hub
- `#/grade-calculator` — Standalone grade calculator by subject
- `#/grade-predictor` — Standalone grade predictor by subject
- `#/gwa` (`#/gwa-calculator`) — GWA Calculator & What-If simulator
- `#/history` — Academic history & term comparison
- `#/analytics` — Charts & insights
- `#/settings` — Profile, grading rules, password, export & reset
- `#/demo` — Static status badge & card visual reference

---

## 6. Project Structure

```text
├── index.html                  # App HTML entry point
├── package.json                # Scripts & dependencies
├── vite.config.ts              # Vite + React + Tailwind configuration
├── vitest.config.ts            # Vitest unit test configuration
├── tsconfig.json               # TypeScript configuration
├── .env                        # Local Supabase URL & publishable key (git-ignored)
├── database/
│   ├── Gradi_Database_Setup.sql # Supabase Postgres schema, RPCs & RLS policies
│   └── rls_tests.sql           # Database RLS verification script
├── docs/
│   └── MANUAL_TESTS.md         # Manual QA test checklist
├── public/
│   └── favicon.png, gradi-logo.png, gradi-mark.png
└── src/
    ├── main.tsx                # React entry point
    ├── App.tsx                 # Hash router & protected route wrapper
    ├── index.css               # Global theme & Tailwind CSS styles
    ├── supabase.ts             # Supabase client initialization
    ├── auth/auth.ts            # Supabase Auth helpers & error messages
    ├── api/gradiApi.ts         # Supabase CRUD queries, RPCs & data normalization
    ├── services/               # Pure grade, predictor, GWA & validation logic + tests
    ├── state/                  # AppStateContext & RouterContext
    ├── types/gradi.ts          # TypeScript interfaces
    ├── components/             # AppShell, modals, workspace tabs, charts & UI
    └── pages/                  # All application screens
```
