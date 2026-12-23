# Pharmacy registration API

These endpoints require a super admin session using the `platform_admin_access` cookie. Write requests follow the existing same-origin guard. Responses use the shared `success`/`data` or `success`/`statusCode`/`message` wrapper. See `/api/docs` for request DTOs.

## Setup

1. Apply migrations using the project's normal deployment process: `npx prisma migrate deploy`.
2. Run `npm run seed:geography` with `DATABASE_URL` configured in `.env.server`.

The seed is repeatable and adds the United States, its 50 states and DC. It preserves existing records and statuses. US territories and other countries are not included.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/admin/countries` | List active countries. |
| GET | `/api/admin/states?country_uid=...` | List active states, optionally for one country. |
| POST | `/api/admin/pharmacies` | Register a pharmacy using `legal_name`. |
| GET | `/api/admin/pharmacies` | List pharmacies. |
| GET | `/api/admin/pharmacies/:uid` | Get a pharmacy, its locations and coverage. |
| PATCH | `/api/admin/pharmacies/:uid` | Update a pharmacy's name or status. |
| POST | `/api/admin/pharmacies/:uid/locations` | Add a location with its address, country UID and state UID. |
| PATCH | `/api/admin/pharmacies/:uid/locations/:locationUid` | Update a location. |
| POST | `/api/admin/pharmacies/:uid/locations/:locationUid/service-areas` | Add state coverage and optional effective dates. |
| PATCH | `/api/admin/pharmacies/:uid/locations/:locationUid/service-areas/:areaUid` | Close coverage or change its status. |

Coverage periods are inclusive; missing start or end dates are open-ended. The API rejects overlaps for the same location and state, including inactive records, and uses serializable transactions for concurrent creation. Close an existing period before adding a later one. There is no pharmacy deletion endpoint; status changes preserve history. Overlap and date ordering are enforced by these API operations, not by a database exclusion constraint.
