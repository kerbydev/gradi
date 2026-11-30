# Gradi

Gradi is an academic tracking and forecasting app for MSU-IIT students. The frontend uses Vite and vanilla JavaScript. Laravel is the application API and database access layer. Supabase remains the authentication provider; authenticated frontend requests send the Supabase access token to Laravel, which verifies it with the existing `supabase.auth` middleware.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- PHP 8.5 for the Laravel backend (or another version satisfying its dependency platform requirements)
- Composer
- The existing Supabase project and PostgreSQL database

## Configuration

Configure the existing Laravel backend environment for the PostgreSQL connection and Supabase Auth URL and publishable key. Configure the frontend `.env` with:

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL used by Supabase Auth |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key used by Supabase Auth |
| `VITE_API_BASE_URL` | Laravel API origin, for example `http://localhost:8000` |

Never put a database password or Supabase secret/service-role key in frontend configuration.

The existing Supabase schema is already part of this project. **Do not run schema reset, refresh, or migration commands against the existing database as setup.** This implementation uses the existing academic tables and adds no database migration.

## Run locally

From the outer project directory, start Laravel in one terminal:

```powershell
cd .\backend
composer install
php artisan serve
```

From the outer project directory, start Vite in another terminal:

```powershell
cd .\Gradi
npm install
npm run dev
```

Open the local Vite URL and sign in through Supabase Auth. The backend must be reachable at `VITE_API_BASE_URL`, and Laravel's CORS configuration must allow the frontend origin.

## Checks

```powershell
npm test
npm run build
```

From `backend/`, use `php artisan route:list --path=api` to inspect routes and `php artisan test` to run Laravel tests.

## Academic record import

The Import records page accepts the downloadable Gradi CSV template. It previews and validates rows before sending selected records to Laravel. Possible duplicate subject codes are flagged and existing records are not overwritten. The workflow does not log in to, scrape, or directly integrate with MyIIT; convert an official export to the provided template or enter records manually.

## Configurable eligibility information

Scholarship screening data is kept in `backend/config/scholarships.php`. Honors policy notes and missing criteria are in `backend/config/academic_policies.php`. These screens are informational and do not make official university decisions. Verify current requirements with MSU-IIT OASG and the Registrar.

## Structure

```text
src/
  css/            Shared design tokens and page styles
  js/api/         Laravel API clients
  js/auth/        Supabase authentication flows
  js/components/  Shared interface components
  js/pages/       Route-level views
  js/services/    Grade, prediction, GWA, and analytics utilities
backend/
  app/Http/       Auth middleware and Laravel API controllers
  app/Services/   Academic calculations
  config/         Configurable policy and scholarship information
  routes/api.php  Authenticated and public API routes
```
