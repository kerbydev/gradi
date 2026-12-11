# Gradi — Master Handover Prompt

Use this document as the working context for continuing Gradi in a new AI session. It summarizes the project as inspected on **2026-12-11**, the user’s goals and preferences, decisions made in the conversation, implementation state, setup state, and known caveats. Treat the source code as authoritative if anything here conflicts with the current repository.

## Instruction to the next AI

You are taking over work on Gradi, an existing student grade tracking application. Read this handover before editing. Preserve working features and the user’s current data. Do not assume Laravel or a local PHP backend: Gradi is a React/Vite frontend that talks directly to Supabase. Do not ask the user to repeat information already recorded here. Continue autonomously on clearly requested work, but distinguish discussion/proposals from implementation. The user prefers clear, direct explanations and practical next steps or fixes whenever an issue is described. For UI changes, prioritize a simple, low-overwhelm experience and discuss broad visual direction before making sweeping redesigns.

Never read, quote, expose, or commit the user’s `.env` credentials. Use only the Supabase URL and publishable key in frontend configuration; never use a service-role/secret key in client code.

## Project identity and local environment

- Project: **Gradi**, a student-first grade tracker, target grade predictor, and Philippine GWA calculator.
- Local project folder: `C:\Users\Nitro\Downloads\gradi-main\gradi-main` (the parent Downloads folder also contains `Gradi-Current-Source.zip`).
- The application folder currently has no Git repository metadata; prior `git status` calls reported “not a git repository.” Do not assume `git diff`, branches, or Git rollback are available.
- The parent workspace is writable. The actual `.env` file exists in the project root and the user says they entered credentials. Its contents were not inspected.
- Required shell convention from `C:\Users\Nitro\.codex\RTK.md`: prefix shell commands with `rtk`. In this environment, plain `rtk <command>` sometimes fails because it cannot determine the Claude config directory; `rtk proxy <command>` has worked (for example `rtk proxy npm run build`).
- There is no Laravel/PHP `artisan` file or local PHP backend. Supabase is the hosted auth/database backend.

## User’s goals and communication preferences

- The user wants Gradi to feel **minimal, simple, straightforward, and friendly**, especially for people who do not know grading terminology.
- They felt the original near-black and muted mint palette was dull. A refreshed dark palette has now been applied; no light/dark theme toggle was requested or implemented.
- Their original reference images showed a guided four-stage subject flow: add a subject, set up grading, add a score, then see the subject page. They authorized implementing a simpler version and said changes can be undone if the design goes badly.
- They prefer discussing broad visual direction before broad implementation. They also asked for detailed clarification questions when discussing an overall redesign.
- The user previously received an inline mockup reference that was hard to view and asked to implement the design directly in the site. Do not make them rely on the deleted mockup file; it was removed after the user said to implement the design in the site instead.
- Explain technical issues in plain language and include a likely fix/next step. Do not make them guess which SQL file/query or terminal command to use.

## Technology and commands

- React 19, TypeScript (strict), Vite 8, Tailwind CSS 4, Supabase JS client, Lucide React icons.
- Alias `@` maps to `src/` in both `vite.config.ts` and `tsconfig.json`.
- Useful commands from the project root:
  - `npm install` — install dependencies when needed.
  - `npm run dev` — local frontend at the Vite URL, usually `http://localhost:5173`.
  - `npm run build` — production build into ignored `dist/`.
  - `npm run typecheck` — `tsc --noEmit`.
  - `npm test` — Vitest unit tests.
  - `npm run preview` — preview the built app.
- The user originally saw `'vite' is not recognized`; the practical fix is `npm install` in the folder containing `package.json`, then `npm run dev`.
- `.env` requires:
  - `VITE_SUPABASE_URL=...`
  - `VITE_SUPABASE_PUBLISHABLE_KEY=...`
- `.gitignore` excludes `.env` and `.env.*` (but explicitly permits `.env.example`). A safe future enhancement is a blank `.env.example`; do not put actual values there.
- The frontend shows a configuration error if either required environment variable is missing (`src/supabase.ts`). Vite must be restarted after editing `.env`.

## Backend / Supabase setup status

- Database setup is `database/Gradi_Database_Setup.sql`. It was originally named `schema.sql`; it was renamed for easier identification and `README.md` was updated.
- The SQL script is for Supabase Postgres. It creates Gradi’s tables, functions, indexes, triggers, grants, and row-level security policies. It uses `create table if not exists`, and drops/recreates specifically named triggers and policies. It does not drop the Gradi tables.
- The script defines `clear_my_gradi_data()` with delete statements, but defining the function does not invoke it. The function is called only by the user’s explicit data reset flow through `deleteAllUserAcademicData`.
- Supabase showed a broad “destructive operations” warning because the schema replaces policy/trigger objects and defines the cleanup function. For a fresh project this is expected. The user ran a **read-only information_schema check** and got all eight expected tables, so the schema is already present in the Supabase project. **Do not tell them to run the setup SQL again unless a specific schema problem requires it.**
- The eight verified tables were `assessment_categories`, `assessments`, `final_grades`, `grading_profiles`, `grading_rules`, `profiles`, `semesters`, and `subjects`.
- `database/rls_tests.sql` is a separate manual two-account isolation check. It has placeholders `A_UUID` and `B_UUID`; it is not the setup schema and should only be run after substituting real test auth user IDs.
- Security design: RLS is enabled on every public app table. Policies constrain rows to `auth.uid()` ownership; child-table insert/update policies also validate ownership of their parent rows. Authenticated users receive CRUD grants on app tables, constrained by RLS.
- User tested the SQL Editor by creating separate query tabs. Clarify that a “new query” tab is not the same as a new Supabase project/database.

## Architecture and data flow

- `src/main.tsx` mounts React, imports global CSS, and renders `App`.
- `src/App.tsx` wraps the app in `RouterProvider` and `AppStateProvider`, handles auth route gating, maps hash routes to pages, wraps protected pages in `AppShell`, and renders global toasts.
- Routing is a small in-house hash router in `src/state/RouterContext.tsx`, not React Router. Paths use `#/...`; navigation updates the hash and scrolls to the top.
- `src/state/AppStateContext.tsx` owns the Supabase session, initial auth loading, workspace snapshot loading/refresh, selected semester, user profile updates, toast queue, and sign out. The selected semester prefers the profile’s active semester, then a semester marked active, then the first available one.
- `src/auth/auth.ts` wraps Supabase auth: session retrieval/subscription, sign in/up, forgot/reset password, recovery state in session storage, sign out, and user-friendly auth errors. Password-recovery events route to `#/reset-password`.
- `src/api/gradiApi.ts` is the Supabase CRUD/RPC boundary. It loads/normalizes a single `WorkspaceSnapshot`, converts numeric DB strings to JS numbers, hydrates profile/default grading-scale data, and builds recent activity updates.
- `src/services/calculations.ts` contains pure grade, predictor, grade-conversion, and GWA calculations. `src/services/validators.ts` owns form validation. Both have Vitest suites.
- `src/types/gradi.ts` defines entities and calculation result types. `src/services/constants.ts` defines terms, category types, allowed grades/statuses, labels, and the default MSU-IIT percentage-to-grade table.
- UI is organized into `src/pages/`, `src/components/layout/`, `src/components/modals/`, `src/components/workspace/`, `src/components/grading/`, `src/components/history/`, and `src/components/ui/`.

## Routes and product features

Public routes:

- `#/login`
- `#/register`
- `#/forgot-password`
- `#/reset-password`

Protected routes:

- `#/dashboard` — Home overview: semester and cumulative GWA, units, task progress, near-term deadlines, subject cards, and performance summaries/charts.
- `#/semesters` — create/edit/activate/archive/delete terms.
- `#/subjects` — list subjects for the selected semester and add/edit/delete subjects.
- `#/subjects/:id` — subject workspace with **Scores & Progress**, **Grade Goal / Predictor**, and **Final Grade & Scale** views.
- `#/assessments` — task/deadline hub with filters and quick score entry.
- `#/gwa` and alias `#/gwa-calculator` — semester and cumulative unit-weighted GWA, exclusions, and unsaved What-If final-grade simulation.
- `#/history` — term comparison/history.
- `#/analytics` — GWA trend and subject-performance charts.
- `#/grade-calculator`, `#/grade-predictor` — standalone tools.
- `#/settings` — profile/university/program/year/GWA precision, active semester/password, grading scale rules, export, and reset.
- `#/demo` — static UI reference.

`AppShell` provides desktop sidebar, mobile drawer/bottom navigation, semester switcher, manage-semesters control, profile/settings link, and sign out.

## Domain model and database

- **Profile**: one row per `auth.users` user; full name, university defaulting to `MSU-IIT`, program, year, active semester, GWA decimals (2–4), default grading profile.
- **Semester**: academic year `YYYY-YYYY`, term `1st` / `2nd` / `midyear`, start/end dates, active/archived. A partial unique index allows one active semester per user. One subject belongs to a semester.
- **Subject**: code, name, units, optional instructor, tracking mode (`assessments` / `manual`), weighting mode (`category` / `individual`), `counts_in_gwa`, optional grading profile, and saved final grade/status/source (normalized from `final_grades`). Units must be positive and at most 12.
- **AssessmentCategory**: subject group such as Quizzes/Labs/Exams; category type; weight as a share of the subject’s overall grade (0–100 in the current schema/API); sort order is normalized in the client from creation order.
- **Assessment**: belongs to subject and category; name, raw score or direct percentage, `weight`, due date, completion flag/timestamps. Raw score must be nonnegative, total points positive, score cannot exceed total. Completed assessments need a valid score/percentage. Weight 0–100.
- **GradingProfile** and **GradingRule**: profile with default flag; percentage min/max ranges mapping to allowed Philippine numeric grades. A partial unique index enforces one default profile per user.
- **FinalGrade**: one per subject, numeric grade or status (exactly one), source computed/manual, optional percent basis.
- Foreign keys cascade through user → semesters → subjects → categories/assessments; final grade cascades with subject. Deleting a semester/subject removes child academic data.
- SQL creates a new-user auth trigger that creates a profile and default grading profile; it also backfills profiles/default profiles for existing auth users. `fetchWorkspaceSnapshot` seeds default MSU-IIT grading rules if the default profile has none.
- Important RPCs: `create_semester`, `set_active_semester`, `set_default_grading_profile`, and `clear_my_gradi_data`. `set_active_semester` archives the prior active term and updates profile state. Clear-data RPC deletes academic data and resets profile/default grading state but preserves the auth account.

## Grade calculation rules (important for product changes)

Always consult `src/services/calculations.ts` before changing grading wording or weight behavior.

### Assessment score conversion

- Raw score: `score / total_points * 100`, rounded to two decimals. Invalid/missing scores return `null`.
- Percent mode: saved percentage from 0 to 100, rounded to two decimals.

### Individual weighting mode

- Every assessment’s `weight` is a direct percentage of the subject’s final grade.
- Configured assessment weights should total 100%. Deviations produce a warning.
- Earned contribution for a completed assessment is `assessment percentage × effective weight / 100`.

### Category weighting mode

- Category `weight` is the category’s share of the subject’s final grade. Category weights should sum to 100%.
- Within each category, assessment `weight` is a share of that category and normally should total 100%.
- Effective final-grade weight for a category item is `category weight × item share / 100`.
- **Special rule:** if all assessment weights in one category are exactly zero, Gradi treats the items as equally weighted and divides the category weight equally among them. A nonzero incomplete total produces a warning; a total below 100% leaves the difference as unassigned/remaining category weight; a total above 100% warns.
- Current category average is based on completed relative shares only. Earned contribution is the weighted percentage contribution to the subject grade.
- Current average across a subject is earned contribution divided by completed effective weight. Projected percentage uses current average across remaining effective weight.
- `SubjectStanding` returns current average, earned/completed/remaining/configured/unconfigured weights, projection, completed/total assessments, weight-valid flag/warnings, and per-category summaries.

### Predictor / What-If

- Target planner validates target 0–100, reports already-achieved, achievable, impossible (>100% required), invalid, and no-remaining cases.
- Required remaining average: `(target − earned contribution) / remaining weight × 100`.
- What-If scores apply only to incomplete weighted assessments and are never saved. Projection can show a floor from entered future scores and a pace projection for unfilled weight.

### Final grades and GWA

- Allowed numeric grades: `1.00, 1.25, 1.50, 1.75, 2.00, 2.25, 2.50, 2.75, 3.00, 4.00, 5.00`.
- Non-numeric statuses: `INC`, `IP`, `DR`, `WDRW`.
- Default MSU-IIT scale in `constants.ts`: 96–100→1.00; 91–95.99→1.25; 86–90.99→1.50; 81–85.99→1.75; 76–80.99→2.00; 70–75.99→2.25; 64–69.99→2.50; 57–63.99→2.75; 50–56.99→3.00; 40–49.99→4.00; 0–39.99→5.00.
- Grade mapping sorts by minimum descending and allows a small boundary tolerance.
- GWA is a units-weighted arithmetic mean of valid numeric grades. Exclude subjects with `counts_in_gwa=false`, invalid/nonpositive units, nonnumeric final status, or no valid numeric final grade; list an exclusion reason rather than treating it as zero.
- GWA display precision is profile-configurable (2, 3, or 4 decimals). Cumulative GWA is computed across underlying subjects/units, not by averaging semester GWA values.

## Current onboarding / add-subject implementation

The user’s reference image proposed a four-step flow. Current implementation is a **two-step modal** in `src/components/modals/SubjectModal.tsx`, shared by Dashboard, Subjects, and Subject Workspace:

1. Enter subject code/name/units; choose “Track scores” or “Enter final grade”; assessment tracking also chooses “By groups” or “Item by item.” Instructor and GWA inclusion are inside a “More options” disclosure.
2. For new category-weighted subjects only, set group names and weights, with presets: Quizzes/Labs/Exams = 20/30/50; Quizzes/Exams = 40/60; or Start blank. User can add/remove/edit group rows. Nonempty group set must total 100%; blank setup is allowed so categories can be added later.

On save, it creates the subject, then group categories through separate API calls. These calls are not transactional; if category creation fails after subject creation, the modal refreshes/closes and reports that the subject exists but group setup needs attention. New group type is guessed from the group name (quiz/exam/lab/project/assignment/recitation, otherwise other). Scoring is still a separate action from the subject workspace; the four-stage flow does **not** auto-open Add Score after subject creation. Editing an existing subject uses the existing one-step save flow.

The file has compact JSX from rapid iteration. If refactoring it, preserve validation, save/error behavior, editing mode, and the optional `onCreated` callback.

## Current Add Score terminology issue — unresolved

- User finds **“Relative weight (%)”** confusing and says even the proposed explanation still sounds confusing.
- In `AssessmentModal.tsx`, category mode currently labels the field `Relative weight (%)`; individual mode labels it `Weight (%)`. The category dropdown displays a category’s category-level weight, e.g. `Exams (50%)`.
- The distinction is mathematically real: in category mode, the item percentage is a share **inside** the selected group, while the group percentage is its share of the final subject grade. Example: Exams group is 50% of the subject; if two exams count equally, each exam is 50% of the Exams group.
- The assistant’s last unimplemented proposal was to make equal weighting the default and tuck custom item shares behind an optional advanced choice, e.g. “My syllabus gives these items different weights.” The app already supports equal item weighting when every assessment in a category has weight 0. This proposal has **not** been implemented or explicitly approved. Do not claim it is done. The next AI should consider making the default path avoid exposing nested percentages, then show the user concise wording/behavior before implementing if the decision is ambiguous.
- User’s screenshot context: Add Score modal has category `Exams (50%)`, assessment name, raw score/total, computed percentage, the confusing relative-weight input, due date, completion checkbox, cancel/save.

## Current visual theme implementation and rollback

- Original visual system was very dark charcoal/black with mint accents. The user felt it was dull. Proposed direction: softer charcoal-green surfaces, brighter saturated teal, warmer amber for due/status highlights, and clearer hierarchy while keeping the app simple.
- This refreshed **dark** palette has been implemented across the site through `src/index.css`: darker background moved toward green-charcoal; cards have a greener gradient and less heavy shadow; legacy Tailwind arbitrary color classes are remapped with attribute selectors. Accent is approximately `#54DFB5`; amber and red status colors remain.
- This CSS remapping is reversible but is a transitional mechanism tied to existing literal Tailwind class strings. A future maintainability improvement is to migrate those literals to shared theme tokens rather than layering many attribute selectors. There is no light theme or theme switch in the product.
- A pre-theme source backup exists at `work/original-src/`. It was copied immediately before the palette change and therefore includes the current two-step SubjectModal work. To restore that snapshot, copy the backup’s contents back over `src`; do not do this without the user explicitly asking, and be aware it will overwrite later source edits.
- The inline design preview file was deleted after the user said it was confusing and asked to implement the direction directly in the site.

## Recent actions and exact current status

1. Read the user-provided instruction pointing to `C:\Users\Nitro\.codex\RTK.md`; follow its `rtk` shell prefix convention.
2. Added a blank root `.env`; user filled in credentials. Never expose them.
3. Renamed `database/schema.sql` to `database/Gradi_Database_Setup.sql` and updated README references.
4. User ran a read-only schema table-presence query in Supabase and confirmed all eight app tables exist. Avoid rerunning setup.
5. Streamlined SubjectModal and added the two-step subject/group setup described above.
6. Created and later deleted an inline visual mockup; user found the reference hard to view.
7. Applied the refreshed dark theme in `src/index.css`; kept a pre-theme source backup.
8. Ran `npm run build` successfully after the theme work. Vite transformed 2,286 modules and emitted production files. The build reported a nonblocking chunk-size warning: JavaScript bundle is about 660 kB minified (>500 kB guideline). Its status before the theme work is unknown. No tests were run in that theme turn. The manual test checklist exists but its results column is blank in the checked-in file.

## Testing and debugging notes

- Unit tests are in `src/services/calculations.test.ts` and `src/services/validators.test.ts`; run `npm test` when explicitly asked to verify or when appropriate under the active instructions.
- `docs/MANUAL_TESTS.md` has 18 manual browser scenarios: auth/register/login/recovery, session persistence, semester/subject flows, individual/category weight math, predictor edge cases, invalid scores, GWA/status exclusions, two-user RLS isolation, and 360px mobile layout.
- Schema RLS verification is in `database/rls_tests.sql`.
- If `npm run dev` says Vite is missing, run `npm install` from the directory containing `package.json`; if environment changes, restart Vite.
- If Supabase reports missing tables, first run the read-only `information_schema.tables` check; do not have the user rerun destructive-looking SQL blindly. In this conversation all eight tables were already confirmed.
- If registration requires email confirmation, the user must confirm through an inbox before signing in unless their Supabase auth settings disable confirmation for local testing.

## File map

- `README.md` — installation, Supabase configuration, routes, feature overview, structure.
- `database/Gradi_Database_Setup.sql` — schema, helper functions/RPCs, triggers, grants, RLS.
- `database/rls_tests.sql` — manual RLS verification for two user IDs.
- `docs/MANUAL_TESTS.md` — manual QA checklist.
- `src/App.tsx` — route gating/page selection.
- `src/state/RouterContext.tsx` — hash routing.
- `src/state/AppStateContext.tsx` — auth/workspace/global UI state.
- `src/auth/auth.ts` — Supabase auth flows.
- `src/supabase.ts` — client creation and required-env guard.
- `src/api/gradiApi.ts` — Supabase data access and RPCs.
- `src/types/gradi.ts` — domain types.
- `src/services/calculations.ts` — grade math, target planner, what-if, conversion, GWA.
- `src/services/validators.ts` — input and rule validation.
- `src/services/constants.ts` — allowed values/default scale.
- `src/components/layout/AppShell.tsx` — navigation and top-level shell.
- `src/components/modals/SubjectModal.tsx` — current two-step add/edit subject flow.
- `src/components/modals/AssessmentModal.tsx` — add/edit score/task and current weight terminology.
- `src/components/modals/CategoryModal.tsx` — group/category editor.
- `src/components/workspace/ScoresTab.tsx` — standing, categories, assessment list, weights/warnings.
- `src/components/workspace/PredictorTab.tsx` — target and unsaved what-if UI.
- `src/components/workspace/FinalGradeTab.tsx` — final grade conversion/manual selection and grading rules panel.
- `src/pages/` — dashboard, auth, semesters, subjects, subject workspace, assessments, GWA, history/analytics, settings, standalone tools, demo, not found.
- `src/index.css` — global styles and current theme refresh.

## Useful follow-up priorities (not yet implemented)

1. Review mixed category custom/equal-weight edge cases while preserving saved values and improving guidance.
2. Consider a more complete guided “Add subject → grading → first score → subject page” flow only if it can avoid partial saves and keep quick-add friction low. Current implementation stops after subject and groups.
3. Replace transitional Tailwind color remapping with a maintained theme-token approach if continuing broader visual polish.
4. Address the ~660 kB bundle warning with code splitting only if performance work is in scope; it did not fail the build.
5. Continue checking naming with beginner-friendly student language across the main flows.

## Latest update — 2026-12-11

This section supersedes earlier notes above wherever they conflict, especially “Current Add Score terminology issue” and “Current visual theme implementation and rollback.”

### Assessment weighting UX — implemented

- In category weighting mode, the ordinary Add/Edit Assessment form no longer shows a relative-weight field. `Advanced options` contains the optional “Set a custom share” control. When enabled, the field label names the selected category (for example, “This assessment’s share of the Exams grade”).
- A new category-mode assessment with custom share disabled saves `weight: 0`. In `src/services/calculations.ts`, if every assessment weight in a category is zero, the existing calculation engine divides that category equally among its assessments. One item gets 100%, two get 50% each, and three get one third each. Shares are recalculated from the current assessment count, so adding/removing an equal-weight item changes each share without persisting per-item percentages.
- Explicit custom shares continue to use the stored `weight`. Editing an assessment with a nonzero saved weight enables custom share and retains that value. Existing zero-weight items remain compatible as equal-weight items.
- The modal prevents adding a new equal-weight item to a category that already has custom shares; it asks the student to set a custom share instead. Existing mixed/partial data may still follow the calculation engine’s existing nonzero-weight behavior, so do not silently normalize or rewrite stored weights.
- The Scores tab explains each assessment’s share within its category separately from the category’s contribution to the subject grade. No database schema change was made.
- Tests were added/updated in `src/services/calculations.test.ts` for equal share distribution, share recalculation, custom weights, individual weighting, and category contribution to the subject result. Current unit suite: 14 tests pass.

### Visual direction and latest UI work

- The user rejected a dashboard-heavy feel and asked for a fun student app with understandable naming. The current direction is a warm, playful light theme with mint, peach, lavender, and coral accents; accessible contrast; rounded surfaces; and subject cards presented as colorful “notebooks.” Keep the experience friendly and action-led rather than adding more KPI panels.
- `src/index.css` currently remaps the previous dark Tailwind color utilities onto the light palette. This is transitional and class-string-dependent. Avoid broad attribute selectors that match `hover:` class tokens as base styles; a prior `[class*="bg-white/"]` rule accidentally filled all sidebar nav rows and has been narrowed to exact background tokens.
- `src/pages/DashboardPage.tsx` now leads with a short encouragement/progress strip and colorful subject notebook cards. Upcoming work remains available beside the subject list. No browser screenshot/manual visual QA has been completed for the latest changes; review desktop and narrow mobile layouts.
- `src/components/layout/AppShell.tsx` retains desktop sidebar and mobile navigation. Inactive sidebar items should remain transparent, and only the active item should use the mint fill. The mobile short label for Assessments is “Tasks.”
- `src/components/ui/BrandLogo.tsx` uses a compact GraduationCap + “gradi.” wordmark because the original white logo asset was unreadable on the light sidebar. `src/components/ui/Charts.tsx` uses dark chart labels/gridlines for the light surfaces. `src/components/ui/Modal.tsx` has a softer light-theme shadow.
- Latest verification after the sidebar correction: `npm test` passed (2 files, 14 tests); `npm run typecheck` passed; `npm run build` passed. Vite still warns that the minified JS bundle is above 500 kB (latest output: 670.74 kB; gzip 175.64 kB). No unrelated performance change was made.

### Workspace cautions

- The project folder has no Git metadata, so use direct file inspection rather than assuming `git status`/`git diff` are available.
- `work/original-src/` is an older source snapshot from before the latest light theme, notebook home layout, sidebar fixes, and related UI edits. Restoring it would overwrite later work; do not use it as a current rollback without checking its contents and confirming the user wants that.

## Theme switch addition — 2026-12-11

- Added a moon/sun button to the top-right app bar beside the semester switcher. It toggles directly between light and dark and has an accessible label/title that describes the destination mode.
- Added an Appearance select in Settings with `Use device setting`, `Light mode`, and `Dark mode`. Default is `system`; a manual choice overrides the device mode. The preference is stored per device in local storage under `gradi-theme-preference`, not in the database or user profile.
- `src/main.tsx` applies the saved/system theme before rendering to reduce a flash of the wrong theme. `src/state/ThemeContext.tsx` owns the preference, responds to OS theme changes while set to system, persists choices, and exposes `useTheme`.
- Dark mode uses warm green-charcoal surfaces with Gradi mint accents and recolors the existing Tailwind class remapping, cards, sidebar, notebook accents, modal surfaces, and chart labels. The palette still relies on utility-class selectors in `src/index.css`; continue migrating toward semantic theme tokens before expanding theme-specific styling.
- Latest checks after adding theme support: `npm test` passed (14 tests), `npm run typecheck` passed, and `npm run build` passed. The production JS chunk warning remains (674.32 kB minified, 176.70 kB gzip). No browser-based visual review was available, so inspect both modes at desktop and mobile widths.

### Dark-mode visual correction — 2026-12-11

- User shared a dark-mode screenshot showing white subject notebook cards with pale text and asked about the sidebar/remaining white surfaces.
- `src/index.css` now maps exact `bg-white` surfaces to dark green-charcoal and gives the desktop/mobile sidebar a slightly lighter surface than the page. The Dashboard notebook card text is now intended to contrast on that dark surface. Keep the exact-token selector narrow so hover-only `hover:bg-white/...` utilities do not create always-on fills.
- Latest checks after this correction: `npm test` passed (14 tests), `npm run typecheck` passed, and `npm run build` passed. Bundle warning remains (674.35 kB minified, 176.72 kB gzip). The supplied screenshot was the only visual inspection; recheck other routes and mobile mode.

### Header and sign-in experience polish — 2026-12-11

- Removed the thin bottom divider from the sticky page header in `src/components/layout/AppShell.tsx`, matching the user's request to remove the line between the page title bar and page content.
- Updated `src/pages/AuthPage.tsx`: sign-in and account creation now have a Gradi intro panel with three short benefits on desktop; the panel is hidden on smaller screens so the form stays focused. The forgot/reset screens keep a centered form with the logo.
- Simplified sign-in and registration helper text and changed sample email placeholders to the generic `you@school.edu`. Authentication logic, validation, and form fields are unchanged.
- Verification on 2026-12-11: `npm run typecheck` passed; `npm run build` passed (457.36 kB JS, 121.00 kB gzip). No test suite was run for these presentation-only changes.
- The active project source was subsequently found to be the separate extracted folder `gradi-main\gradi-main`, so the header, soft-sage light sidebar, and more pronounced auth layout were copied into this Git checkout as well. The auth welcome headline now differs between sign-in and sign-up. Latest build in the active source passed with the existing large-chunk warning (676.08 kB minified JS, 177.23 kB gzip).
