# InspirelyMD

InspirelyMD combines a NestJS API and a Next.js frontend in one Node.js process. The repository contains platform admin and clinic features; other portal flows and many database models remain plans. See the implementation guides below for details.

## Requirements

- Node.js compatible with the installed Prisma version: `^20.19`, `^22.12`, or `>=24`.
- npm and a PostgreSQL database, such as Neon.

## Local setup

Run these commands from the repository root. Use a separate development database and check the target database before applying migrations or running seeds.

1. Install dependencies:

   ```powershell
   npm ci
   ```

2. Copy `.env.server.example` to `.env.server`. Set `DATABASE_URL` and generate separate, random secrets of at least 32 characters for the admin and clinic tokens. Keep these values private.

   ```powershell
   Copy-Item .env.server.example .env.server
   ```

   NestJS, the seed and admin bootstrap scripts read `.env.server`. Next.js can use `.env.local` for frontend configuration. Keep server secrets out of `NEXT_PUBLIC_` variables and do not commit environment files.

3. Generate the Prisma client and apply the existing migrations:

   ```powershell
   npx prisma generate
   npx prisma migrate deploy --config prisma7.config.ts
   ```

   The migration configuration reads `DATABASE_URL` from `.env.server`. The center email migration requires an empty `center` table; existing databases with center records need a reviewed, staged backfill before applying that migration.

4. Seed geography and create the initial super admin:

   ```powershell
   npm run seed:geography
   ```

   The seed adds the US, its states and DC and can be repeated. Follow the [platform admin authentication guide](implementation_plan/platform-admin-auth.md) for the interactive bootstrap command. Bootstrap refuses to run when an admin already exists.

5. Start the application:

   ```powershell
   npm run dev
   ```

   Open `http://localhost:3000`, the admin login at `http://localhost:3000/super-admin/login`, or Swagger at `http://localhost:3000/api/docs`. `PORT` can override the default port.

## Build and start

```powershell
npm run build
npm start
```

The build creates the Next.js application and compiles the NestJS server. Run the resulting Node.js application with its server environment and database configured; deployment must support the combined Node.js server.

## Verification

`npm run format:check` checks formatting. The repository does not currently define dedicated test, lint or typecheck scripts; the build and clean-checkout setup have not been validated by this guide.

## Project documentation

- [Platform admin authentication](implementation_plan/platform-admin-auth.md)
- [Pharmacy registration API](implementation_plan/pharmacy-registration-api.md)
- [Clinic onboarding flow](implementation_plan/clinic-onboarding-flow.md)
- [Admin program flow](implementation_plan/admin-program-flow.md)
- [Patient flow](implementation_plan/patient-flow.md)
- [Project flow summary](implementation_plan/project-flow-summary.md)
- [Database schema plan](DATABASE_SCHEMA_PLAN.md)
- [Portal prototypes](documentation/InspirelyMD%20Prototypes/)
