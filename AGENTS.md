<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project architecture

This repository contains NestJS and Next.js in one project, running together in a single Node.js process. Respect the existing integration when making changes.

Keep code consistently formatted and easy to read. Follow the project's formatter and formatting conventions, and format changed files before finishing.

Consult `documentation/InspirelyMD Prototypes/` for project flows and portal prototypes; treat prototype behavior and sample data as design references, not implemented features.

### Backend

- Organize NestJS code by feature and portal, with reusable infrastructure in shared directories.
- Use DTOs for request validation, including bodies, route parameters, and query parameters where applicable.
- Use DTOs for response serialization with class-transformer, @exclude, and @expose decorators and swagger.
- Use a consistent API response wrapper and centralized error handling with appropriate HTTP status codes.
- Document APIs with Swagger, including request and response DTOs and authentication requirements.
- Enforce authentication, authorization, and tenant boundaries in the backend.
- Use nano Id of 8 characters for generating unique identifiers for entities.

### Frontend

- Organize the Next.js application for separate platform admin, organization, provider, and patient portals.
- Support mapping each portal to its own domain; design domain routing and session handling together.
- Share reusable components and utilities across portals while keeping portal-specific features organized separately.
- Use a shared API request wrapper around fetch for consistent requests, response handling, and errors; keep feature code independent of the underlying HTTP client.
- Keep secrets server-side and never expose them through `NEXT_PUBLIC_` variables.
- Every table should have search and filter functionality. Add view, edit, and delete functionality to tables if it requires it. If the table does not require these functionalities, do not add them. If table needs pagination, add it. Add badges to tables if it requires it.
- Every form should have validation and submission functionality. Add view, edit, and delete functionality to forms if it requires it. If the form does not require these functionalities, do not add them.
- Follow the folder structure and naming conventions established in the project. Don't make large lines of code in a single page. Keep code modular and reusable.
- All client-side apis should be called in lib/api/[module].ts
- Add toasts alerts where it requires to show success, error, info, warning messages to the user.
- Make sure the UI/UX is consistent. Follow the design from documentation\InspirelyMD Prototypes
- Html inputs are use mantain UI components. Don't use html inputs directly. Use Mantine UI components for all inputs, buttons, tables, modals, etc.
