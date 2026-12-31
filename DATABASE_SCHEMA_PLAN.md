# Clinic Database Schema

## Foreign key convention

All foreign keys must reference the related table's unique `uid` column, not its numeric `id`. Name foreign key columns with the `_uid` suffix (for example, `center_uid` references `center.uid`). Numeric `id` columns remain internal primary keys.

External system identifiers (such as `external_order_id`), correlation IDs and the unresolved `gateway_id` are not assumed to be internal foreign keys. Confirm whether `gateway_id` is an external reference or an internal relationship before implementation. A polymorphic `tenant_scope_uid` requires a matching scope type and validation; it is not automatically a foreign key to one table.

## Creator and updater convention

Actor fields such as `created_by`, `updated_by`, `approved_by`, and `assigned_by` contain the actor's UID, never a numeric ID. Determine the allowed actor table separately for each field and operation, including tenant permissions.

- **One user table:** Store the UID in the actor field and add a foreign key to that table's `uid`. Do not add a user-type column. For a system-created record, use a nullable UID when system creation is allowed; do not invent a user. An absent updater is null.
- **Multiple user tables:** Store the UID and a matching `<field>_user_type` that identifies the actor table. Require both values together for a user action. If a system action is allowed, record `SYSTEM` with a null UID; an absent optional action leaves both null. Validate actor existence, permissions, and tenant access in the backend. A polymorphic UID cannot have one conventional foreign key to multiple tables; use a shared actor identity or explicitly typed foreign keys if database-enforced references are required.
- **Undecided actor scope:** Existing type columns below are provisional unless the table's rules specify its allowed actors. Their presence does not grant access to every user type. Decide allowed actors and replace a provisional pair with a direct foreign key where only one user table is permitted before implementation. Backfill legacy actor UIDs only when known.

The fixed pharmacy relationships below use `admin.uid` in the current Prisma implementation; `platform_admin` is the plan's name for that user table. Other schema examples remain design proposals unless explicitly implemented.

## Tenant scope convention

The tenant columns below describe a proposed design, not proof of implementation. Center-scoped records require `central_account_uid`, `organization_uid`, and `center_uid`. Account- and organization-scoped records carry only applicable levels. Platform-shared providers, pharmacies, patient portal accounts and reference data do not belong to one center. Organization-owned forms and programs require account and organization UIDs; center-owned forms require all three tenant UIDs; platform-owned records leave them empty.

Optional tenant UIDs on onboarding, finance, document, notification and integration records represent context when there is one applicable tenant. A platform-level or cross-tenant record may not have one tenant; related allocations and source records retain their own scope. A null tenant UID must never grant access to every tenant. Authorize access using the authenticated actor and authoritative relationships.

When tenant UIDs are present, the organization must belong to the account and the center must belong to that organization and account. Records with the same ownership must match the scope of their authoritative parent; private records must not be linked across tenants. Enforce the applicable relationships using database constraints and backend authorization.

### platform_admin

**Usage:** Stores a platform administrator's login identity, account type and status.

| Column        | Example value        |
| ------------- | -------------------- |
| id            | 1                    |
| uid           | ADM01                |
| name          | Platform Admin       |
| type          | SUPER_ADMIN          |
| email         | admin@example.test   |
| password_hash | secure-password-hash |
| status        | active               |
| deleted_at?   | —                    |
| created_at    | 2026-12-12T10:00Z    |
| updated_at    | 2026-12-12T10:00Z    |
| created_by?   | ?                    |
| updated_by?   | —                    |

**Actor rules:** `created_by` and `updated_by` optionally reference the platform admin table's `uid`; the initial system bootstrap has no creator. An authorized super admin creates subsequent admins. Creator attribution for signup is planned and is not yet stored by the current implementation.

### platform_admin_login_attempt

**Usage:** Records successful and failed platform admin login attempts, including attempts for an unknown account.

| Column                | Example value       |
| --------------------- | ------------------- |
| id                    | 1                   |
| uid                   | LOGIN01             |
| platform_admin_uid?   | ADM01               |
| identifier_hash       | hashed-identifier   |
| status                | failed              |
| failure_reason?       | invalid_credentials |
| ip_address?           | 192.0.2.10          |
| user_agent?           | Browser details     |
| attempted_at          | 2026-12-14T10:00Z   |
| session_uid?          | -                   |
| created_by            | -                   |
| created_by_user_type  | system              |
| updated_by?           | —                   |
| updated_by_user_type? | —                   |
| created_at            | 2026-12-14T10:00Z   |

### platform_admin_session

**Usage:** Tracks a platform admin’s refresh session and its expiry or revocation.

| Column                   | Example value     |
| ------------------------ | ----------------- |
| id                       | 1                 |
| uid                      | ASES01            |
| platform_admin_uid       | ADM01             |
| refresh_token_hash       | secure-token-hash |
| family_uid               | FAM01             |
| replaced_by_session_uid? | —                 |
| expires_at               | 2026-12-19T10:00Z |
| revoked_at?              | —                 |
| created_at               | 2026-12-12T10:00Z |
| created_by               | -                 |
| created_by_user_type     | system            |
| updated_by?              | —                 |
| updated_by_user_type?    | —                 |

### platform_admin_role

**Usage:** Defines a platform-level role that groups administrative permissions.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | AROLE01           |
| code                  | pharmacy_manager  |
| name                  | Pharmacy Manager  |
| status                | active            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### platform_admin_permission

**Usage:** Defines an action that a platform admin may be allowed to perform.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | APERM01           |
| code                  | pharmacies:create |
| description           | Create a pharmacy |
| status                | active            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### platform_admin_role_permission

**Usage:** Connects a platform permission to a platform role.

| Column                        | Example value     |
| ----------------------------- | ----------------- |
| id                            | 1                 |
| uid                           | ARP01             |
| platform_admin_role_uid       | AROLE01           |
| platform_admin_permission_uid | APERM01           |
| created_by                    | -                 |
| created_by_user_type          | system            |
| updated_by?                   | —                 |
| updated_by_user_type?         | —                 |
| created_at                    | 2026-12-12T00:00Z |

### platform_admin_role_assignment

**Usage:** Assigns a platform role to an admin user.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | AUR01             |
| platform_admin_uid      | ADM01             |
| platform_admin_role_uid | AROLE01           |
| status                  | active            |
| assigned_at             | 2026-12-12T10:00Z |
| created_by              | -                 |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

### central_account

**Usage:** Holds the customer’s main tenant account.

**Status values:** `PENDING`, `ACTIVE`, `INACTIVE`, and `SUSPENDED`. Customer onboarding creates linked account, organization, center, owner, and access rows as pending; admin approval activates them together.

| Column                | Example value                           |
| --------------------- | --------------------------------------- |
| id                    | 1                                       |
| uid                   | CA01                                    |
| owner_user_uid?       | U01                                     |
| name                  | Wellness Group                          |
| status                | pending / active / inactive / suspended |
| created_by            | -                                       |
| created_by_user_type  | system                                  |
| updated_by?           | —                                       |
| updated_by_user_type? | —                                       |
| created_at            | 2026-12-12T00:00Z                       |

### organization

**Usage:** Holds a business entity under the tenant account.

| Column                | Example value                           |
| --------------------- | --------------------------------------- |
| id                    | 1                                       |
| uid                   | ORG01                                   |
| central_account_uid   | CA01                                    |
| name                  | Wellness Texas                          |
| status                | pending / active / inactive / suspended |
| created_by            | -                                       |
| created_by_user_type  | system                                  |
| updated_by?           | —                                       |
| updated_by_user_type? | —                                       |
| created_at            | 2026-12-12T00:00Z                       |

### center

**Usage:** Represents an individual clinic or operating location.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | C01               |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| name                  | Hurst Clinic      |
| timezone_uid          | TZ01              |
| status                | active            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |
| updated_at            | 2026-12-12T00:00Z |

**Rules:** `central_account_uid`, `organization_uid` and `timezone_uid` reference their respective `uid` columns. The clinic email is required; address remains a single optional text field. `code` is globally unique when present and is intended for order IDs, URLs and reports. It is optional for existing centers until assigned. Define URL-safe formatting, reserved values and change policy before using it in those flows. The current Prisma model stores a timezone string; map existing values to `timezone.uid` before making this proposed foreign key required.

### center_service_model — proposed

**Usage:** Stores the service, payer, provider review and screening settings chosen for a center.

| Column                | Example value        |
| --------------------- | -------------------- |
| id                    | 1                    |
| uid                   | CSM01                |
| central_account_uid   | CA01                 |
| organization_uid      | ORG01                |
| center_uid            | C01                  |
| version_no            | 1                    |
| service_type          | REVIEW_AND_PRESCRIBE |
| payer_type            | PATIENT              |
| provider_review_mode  | NETWORK              |
| auto_decline_enabled  | false                |
| status                | DRAFT                |
| effective_from?       | —                    |
| effective_to?         | —                    |
| created_by            | ADM01                |
| created_by_user_type  | PLATFORM_ADMIN       |
| updated_by?           | —                    |
| updated_by_user_type? | —                    |
| created_at            | 2026-12-12T00:00Z    |

**Rules:** The tenant UIDs must identify the same center and its parent organization and account. `service_type` is `REVIEW_ONLY` or `REVIEW_AND_PRESCRIBE`; `payer_type` is `CLINIC` or `PATIENT`; `provider_review_mode` is `CLINIC` or `NETWORK`. The prototype limits review-only service to clinic payment; confirm this rule before enforcing it. Keep published changes as new versions and prevent overlapping active periods for a center. A selected provider mode does not itself assign or authorize any provider.

**Screening:** `auto_decline_enabled` is a configuration choice only. The applicable rules, approval process and clinical safeguards must be agreed before enabling automated decisions.

### center_branding — proposed

**Usage:** Stores optional branding and website information for a center.

| Column                | Example value        |
| --------------------- | -------------------- |
| id                    | 1                    |
| uid                   | BRAND01              |
| central_account_uid   | CA01                 |
| organization_uid      | ORG01                |
| center_uid            | C01                  |
| logo_path?            | centers/C01/logo.png |
| icon_path?            | centers/C01/icon.png |
| website_url?          | https://example.test |
| created_by            | —                    |
| created_by_user_type  | —                    |
| updated_by?           | —                    |
| updated_by_user_type? | —                    |
| created_at            | 2026-12-12T00:00Z    |
| updated_at            | 2026-12-12T00:00Z    |

**Rules:** `center_uid` references `center.uid` and is unique, allowing at most one branding record per center. Logo and icon values are storage keys; validate website URLs and file uploads in the application.

### organization_user

**Usage:** Stores organization user accounts. Account and center access are recorded separately.

| Column                | Example value                           |
| --------------------- | --------------------------------------- |
| id                    | 1                                       |
| uid                   | U01                                     |
| name                  | Clinic Admin                            |
| type                  | OWNER / ADMIN / STAFF                   |
| email                 | admin@example.test                      |
| status                | pending / active / inactive / suspended |
| password_hash         | bcrypt hash                             |
| created_by            | -                                       |
| created_by_user_type  | system                                  |
| updated_by?           | —                                       |
| updated_by_user_type? | —                                       |
| created_at            | 2026-12-12T00:00Z                       |

**Rules:** `type` identifies the user's classification: `OWNER`, `ADMIN`, or `STAFF` (default `STAFF`). It does not by itself grant access or permissions. Account, organization and center access must be checked through the relevant access records and their active status. Access records retain their tenant UIDs, which must match the referenced organization and center. Where a user's role differs by organization or center, use the applicable access role rather than treating the user-level type as a scoped permission.

**Prisma alignment pending:** The current Prisma model already has these type values, but it still requires `central_account_uid` on `organization_user`. Its account-scoped email uniqueness and composite user/account references from organization and center access depend on that field. Before removing it from Prisma or the database, design the identity and email uniqueness rules, membership-based tenant validation, replacement foreign keys, session/login behavior and a safe migration for existing records. Removing the field from this plan alone does not change the current implementation.

### organization_user_access

**Usage:** Grants a staff user access to a specific center.

Onboarding-specific data is limited by the current Prisma schema: center address is a single `address` value with `phone` and `timezone`; separate city/state/postal fields and organization legal/display names are not modeled. The owner's phone is recorded on `onboarding_application.owner_phone`.

| Column                | Example value                           |
| --------------------- | --------------------------------------- |
| id                    | 1                                       |
| uid                   | UA01                                    |
| central_account_uid   | CA01                                    |
| organization_uid      | ORG01                                   |
| center_uid            | C01                                     |
| user_uid              | U01                                     |
| status                | pending / active / inactive / suspended |
| valid_from            | —                                       |
| valid_to              | —                                       |
| created_by            | -                                       |
| created_by_user_type  | system                                  |
| updated_by?           | —                                       |
| updated_by_user_type? | —                                       |
| created_at            | 2026-12-12T00:00Z                       |

### iam_role

**Usage:** Defines a role for staff permissions.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | ROLE01            |
| central_account_uid   | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| name                  | Clinic Admin      |
| status                | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### iam_permission

**Usage:** Defines an individual action a user may perform.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PERM01            |
| code                  | patients:create   |
| description           | —                 |
| status                | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### iam_role_permission

**Usage:** Connects permissions to roles.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | —                 |
| central_account_uid   | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| role_uid              | ROLE01            |
| permission_uid        | PERM01            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### iam_user_role

**Usage:** Assigns a role to a staff membership.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | —                 |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| membership_uid        | UA01              |
| role_uid              | ROLE01            |
| valid_from            | —                 |
| valid_to              | —                 |
| status                | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### iam_user_permission_override

**Usage:** Grants or denies a specific permission for a staff membership.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | —                 |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| membership_uid        | UA01              |
| permission_uid        | PERM01            |
| effect                | allow             |
| valid_from            | —                 |
| valid_to              | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

## Patient portal signup and center linking — proposed

1. A clinic creates its center-scoped `patient` and address; it may issue a `patient_invitation` for that specific record. Creating a record does not create portal access.
2. The patient verifies a phone or email with an OTP. An invitation is validated separately and is not, by itself, proof of record ownership.
3. Create or authenticate the platform `patient_account` and verified `patient_auth_identity`. After the approved identity checks, create an active `patient_account_link` to the center record, or create a `patient_link_request` for authorized clinic review.
4. A patient who signs up without an invitation may request linking. Matching phone, email or demographics only identifies candidates; it never grants access or reveals another center's information before verification. No match, an ambiguous match or a rejected request must follow the approved review and support process.
5. A patient can link records at multiple centers. The portal displays only successfully linked centers and checks the active link on every request. Center records and clinical data remain separate; do not automatically merge records.

**Pending:** Agree on identity-proofing evidence, consent or other applicable authorization, manual review and recovery policies, link revocation and correction, shared or reassigned numbers, and legal guardian/dependent access. Secure delivery of invitations and OTPs is also required. The prototypes illustrate SMS invitations and email or SMS verification; they do not establish these linking decisions.

### Form invitation authentication — proposed

1. An authorized clinic creates a `patient_form_invitation` for its patient and sends a link. The link starts the workflow but does not authenticate the patient or grant access to patient data.
2. Validate the token, status and expiry without exposing patient information. Retain the invitation context securely during sign-in. Authenticate an existing `patient_account`, or verify the contact and create an account and `patient_auth_identity` under the approved signup policy. A form-invitation OTP uses `patient_otp_challenge.patient_form_invitation_uid`; an existing logged-in account may use its existing authentication method, with any required step-up verification.
3. Verify that the account is entitled to the invitation's center-specific `patient` record. Reuse a valid `patient_account_link`, create one only after the approved checks, or create a `patient_link_request` for clinic review. If checks fail, the records conflict, or review is pending, do not expose forms, answers or other patient information; offer an authorized recovery or review process. Do not automatically merge accounts or link records because a contact value matches.
4. After authentication and authorization, exchange the valid invitation token atomically for an expiring, revocable, invitation-scoped access grant or session. It must bind the authenticated account, patient, center and invitation, and authorize only the forms in that invitation's `form_snapshot`. A normal `patient_session` authenticates the account; the active account link and scoped grant are separate authorization checks. Define grant persistence, expiry and revocation before implementation.
5. Recheck account, session, link, patient, tenant, invitation, grant and form authorization on every request. Patient submission records are created only after a form is submitted. A resend creates a new invitation; define how a reauthenticated patient resumes earlier drafts or completed forms without duplicating or transferring access.

Authentication, channel verification and authorization are separate. In particular, controlling an email address or phone number alone does not establish ownership of a clinic record. Decide approved proofing and recovery requirements with the business and security owners. SMS has risks such as number reassignment and SIM swaps; manually entered codes are not phishing-resistant. Evaluate stronger authentication and accessible alternatives against the system's risk and applicable assurance requirements. See [NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html) and [NIST SP 800-63A](https://pages.nist.gov/800-63-4/sp800-63a.html); this design is not a claim of NIST compliance.

### patient

**Usage:** Stores a patient's demographic and contact record within a clinic center; it does not itself grant portal access.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | P01               |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| name                  | Alex Johnson      |
| dob                   | 1988-04-12        |
| gender?               | —                 |
| language?             | en                |
| phone?                | —                 |
| email?                | —                 |
| status                | active            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

**Rules:** The tenant UIDs identify the owning center and its parents. This is a center-specific clinical record, not the platform login account. The same person can have separate records at different centers; matching contact details alone never links or merges them.

**Language:** `language` is the patient's preferred language for this center, stored as a language code. A missing value is unknown. The current patient creation service writes the selected `en` or `es` value to `patient.language`. A separate platform-wide portal language preference, if needed, requires its own design. Recording a preference does not by itself translate forms or send invitations.

### patient_address

**Usage:** Stores a patient’s addresses.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | ADDR01            |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| patient_uid           | P01               |
| address_type          | shipping          |
| address_line_1        | 10 Sample Street  |
| address_line_2?       | —                 |
| city                  | Hurst             |
| state                 | TX                |
| postal_code           | 76053             |
| country_code          | US                |
| status                | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### patient_details_confirmation — proposed

**Usage:** Records an authenticated patient's confirmation of their clinic details and current location for a particular form invitation. This is not a form submission, consent or clinical decision.

| Column                      | Example value     |
| --------------------------- | ----------------- |
| id                          | 1                 |
| uid                         | PCNF0001          |
| central_account_uid         | CA01              |
| organization_uid            | ORG01             |
| center_uid                  | C01               |
| patient_uid                 | P01               |
| patient_form_invitation_uid | INV01             |
| confirmed_by_account_uid?   | PA01              |
| current_state_uid?          | STATE01           |
| location_observed_at?       | 2026-12-12T10:00Z |
| status                      | CONFIRMED         |
| confirmed_at?               | 2026-12-12T10:00Z |
| created_by                  | PA01              |
| created_by_user_type        | PATIENT           |
| updated_by?                 | —                 |
| updated_by_user_type?       | —                 |
| created_at                  | 2026-12-12T10:00Z |
| updated_at                  | 2026-12-12T10:00Z |

**Rules:** UIDs reference `patient`, `patient_form_invitation`, `patient_account` and `state` respectively; the patient, center and invitation must share tenant scope, and the account must be authorized for that patient. Record the patient's current physical state and observation time independently of the home or shipping address. Never silently default it from the address or a sample state; validate the state and refresh its applicability when clinical review or a visit occurs. Use it as an input to provider eligibility, not as proof of licensure or permission. Record `CONFIRMED` and `confirmed_at` only when the patient explicitly confirms the displayed details; save-in-progress is not confirmation. Retain separate confirmation events when details are reconfirmed, and prevent duplicate finalization of the same action under concurrency. Decide current-location freshness, other-country handling, draft/resume storage and whether previously completed confirmation can be reused after an invitation resend. This table is proposed.

### patient_contact_preference — proposed

**Usage:** Records a patient's communication choice for a channel in a clinic context.

| Column               | Example value     |
| -------------------- | ----------------- |
| id                   | 1                 |
| uid                  | PCPR0001          |
| central_account_uid  | CA01              |
| organization_uid     | ORG01             |
| center_uid           | C01               |
| patient_uid          | P01               |
| channel              | SMS               |
| allowed              | true              |
| created_by           | PA01              |
| created_by_user_type | PATIENT           |
| updated_by           | PA01              |
| updated_by_user_type | PATIENT           |
| created_at           | 2026-12-12T10:00Z |
| updated_at           | 2026-12-12T10:00Z |

**Rules:** Scope must match the patient and center. One current row per patient, center and channel; supported prototype choices are SMS, email, phone, voicemail and patient portal. Do not default an unknown choice to allowed. A contact preference is not proof that the destination is verified, permission to include sensitive content, a marketing opt-in, or a patient login identity. Define purpose-specific consent, notification settings, availability and change-history rules before use; apply access controls and audit changes. This table is proposed.

### patient_representative — proposed

**Usage:** Stores a person the patient asks the clinic to speak with, together with the requested discussion scope. It does not by itself grant portal access or legal authority.

| Column                | Example value                       |
| --------------------- | ----------------------------------- |
| id                    | 1                                   |
| uid                   | PREP0001                            |
| central_account_uid   | CA01                                |
| organization_uid      | ORG01                               |
| center_uid            | C01                                 |
| patient_uid           | P01                                 |
| full_name             | Example Representative              |
| relationship          | CAREGIVER                           |
| contact               | protected contact                   |
| discussion_scope      | ["APPOINTMENTS", "ORDERS_SHIPPING"] |
| status                | PENDING                             |
| created_by            | PA01                                |
| created_by_user_type  | PATIENT                             |
| updated_by?           | —                                   |
| updated_by_user_type? | —                                   |
| created_at            | 2026-12-12T10:00Z                   |
| updated_at            | 2026-12-12T10:00Z                   |

**Rules:** Tenant scope must match the patient. The prototype proposes appointments, orders and shipping, treatment and results, and billing as separately selected discussion topics. Validate name, relationship, contact and allowed scope; protect contact and access to sensitive information. Do not treat a selected topic as verified authority or a blanket disclosure authorization: define the required authorization evidence, verification, approval, effective period, withdrawal and audit policy before staff use. Removing the person revokes future use under that policy while preserving required history. Patient-portal proxy access, guardian authority and signing rights require separate approved models and verification. `discussion_scope` is a proposed validated JSONB list; this table is proposed.

### patient_account — proposed

**Usage:** Identifies a person who can sign in to the patient portal across centers. It is platform-scoped and contains no clinic-specific medical record.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PA01              |
| status                | ACTIVE            |
| created_by            | —                 |
| created_by_user_type  | SYSTEM            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |
| updated_at            | 2026-12-12T00:00Z |

**Rules:** Account creation and verification do not by themselves grant access to any center record. Access requires an active, verified `patient_account_link`. Disabling an account blocks its sessions without deleting the center's clinical records. Proxy or dependent access requires a separate authorization design.

### patient_auth_identity — proposed redesign

**Usage:** Stores a verified email or phone login identifier for a platform patient account.

| Column                | Example value        |
| --------------------- | -------------------- |
| id                    | 1                    |
| uid                   | AUTH01               |
| patient_account_uid   | PA01                 |
| status                | ACTIVE               |
| channel               | EMAIL                |
| normalized_identifier | patient@example.test |
| verified_at?          | —                    |
| created_by            | -                    |
| created_by_user_type  | system               |
| updated_by?           | —                    |
| updated_by_user_type? | —                    |
| created_at            | 2026-12-12T00:00Z    |

**Rules:** `patient_account_uid` references `patient_account.uid`. Normalize identifiers consistently by channel. An active verified identifier belongs to at most one account; enforce uniqueness on the normalized channel and identifier for active verified identities. New or changed identifiers must be verified before use. Reassignment, replacement, recovery and identity-retirement rules require a reviewed process and must not transfer existing record access automatically. Do not expose whether an identifier exists through public responses.

### patient_account_link — proposed

**Usage:** Grants one patient account access to a specific center patient record after identity checks.

| Column                | Example value         |
| --------------------- | --------------------- |
| id                    | 1                     |
| uid                   | PAL01                 |
| patient_account_uid   | PA01                  |
| central_account_uid   | CA01                  |
| organization_uid      | ORG01                 |
| center_uid            | C01                   |
| patient_uid           | P01                   |
| status                | ACTIVE                |
| verification_method   | INVITATION_AND_REVIEW |
| verified_at           | 2026-12-12T10:00Z     |
| revoked_at?           | —                     |
| created_by            | —                     |
| created_by_user_type  | SYSTEM                |
| updated_by?           | —                     |
| updated_by_user_type? | —                     |
| created_at            | 2026-12-12T10:00Z     |

**Rules:** `patient_account_uid` references `patient_account.uid`; the patient UID and tenant UIDs must identify the same center record. Only one active self-access link may exist per center patient record; reject duplicate active account/record links and retain revoked links for history. Only active links to an active account and patient permit access. Verify authorization for the requested center and patient on every request, regardless of hostname or session. Revoke access without deleting the clinic record. Proxy/dependent access is not modeled by this self-access rule.

### patient_link_request — proposed

**Usage:** Tracks a request to link an account to an existing center patient record when additional verification or staff review is needed.

| Column                       | Example value     |
| ---------------------------- | ----------------- |
| id                           | 1                 |
| uid                          | PLR01             |
| patient_account_uid          | PA01              |
| central_account_uid          | CA01              |
| organization_uid             | ORG01             |
| center_uid                   | C01               |
| patient_uid                  | P01               |
| patient_invitation_uid?      | PINV01            |
| patient_form_invitation_uid? | INV01             |
| status                       | PENDING           |
| verification_method?         | —                 |
| review_notes?                | —                 |
| reviewed_by?                 | —                 |
| reviewed_by_user_type?       | —                 |
| reviewed_at?                 | —                 |
| created_by                   | —                 |
| created_by_user_type         | SYSTEM            |
| updated_by?                  | —                 |
| updated_by_user_type?        | —                 |
| created_at                   | 2026-12-12T10:00Z |

**Rules:** The account, patient and optional invitation reference their UID columns; at most one of `patient_invitation_uid` and `patient_form_invitation_uid` may be present. The patient and invitation must match the same tenant and each other. A form invitation can start a link review but does not itself grant portal access. Staff review is restricted to authorized users of that center. A request is not an access grant: create an active link only after the required checks succeed. Log decisions without exposing candidate center names or health data to an unverified requester. Define review evidence, expiration, duplicate-request handling and correction/appeal procedures before implementation.

### patient_invitation — proposed

**Usage:** Invites a patient to claim one center patient record and begin portal access; paperwork invitations remain separate.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PINV01            |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| patient_uid           | P01               |
| channel               | SMS               |
| destination_snapshot  | +15550000000      |
| token_hash            | secure-hash       |
| status                | PENDING           |
| expires_at            | 2026-12-12T18:00Z |
| consumed_at?          | —                 |
| revoked_at?           | —                 |
| created_by            | U01               |
| created_by_user_type  | ORGANIZATION_USER |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T10:00Z |

**Rules:** The patient and tenant UIDs must identify the same record. Store only a hash of a high-entropy, single-use invitation token; expire and revoke tokens, and consume atomically. Protect the destination snapshot and avoid displaying it or patient details before verification. Possession of an invitation or phone OTP alone does not grant record access: require the approved identity checks before linking. Resending or changing the destination must invalidate prior usable invitations as defined by policy. Log delivery status separately from access approval.

### patient_session — proposed redesign

**Usage:** Tracks an authenticated patient session.

| Column                    | Example value     |
| ------------------------- | ----------------- |
| id                        | 1                 |
| uid                       | SESSION01         |
| patient_account_uid       | PA01              |
| refresh_token_hash        | hash-example      |
| expires_at                | 2026-12-12T18:00Z |
| patient_auth_identity_uid | AUTH01            |
| family_uid                | FAM-P01           |
| replaced_by_session_uid?  | —                 |
| revoked_at?               | —                 |
| created_by                | -                 |
| created_by_user_type      | system            |
| updated_by?               | —                 |
| updated_by_user_type?     | —                 |
| created_at                | 2026-12-12T00:00Z |

**Rules:** The account and identity UIDs must reference the same active account. Store only refresh-token hashes, rotate tokens and revoke session families on replay. A session authenticates the account; it does not grant access to every center. Resolve the requested center and check an active account link and patient status for each protected request. Define domain and cookie scope, expiration and recovery before implementation.

### program_category — proposed

**Usage:** Shared reference list used to classify programs and filter the program catalogue.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PCAT01            |
| code                  | GLP1_WEIGHT_LOSS  |
| name                  | GLP-1 weight loss |
| status                | active            |
| created_by            | —                 |
| created_by_user_type  | —                 |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |
| updated_at            | 2026-12-12T00:00Z |

**Rules:** `uid` and `code` are unique. Inactive categories remain available for existing references but cannot be selected for new programs. A centrally maintained list is proposed; category ownership and permissions remain to be decided.

### program

**Usage:** Defines a treatment program offered by the clinic.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PR01              |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| owner_type            | ORGANIZATION      |
| program_category_uid  | PCAT01            |
| name                  | Weight Management |
| status                | active            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

**Rules:** `owner_type` is `PLATFORM` or `ORGANIZATION`. Platform programs have no tenant UIDs; organization programs require both `central_account_uid` and `organization_uid`, and the organization must belong to that account. `program_category_uid` references `program_category.uid`. The category is shared by the program's versions; a center product can select its own category override. How category changes affect historical reporting remains an open decision.

### program_version

**Usage:** Preserves a version of a program and its configuration.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PRV01             |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| program_uid           | PR01              |
| version_no            | 1                 |
| settings_snapshot     | —                 |
| status                | published         |
| published_at          | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### center_program

**Usage:** Enables a program version as a center product and stores its basic product and storefront details.

| Column                | Example value                    |
| --------------------- | -------------------------------- |
| id                    | 1                                |
| uid                   | CP01                             |
| central_account_uid   | CA01                             |
| organization_uid      | ORG01                            |
| center_uid            | C01                              |
| program_version_uid   | PRV01                            |
| name                  | Tirzepatide Weight Loss Program  |
| program_category_uid? | PCAT01                           |
| internal_sku?         | WS-TIRZ                          |
| short_description?    | Weekly treatment with check-ins. |
| tags                  | ["GLP-1", "Injection"]           |
| product_status        | DRAFT                            |
| effective_from?       | —                                |
| effective_to?         | —                                |
| status                | active                           |
| created_by            | -                                |
| created_by_user_type  | system                           |
| updated_by?           | —                                |
| updated_by_user_type? | —                                |
| created_at            | 2026-12-12T00:00Z                |
| updated_at            | 2026-12-12T00:00Z                |

**Rules:** `program_version_uid` references the selected `program_version.uid`. `name` is required. When `program_category_uid` is present, it references `program_category.uid` and overrides the underlying program's category for this center product; otherwise, use the program's category. `internal_sku`, when provided, is unique within the center. `short_description` is limited to 140 characters. `tags` stores the product's labels as an array.

`product_status` is `DRAFT`, `INVITE_ONLY`, or `LIVE`: draft products are unavailable to patients; invite-only products are hidden from the storefront but may be offered by staff; live products may appear on the storefront and be offered by staff. The separate `status` controls whether the center-program record is active. Publication readiness and access must still be checked. These rules require application enforcement; the schema fields alone do not implement storefront or invitation behavior.

**Migration:** `20261229130000_add_center_program_product_details` defines the new center-product fields, backfills product names and legacy overview settings from the related program/version, and makes `name` required. Existing categories continue to inherit from the related program unless a center-level category override is set.

### center_program_plan — proposed

**Usage:** Identifies a plan offered by a center for a particular enabled program. A center program can have multiple plans, such as one-, three- and six-month courses.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | CPPLAN01          |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| center_program_uid    | CP01              |
| name                  | 3-month plan      |
| status                | active            |
| created_by            | —                 |
| created_by_user_type  | —                 |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |
| updated_at            | 2026-12-12T00:00Z |

**Rules:** `center_program_uid` references `center_program.uid`. Status controls whether the plan can be offered to new patients; historical selections must remain available for reference.

### center_program_plan_version — proposed

**Usage:** Preserves the patient-facing price, course duration and billing terms offered for a plan during an effective period.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | CPPLANVER01       |
| central_account_uid     | CA01              |
| organization_uid        | ORG01             |
| center_uid              | C01               |
| center_program_plan_uid | CPPLAN01          |
| version_no              | 1                 |
| course_duration_value   | 3                 |
| course_duration_unit    | month             |
| amount_per_charge       | 1119.00           |
| currency                | USD               |
| billing_type            | recurring         |
| charge_interval_value?  | 3                 |
| charge_interval_unit?   | month             |
| visible_on_storefront   | true              |
| status                  | published         |
| effective_from          | 2026-12-12T00:00Z |
| effective_to?           | —                 |
| created_by              | —                 |
| created_by_user_type    | —                 |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

**Rules:** `center_program_plan_uid` references `center_program_plan.uid`; its combination with `version_no` is unique. Charge amount is the patient-facing amount per charge, not pharmacy cost. Course duration and, for recurring billing, the charge interval must be positive. One-time billing has no recurring charge interval. Published terms are preserved; create a new version for changes and prevent overlapping published effective periods for the same plan. Retiring a plan must not alter existing patient terms.

**Pending:** The proposed patient enrollment below records the accepted plan version. Renewal, price-change notice and billing behavior need a separate design. A version table alone does not establish which terms a patient accepted.

### patient_program_enrollment — proposed

**Usage:** Records a patient's program-plan enrollment and its commercial lifecycle, including the selected plan version, billing option and acceptance. See [center program plans and billing](implementation_plan/center-program-plan.md) for the related proposed billing options and enrollment flow.

| Column                          | Example value     |
| ------------------------------- | ----------------- |
| id                              | 1                 |
| uid                             | ENRL0001          |
| central_account_uid             | CA01              |
| organization_uid                | ORG01             |
| center_uid                      | C01               |
| patient_uid                     | P01               |
| center_program_plan_version_uid | CPPLANVER01       |
| billing_option_uid?             | —                 |
| accepted_at?                    | —                 |
| starts_at?                      | —                 |
| status                          | PENDING           |
| created_by                      | —                 |
| created_by_user_type            | —                 |
| updated_by?                     | —                 |
| updated_by_user_type?           | —                 |
| created_at                      | 2027-01-10T10:00Z |
| updated_at                      | 2027-01-10T10:00Z |

**Rules:** `uid` is unique and eight characters. Tenant UIDs must identify the same center and its parent organization and account. `patient_uid` references `patient.uid`, and `center_program_plan_version_uid` references `center_program_plan_version.uid`; the patient and plan version must belong to the same center scope. When selected, `billing_option_uid` references the proposed `center_program_plan_billing_option.uid` and must belong to the selected plan version and center. A `PENDING` record may exist before the patient selects a billing option or accepts terms; leave `accepted_at` and `starts_at` null until those events occur. It can anchor onboarding form requests but is not an active enrollment, accepted agreement, payment or clinical approval. Enforce matching relationships with foreign keys and database constraints where possible, and validate authorization and tenant scope in the backend. Preserve the accepted plan version and billing option for history; later plan changes must not silently rewrite accepted terms. Record timestamps in UTC.

**Clinical relationship:** An enrollment can exist before clinical review and can be associated with multiple clinical cases over time. `treatment_case.enrollment_uid` links each related case to the enrollment; it is not necessary to create a case to enroll or send onboarding paperwork. Enrollment status is separate from the case's clinical status and decisions. Preserve the relationship and accepted terms even when a case is closed or declined. The circumstances requiring a new case, including refill workflows, remain to be decided.

**Pending:** Define permitted statuses and transitions beyond the proposed `PENDING`, acceptance evidence and actor, enrollment start and completion, duplicate or overlapping enrollments, and the clinical case creation triggers. Signing agreements, payment, clinical approval and activation may have different prerequisites; do not infer one from another. Reconcile the billing option design with the billing fields currently shown on `center_program_plan_version`, and define renewal, cancellation, pause and price-change rules. This table and the billing option are proposed, not implemented Prisma models or migrations.

### center_pricing_policy — proposed

**Usage:** Records the clinic's default rule for setting program prices during onboarding. The resulting offered price is stored separately in `center_program_plan_version`.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | CPPOL01           |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| version_no            | 1                 |
| pricing_mode          | MARKUP_PERCENT    |
| markup_percent?       | 85.00             |
| status                | DRAFT             |
| effective_from?       | —                 |
| effective_to?         | —                 |
| created_by            | ADM01             |
| created_by_user_type  | PLATFORM_ADMIN    |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-22T00:00Z |

**Rules:** `pricing_mode` is `CATALOGUE_DEFAULT`, `MARKUP_PERCENT` or `FIXED_PRICE`. A nonnegative `markup_percent` is required only for `MARKUP_PERCENT`. Fixed amounts belong to individual program plan versions, not this clinic-wide rule. Preserve published versions and prevent overlapping effective periods for a center. A rule change does not rewrite previously offered or accepted prices.

**Pending:** Define the authoritative catalogue price, applicable pharmacy cost, rounding, currency, and when suggested prices become published offers. These prototype choices do not themselves establish patient acceptance.

### center_exam_fee — proposed

**Usage:** Records the clinic's per-exam fee for review-only services; actual billed charges are recorded separately in the billing tables.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | CEF01             |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| version_no            | 1                 |
| amount                | 35.00             |
| currency              | USD               |
| status                | DRAFT             |
| effective_from?       | —                 |
| effective_to?         | —                 |
| created_by            | ADM01             |
| created_by_user_type  | PLATFORM_ADMIN    |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-22T00:00Z |

**Rules:** The amount is nonnegative. Preserve published fee versions and prevent overlapping effective periods for a center. Apply this fee only when the relevant service and billing rules permit it; record the actual fee and its source when billing an exam. Confirm fee ownership, applicability and change approval before implementation.

### form

**Usage:** Defines an intake, consent or follow-up form.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | F01               |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| owner_type            | CENTER            |
| category              | PATIENT_INTAKE    |
| status                | active            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### form_version

**Usage:** Stores a draft or published form definition as JSON.

| Column                | Example value                        |
| --------------------- | ------------------------------------ |
| id                    | 1                                    |
| uid                   | FV01                                 |
| central_account_uid?  | CA01                                 |
| organization_uid?     | ORG01                                |
| center_uid?           | C01                                  |
| form_uid              | F01                                  |
| version_no            | 1                                    |
| schema_json           | {schema_version: 1, sections: [...]} |
| status                | DRAFT                                |
| published_at?         | —                                    |
| created_by            | -                                    |
| created_by_user_type  | system                               |
| updated_by?           | —                                    |
| updated_by_user_type? | —                                    |
| created_at            | 2026-12-12T00:00Z                    |

**JSON definition:** `schema_json` is the source of truth for the form version. It contains `schema_version`, sections and layout, stable question and option keys, question types, translated labels and help text, options, settings and validation, conditional rendering, and screening rules. Form-level titles and descriptions remain in `form_translation`; question and section translations belong in the JSON. Do not store patient answers in the form definition.

`version_no` identifies a form's content version; `schema_version` inside the JSON identifies the JSON format. Draft JSON can be edited; a published definition must be immutable. Changes to published content create a new version, and each submission references the exact version shown to the patient. Since titles in `form_translation` are not versioned, decide how to preserve the title shown to patients before allowing it to change.

**Conditions and safety:** Validate stable keys, input types, option values, layout, supported JSON schema version, operators, dependency references and cycles before publishing. Support conditions based on answers and approved patient facts such as age or gender, with explicit behavior for missing or declined values. Do not infer clinical facts from gender. Evaluate visibility and required rules on both the client and server, and define what happens to answers when questions become hidden. Clinical screening is separate from visibility logic and requires approved rules and review; avoid executable code in JSON.

**Current implementation gap:** Prisma uses `form_version.schema_snapshot` rather than the planned `schema_json`; `form_submission.answers` remains the planned answer field. Prisma also directly links a form version to an optional program version, while `program_form_assignment_rule` provides connections at three levels. Reconcile the direct link and rule behavior before declaring one authoritative; do not maintain competing sources of truth. Center ownership and authorization for form versions require further implementation review.

### form_translation

**Usage:** Stores a form title and optional description for one language.

| Column       | Example value     |
| ------------ | ----------------- |
| id           | 1                 |
| uid          | FT01              |
| form_uid     | F01               |
| locale       | en                |
| title        | Patient intake    |
| description? | Intake questions  |
| created_at   | 2026-12-12T00:00Z |
| updated_at   | 2026-12-12T00:00Z |

**Rules:** `form_uid` references `form.uid`; `(form_uid, locale)` is unique. The translation inherits its form's ownership. Prisma currently attaches translations to the form, not a version; decide how to preserve the title and description shown to patients when translations change.

### center_form_version

**Usage:** Makes a form version available to a center.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | FM01              |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| form_version_uid      | FV01              |
| status                | active            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

**Rules:** `center_uid` and `form_version_uid` reference their respective `uid` columns. A center can enable an eligible platform form, a form owned by its organization, or its own center-owned form. It cannot enable another center's private form. This record manages availability of a particular version; the form's `owner_type` and tenant UIDs define ownership.

### program_form_assignment_rule — proposed

**Usage:** Connects an exact form version to a program version, a center product, or a center plan version. One requirement belongs to exactly one of these levels. Requirements from the applicable levels are combined when assigning forms to a patient.

| Column                           | Example value     |
| -------------------------------- | ----------------- |
| id                               | 1                 |
| uid                              | FREQ0001          |
| central_account_uid?             | CA01              |
| organization_uid?                | ORG01             |
| center_uid?                      | C01               |
| program_version_uid?             | —                 |
| center_program_uid?              | CP01              |
| center_program_plan_version_uid? | —                 |
| form_version_uid                 | FV01              |
| purpose                          | INTAKE            |
| trigger                          | ENROLLMENT        |
| required                         | true              |
| sequence                         | 1                 |
| status                           | ACTIVE            |
| effective_from                   | 2026-12-12T00:00Z |
| effective_to?                    | —                 |
| created_by                       | —                 |
| created_by_user_type             | —                 |
| updated_by?                      | —                 |
| updated_by_user_type?            | —                 |
| created_at                       | 2026-12-12T00:00Z |
| updated_at                       | 2026-12-12T00:00Z |

**Relationships and scope:** Exactly one of `program_version_uid`, `center_program_uid` and `center_program_plan_version_uid` is required; enforce this with a database check and individual foreign keys to the respective `uid` columns. `form_version_uid` references `form_version.uid`. A program-level requirement inherits its program's platform or organization scope; center and plan requirements carry all three matching tenant UIDs. Validate the plan version's authoritative parent and tenant scope, and enforce matching relationships with database constraints where possible and backend authorization.

**Form ownership:** `form.owner_type` is `PLATFORM`, `ORGANIZATION` or `CENTER`. A platform form has no tenant UIDs; an organization form requires its account and organization UIDs and has no center UID; a center form requires all three matching tenant UIDs. A requirement may use only a published form version eligible for its scope. A shared program cannot require a center-private form; a center cannot use another center's or organization's private form. A null tenant UID never grants access. Confirm how shared versions are published and made available through `center_form_version`.

**Resolution and history:** Program, center product and selected plan version requirements are additive by default; a lower level must not silently remove a required program form. Define explicit approval and replacement rules before allowing overrides. Preserve the assigned requirements and exact form versions in `patient_form_invitation.form_snapshot` at invitation time, and record applicable requirements on `form_submission` when the patient submits; an invitation or requirement is not consent evidence. Preserve historical assignments and submissions. For a configuration change, close the prior effective period and create a new requirement row; do not rewrite history. `effective_to`, when present, must follow `effective_from`. Prevent overlapping duplicate requirements for the same parent, form version, purpose and trigger, including concurrent writes; allow non-overlapping historical periods. Define how to deduplicate consent across levels without relying on form name.

**Pending:** Define valid purposes and triggers, recurring check-in and consent-expiry rules, and whether an existing patient's future check-ins use the enrollment-time requirement or a later approved version. `program_form_assignment_rule` exists in Prisma; reconcile its fields and behavior with this plan, the old planned `program_form_requirement`, and `form_version.program_version_uid` during implementation.

**Enrollment agreements — proposed:** The forms system manages the full agreement text and its published versions. At enrollment, resolve applicable program, center product and selected plan version rules for intake and agreements, including each rule's required or optional status. Show each agreement separately with its full text and individual choice; a single signature may cover the explicitly accepted versions. Privacy notices, authorizations, treatment consents and membership agreements can have different meanings and policies even when represented as forms. `CONSENT` is an existing form category; decide whether other agreement categories are needed instead of assuming every agreement is clinical consent.

Resolve the agreements to assign and preserve their requirement, tenant, patient and selected plan version before sending the invitation. Create a `form_submission` only when the patient submits the form, preserving locale and exact content shown. Enrollment-scoped assignments use a pending `patient_program_enrollment` and do not require a treatment case. Case-scoped assignments use a treatment case. These links are proposed; do not create a case solely to satisfy a form relationship.

Draft choices and a saved signature draft are not signed consent. On final submission, revalidate the assigned versions, individual choices, required items, signer and signature, then atomically record one signing event and one evidence row per accepted agreement. The patient must see which agreements the signature covers. A declined optional agreement is not accepted evidence; define how to record a decline and what happens when a required agreement is declined. Preserve the signed versions and evidence even if the form or rule later changes.

The prototype's 12-month duration is an example, not a universal expiry rule. Decide validity, renewal, reuse, withdrawal, re-consent, signer identity and guardian authority separately for each agreement and applicable context. Enrollment activation, payment and clinical work may have different prerequisites; define those transitions rather than assuming signing alone activates an enrollment. Legal and clinical owners should approve the content and signing policy.

### treatment_case — proposed

**Usage:** Tracks one patient clinical treatment request at a center. Screening, provider review, clinical decisions, prescriptions, labs and applicable charges and orders link to this case. This is separate from the patient's program enrollment and its payment or subscription lifecycle.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | CASE01            |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| patient_uid           | P01               |
| enrollment_uid?       | ENRL0001          |
| program_version_uid   | PRV01             |
| source                | clinic            |
| status                | intake_pending    |
| opened_at             | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

**Rules:** `enrollment_uid`, when present, references `patient_program_enrollment.uid`; the case and enrollment must identify the same patient, center, organization and account. The case's `program_version_uid` must match the underlying program version of the enrollment's selected center plan version. Enforce these relationships in the database where possible and validate them in the backend. Multiple cases may reference one enrollment, with their own clinical statuses and history; no assumption is made that every refill creates a new case. A null enrollment allows a standalone clinic case only where the approved workflow permits it. Confirm which workflows require enrollment before imposing a non-null constraint. A case status or provider decision must not automatically change enrollment, billing or payment status.

**Why separate:** Combining the records would conflate an ongoing enrollment with potentially repeated clinical requests, and the current plan already attaches clinical decisions, provider assignments, labs, prescriptions, orders and case-specific charges to `case_uid`. The shared patient and tenant fields enforce scope and are not copied commercial or clinical status. Do not copy accepted plan, billing option or payment details into each case; resolve those through the linked enrollment, preserving the version used for each event where required. Both tables and their linkage remain planned, not implemented Prisma models or migrations.

### patient_form_invitation — proposed

**Usage:** Stores an expiring, revocable invitation for a patient to access assigned intake, consent or agreement forms. A form submission is created only when the patient submits, not when the link is sent.

**Rules:** This invitation covers only its assigned forms, not general portal access. Require patient-account authentication, an authorized link to the intended center patient record, and a scoped grant as described in the form invitation authentication flow. Store only a high-entropy token's hash; possession alone is not consent or record access. A resend creates a new invitation and token, invalidates old unconsumed links and stale queued messages, and preserves prior invitations, submissions and answers. Invalidate outstanding OTP challenges bound to the replaced invitation. Decide whether existing grants are revoked and define how the new invitation securely accesses previously assigned forms, drafts and submissions without reparenting or duplication. Email and WhatsApp use separate notifications, not duplicate assignments. Delivery is not form completion.

**Open decisions:** Define draft storage if save-and-resume is required, how a replacement invitation securely accesses existing drafts and submissions, and whether existing grants are revoked on resend. The snapshot identifies assigned versions but does not itself grant access or record consent.

| Column                | Example value       |
| --------------------- | ------------------- |
| id                    | 1                   |
| uid                   | INV01               |
| central_account_uid   | CA01                |
| organization_uid      | ORG01               |
| center_uid            | C01                 |
| patient_uid           | P01                 |
| form_snapshot         | JSONB example below |
| token_hash            | hash-example        |
| expires_at            | 2026-12-12T18:00Z   |
| consumed_at?          | —                   |
| revoked_at?           | —                   |
| status                | PENDING             |
| created_by            | -                   |
| created_by_user_type  | system              |
| updated_by?           | —                   |
| updated_by_user_type? | —                   |
| created_at            | 2026-12-12T00:00Z   |

**Form snapshot — proposed:** `form_snapshot` is a required JSONB snapshot of the exact forms assigned at issuance. Example values are fictional:

```json
{
  "schema_version": 1,
  "forms": [
    {
      "form_version_uid": "intk0001",
      "required": true
    },
    {
      "form_version_uid": "cons0001",
      "required": true
    },
    {
      "form_version_uid": "agrm0001",
      "required": false
    }
  ]
}
```

The server resolves and validates every published version against the patient, clinic, applicable enrollment or case, form ownership and assignment rules before saving. Validate the JSON schema, permitted fields, duplicate versions and required flags. JSON references do not enforce foreign keys: validate existence, scope and authorization in the backend and define concurrency, deletion and retention rules so historical versions remain available. Preserve the snapshot after issuance; later changes to a program or form must not alter what was sent. A resend creates a new invitation with the same assigned snapshot for the same intended workflow; changing the assigned forms requires a separately authorized action and must not silently rewrite history. Do not place patient answers, OTPs or tokens in the snapshot. If multiple assignment rules resolve to one form, preserve their provenance and define how conflicting required flags are handled before deduplication. An invitation does not record patient acceptance or submission.

### form_submission

**Usage:** Records a form and its answers when the patient submits it. An invitation may link multiple submitted forms. Sending an invitation must not create a submission.

| Column                            | Example value     |
| --------------------------------- | ----------------- |
| id                                | 1                 |
| uid                               | SUB01             |
| central_account_uid               | CA01              |
| organization_uid                  | ORG01             |
| center_uid                        | C01               |
| patient_uid                       | P01               |
| patient_form_invitation_uid?      | INV01             |
| enrollment_uid?                   | ENRL0001          |
| case_uid?                         | —                 |
| program_form_assignment_rule_uid? | FREQ0001          |
| form_uid                          | F01               |
| form_version_uid                  | FV01              |
| locale                            | en                |
| answers                           | {answers:[...]}   |
| status                            | SUBMITTED         |
| submitted_at                      | 2026-12-12T10:00Z |
| created_by                        | -                 |
| created_by_user_type              | system            |
| updated_by?                       | —                 |
| updated_by_user_type?             | —                 |
| created_at                        | 2026-12-12T00:00Z |

**Rules:** When present, `patient_form_invitation_uid` references `patient_form_invitation.uid` and must match the patient and tenant. One submission references at most one invitation, while an invitation may have multiple submissions. A submission without an invitation requires a separately authorized access workflow. `enrollment_uid` and `case_uid` reference their respective UIDs and must not both be set; enrollment onboarding requires the enrollment reference, while a clinical submission uses the case reference. Both may be null for an authorized standalone submission or existing records. Enforce the parent check and tenant/patient consistency with database constraints where possible and backend authorization. The submitted version must belong to `form_uid` and be authorized by the applicable assignment; the optional `program_form_assignment_rule_uid` must match the exact version and applicable program, center, plan and patient scope. Preserve the resolved rule, required/optional meaning, form version and displayed content; define a snapshot or explicit links if multiple applicable rules resolve to one form before deduplicating. Prevent duplicate final submissions for the same intended occurrence transactionally while permitting recurring forms and authorized amendments; define occurrence and revision rules before implementation.

Store answers in `answers`, keyed by stable question keys from the referenced `form_version`. Record the language shown and validate answers, question visibility and required fields against that exact version. Preserve submitted answers and use an auditable amendment or new submission for corrections. A later case does not reparent or duplicate the enrollment submission; link applicable evidence explicitly. Current Prisma uses `form_submission` for both `SENT` assignments and answers; the desired submission-only lifecycle, new relationships and migration of existing records remain proposed. Define separate draft storage if needed. Do not infer patient completion from `SENT` or invitation delivery.

### agreement_signing_event — proposed

**Usage:** Records one completed signing action that can cover multiple individually accepted agreement submissions. It is not created for a draft or merely opening an agreement.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | SIG00001          |
| central_account_uid     | CA01              |
| organization_uid        | ORG01             |
| center_uid              | C01               |
| patient_uid             | P01               |
| signer_uid              | P01               |
| signer_type             | PATIENT           |
| signature_method        | TYPED             |
| signature_document_uid? | DOC01             |
| signed_at               | 2026-12-12T10:00Z |
| created_at              | 2026-12-12T10:00Z |

**Rules:** The patient and any signature document must belong to the same authorized center and tenant scope. Record the actual signer and their authority; guardian or representative identity, authorization and verification require a separately approved design. `signature_method` distinguishes the supported typed or drawn method; define secure storage, retention and access to the signature artifact and any additional audit metadata before implementation. A signing event must cover at least one accepted agreement through `consent_evidence`, and the final submission must be atomic and idempotent. Preserve completed events and artifacts; do not silently replace them.

### consent_evidence — proposed

**Usage:** Records signed consent and the version accepted by the patient.

| Column                      | Example value     |
| --------------------------- | ----------------- |
| id                          | 1                 |
| uid                         | CON01             |
| central_account_uid         | CA01              |
| organization_uid            | ORG01             |
| center_uid                  | C01               |
| patient_uid                 | P01               |
| form_submission_uid         | SUB02             |
| consent_version_uid         | FV02              |
| agreement_signing_event_uid | SIG00001          |
| evidence_document_uid?      | —                 |
| effective_from?             | —                 |
| effective_to?               | —                 |
| withdrawn_at?               | —                 |
| created_by                  | -                 |
| created_by_user_type        | system            |
| updated_by?                 | —                 |
| updated_by_user_type?       | —                 |
| created_at                  | 2026-12-12T00:00Z |

**Rules:** Each row represents one accepted agreement version and references its `form_submission`, its exact `form_version` through `consent_version_uid`, and the shared `agreement_signing_event`. The submission's patient, version and tenant scope must match the evidence and signing event; enforce matching relationships in the database where possible and validate them in the backend. The signer and signed time come from the signing event. Prevent duplicate evidence for the same submission and signing event, and preserve the displayed language and exact versioned content. Signature or agreement artifacts must be accessible only to authorized users.

For example, three separately accepted agreements produce three submissions and three evidence rows pointing to one signing event. An unchecked, declined or draft agreement produces no accepted evidence. The submission identifies the originating enrollment or case; use `enrollment_consent_link` or `case_consent_link` for explicit reuse or applicability. `effective_from`, `effective_to` and withdrawal behavior are agreement-specific policies; record changes without rewriting the original acceptance. The evidence record, signing event and enrollment linkage are proposals, not existing Prisma functionality.

### enrollment_consent_link — proposed

**Usage:** Connects accepted consent evidence to a patient's program enrollment without requiring a treatment case.

| Column               | Example value     |
| -------------------- | ----------------- |
| id                   | 1                 |
| uid                  | ECL00001          |
| central_account_uid  | CA01              |
| organization_uid     | ORG01             |
| center_uid           | C01               |
| enrollment_uid       | ENRL0001          |
| consent_evidence_uid | CON01             |
| purpose              | treatment         |
| created_by           | —                 |
| created_by_user_type | —                 |
| created_at           | 2026-12-12T00:00Z |

**Rules:** The enrollment and evidence reference their respective UID columns and must match the patient and tenant. Prevent duplicate links for the same enrollment, evidence and purpose. Create a link only for accepted evidence; an invitation, draft or declined agreement does not qualify. Validate applicability, expiry, withdrawal and reuse policy before linking evidence to another enrollment or case. A later case can reference applicable evidence through `case_consent_link` without changing the original request or submission.

### case_consent_link

**Usage:** Connects consent evidence to a treatment case.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | J000000028        |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| case_uid              | CASE01            |
| consent_evidence_uid  | CON01             |
| purpose               | treatment         |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

**Rules:** The case and consent evidence must identify the same patient and tenant. Validate purpose, authorization, applicability, expiry, withdrawal and reuse before linking; prevent duplicate links for the same case, evidence and purpose. Enrollment-origin evidence may be linked to a related case without moving its original submission. A link does not create or modify consent evidence.

### screening_rule_version

**Usage:** Stores a version of the system’s screening rules.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | RULE01            |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| program_version_uid   | PRV01             |
| version               | 1                 |
| rule_set              | {...}             |
| approved_by           | U01               |
| approved_by_user_type | ORGANIZATION_USER |
| published_at          | —                 |
| created_by            | ----------------- |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

**Actor decision pending:** The actor type and UID shown are provisional. Confirm the allowed actor tables and required permissions for this action before implementation; use a direct UID foreign key without a type column if only one user table is allowed.

### screening_result

**Usage:** Records the algorithm’s approve, not approve or undecided result.

| Column                 | Example value     |
| ---------------------- | ----------------- |
| id                     | 1                 |
| uid                    | SCR01             |
| central_account_uid    | CA01              |
| organization_uid       | ORG01             |
| center_uid             | C01               |
| case_uid               | CASE01            |
| rule_version_uid       | RULE01            |
| evaluation_status      | completed         |
| supersedes_result_uid? | —                 |
| outcome?               | undecided         |
| score?                 | —                 |
| reasons                | —                 |
| evaluated_at           | —                 |
| created_by             | -                 |
| created_by_user_type   | system            |
| updated_by?            | —                 |
| updated_by_user_type?  | —                 |
| created_at             | 2026-12-12T00:00Z |

### screening_review

**Usage:** Tracks clinic staff inspection of a screening result.

| Column                 | Example value     |
| ---------------------- | ----------------- |
| id                     | 1                 |
| uid                    | SREV01            |
| central_account_uid    | CA01              |
| organization_uid       | ORG01             |
| center_uid             | C01               |
| case_uid               | CASE01            |
| screening_result_uid   | SCR01             |
| assigned_user_uid?     | U01               |
| status                 | pending           |
| assigned_at?           | —                 |
| reviewed_by_user_uid?  | —                 |
| reviewed_at?           | —                 |
| review_notes?          | —                 |
| resolution?            | —                 |
| resolution_reason?     | —                 |
| supersedes_review_uid? | —                 |
| created_by             | -                 |
| created_by_user_type   | system            |
| updated_by?            | —                 |
| updated_by_user_type?  | —                 |
| created_at             | 2026-12-12T00:00Z |

### screening_review_event

**Usage:** Records actions taken during a clinic screening review.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | SREV-E01          |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| screening_review_uid  | SREV01            |
| actor_user_uid        | U01               |
| event_type            | assigned          |
| notes?                | —                 |
| occurred_at           | 2026-12-11T18:30Z |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### provider

**Usage:** Stores the provider’s main profile.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | DR01              |
| name                  | Dr Example        |
| npi?                  | example-only      |
| status                | active            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### master_qualification — proposed

**Usage:** Shared reference list of provider qualifications, including degrees.

| Column                | Example value      |
| --------------------- | ------------------ |
| id                    | 1                  |
| uid                   | DEG01              |
| central_account_uid?  | —                  |
| organization_uid?     | —                  |
| center_uid?           | —                  |
| name                  | Doctor of Medicine |
| abbreviation          | MD                 |
| status                | active             |
| created_by            | —                  |
| created_by_user_type  | —                  |
| updated_by?           | —                  |
| updated_by_user_type? | —                  |
| created_at            | 2026-12-12T00:00Z  |
| updated_at            | 2026-12-12T00:00Z  |

**Rules:** `uid` is unique. Null tenant UIDs identify a platform-shared qualification. For scoped qualifications, the account is required; an organization must belong to that account, and a center requires and must belong to that organization and account. Authorize access using the applicable tenant scope.

### provider_qualification — proposed

**Usage:** Records a qualification earned by a provider. A provider can have multiple qualifications.

| Column                   | Example value          |
| ------------------------ | ---------------------- |
| id                       | 1                      |
| uid                      | PDEG01                 |
| provider_uid             | DR01                   |
| master_qualification_uid | DEG01                  |
| name                     | Doctor of Medicine     |
| institution_name         | Example Medical School |
| graduation_year?         | 2015                   |
| verification_status      | pending                |
| verified_at?             | —                      |
| created_by?              | —                      |
| created_by_user_type?    | —                      |
| updated_by?              | —                      |
| updated_by_user_type?    | —                      |
| created_at               | 2026-12-12T00:00Z      |
| updated_at               | 2026-12-12T00:00Z      |

**Rules:** `provider_uid` references `provider.uid` and `master_qualification_uid` references `master_qualification.uid`. `name` records the qualification name at the time it is associated with the provider; later master name changes do not automatically overwrite it. Verification and supporting document requirements are pending; the record alone does not establish a verified credential. Audit actor relationships must follow the actor types allowed to manage the record.

### master_specialty — proposed

**Usage:** Shared reference list of provider specialties.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | SPEC01            |
| central_account_uid?  | —                 |
| organization_uid?     | —                 |
| center_uid?           | —                 |
| name                  | Family Medicine   |
| status                | active            |
| created_by            | —                 |
| created_by_user_type  | —                 |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |
| updated_at            | 2026-12-12T00:00Z |

**Rules:** `uid` is unique. Null tenant UIDs identify a platform-shared specialty. For scoped specialties, the account is required; an organization must belong to that account, and a center requires and must belong to that organization and account. Authorize access using the applicable tenant scope.

### provider_specialty — proposed

**Usage:** Connects a provider to a specialty. A provider can have multiple specialties.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PSPEC01           |
| provider_uid          | DR01              |
| master_specialty_uid  | SPEC01            |
| name                  | Family Medicine   |
| status                | active            |
| created_by?           | —                 |
| created_by_user_type? | —                 |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |
| updated_at            | 2026-12-12T00:00Z |

**Rules:** `provider_uid` references `provider.uid` and `master_specialty_uid` references `master_specialty.uid`; the pair is unique. `name` records the specialty name at the time it is associated with the provider; later master name changes do not automatically overwrite it. A specialty association alone does not indicate board certification or license verification. Audit actor relationships must follow the actor types allowed to manage the record.

### provider_license

**Usage:** Stores the provider’s state licenses.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | LIC01             |
| provider_uid          | DR01              |
| jurisdiction          | TX                |
| number                | TX-EXAMPLE        |
| active_from           | 2026-01-01        |
| expires_at            | 2027-12-31        |
| verification_status   | verified          |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### provider_invitation — proposed

**Usage:** Invites a provider to join the platform or connect to a center.

| Column                | Example value                                |
| --------------------- | -------------------------------------------- |
| id                    | 1                                            |
| uid                   | PINV01                                       |
| central_account_uid?  | —                                            |
| organization_uid?     | —                                            |
| center_uid?           | —                                            |
| provider_group_uid?   | PGRP01                                       |
| provider_uid?         | DR01                                         |
| engagement_uid?       | —                                            |
| intended_npi?         | 1234567890                                   |
| data                  | {"first_name":"Alicia","last_name":"Moreno"} |
| token_hash            | secure-token-hash                            |
| token_generation      | 1                                            |
| status                | PENDING                                      |
| expires_at            | 2027-01-01T10:00Z                            |
| accepted_at?          | —                                            |
| revoked_at?           | —                                            |
| created_by            | ADM01                                        |
| created_by_user_type  | PLATFORM_ADMIN                               |
| updated_by?           | —                                            |
| updated_by_user_type? | —                                            |
| created_at            | 2026-12-25T10:00Z                            |

**Rules:** The provider network is the overall network; an individual provider group is a `provider_group` entity within it. This plan does not introduce a separate network record. A super admin may select an active provider group when creating the invitation. When selected, `provider_group_uid` references `provider_group.uid`; otherwise it is null. Super admin invitations are platform-scoped: all three tenant UIDs and `engagement_uid` are null. Any future center invitation requires all three matching tenant UIDs and a separate authorized flow. `provider_uid`, when known, references `provider.uid`. `engagement_uid`, when present in a center invitation, references `provider_engagement.uid` and must match the provider and center. The optional NPI is an intended identifier, not proof of identity or a verified credential. Resolve duplicate or conflicting provider identities through an authorized review; do not silently merge records.

On successful acceptance, resolve the intended provider and atomically consume the invitation. If a group was selected, create its membership in the same transaction or reuse the provider's existing active membership without creating a duplicate. Validate that the selected group is still active before acceptance; if not, leave the invitation unaccepted and require an authorized resolution. If no group was selected, create no membership and do not modify a group; any later connection requires a separate authorized action. Handle concurrent acceptance and duplicate membership with database constraints and transactional checks. Membership is a group connection, not proof of credential verification, clinic access, or permission to review or prescribe. Record acceptance and membership attribution; preserve membership history. Define status and group requirements for any future non-super-admin invitation flows separately.

`data` is a proposed JSONB object containing the inviter-entered onboarding prefill, including `first_name` and `last_name`. Validate allowed fields, types and length on the backend. After the required invitation and recipient verification checks, return only the necessary fields for the provider portal to prefill editable inputs; submitted profile data must be independently validated. Preserve the original invitation data as the admin-entered snapshot when a provider corrects their name. The data is not verified identity and must not contain tokens, passwords or unrelated sensitive information; apply access and retention controls. Keep authoritative relationship, status, scope and token fields in their dedicated columns.

The invitation is independent of its delivery channel. One invitation may have one or more linked `notification` records for `EMAIL`, `SMS`, or `WHATSAPP`, each with its own destination and delivery history. The super admin selects the channel and destination; email is not required for an SMS or WhatsApp invitation. Verify that the recipient is entitled to claim the intended provider identity using the approved onboarding policy; control of a message destination alone is not proof of professional identity. Acceptance and credential verification are separate, and an accepted invitation alone does not authorize a center engagement, case review, or prescribing.

Store only a hash of a high-entropy, single-use invitation token on this record. Check status, expiry, scope, and identity requirements and consume acceptance atomically; acceptance invalidates the token across all channels. Revocation or expiry prevents further acceptance. On resend or destination change, issue a replacement token and atomically invalidate the prior token before sending; queued messages with an invalidated token must be cancelled when possible and cannot be used if delivered. Define duplicate-invitation, expiry, rate-limit, and account-recovery policies before implementation. Audit the actual inviter according to their user type.

### provider_group — proposed

**Usage:** Identifies a provider group managed at the platform level within the overall provider network. This entity was previously named `provider_network` in the plan; it represents a group, not the network as a whole.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PGRP01            |
| name                  | Example Group     |
| status                | ACTIVE            |
| created_by            | —                 |
| created_by_user_type  | —                 |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-25T10:00Z |
| updated_at            | 2026-12-25T10:00Z |

### provider_group_membership — proposed

**Usage:** Records a provider's membership in a provider group.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PNM01             |
| provider_group_uid    | PGRP01            |
| provider_uid          | DR01              |
| status                | ACTIVE            |
| effective_from        | 2026-12-25T10:00Z |
| effective_to?         | —                 |
| created_by            | —                 |
| created_by_user_type  | —                 |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-25T10:00Z |

**Rules:** The UIDs reference `provider_group.uid` and `provider.uid`. Preserve membership history and prevent overlapping active periods for the same provider and group.

### provider_group_director — proposed

**Usage:** Records a provider's appointment as medical director of a provider group, including its effective period and history.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PGDR0001          |
| provider_group_uid    | PGRP01            |
| provider_uid          | DR01              |
| status                | ACTIVE            |
| effective_from        | 2026-12-25T10:00Z |
| effective_to?         | —                 |
| created_by            | ADM01             |
| created_by_user_type  | PLATFORM_ADMIN    |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-25T10:00Z |
| updated_at            | 2026-12-25T10:00Z |

**Rules:** `uid` is a unique eight-character identifier. `provider_group_uid` references `provider_group.uid` and `provider_uid` references `provider.uid`. Use UTC effective timestamps; when present, `effective_to` must be later than `effective_from`. Preserve appointment history by closing the previous effective period and creating a new row when the director changes; prevent overlapping active periods for the same provider and group, including concurrent updates. Authorize and audit appointments and changes. A director appointment does not itself grant clinic access, case access or prescribing permission.

**Pending decisions:** Confirm whether a group must have a director, whether more than one director may serve at the same time, whether the director must also have an active group membership, and which credentials and permissions the role requires. If only one director is allowed, enforce non-overlapping active appointments across the group. This table is a proposal, not an implemented Prisma model or migration.

### center_provider_group — proposed

**Usage:** Attaches a provider group to a center for possible case review.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | CPN01             |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| provider_group_uid    | PGRP01            |
| status                | ACTIVE            |
| effective_from        | 2026-12-25T10:00Z |
| effective_to?         | —                 |
| created_by            | —                 |
| created_by_user_type  | —                 |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-25T10:00Z |

**Rules:** Tenant UIDs identify the same center and its parents; `provider_group_uid` references `provider_group.uid`. Preserve attachment history and prevent overlapping active periods for the same center and group. Attachment alone does not grant individual provider access; engagement, permissions and credential checks remain required. These group tables and the invitation's group reference remain proposed; reconcile existing implementation and any migrations before adopting the names.

### provider_document — proposed

**Usage:** Links a provider to an uploaded credential or other provider document.

| Column                      | Example value     |
| --------------------------- | ----------------- |
| id                          | 1                 |
| uid                         | PDOC01            |
| provider_uid                | DR01              |
| document_uid                | DOC01             |
| provider_license_uid?       | LIC01             |
| provider_qualification_uid? | —                 |
| purpose                     | LICENSE           |
| created_by                  | —                 |
| created_by_user_type        | —                 |
| updated_by?                 | —                 |
| updated_by_user_type?       | —                 |
| created_at                  | 2026-12-25T10:00Z |

**Rules:** The UIDs reference their respective tables. Any linked license or qualification must belong to the same provider; a record cannot link both. Keep the actual file in the configured storage, with metadata in `document`. Document access must be authorized.

### provider_credential_verification — proposed

**Usage:** Records a review of a provider's profile or an individual credential.

| Column                      | Example value     |
| --------------------------- | ----------------- |
| id                          | 1                 |
| uid                         | PCV01             |
| created_by                  | —                 |
| created_by_user_type        | —                 |
| updated_by?                 | —                 |
| updated_by_user_type?       | —                 |
| provider_uid                | DR01              |
| provider_license_uid?       | LIC01             |
| provider_qualification_uid? | —                 |
| provider_document_uid?      | PDOC01            |
| review_type                 | LICENSE           |
| outcome                     | APPROVED          |
| reviewed_by_admin_uid       | ADM01             |
| reviewed_at                 | 2026-12-25T10:00Z |
| notes?                      | —                 |

**Rules:** The reviewer references `admin.uid`; the provider, credential and document must match. Require the matching credential for a license or qualification review and do not link both in one review. Preserve separate reviews as history. A verified credential alone does not activate a center engagement or authorize prescribing.

### provider_engagement

**Usage:** Connects a provider to a specific center.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | ENG01             |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| provider_uid          | DR01              |
| source                | CLINIC            |
| active_from           | —                 |
| active_to             | —                 |
| status                | active            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

**Rules:** `source` identifies whether this engagement came from the clinic (`CLINIC`) or the overall provider network (`NETWORK`). How to represent a provider connected to the same center through both sources remains to be decided. Group attachment and provider permissions require their own authorization rules. `NETWORK` remains the engagement source value; it is not the name of the group entity.

### pharmacy_provider_registration

**Usage:** Tracks a provider's registration and status with a pharmacy or its integration partner.

| Column                   | Example value         |
| ------------------------ | --------------------- |
| id                       | 1                     |
| uid                      | REG01                 |
| provider_uid             | DR01                  |
| pharmacy_uid?            | PH-A                  |
| integration_account_uid? | —                     |
| external_ref             | partner-prescriber-01 |
| status                   | approved              |
| verified_at              | —                     |
| pharmacy_location_uid?   | PHLOC01               |
| created_by               | -                     |
| created_by_user_type     | system                |
| updated_by?              | —                     |
| updated_by_user_type?    | —                     |
| created_at               | 2026-12-12T00:00Z     |

### case_provider_assignment

**Usage:** Records which provider is assigned to a case.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | ASG01             |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| case_uid              | CASE01            |
| engagement_uid        | ENG01             |
| assigned_by           | U01               |
| assigned_by_user_type | ORGANIZATION_USER |
| assigned_at           | —                 |
| ended_at?             | —                 |
| status                | assigned          |
| created_by            | ----------------- |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

**Actor decision pending:** The actor type and UID shown are provisional. Confirm the allowed actor tables and required permissions for this action before implementation; use a direct UID foreign key without a type column if only one user table is allowed.

### case_proposed_medication

**Usage:** Stores medicine proposed by clinic staff for provider review.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PROP01            |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| case_uid              | CASE01            |
| proposed_by           | U01               |
| proposed_by_user_type | ORGANIZATION_USER |
| clinical_snapshot     | —                 |
| pharmacy_product_uid? | SKU-A             |
| quantity              | 1                 |
| unit                  | vial              |
| status                | proposed          |
| created_by            | ----------------- |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

**Actor decision pending:** The actor type and UID shown are provisional. Confirm the allowed actor tables and required permissions for this action before implementation; use a direct UID foreign key without a type column if only one user table is allowed.

### clinical_decision

**Usage:** Records the provider’s approval, rejection or request for more care.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | DEC01             |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| case_uid              | CASE01            |
| engagement_uid        | ENG01             |
| decision              | lab_required      |
| note                  | —                 |
| decided_at            | 2026-12-11T19:00Z |
| supersedes_uid?       | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### visit_request

**Usage:** Records a request for a video or in-person consultation.

| Column                      | Example value     |
| --------------------------- | ----------------- |
| id                          | 1                 |
| uid                         | VIS01             |
| central_account_uid         | CA01              |
| organization_uid            | ORG01             |
| center_uid                  | C01               |
| case_uid                    | CASE01            |
| requested_by_engagement_uid | ENG01             |
| mode                        | video             |
| reason                      | —                 |
| status                      | requested         |
| created_by                  | -                 |
| created_by_user_type        | system            |
| updated_by?                 | —                 |
| updated_by_user_type?       | —                 |
| created_at                  | 2026-12-12T00:00Z |

### appointment

**Usage:** Tracks a scheduled consultation and its status.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | APPT01            |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| visit_request_uid     | VIS01             |
| engagement_uid        | ENG01             |
| start_at              | —                 |
| end_at                | —                 |
| mode                  | video             |
| status                | scheduled         |
| completed_at?         | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### lab_partner

**Usage:** Stores a lab service provider.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | LAB-P01           |
| name                  | Example Lab       |
| status                | active            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### center_lab_partner — proposed

**Usage:** Enables a lab partner for a clinic during onboarding or later configuration.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | CLAB01            |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| lab_partner_uid       | LAB-P01           |
| status                | ACTIVE            |
| effective_from?       | —                 |
| effective_to?         | —                 |
| created_by            | ADM01             |
| created_by_user_type  | PLATFORM_ADMIN    |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-22T00:00Z |

**Rules:** `lab_partner_uid` references `lab_partner.uid`. Prevent overlapping active periods for the same center and partner. Enabling a partner does not guarantee test availability, provider eligibility or integration readiness; validate these when ordering.

### lab_test_catalog

**Usage:** Stores available lab tests and external test codes.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | TEST01            |
| lab_partner_uid       | LAB-P01           |
| external_code string  | —                 |
| name                  | Example Test      |
| status                | active            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### lab_order

**Usage:** Records a lab order for a treatment case.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | LAB01             |
| central_account_uid     | CA01              |
| organization_uid        | ORG01             |
| center_uid              | C01               |
| case_uid                | CASE01            |
| lab_partner_uid         | LAB-P01           |
| ordering_engagement_uid | ENG01             |
| external_id?            | —                 |
| status                  | requested         |
| requested_at            | —                 |
| sent_at?                | —                 |
| created_by              | -                 |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

### lab_order_item

**Usage:** Stores each test or panel in a lab order.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | LI01              |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| lab_order_uid         | LAB01             |
| test_uid              | TEST01            |
| code_snapshot         | 004515            |
| description_snapshot  | —                 |
| status                | requested         |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### lab_document

**Usage:** Links a requisition, report or result document to a lab order.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | LDOC01            |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| lab_order_uid         | LAB01             |
| document_uid          | DOC01             |
| purpose               | requisition       |
| external_ref?         | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### lab_result

**Usage:** Stores or references a returned lab result.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | RES01             |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| lab_order_uid         | LAB01             |
| lab_order_item_uid?   | LI01              |
| document_uid?         | DOC02             |
| result_json?          | —                 |
| external_id?          | —                 |
| received_at           | —                 |
| status                | received          |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### lab_result_review

**Usage:** Records the provider’s review of a lab result.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | REV01             |
| central_account_uid     | CA01              |
| organization_uid        | ORG01             |
| center_uid              | C01               |
| lab_result_uid          | RES01             |
| reviewer_engagement_uid | ENG01             |
| reviewed_at             | —                 |
| clinical_decision_uid?  | DEC02             |
| notes                   | —                 |
| created_by              | -                 |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

### prescription

**Usage:** Records a provider-issued prescription.

| Column                     | Example value     |
| -------------------------- | ----------------- |
| id                         | 1                 |
| uid                        | RX01              |
| central_account_uid        | CA01              |
| organization_uid           | ORG01             |
| center_uid                 | C01               |
| case_uid                   | CASE01            |
| clinical_decision_uid      | DEC02             |
| prescribing_engagement_uid | ENG01             |
| issued_at                  | —                 |
| status                     | active            |
| signed_document_uid?       | —                 |
| created_by                 | -                 |
| created_by_user_type       | system            |
| updated_by?                | —                 |
| updated_by_user_type?      | —                 |
| created_at                 | 2026-12-12T00:00Z |

### prescription_item

**Usage:** Stores each prescribed medicine and its clinical directions.

| Column                                | Example value       |
| ------------------------------------- | ------------------- |
| id                                    | 1                   |
| uid                                   | RXI01               |
| central_account_uid                   | CA01                |
| organization_uid                      | ORG01               |
| center_uid                            | C01                 |
| prescription_uid                      | RX01                |
| source_proposal_uid?                  | PROP01              |
| drug_snapshot                         | Example medicine    |
| strength                              | —                   |
| dosage_form                           | —                   |
| route                                 | —                   |
| quantity                              | 1                   |
| unit                                  | vial                |
| sig                                   | approved directions |
| days_supply?                          | —                   |
| refills?                              | 0                   |
| status                                | active              |
| clinical_decision_uid                 | DEC02               |
| case_proposed_medication_version_uid? | PROPVER01           |
| approved_snapshot                     | {medicine: example} |
| signed_at                             | 2026-12-12T19:00Z   |
| created_by                            | -                   |
| created_by_user_type                  | system              |
| updated_by?                           | —                   |
| updated_by_user_type?                 | —                   |
| created_at                            | 2026-12-12T00:00Z   |

### prescription_document

**Usage:** Links a signed or uploaded script to a prescription.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PDOC01            |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| prescription_uid      | RX01              |
| document_uid          | DOC03             |
| purpose               | signed_script     |
| actor_type            | PROVIDER          |
| actor_uid             | DR01              |
| verification_status   | verified          |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### integration_account

**Usage:** Stores connection configuration references for an external partner.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | INT01             |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| provider_type         | pharmacy          |
| owner_scope           | platform          |
| environment           | sandbox           |
| secret_reference      | secret-ref        |
| status                | active            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### timezone — proposed

**Usage:** Shared reference list of IANA time zones available for clinic and other scheduling settings.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | TZ01              |
| name                  | Central Time      |
| iana_name             | America/Chicago   |
| status                | active            |
| created_by            | —                 |
| created_by_user_type  | —                 |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-23T00:00Z |
| updated_at            | 2026-12-23T00:00Z |

**Rules:** `uid` and `iana_name` are unique. Use a valid IANA identifier for time-zone calculations; do not rely on a fixed UTC offset because daylight-saving and historical rules can change. Inactive entries remain available for existing references but cannot be selected for new records. Maintain the reference list and time-zone database through an established source.

### country — proposed

**Usage:** Shared country reference data for addresses and other features.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | COUNTRY01         |
| name                  | United States     |
| code                  | US                |
| calling_code          | +1                |
| status                | active            |
| created_by            | —                 |
| created_by_user_type  | —                 |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |
| updated_at            | 2026-12-12T00:00Z |

**Rules:** `uid` and the ISO 3166-1 alpha-2 `code` are unique. Store `calling_code` as text with a leading `+`; it is not unique because multiple countries can share one code. This field stores a primary international calling code; if a country must support multiple codes, add a separate country-to-calling-code table. Validate complete phone numbers separately rather than using the calling code alone.

### state — proposed

**Usage:** Shared state reference data belonging to a country.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | STATE01           |
| country_uid           | COUNTRY01         |
| name                  | Texas             |
| code                  | TX                |
| status                | active            |
| created_by            | —                 |
| created_by_user_type  | —                 |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |
| updated_at            | 2026-12-12T00:00Z |

**Rules:** `country_uid` references `country.uid`. The combination of `country_uid` and `code` is unique; state codes use the country-specific subdivision code (for example, `TX` in the US).

### pharmacy

**Usage:** Stores a pharmacy business or dispensing entity.

| Column      | Example value      |
| ----------- | ------------------ |
| id          | 1                  |
| uid         | PH-A               |
| code?       | PHARM-A            |
| legal_name  | Example Pharmacy A |
| status      | active             |
| created_by  | ADM01              |
| updated_by? | —                  |
| created_at  | 2026-12-12T00:00Z  |

**Actor rules:** `created_by` references `admin.uid` (platform admin) and is required; `updated_by` optionally references `admin.uid`. No actor-type columns are needed for these fixed relationships.

**Code:** `code` is optional and globally unique when present. Existing pharmacies can remain without a code until one is assigned. It is separate from the immutable internal `uid` and external integration identifiers.

### pharmacy_integration_mapping

**Usage:** Connects a pharmacy to an external integration.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | PIM01             |
| pharmacy_uid            | PH-A              |
| integration_account_uid | INT01             |
| external_pharmacy_id    | EXT-PH1           |
| status                  | active            |
| created_by              | -                 |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

### pharmacy_service_area

**Usage:** Records a state where a particular pharmacy location can fulfill orders. A location can serve multiple states, and multiple locations can serve the same state.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | AREA01            |
| pharmacy_location_uid | PHLOC01           |
| state_uid             | STATE01           |
| effective_from        | —                 |
| effective_to          | —                 |
| status                | active            |
| revision              | 1                 |
| created_by            | ADM01             |
| updated_by?           | —                 |
| created_at            | 2026-12-12T00:00Z |

**Rules:** `pharmacy_location_uid` references `pharmacy_location.uid`, and `state_uid` references `state.uid`. The pharmacy is identified through the location. Preserve historical coverage periods; prevent overlapping effective periods for the same location and state. When both dates are present, `effective_to` must not be earlier than `effective_from`. Country-level and county-level coverage are outside this state-based design.

**Actor rules:** `created_by` references `admin.uid` (platform admin) and is required; `updated_by` optionally references `admin.uid`. No actor-type columns are needed for these fixed relationships.

**Coverage concurrency plan — not yet implemented:**

- `revision` is a positive integer, initially `1`. Return it with each coverage record. Every successful change to coverage dates or status increments it atomically; unchanged requests need not increment it. This column and the API contract require a future migration and implementation.
- Require an update request to supply the revision it read. Inside a database transaction, lock the parent pharmacy location row, then read the coverage record by UID and location. If its revision differs, return `409 Conflict`; the caller must reload and decide whether to submit again. Do not silently replay a stale user edit.
- Validate against the freshly read record: the end cannot precede the start, and an existing end cannot be extended or cleared. A missing end is open-ended and may be closed. Save the change, updater and incremented revision atomically. Validate the pharmacy/location relationship and admin authorization.
- All coverage creates and updates for the location must acquire the same parent-row lock before reading coverage or writing it. For a create, check overlaps for the same location and state within that transaction before inserting. If a close and a replacement period are submitted as one operation, perform both in the same transaction. Other writers, imports and maintenance jobs must follow the same protocol; otherwise this lock does not protect against them.
- Existing date semantics remain inclusive at both ends, and null means unbounded. A new period beginning exactly when the previous period ends overlaps it; use a later start. Inactive rows also participate in overlap checks. Confirm whether the business requires calendar dates or timestamps before changing these semantics.
- As a database-level safeguard against writers that bypass the lock, evaluate a PostgreSQL GiST exclusion constraint over location, state and the inclusive coverage range, including inactive records. The current columns are nullable `timestamp(3)` values; any migration must preserve unbounded and inclusive semantics, check and resolve existing overlaps first, and verify extension privileges and behavior on the target database. This constraint does not by itself prevent extending an end date; the update rule still needs enforcement.
- Verify with two database connections: competing closes from the same revision allow only one update; a stale status edit cannot overwrite a newer change; concurrent overlapping creates allow only one; a close racing a new period cannot produce overlap; and adjacent non-overlapping periods succeed. Test rejected extensions, null bounds, equal boundaries, authorization and rollback. If serializable transactions are used, handle serialization failures by retrying the entire transaction within a bounded policy or returning a conflict; revalidate the caller's revision and business rules after any retry.

Current implementation uses a serializable overlap check for creation, but the update reads and writes separately and does not use `revision` or the shared location lock. These safeguards are planned, not present in the current API or database.

References: [PostgreSQL transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html), [serialization failure handling](https://www.postgresql.org/docs/current/mvcc-serialization-failure-handling.html), and [range exclusion constraints](https://www.postgresql.org/docs/current/rangetypes.html#RANGETYPES-CONSTRAINT).

### pharmacy_product

**Usage:** Stores a manually added or imported pharmacy-specific product, including products awaiting a global medication mapping.

| Column                   | Example value     |
| ------------------------ | ----------------- |
| id                       | 1                 |
| uid                      | SKU-A             |
| pharmacy_uid             | PH-A              |
| source_type              | manual            |
| integration_account_uid? | -                 |
| external_product_id?     | -                 |
| review_status            | pending_review    |
| clinical_description     | Example medicine  |
| strength                 | 1 mg/mL           |
| form                     | injection         |
| package_qty              | 1                 |
| package_unit             | mL                |
| billable_unit            | vial              |
| status                   | draft             |
| pharmacy_location_uid    | PHLOC01           |
| created_by               | -                 |
| created_by_user_type     | system            |
| updated_by?              | —                 |
| updated_by_user_type?    | —                 |
| created_at               | 2026-12-12T00:00Z |

### center_pharmacy_product

**Usage:** Controls which pharmacy products are available to a center.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | CSP01             |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| pharmacy_product_uid  | SKU-A             |
| status                | active            |
| effective_from        | —                 |
| effective_to          | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### pharmacy_product_price

**Usage:** Stores effective-dated pharmacy acquisition costs and clinic prices for a center pharmacy product. These are separate from a program plan's offered price.

| Column                      | Example value     |
| --------------------------- | ----------------- |
| id                          | 1                 |
| uid                         | PRICE01           |
| central_account_uid         | CA01              |
| organization_uid            | ORG01             |
| center_uid                  | C01               |
| center_pharmacy_product_uid | CSP01             |
| acquisition_cost            | 100.00            |
| clinic_price                | 150.00            |
| currency                    | USD               |
| valid_from                  | —                 |
| valid_to                    | —                 |
| created_by                  | -                 |
| created_by_user_type        | system            |
| updated_by?                 | —                 |
| updated_by_user_type?       | —                 |
| created_at                  | 2026-12-12T00:00Z |

**Rules:** `center_pharmacy_product_uid` references `center_pharmacy_product.uid` in the same tenant. Amounts are nonnegative and use the stated currency. Preserve historical prices and prevent overlapping effective periods for a product and center. Define whether the clinic price applies to B2B medication charges before using it in billing; it is not automatically the patient program price.

### pharmacy_order

**Usage:** Records an order prepared for or sent to a pharmacy.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | PO-A              |
| central_account_uid     | CA01              |
| organization_uid        | ORG01             |
| center_uid              | C01               |
| case_uid                | CASE01            |
| patient_uid             | P01               |
| pharmacy_uid            | PH-A              |
| integration_account_uid | INT01             |
| destination_type        | patient           |
| address_snapshot        | {...}             |
| status                  | rejected          |
| pharmacy_location_uid   | PHLOC01           |
| created_by              | -                 |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

### pharmacy_order_item

**Usage:** Stores each prescribed medicine in a pharmacy order.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | POI-A             |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| order_uid             | PO-A              |
| prescription_item_uid | RXI01             |
| pharmacy_product_uid  | SKU-A             |
| quantity              | 1                 |
| unit                  | vial              |
| sig_snapshot          | —                 |
| product_snapshot      | —                 |
| status                | rejected          |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### pharmacy_order_submission_attempt

**Usage:** Records each attempt to submit an order to a pharmacy.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | ATT01             |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| order_uid             | PO-A              |
| attempt_no            | 1                 |
| request_key           | order-send-01     |
| external_order_id?    | EXT-O1            |
| status                | rejected          |
| sent_at?              | —                 |
| resolved_at?          | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### pharmacy_order_event

**Usage:** Stores pharmacy order status updates.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | EV01              |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| order_uid             | PO-A              |
| source                | pharmacy          |
| external_event_id?    | EXT-E1            |
| event_type            | rejected          |
| occurred_at?          | —                 |
| received_at           | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### order_reroute

**Usage:** Records a request or decision to move an order to another pharmacy.

| Column                 | Example value     |
| ---------------------- | ----------------- |
| id                     | 1                 |
| uid                    | RR01              |
| central_account_uid    | CA01              |
| organization_uid       | ORG01             |
| center_uid             | C01               |
| original_order_uid     | PO-A              |
| replacement_order_uid? | PO-B              |
| reason                 | unavailable       |
| prior_external_state   | rejected          |
| status                 | reviewed          |
| requested_by           | —                 |
| requested_by_user_type | ?                 |
| reviewed_by?           | —                 |
| reviewed_by_user_type? | ?                 |
| created_by             | ----------------- |
| created_by_user_type   | system            |
| updated_by?            | —                 |
| updated_by_user_type?  | —                 |
| created_at             | 2026-12-12T00:00Z |

**Actor decision pending:** The actor type and UID shown are provisional. Confirm the allowed actor tables and required permissions for this action before implementation; use a direct UID foreign key without a type column if only one user table is allowed.

### order_reroute_item

**Usage:** Links an original pharmacy order item to its proposed replacement.

| Column                 | Example value     |
| ---------------------- | ----------------- |
| id                     | 1                 |
| uid                    | RRI01             |
| central_account_uid    | CA01              |
| organization_uid       | ORG01             |
| center_uid             | C01               |
| reroute_uid            | RR01              |
| original_item_uid      | POI-A             |
| replacement_item_uid?  | POI-B             |
| clinical_decision_uid? | —                 |
| old_price              | 150.00            |
| new_price              | 160.00            |
| currency               | USD               |
| created_by             | -                 |
| created_by_user_type   | system            |
| updated_by?            | —                 |
| updated_by_user_type?  | —                 |
| created_at             | 2026-12-12T00:00Z |

### order_cancel_request

**Usage:** Tracks a request to cancel a pharmacy order.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | CR01              |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| order_uid             | PO-A              |
| actor_type            | ORGANIZATION_USER |
| actor_uid             | U01               |
| reason                | unavailable       |
| requested_at          | —                 |
| pharmacy_status       | requested         |
| resolved_at?          | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### shipment

**Usage:** Stores a pharmacy shipment and its tracking details.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | SH01              |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| order_uid             | PO-B              |
| carrier               | Example Carrier   |
| tracking_ref          | TRACK01           |
| status                | shipped           |
| shipped_at?           | —                 |
| delivered_at?         | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### shipment_item

**Usage:** Identifies the order items included in a shipment.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | J000000067        |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| shipment_uid          | SH01              |
| order_item_uid        | POI-B             |
| quantity              | 1                 |
| unit                  | vial              |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### shipment_event

**Usage:** Stores shipment updates such as in transit or delivered.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | SE01              |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| shipment_uid          | SH01              |
| external_event_id?    | EXT-S1            |
| event_type            | in_transit        |
| occurred_at?          | —                 |
| received_at           | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### billing_party

**Usage:** Identifies a patient, clinic, pharmacy or other billing party.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | BP-P01            |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| party_type            | patient           |
| patient_uid?          | P01               |
| pharmacy_uid?         | —                 |
| lab_partner_uid?      | —                 |
| status                | active            |
| provider_uid?         | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

**Rules:** A center billing party must reference its `center_uid` and matching organization and account. Patient, pharmacy, lab and provider parties must reference the appropriate UID for their party type. Enforce one appropriate subject per party and validate its tenant scope; a null scope does not grant global access. Confirm which legal entity is the payer or payee for each contract before creating financial obligations.

## Clinic billing and revenue share — proposed

**Onboarding flow:** Select the clinic's billing method and billing contact, set authorization preferences and applicable platform fees, and configure revenue share if the contract provides for it. Save configuration as a draft. A card must be collected through the chosen gateway; store only its token and permitted display details in `payment_method`. Invoice terms and card readiness are separate from the clinic's B2B/B2C service model. Before go-live, validate the selected method and any required finance approval.

**Payment flow:** The prototype proposes authorization after provider approval and capture after pharmacy acceptance. The handoff describes an existing NMI sale operation, so the actual transaction type, trigger, payer, authorization expiry, retry, void and refund behavior remain pending gateway and business confirmation. Keep authorization, capture, pharmacy acceptance and clinical approval as separate states. Reconcile uncertain external results before retrying; never create a second charge merely because a response timed out.

**History and scope:** Clinic-specific rows carry all three matching tenant UIDs. Published policies are immutable versions with UTC start-inclusive/end-exclusive effective periods and no overlapping published periods for the same scope. Changes create a new version; past charges and shares retain their exact policy version, amount, currency and source. Use fixed-precision amounts or integer minor units with currency-aware validation; do not use floating point for money.

### center_billing_policy_version — proposed

**Usage:** Saves the clinic's billing method, contact, invoice terms and authorization preference during onboarding and later changes.

| Column                        | Example value        |
| ----------------------------- | -------------------- |
| id                            | 1                    |
| uid                           | CBPV01               |
| central_account_uid           | CA01                 |
| organization_uid              | ORG01                |
| center_uid                    | C01                  |
| billing_party_uid             | BP-C01               |
| version_no                    | 1                    |
| billing_method                | CARD_ON_FILE         |
| payment_method_uid?           | PM01                 |
| billing_email?                | billing@example.test |
| invoice_due_days?             | —                    |
| clinic_auto_authorize_enabled | false                |
| finance_review_status         | PENDING              |
| status                        | DRAFT                |
| effective_from?               | —                    |
| effective_to?                 | —                    |
| created_by                    | ADM01                |
| created_by_user_type          | PLATFORM_ADMIN       |
| updated_by?                   | —                    |
| updated_by_user_type?         | —                    |
| created_at                    | 2026-12-23T00:00Z    |

**Rules:** The billing party and optional payment method reference their UID columns, belong to the clinic and match the selected merchant account. `billing_method` is `CARD_ON_FILE` or `INVOICE`. For this policy, `payment_method_uid` is the selected clinic card; do not maintain a conflicting default flag on the card. Card selection requires a usable, gateway-verified method and applicable permission for its intended use when published; invoice selection requires approved billing contact and terms. Invoice due days, if configured, are nonnegative. Auto-authorization applies only to clinic-paid flows as permitted by the service model, contract and gateway; patient authorization follows separate patient-consent rules. Do not duplicate payer type from `center_service_model`. A draft may be incomplete, but go-live must validate the effective policy and finance review. Replacing a card creates a new policy version; revocation, expiry or detachment blocks use of the old method even if a historical policy references it. Do not rewrite historical policy or transaction records.

### center_platform_fee_version — proposed

**Usage:** Defines a versioned clinic platform fee, such as a fee per order or exam; the actual assessed fee is a separate charge.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | CPFV01            |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| fee_type              | PER_ORDER         |
| version_no            | 1                 |
| amount                | 8.00              |
| currency              | USD               |
| status                | DRAFT             |
| effective_from?       | —                 |
| effective_to?         | —                 |
| created_by            | ADM01             |
| created_by_user_type  | PLATFORM_ADMIN    |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-23T00:00Z |

**Rules:** Fee type is `PER_ORDER` or `PER_EXAM`; the nonnegative amount, currency, trigger, payer and refund behavior require an approved contract. Prevent overlapping published versions per center and fee type. The prototype's amounts are examples. Record a charged fee with its exact fee-version UID and amount in a billing charge version or its source; `center_exam_fee` represents the review-only exam price and must not be charged again as an additional platform fee unless the contract explicitly requires it.

### center_revenue_share_policy_version — proposed

**Usage:** Defines the center's share of eligible patient-paid program revenue under its contract.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | CRSP01            |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| version_no            | 1                 |
| share_percent         | 30.00             |
| basis                 | PENDING_DECISION  |
| payout_frequency      | MONTHLY           |
| payout_day?           | 5                 |
| status                | DRAFT             |
| effective_from?       | —                 |
| effective_to?         | —                 |
| created_by            | ADM01             |
| created_by_user_type  | PLATFORM_ADMIN    |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-23T00:00Z |

**Rules:** Percentage is between 0 and 100; optional payout day is valid for the chosen schedule. Prevent overlapping published versions per center. Eligibility, revenue basis, taxes, shipping, fees, rounding, refunds, disputes, payout timing and who bears losses must be confirmed in the contract. The prototype suggests a share of captured program revenue net of refunds; do not treat this sample as an approved rule. Do not assume a share applies to B2B or that provider payouts are clinic payouts.

### center_payout_destination — proposed

**Usage:** References a gateway-managed destination for paying a clinic; it does not store bank credentials.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | CPD01             |
| central_account_uid     | CA01              |
| organization_uid        | ORG01             |
| center_uid              | C01               |
| payee_party_uid         | BP-C01            |
| integration_account_uid | INT-PAY           |
| external_destination_id | DEST-EX           |
| display_last4?          | 4242              |
| verification_status     | PENDING           |
| status                  | ACTIVE            |
| created_by              | ADM01             |
| created_by_user_type    | PLATFORM_ADMIN    |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-23T00:00Z |

**Rules:** The payee must be the contracted clinic party in the same tenant. Verify ownership, gateway readiness and permission before use. Store no raw account or routing numbers; protect external references and use a provider-managed onboarding process. Record destination changes and confirmation. Do not assume a card on file can receive payouts.

### center_revenue_share_entry — proposed

**Usage:** Records an auditable share accrual or adjustment tied to a specific captured payment or refund.

| Column                           | Example value     |
| -------------------------------- | ----------------- |
| id                               | 1                 |
| uid                              | CRSE01            |
| central_account_uid              | CA01              |
| organization_uid                 | ORG01             |
| center_uid                       | C01               |
| revenue_share_policy_version_uid | CRSP01            |
| source_payment_operation_uid     | OP01              |
| source_invoice_line_uid          | IL01              |
| entry_type                       | ACCRUAL           |
| adjusts_entry_uid?               | —                 |
| eligible_amount                  | 389.00            |
| share_amount                     | 116.70            |
| currency                         | USD               |
| status                           | PENDING           |
| created_by                       | —                 |
| created_by_user_type             | SYSTEM            |
| updated_by?                      | —                 |
| updated_by_user_type?            | —                 |
| created_at                       | 2026-12-23T00:00Z |

**Rules:** Reference the exact published policy and confirmed capture or refund and the relevant invoice line in the same tenant and currency. Calculate eligible amounts from explicit allocations; do not apply a share twice to a split payment or unrelated line. The source operation, line, policy and entry purpose must have an idempotent unique key. Posted entries are immutable; refunds, disputes and corrections create linked adjustment entries under the approved rules. Define signed adjustment amounts, settlement timing and reconciliation before implementation. Match posted entries to the accounting ledger rather than treating a calculated amount as a completed payout.

### center_payout — proposed

**Usage:** Tracks a clinic payout separately from revenue-share calculation and patient payment.

| Column                 | Example value         |
| ---------------------- | --------------------- |
| id                     | 1                     |
| uid                    | CPO01                 |
| central_account_uid    | CA01                  |
| organization_uid       | ORG01                 |
| center_uid             | C01                   |
| payee_party_uid        | BP-C01                |
| payout_destination_uid | CPD01                 |
| amount                 | 116.70                |
| currency               | USD                   |
| status                 | PENDING               |
| idempotency_key        | center-payout-example |
| external_payout_id?    | —                     |
| created_by             | —                     |
| created_by_user_type   | SYSTEM                |
| updated_by?            | —                     |
| updated_by_user_type?  | —                     |
| created_at             | 2026-12-23T00:00Z     |

**Rules:** Destination and payee must match the clinic and currency. Record provider events and reconcile confirmed settlement; scheduling a payout does not mean funds arrived. Use an idempotency key unique in the payment-provider scope. Preserve attempts and reversals; reconcile uncertain outcomes before retry. Refunds after payout require a linked adjustment or recovery decision, not rewriting the payout. Payment-provider capabilities and available reversal mechanisms must be confirmed.

### center_payout_allocation — proposed

**Usage:** Connects each clinic payout to the revenue-share entries it settles.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | CPOA01            |
| central_account_uid     | CA01              |
| organization_uid        | ORG01             |
| center_uid              | C01               |
| center_payout_uid       | CPO01             |
| revenue_share_entry_uid | CRSE01            |
| amount                  | 116.70            |
| currency                | USD               |
| created_by              | —                 |
| created_by_user_type    | SYSTEM            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-23T00:00Z |

**Rules:** Both parent records must match the same center and currency. Prevent duplicate allocations and over-allocation with transaction-safe locking or equivalent constraints; the payout total must equal its valid allocations. Reversal and recovery allocations require explicit signed-entry and ledger rules before implementation.

### case_charge

**Usage:** Identifies a case charge for medicine, a lab, a consultation or shipping; charge versions preserve its changing details and amount.

| Column                 | Example value     |
| ---------------------- | ----------------- |
| id                     | 1                 |
| uid                    | CH-L              |
| central_account_uid    | CA01              |
| organization_uid       | ORG01             |
| center_uid             | C01               |
| case_uid               | CASE01            |
| charge_type            | lab               |
| payer_party_uid?       | BP-P01            |
| currency               | USD               |
| state                  | confirmed         |
| created_by             | U01               |
| supersedes_charge_uid? | —                 |
| created_by_user_type   | organization_user |
| updated_by?            | —                 |
| updated_by_user_type?  | —                 |
| created_at             | 2026-12-12T00:00Z |

### charge_source

**Usage:** Links a charge to the service, medicine or order that created it.

| Column                         | Example value     |
| ------------------------------ | ----------------- |
| id                             | 1                 |
| uid                            | CS01              |
| central_account_uid            | CA01              |
| organization_uid               | ORG01             |
| center_uid                     | C01               |
| charge_uid                     | CH-L              |
| proposal_uid?                  | —                 |
| prescription_item_uid?         | —                 |
| lab_order_item_uid?            | LI01              |
| visit_request_uid?             | —                 |
| pharmacy_order_uid?            | —                 |
| pharmacy_order_item_uid?       | —                 |
| order_reroute_item_uid?        | —                 |
| shipping_charge_component_uid? | —                 |
| created_by                     | -                 |
| created_by_user_type           | system            |
| updated_by?                    | —                 |
| updated_by_user_type?          | —                 |
| created_at                     | 2026-12-12T00:00Z |

### charge_version

**Usage:** Preserves the quantity, price and total of a case charge at a particular version without overwriting earlier versions.

| Column                           | Example value     |
| -------------------------------- | ----------------- |
| id                               | 1                 |
| uid                              | CHV-L1            |
| central_account_uid              | CA01              |
| organization_uid                 | ORG01             |
| center_uid                       | C01               |
| charge_uid                       | CH-L              |
| version_no                       | 1                 |
| description                      | Lab test          |
| quantity                         | 1                 |
| unit                             | test              |
| unit_price                       | 40.00             |
| subtotal                         | 40.00             |
| tax                              | 0.00              |
| discount                         | 0.00              |
| total                            | 40.00             |
| currency                         | USD               |
| price_source_ref?                | —                 |
| center_platform_fee_version_uid? | —                 |
| center_exam_fee_uid?             | —                 |
| created_by                       | -                 |
| created_by_user_type             | system            |
| updated_by?                      | —                 |
| updated_by_user_type?            | —                 |
| created_at                       | 2026-12-12T00:00Z |

**Rules:** When a charge is sourced from a clinic platform fee or exam fee, reference the applicable version by UID and snapshot the assessed amount and currency. The referenced policy must match the center, fee purpose and effective time. Whether both sources may apply to one exam is a contract decision; avoid double charging.

### billing_quote

**Usage:** Identifies a proposed price offer for a treatment case; quote versions and lines record the amounts presented to the payer.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | Q-L               |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| case_uid              | CASE01            |
| payer_party_uid       | BP-P01            |
| currency              | USD               |
| status                | accepted          |
| issued_at             | —                 |
| expires_at?           | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### billing_quote_version

**Usage:** Preserves a specific version of the quoted total.

| Column                | Example value |
| --------------------- | ------------- |
| id                    | 1             |
| uid                   | QV-L1         |
| central_account_uid   | CA01          |
| organization_uid      | ORG01         |
| center_uid            | C01           |
| quote_uid             | Q-L           |
| version_no            | 1             |
| subtotal              | 40.00         |
| tax                   | 0.00          |
| discount              | 0.00          |
| total                 | 40.00         |
| currency              | USD           |
| created_at            | —             |
| created_by            | -             |
| created_by_user_type  | system        |
| updated_by?           | —             |
| updated_by_user_type? | —             |

### billing_quote_line

**Usage:** Lists each charge included in a quote.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | QL-L1             |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| quote_version_uid     | QV-L1             |
| charge_version_uid    | CHV-L1            |
| description_snapshot  | Lab test          |
| amount                | 40.00             |
| currency              | USD               |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### quote_acceptance

**Usage:** Records the payer’s response to a quote.

| Column                 | Example value     |
| ---------------------- | ----------------- |
| id                     | 1                 |
| uid                    | QA01              |
| central_account_uid    | CA01              |
| organization_uid       | ORG01             |
| center_uid             | C01               |
| quote_version_uid      | QV-L1             |
| actor_type             | patient           |
| actor_uid              | P01               |
| decision               | accepted          |
| decided_at             | —                 |
| evidence_document_uid? | —                 |
| created_by             | -                 |
| created_by_user_type   | system            |
| updated_by?            | —                 |
| updated_by_user_type?  | —                 |
| created_at             | 2026-12-12T00:00Z |

### invoice

**Usage:** Records a bill issued by one billing party to another; it is separate from a proposed quote and from payment.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | I-L               |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| issuer_party_uid      | BP-ISSUER         |
| customer_party_uid    | BP-P01            |
| case_uid?             | CASE01            |
| currency              | USD               |
| invoice_number        | EX-001            |
| status                | issued            |
| issued_at?            | —                 |
| due_at?               | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### invoice_line

**Usage:** Stores each charge included in an invoice.

| Column                    | Example value     |
| ------------------------- | ----------------- |
| id                        | 1                 |
| uid                       | IL-L1             |
| central_account_uid?      | CA01              |
| organization_uid?         | ORG01             |
| center_uid?               | C01               |
| invoice_uid               | I-L               |
| charge_version_uid?       | CHV-L1            |
| description               | Lab test          |
| quantity                  | 1                 |
| unit_price                | 40.00             |
| tax                       | 0.00              |
| total                     | 40.00             |
| currency                  | USD               |
| billed_quantity           | 1                 |
| source_charge_version_uid | CHV-L1            |
| fulfillment_item_uid?     | —                 |
| created_by                | -                 |
| created_by_user_type      | system            |
| updated_by?               | —                 |
| updated_by_user_type?     | —                 |
| created_at                | 2026-12-12T00:00Z |

### credit_note

**Usage:** Records an approved reduction to an issued invoice.

| Column                | Example value       |
| --------------------- | ------------------- |
| id                    | 1                   |
| uid                   | CN01                |
| central_account_uid?  | CA01                |
| organization_uid?     | ORG01               |
| center_uid?           | C01                 |
| invoice_uid           | I-L                 |
| currency              | USD                 |
| reason                | approved_adjustment |
| status                | issued              |
| issued_at             | —                   |
| created_by            | -                   |
| created_by_user_type  | system              |
| updated_by?           | —                   |
| updated_by_user_type? | —                   |
| created_at            | 2026-12-12T00:00Z   |

### credit_note_line

**Usage:** Identifies the invoice line and amount being credited.

| Column                    | Example value     |
| ------------------------- | ----------------- |
| id                        | 1                 |
| uid                       | CNL01             |
| central_account_uid?      | CA01              |
| organization_uid?         | ORG01             |
| center_uid?               | C01               |
| credit_note_uid           | CN01              |
| original_invoice_line_uid | IL-L1             |
| amount                    | 10.00             |
| currency                  | USD               |
| created_by                | -                 |
| created_by_user_type      | system            |
| updated_by?               | —                 |
| updated_by_user_type?     | —                 |
| created_at                | 2026-12-12T00:00Z |

### adjustment_reference

**Usage:** Connects an original charge to its revised amount or credit.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | ADJ01             |
| central_account_uid?    | CA01              |
| organization_uid?       | ORG01             |
| center_uid?             | C01               |
| old_charge_version_uid  | CHV-M1            |
| new_charge_version_uid? | CHV-M2            |
| credit_note_line_uid?   | —                 |
| reason                  | pharmacy_change   |
| approved_by?            | —                 |
| approved_by_user_type?  | ?                 |
| created_by              | ----------------- |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

**Actor decision pending:** The actor type and UID shown are provisional. Confirm the allowed actor tables and required permissions for this action before implementation; use a direct UID foreign key without a type column if only one user table is allowed.

### merchant_account

**Usage:** Identifies the payment gateway account used to receive a payment.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | MA01              |
| central_account_uid?    | CA01              |
| organization_uid?       | ORG01             |
| center_uid?             | C01               |
| integration_account_uid | INT-PAY           |
| owning_party_uid        | BP-ISSUER         |
| currency                | USD               |
| external_merchant_id    | MERCH-EX          |
| status                  | active            |
| created_by              | -                 |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

### payment_method

**Usage:** Stores a clinic or patient’s gateway token and payment method details.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PM01              |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| owner_party_uid       | BP-P01            |
| merchant_account_uid  | MA01              |
| vault_token_ref       | token-example     |
| external_customer_id? | CUS-EXAMPLE       |
| method_type           | card              |
| card_brand?           | visa              |
| last4?                | 4242              |
| expiry_month?         | 9                 |
| expiry_year?          | 2029              |
| verification_status   | PENDING           |
| verified_at?          | —                 |
| status                | ACTIVE            |
| detached_at?          | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |
| updated_at            | 2026-12-12T00:00Z |

**Rules:** `owner_party_uid` and `merchant_account_uid` reference their UID columns. Check owner, merchant/provider account and applicable tenant scope on every use; a patient card is not a clinic card. Collect card data through the approved gateway's secure flow and store only its token reference and permitted non-sensitive display details. Never store the full card number, CVV, PIN or magnetic-stripe data, including in logs. Protect tokens and customer references and do not return them to unauthorized clients. `external_customer_id` is a provider identifier, not an internal foreign key; its necessity and scope depend on the gateway. Enforce token uniqueness within the provider/merchant scope as supported by that gateway.

**Lifecycle:** `verification_status` describes gateway setup or verification (`PENDING`, `VERIFIED`, `FAILED` or `UNKNOWN`); it is separate from payment authorization and `status` (`ACTIVE` or `INACTIVE`). A verified card is not proof of an authorized charge. Check the gateway outcome, expiry, active status and required usage permission before use; handle asynchronous events idempotently and reconcile uncertain results. Store `last4` as exactly four digits of text, `expiry_month` as 1–12 and `expiry_year` as a four-digit year when supplied. Detach or deactivate rather than deleting records used by prior payments; preserve history and prevent future use. Record provider-specific behavior and any additional statuses after gateway selection.

### payment_method_authorization — proposed

**Usage:** Records the payer's permission and supporting evidence to save or use a specific payment method for agreed future charges; it is not a gateway payment authorization or capture.

| Column                      | Example value          |
| --------------------------- | ---------------------- |
| id                          | 1                      |
| uid                         | PMAUTH01               |
| central_account_uid?        | CA01                   |
| organization_uid?           | ORG01                  |
| center_uid?                 | C01                    |
| payment_method_uid          | PM01                   |
| payer_party_uid             | BP-C01                 |
| usage_scope                 | OFF_SESSION            |
| purpose                     | CLINIC_PROGRAM_CHARGES |
| terms_version               | TERMS-V1               |
| evidence_document_uid?      | DOC01                  |
| external_consent_reference? | —                      |
| accepted_by_uid?            | U01                    |
| accepted_by_user_type       | ORGANIZATION_USER      |
| accepted_at                 | 2026-12-23T10:00Z      |
| revoked_at?                 | —                      |
| created_by                  | U01                    |
| created_by_user_type        | ORGANIZATION_USER      |
| updated_by?                 | —                      |
| updated_by_user_type?       | —                      |
| created_at                  | 2026-12-23T10:00Z      |

**Rules:** The method, payer and applicable tenant must match. Use `usage_scope` and `purpose` to identify the permitted future use; exact terms, authorized signers and legal basis require business and gateway review. Preserve the accepted terms version, actor, time and sufficient protected evidence or provider reference. Validate the signer's authority and the evidence document's access and ownership. Do not represent a missing permission as accepted. Revocation stops future uses within its scope but does not erase previous evidence or automatically reverse completed payments; retain history and require renewed permission where applicable. Follow the polymorphic actor convention for `accepted_by_uid` and its type.

### payment_request

**Usage:** Records the amount and purpose for which payment is requested; payment operations separately record gateway actions.

| Column                             | Example value     |
| ---------------------------------- | ----------------- |
| id                                 | 1                 |
| uid                                | PRQ01             |
| central_account_uid?               | CA01              |
| organization_uid?                  | ORG01             |
| center_uid?                        | C01               |
| payer_party_uid                    | BP-P01            |
| merchant_account_uid               | MA01              |
| center_billing_policy_version_uid? | —                 |
| payment_method_uid?                | PM01              |
| payment_method_authorization_uid?  | PMAUTH01          |
| amount                             | 40.00             |
| currency                           | USD               |
| intended_use                       | invoice           |
| status                             | completed         |
| idempotency_key                    | pay-01            |
| created_by                         | -                 |
| created_by_user_type               | system            |
| updated_by?                        | —                 |
| updated_by_user_type?              | —                 |
| created_at                         | 2026-12-12T00:00Z |

**Rules:** When clinic billing settings govern a request, retain the matching `center_billing_policy_version.uid` and validate the payer and tenant. If a card is used, record its UID and the applicable usage-authorization UID when required; both must match the payer, merchant, tenant and intended use. Invoice or other non-card requests can leave them empty. Check permission and method status when initiating a new charge, but retain the historical references if either is later revoked. Patient-paid requests do not implicitly use the clinic card. Capture and refund operations reference the appropriate request and preserve their own outcomes.

### payment_request_allocation

**Usage:** Identifies what a payment request is intended to cover.

| Column                     | Example value     |
| -------------------------- | ----------------- |
| id                         | 1                 |
| uid                        | PRA01             |
| central_account_uid?       | CA01              |
| organization_uid?          | ORG01             |
| center_uid?                | C01               |
| payment_request_uid        | PRQ01             |
| invoice_line_uid?          | IL-L1             |
| wallet_funding_intent_uid? | —                 |
| amount                     | 40.00             |
| currency                   | USD               |
| created_by                 | -                 |
| created_by_user_type       | system            |
| updated_by?                | —                 |
| updated_by_user_type?      | —                 |
| created_at                 | 2026-12-12T00:00Z |

### payment_operation

**Usage:** Records one gateway action such as a sale, authorization, capture, void or refund, including its own outcome.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | OP01              |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| payment_request_uid   | PRQ01             |
| parent_operation_uid? | —                 |
| type                  | sale              |
| amount                | 40.00             |
| currency              | USD               |
| status                | succeeded         |
| idempotency_key       | sale-01           |
| gateway_id?           | GW01              |
| requested_at          | —                 |
| completed_at?         | —                 |
| expires_at?           | —                 |
| error_code?           | —                 |
| merchant_account_uid  | MA01              |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### payment_operation_event

**Usage:** Stores gateway updates for a payment operation.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | PE01              |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| operation_uid         | OP01              |
| source                | gateway           |
| external_event_id?    | GWE01             |
| state                 | succeeded         |
| occurred_at?          | —                 |
| received_at           | —                 |
| merchant_account_uid  | MA01              |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### payment_application

**Usage:** Applies a confirmed payment to an invoice line.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | APP01             |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| settled_operation_uid | OP01              |
| invoice_line_uid      | IL-L1             |
| amount                | 40.00             |
| currency              | USD               |
| status                | applied           |
| reversal_of_uid?      | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### refund_application

**Usage:** Links a refund to the payment application being reversed.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | RA01              |
| central_account_uid?    | CA01              |
| organization_uid?       | ORG01             |
| center_uid?             | C01               |
| refund_operation_uid    | OP-REF1           |
| payment_application_uid | APP01             |
| amount                  | 10.00             |
| currency                | USD               |
| created_by              | -                 |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

### reconciliation_batch

**Usage:** Records an imported gateway, bank or pharmacy statement.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | RB01              |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| source_type           | gateway           |
| merchant_account_uid? | MA01              |
| pharmacy_uid?         | —                 |
| external_ref          | BATCH01           |
| period_from           | —                 |
| period_to             | —                 |
| imported_at           | —                 |
| status                | imported          |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### reconciliation_line

**Usage:** Stores an individual transaction from a reconciliation statement.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | RL01              |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| batch_uid             | RB01              |
| external_id           | GW01              |
| transaction_type      | sale              |
| amount                | 40.00             |
| currency              | USD               |
| occurred_at           | —                 |
| status                | matched           |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### reconciliation_match

**Usage:** Links external statement amounts to internal financial records.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | RM01              |
| central_account_uid?    | CA01              |
| organization_uid?       | ORG01             |
| center_uid?             | C01               |
| reconciliation_line_uid | RL01              |
| payment_operation_uid?  | OP01              |
| invoice_line_uid?       | —                 |
| amount                  | 40.00             |
| currency                | USD               |
| status                  | matched           |
| created_by              | -                 |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

### reconciliation_exception

**Usage:** Tracks unmatched or inconsistent financial records.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | RE01              |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| batch_uid             | RB01              |
| line_uid?             | —                 |
| internal_ref?         | —                 |
| reason                | unmatched_amount  |
| owner                 | finance           |
| status                | open              |
| resolution            | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### wallet_account

**Usage:** Identifies the owner, currency and type of a wallet.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | W01               |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| owner_party_uid       | BP-P01            |
| tenant_scope_type     | CENTRAL_ACCOUNT   |
| tenant_scope_uid      | CA01              |
| currency              | USD               |
| wallet_type           | prepaid           |
| status                | active            |
| allow_negative        | false             |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### wallet_funding_intent

**Usage:** Tracks a request to add funds or an approved wallet credit.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | WF01              |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| wallet_account_uid    | W01               |
| funding_party_uid     | BP-P01            |
| amount                | 200.00            |
| currency              | USD               |
| payment_request_uid?  | —                 |
| status                | confirmed         |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### wallet_journal

**Usage:** Groups the entries for a wallet transaction.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | J-FUND01          |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| tenant_scope_type     | CENTRAL_ACCOUNT   |
| tenant_scope_uid      | CA01              |
| currency              | USD               |
| type                  | funding           |
| idempotency_key       | fund-01           |
| status                | posted            |
| effective_at          | —                 |
| posted_at?            | —                 |
| actor_type?           | —                 |
| actor_uid?            | —                 |
| reversal_of_uid?      | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### ledger_account

**Usage:** Defines an account used for wallet and balancing entries.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | LA-W01            |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| tenant_scope_type     | CENTRAL_ACCOUNT   |
| tenant_scope_uid      | CA01              |
| currency              | USD               |
| account_type          | wallet_liability  |
| wallet_account_uid?   | W01               |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### ledger_entry

**Usage:** Records one debit or credit against a ledger account in a wallet journal, including wallet and balancing accounts.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | WE01              |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| journal_uid           | J-FUND01          |
| ledger_account_uid    | LA-W01            |
| debit_or_credit       | credit            |
| positive_amount       | 200.00            |
| currency              | USD               |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### wallet_funding_link

**Usage:** Connects confirmed funding to its wallet journal.

| Column                           | Example value     |
| -------------------------------- | ----------------- |
| id                               | 1                 |
| uid                              | J000000099        |
| central_account_uid?             | CA01              |
| organization_uid?                | ORG01             |
| center_uid?                      | C01               |
| funding_intent_uid               | WF01              |
| confirmed_payment_operation_uid? | OP-FUND01         |
| journal_uid                      | J-FUND01          |
| created_by                       | -                 |
| created_by_user_type             | system            |
| updated_by?                      | —                 |
| updated_by_user_type?            | —                 |
| created_at                       | 2026-12-12T00:00Z |

### wallet_hold

**Usage:** Reserves wallet funds for a pending action.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | WH01              |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| wallet_account_uid    | W01               |
| amount                | 40.00             |
| currency              | USD               |
| state                 | active            |
| expires_at?           | —                 |
| source_request_uid    | PRQ02             |
| idempotency_key       | hold-01           |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### wallet_application

**Usage:** Applies wallet funds to an invoice line.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | WA01              |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| wallet_account_uid    | W01               |
| invoice_line_uid      | IL-L1             |
| journal_uid           | J-APPLY01         |
| amount                | 40.00             |
| currency              | USD               |
| reversal_of_uid?      | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### wallet_refund

**Usage:** Tracks an approved request to return wallet funds.

| Column                 | Example value     |
| ---------------------- | ----------------- |
| id                     | 1                 |
| uid                    | WR01              |
| central_account_uid?   | CA01              |
| organization_uid?      | ORG01             |
| center_uid?            | C01               |
| wallet_account_uid     | W01               |
| source_journal_uid     | J-FUND01          |
| payment_operation_uid? | OP-REF2           |
| amount                 | 10.00             |
| status                 | pending           |
| reversal_journal_uid?  | —                 |
| created_by             | -                 |
| created_by_user_type   | system            |
| updated_by?            | —                 |
| updated_by_user_type?  | —                 |
| created_at             | 2026-12-12T00:00Z |

### document

**Usage:** Stores private file metadata and ownership.

| Column                | Example value      |
| --------------------- | ------------------ |
| id                    | 1                  |
| uid                   | DOC01              |
| central_account_uid?  | CA01               |
| organization_uid?     | ORG01              |
| center_uid?           | C01                |
| owner_scope           | patient            |
| patient_uid?          | P01                |
| provider_uid?         | —                  |
| storage_provider      | private            |
| opaque_storage_key    | opaque-example     |
| original_filename     | patient-report.pdf |
| checksum              | —                  |
| size                  | 1000               |
| mime_type             | application/pdf    |
| status                | ACTIVE             |
| retention_until?      | —                  |
| legal_hold            | false              |
| created_by            | -                  |
| created_by_user_type  | system             |
| updated_by?           | —                  |
| updated_by_user_type? | —                  |
| created_at            | 2026-12-12T00:00Z  |

**Status values:** `PENDING` (upload started), `ACTIVE` (uploaded and ready to use), `FAILED` (upload failed), and `DELETED` (file removed). Add scanning-specific states if scanning is introduced. Files on legal hold must not be deleted.

### notification

**Usage:** Records a message to be sent to a patient or another recipient.

| Column                | Example value                            |
| --------------------- | ---------------------------------------- |
| id                    | 1                                        |
| uid                   | N01                                      |
| central_account_uid?  | CA01                                     |
| organization_uid?     | ORG01                                    |
| center_uid?           | C01                                      |
| case_uid?             | CASE01                                   |
| patient_uid?          | P01                                      |
| source_type?          | PATIENT_FORM_INVITATION                  |
| source_uid?           | INV01                                    |
| source_version?       | —                                        |
| type                  | patient_form_invitation                  |
| channel               | sms                                      |
| destination_snapshot  | protected-value                          |
| message_content       | {"body":"Please complete registration."} |
| template_version      | 1                                        |
| status                | sent                                     |
| created_by            | -                                        |
| created_by_user_type  | system                                   |
| updated_by?           | —                                        |
| updated_by_user_type? | —                                        |
| created_at            | 2026-12-12T00:00Z                        |

**Source relationship — proposed:** `source_type` identifies the source record type and `source_uid` holds that record's UID; both are present together or both are null for a message without a source. For example, `PROVIDER_INVITATION` identifies `provider_invitation.uid`. A polymorphic UID cannot have a normal foreign key to multiple tables: allowlist source types and validate source existence, matching type, tenant scope and authorization in the backend at creation and before dispatch. Index `(source_type, source_uid)`, preserve source and delivery history according to retention policy, and define deletion and concurrency behavior to prevent orphaned or stale work. `source_version` is an optional source-specific generation snapshot, not a foreign key or a universal record revision; define its meaning per supported source type.

`PATIENT_FORM_INVITATION` is a proposed source name; the current Prisma enum uses `INTAKE_INVITATION`. Reconcile the enum, existing records and consumers with a migration before adopting the new name.

**Message content — proposed:** `message_content` is a PostgreSQL `JSONB` object containing the channel-specific message snapshot, such as email subject and body, SMS body, or WhatsApp template name, language and parameters. Validate its structure for each channel and record the template version. Protect content with appropriate access controls, retention and encryption; JSONB is not encryption. For token-bearing invitations, store a redacted content snapshot in this column and keep the full link only in short-lived encrypted delivery storage, deleting it when no longer needed. The redacted snapshot is not an exact copy of the delivered secret-bearing body. Never include raw tokens or full links in logs or provider response records.

**Provider invitation delivery — proposed:** Each notification represents one channel and destination for one send. Require `source_type = PROVIDER_INVITATION`, its invitation UID as `source_uid`, and the invitation's `token_generation` as `source_version`. Increment the invitation generation when rotating its token, and check it before dispatch so stale queued notifications are not sent. Copy the invitation's tenant scope exactly, including a null platform scope, and require a valid matching invitation. Authorize access via the invitation and its scope, never by null tenant fields. Record each selected email address or normalized international phone number as a protected destination snapshot; SMS and WhatsApp can use the same phone number but are distinct channels. Restrict access, mask destinations in routine displays and logs, and define encryption, retention and deletion policies. Do not automatically use an unverified contact as a provider login identity.

For example, one invitation may produce an email notification and a WhatsApp notification, with separate delivery attempts. Delivery or a provider's acknowledgement is not invitation acceptance. Use approved templates and channel-specific opt-in, delivery, and provider requirements; confirm WhatsApp availability and template rules with the selected integration. Avoid patient information and sensitive credentials in messages. For asynchronous delivery, protect the short-lived token-bearing payload or link in encrypted, access-restricted delivery storage until it is sent or expires; never write raw tokens or full links to application logs, delivery-attempt records, or provider error text. Delete the payload when no longer needed. Transactionally coordinate invitation issuance and `notification_jobs` creation so failed sends can be retried without creating extra invitations.

### notification_jobs — proposed

**Usage:** Queues one notification for asynchronous delivery and retry.

| Column               | Example value     |
| -------------------- | ----------------- |
| id                   | 1                 |
| uid                  | NJOB01            |
| central_account_uid? | CA01              |
| organization_uid?    | ORG01             |
| center_uid?          | C01               |
| notification_uid     | N01               |
| status               | PENDING           |
| available_at         | 2026-12-25T10:00Z |
| created_at           | 2026-12-25T10:00Z |
| updated_at           | 2026-12-25T10:00Z |

**Rules:** `notification_uid` references `notification.uid`; job scope must match the notification. Create each notification and its job transactionally with the invitation. Workers claim jobs safely under concurrency, check invitation validity and token generation before dispatch, and record delivery attempts separately. Define retry, idempotency, stale claim recovery, cancellation and uncertain-send reconciliation before implementation. A completed job does not imply delivery or invitation acceptance. Protect temporary token-bearing payloads and delete them when no longer needed. `outbox_event` remains the separate proposed shared event mechanism for other workflows.

### notification_delivery_attempt

**Usage:** Tracks each attempt to deliver a notification.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | NDA01             |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| notification_uid      | N01               |
| attempt_no            | 1                 |
| provider              | example           |
| external_id?          | SMS01             |
| provider_response?    | {"accepted":true} |
| status                | sent              |
| attempted_at          | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

**Delivery rules:** `notification_uid` references `notification.uid`; attempts inherit its tenant scope and destination, and `attempt_no` is unique per notification. Store each attempt's sanitized response or bounded response metadata in optional `provider_response` JSONB, removing secrets, full invitation links, destinations and message content as needed. Apply access controls, retention and size limits. Track queued, submitted, delivered, failed, or unknown outcomes separately from invitation status. Preserve external message references and sanitized error codes, process authenticated callbacks idempotently, and reconcile uncertain outcomes before retrying to limit duplicate messages. Delivery status reflects only what the integration confirms; define provider-specific statuses and callback behavior during implementation. Preserve callback history separately if required.

### in_app_notification — proposed

**Usage:** Displays a notification to one signed-in portal user, independently of external delivery.

| Column               | Example value                       |
| -------------------- | ----------------------------------- |
| id                   | 1                                   |
| uid                  | IAN01                               |
| recipient_type       | PLATFORM_ADMIN                      |
| recipient_uid        | ADM01                               |
| central_account_uid? | CA01                                |
| organization_uid?    | ORG01                               |
| center_uid?          | C01                                 |
| source_type?         | PROVIDER_INVITATION                 |
| source_uid?          | PINV01                              |
| title                | Invitation accepted                 |
| message              | A provider accepted the invitation. |
| read_at?             | —                                   |
| created_at           | 2026-12-25T10:00Z                   |

**Rules:** One row belongs to one recipient, so read state is independent per user. Allowlist recipient and source types; require matching type and UID pairs and validate existence, tenant scope and authorization in the backend. These polymorphic references do not have ordinary foreign keys to multiple tables. Index recipient and unread access paths, and decide retention and deletion policies. Do not treat a null tenant scope as global access. Recheck current authorization when opening the source; do not place tokens or unnecessary sensitive details in display content. This table and its relationship to notification preferences remain proposed.

### integration_event

**Usage:** Records an authenticated event received from an external partner.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | IE01              |
| central_account_uid?    | CA01              |
| organization_uid?       | ORG01             |
| center_uid?             | C01               |
| integration_account_uid | INT01             |
| external_event_id?      | EXT-E1            |
| event_type              | order_rejected    |
| signature_verified_at   | —                 |
| received_at             | —                 |
| occurred_at?            | —                 |
| status                  | processed         |
| protected_payload_ref?  | —                 |
| created_by              | -                 |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

### outbox_event

**Usage:** Holds an outgoing event for reliable delivery or retry.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | OUT01             |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| tenant_scope_type?    | CENTRAL_ACCOUNT   |
| tenant_scope_uid?     | CA01              |
| aggregate_type/id     | —                 |
| event_type            | intake_requested  |
| idempotency_key       | out-01            |
| status                | pending           |
| attempts              | 0                 |
| next_attempt_at       | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### audit_event

**Usage:** Records who performed an action and when.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | AUD01             |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| tenant_scope          | CA01              |
| actor_type            | —                 |
| actor_uid?            | —                 |
| action                | case_created      |
| resource_type         | —                 |
| resource_uid?         | —                 |
| occurred_at           | —                 |
| correlation_id        | CORR01            |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### medication_catalog — proposed

**Usage:** Stores a global medication definition created independently or after reviewing a pharmacy-specific product.

| Column                       | Example value     |
| ---------------------------- | ----------------- |
| id                           | 1                 |
| uid                          | MED01             |
| name                         | Example medicine  |
| dosage_form                  | injection         |
| route                        | subcutaneous      |
| strength_description         | 1 mg/mL           |
| source_type                  | manual            |
| source_pharmacy_product_uid? | -                 |
| review_status                | approved          |
| status                       | active            |
| created_by                   | -                 |
| created_by_user_type         | system            |
| updated_by?                  | —                 |
| updated_by_user_type?        | —                 |
| created_at                   | 2026-12-12T00:00Z |

### pharmacy_location — proposed

**Usage:** Stores an individual pharmacy dispensing location.

| Column         | Example value          |
| -------------- | ---------------------- |
| id             | 1                      |
| uid            | PHLOC01                |
| pharmacy_uid   | PH-A                   |
| name           | Example Pharmacy Texas |
| address_line_1 | 10 Sample Street       |
| city           | Austin                 |
| state_uid      | STATE01                |
| postal_code    | 78701                  |
| country_uid    | COUNTRY01              |
| status         | active                 |
| created_by     | ADM01                  |
| updated_by?    | —                      |
| created_at     | 2026-12-12T00:00Z      |

**Rules:** `pharmacy_uid`, `state_uid`, and `country_uid` reference the respective tables' `uid` columns. The selected state must belong to the selected country. A pharmacy can have multiple locations; its physical state does not automatically grant service coverage in that state.

**Actor rules:** `created_by` references `admin.uid` (platform admin) and is required; `updated_by` optionally references `admin.uid`. No actor-type columns are needed for these fixed relationships.

### pharmacy_product_medication_mapping — proposed

**Usage:** Records a proposed or reviewed link between a pharmacy product and global medication; the link alone does not authorize substitution.

| Column                 | Example value     |
| ---------------------- | ----------------- |
| id                     | 1                 |
| uid                    | MAP01             |
| pharmacy_product_uid   | SKU-A             |
| medication_catalog_uid | MED01             |
| mapping_status         | pending_review    |
| mapped_by              | ADM01             |
| mapped_by_user_type    | platform_admin    |
| reviewed_by?           | -                 |
| reviewed_by_user_type? | -                 |
| reviewed_at?           | -                 |
| review_notes?          | -                 |
| effective_from?        | -                 |
| effective_to?          | —                 |
| created_by             | -                 |
| created_by_user_type   | system            |
| updated_by?            | —                 |
| updated_by_user_type?  | —                 |
| created_at             | 2026-12-12T00:00Z |

### pharmacy_location_integration_mapping — proposed

**Usage:** Connects a pharmacy location to an external partner identifier.

| Column                  | Example value       |
| ----------------------- | ------------------- |
| id                      | 1                   |
| uid                     | LOCMAP01            |
| pharmacy_location_uid   | PHLOC01             |
| integration_account_uid | INT01               |
| external_location_id    | PARTNER-LOCATION-01 |
| status                  | active              |
| created_by              | -                   |
| created_by_user_type    | system              |
| updated_by?             | —                   |
| updated_by_user_type?   | —                   |
| created_at              | 2026-12-12T00:00Z   |

### provider_auth_identity

**Usage:** Stores the provider's login identifier and its verification state, independently of clinic engagement.

| Column                | Example value         |
| --------------------- | --------------------- |
| id                    | 1                     |
| uid                   | DAI01                 |
| provider_uid          | DR01                  |
| channel               | email                 |
| normalized_identifier | provider@example.test |
| verified_at?          | —                     |
| password_hash?        | —                     |
| status                | active                |
| created_by            | -                     |
| created_by_user_type  | system                |
| updated_by?           | —                     |
| updated_by_user_type? | —                     |
| created_at            | 2026-12-12T00:00Z     |

### organization_user_session

**Usage:** Tracks a clinic user's authenticated refresh session in one selected center context.

| Column                   | Example value     |
| ------------------------ | ----------------- |
| id                       | 1                 |
| uid                      | OSES01            |
| central_account_uid      | CA01              |
| organization_uid?        | ORG01             |
| center_uid?              | C01               |
| jti (stored as uid)      | OSES01            |
| organization_user_uid    | U01               |
| refresh_token_hash       | secure-hash       |
| family_uid               | FAM01             |
| replaced_by_session_uid? | —                 |
| expires_at               | 2026-12-19T10:00Z |
| revoked_at?              | —                 |
| created_by               | —                 |
| created_by_user_type     | —                 |
| updated_by?              | —                 |
| updated_by_user_type?    | —                 |
| created_at               | 2026-12-12T00:00Z |

### provider_session

**Usage:** Tracks a provider's refresh session independently of clinic selection, including during onboarding before the provider connects to a clinic.

| Column                   | Example value     |
| ------------------------ | ----------------- |
| id                       | 1                 |
| uid                      | DSES01            |
| provider_uid             | DR01              |
| refresh_token_hash       | secure-hash       |
| family_uid               | FAM02             |
| replaced_by_session_uid? | —                 |
| expires_at               | 2026-12-19T10:00Z |
| revoked_at?              | —                 |
| created_by               | -                 |
| created_by_user_type     | system            |
| updated_by?              | —                 |
| updated_by_user_type?    | —                 |
| created_at               | 2026-12-12T00:00Z |

**Rules:** `provider_uid` references `provider.uid`. Switching clinics does not create a new session. Each clinic-scoped request identifies its clinic context, and the backend must validate the provider's applicable active engagement and permissions for that request. The selected context does not itself grant access.

### patient_otp_challenge — proposed redesign

**Usage:** Tracks a time-limited patient verification challenge without storing its raw code.

| Column                       | Example value     |
| ---------------------------- | ----------------- |
| id                           | 1                 |
| uid                          | POTP01            |
| patient_auth_identity_uid?   | AUTH01            |
| patient_invitation_uid?      | PINV01            |
| patient_form_invitation_uid? | —                 |
| channel                      | SMS               |
| destination_snapshot         | +15550000000      |
| purpose                      | SIGNUP            |
| challenge_hash               | keyed-hash        |
| expires_at                   | 2026-12-12T18:05Z |
| attempts                     | 0                 |
| max_attempts                 | 5                 |
| consumed_at?                 | —                 |
| revoked_at?                  | —                 |
| created_by                   | -                 |
| created_by_user_type         | system            |
| updated_by?                  | —                 |
| updated_by_user_type?        | —                 |
| created_at                   | 2026-12-12T00:00Z |

**Rules:** `patient_form_invitation_uid`, when present, references `patient_form_invitation.uid`; `patient_invitation_uid`, when present, references `patient_invitation.uid`. At most one invitation reference may be present; enforce that with a database check. A form-invitation challenge requires its form-invitation UID and a purpose explicitly allowed for that workflow. Other login or signup challenges may have neither invitation; an existing identity UID may coexist with one valid invitation. Validate the invitation's current status and expiry, intended patient and tenant, and any existing identity, channel and destination under the approved policy both when issuing and when consuming the challenge. Bind the challenge to the initiating transaction and invitation, and prevent verification of one invitation from authorizing another. Do not rely on the notification delivery destination as a verified login identifier.

A signup challenge can exist before an account or identity; do not create a verified identity or link until verification succeeds. Protect the destination and store only a server-keyed verifier for the low-entropy code; never store or log the raw code. Expire challenges, limit attempts and resends, invalidate prior challenges when appropriate, and consume each successful challenge atomically once. Invalidate challenges for expired, revoked or replaced invitations. Use generic public responses to avoid account or clinic enumeration. Contact verification proves control of a channel at that time, not ownership of a clinical record, and does not itself authorize form access. Set expiry, limits, delivery and recovery policies before implementation.

### organization_user_otp_challenge

**Usage:** Tracks an optional clinic staff verification challenge.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | UOTP01            |
| central_account_uid   | CA01              |
| organization_user_uid | U01               |
| channel               | email             |
| purpose               | login             |
| challenge_hash        | secure-hash       |
| expires_at            | 2026-12-12T18:05Z |
| attempts              | 0                 |
| consumed_at?          | —                 |
| revoked_at?           | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### provider_otp_challenge

**Usage:** Tracks an optional provider verification challenge.

| Column                     | Example value     |
| -------------------------- | ----------------- |
| id                         | 1                 |
| uid                        | DOTP01            |
| provider_auth_identity_uid | DAI01             |
| purpose                    | login             |
| challenge_hash             | secure-hash       |
| expires_at                 | 2026-12-12T18:05Z |
| attempts                   | 0                 |
| consumed_at?               | —                 |
| revoked_at?                | —                 |
| created_by                 | -                 |
| created_by_user_type       | system            |
| updated_by?                | —                 |
| updated_by_user_type?      | —                 |
| created_at                 | 2026-12-12T00:00Z |

### screening_result_input

**Usage:** Identifies a submitted form and exact version used in one screening evaluation.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | SINPUT01          |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| screening_result_uid  | SCR01             |
| form_submission_uid   | SUB01             |
| form_version_uid      | FV01              |
| answer_digest         | hash-example      |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### screening_disposition

**Usage:** Records the clinic's routing disposition without changing the screening result.

| Column                | Example value           |
| --------------------- | ----------------------- |
| id                    | 1                       |
| uid                   | SDISP01                 |
| central_account_uid   | CA01                    |
| organization_uid      | ORG01                   |
| center_uid            | C01                     |
| screening_result_uid  | SCR01                   |
| screening_review_uid? | SREV01                  |
| action                | pending_policy_decision |
| actor_user_uid?       | U01                     |
| created_at            | 2026-12-12T19:00Z       |
| created_by            | -                       |
| created_by_user_type  | system                  |
| updated_by?           | —                       |
| updated_by_user_type? | —                       |

### case_proposed_medication_version

**Usage:** Preserves the exact medicine proposal and directions shown to a provider.

| Column                       | Example value            |
| ---------------------------- | ------------------------ |
| id                           | 1                        |
| uid                          | PROPVER01                |
| central_account_uid          | CA01                     |
| organization_uid             | ORG01                    |
| center_uid                   | C01                      |
| case_proposed_medication_uid | PROP01                   |
| version_no                   | 1                        |
| clinical_snapshot            | {medicine: example}      |
| quantity                     | 1                        |
| unit                         | vial                     |
| sig                          | provider_review_required |
| days_supply?                 | —                        |
| created_by_user_uid          | U01                      |
| created_at                   | 2026-12-12T18:00Z        |
| created_by                   | -                        |
| created_by_user_type         | system                   |
| updated_by?                  | —                        |
| updated_by_user_type?        | —                        |

### clinical_decision_evidence

**Usage:** Links a provider decision to each exact form, lab review, proposal version or document considered.

| Column                     | Example value     |
| -------------------------- | ----------------- |
| id                         | 1                 |
| uid                        | CDE01             |
| central_account_uid        | CA01              |
| organization_uid           | ORG01             |
| center_uid                 | C01               |
| clinical_decision_uid      | DEC02             |
| form_submission_uid?       | SUB01             |
| lab_result_review_uid?     | —                 |
| proposed_item_version_uid? | —                 |
| document_uid?              | —                 |
| evidence_digest?           | hash-example      |
| created_by                 | -                 |
| created_by_user_type       | system            |
| updated_by?                | —                 |
| updated_by_user_type?      | —                 |
| created_at                 | 2026-12-12T00:00Z |

### case_vital_observation

**Usage:** Records a clinic-measured vital with its source and time.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | VITAL01           |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| case_uid              | CASE01            |
| measured_by_user_uid  | U01               |
| kind                  | weight            |
| value                 | 82.5              |
| unit                  | kg                |
| observed_at           | 2026-12-12T17:00Z |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### form_answer_amendment

**Usage:** Adds a staff correction without changing the patient's signed answers.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | FAMEND01          |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| form_submission_uid   | SUB01             |
| question_key          | weight            |
| corrected_value       | 82.5              |
| reason                | staff_correction  |
| actor_user_uid        | U01               |
| created_at            | 2026-12-12T17:00Z |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |

### clinical_note

**Usage:** Holds a versioned provider clinical note and signature evidence.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | NOTE01            |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| case_uid              | CASE01            |
| author_engagement_uid | ENG01             |
| version_no            | 1                 |
| content_document_uid  | DOC04             |
| signed_at?            | —                 |
| supersedes_note_uid?  | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### appointment_event

**Usage:** Preserves consultation booking, rescheduling, completion and no-show history.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | AEV01             |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| appointment_uid       | APPT01            |
| event_type            | rescheduled       |
| actor_type            | ORGANIZATION_USER |
| actor_uid             | U01               |
| occurred_at           | 2026-12-12T18:00Z |
| created_by            | ----------------- |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

**Actor decision pending:** The actor type and UID shown are provisional. Confirm the allowed actor tables and required permissions for this action before implementation; use a direct UID foreign key without a type column if only one user table is allowed.

### case_document

**Usage:** Links a privately stored document to one case for an explicit purpose.

| Column                 | Example value     |
| ---------------------- | ----------------- |
| id                     | 1                 |
| uid                    | CDOC01            |
| central_account_uid    | CA01              |
| organization_uid       | ORG01             |
| center_uid             | C01               |
| case_uid               | CASE01            |
| document_uid           | DOC01             |
| purpose                | intake_attachment |
| uploaded_by_actor_type | patient           |
| uploaded_by_actor_uid  | P01               |
| created_by             | -                 |
| created_by_user_type   | system            |
| updated_by?            | —                 |
| updated_by_user_type?  | —                 |
| created_at             | 2026-12-12T00:00Z |

### patient_tracking_grant

**Usage:** Grants time-limited access to a specific patient's order when a secure-link model is enabled.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | TRACKGR01         |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| patient_uid           | P01               |
| pharmacy_order_uid    | PO-B              |
| token_hash            | secure-hash       |
| expires_at            | 2026-12-19T00:00Z |
| revoked_at?           | —                 |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### shipping_charge_component

**Usage:** Records shipping price and destination for one pharmacy fulfillment, so a quote can reference it.

| Column                | Example value          |
| --------------------- | ---------------------- |
| id                    | 1                      |
| uid                   | SHC01                  |
| central_account_uid   | CA01                   |
| organization_uid      | ORG01                  |
| center_uid            | C01                    |
| case_uid              | CASE01                 |
| pharmacy_order_uid    | PO-B                   |
| address_snapshot      | {destination: patient} |
| cost                  | 20.00                  |
| currency              | USD                    |
| pricing_version       | SHIP-V1                |
| created_by            | -                      |
| created_by_user_type  | system                 |
| updated_by?           | —                      |
| updated_by_user_type? | —                      |
| created_at            | 2026-12-12T00:00Z      |

### charge_component

**Usage:** Records the tax, discount or other pricing component used to calculate a charge version.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | CHCOMP01          |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| charge_version_uid    | CHV-M1            |
| component_type        | tax               |
| calculation_base      | 150.00            |
| rate                  | 0.0000            |
| amount                | 0.00              |
| currency              | USD               |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### reroute_financial_decision

**Usage:** Connects a pharmacy replacement to the prior and revised quote, shipping and financial decision.

| Column                              | Example value     |
| ----------------------------------- | ----------------- |
| id                                  | 1                 |
| uid                                 | RFD01             |
| central_account_uid                 | CA01              |
| organization_uid                    | ORG01             |
| center_uid                          | C01               |
| order_reroute_uid                   | RR01              |
| original_quote_version_uid          | QV-M1             |
| replacement_quote_version_uid       | QV-M2             |
| original_shipping_component_uid?    | SHC-A             |
| replacement_shipping_component_uid? | SHC-B             |
| payer_acceptance_uid?               | QA02              |
| approved_adjustment_reference_uid?  | ADJ01             |
| outcome                             | pending           |
| decided_by_actor_uid?               | —                 |
| created_by                          | -                 |
| created_by_user_type                | system            |
| updated_by?                         | —                 |
| updated_by_user_type?               | —                 |
| created_at                          | 2026-12-12T00:00Z |

### pharmacy_external_state_check

**Usage:** Records evidence of a pharmacy's order state before retry, cancellation or rerouting.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | PSTATE01          |
| central_account_uid     | CA01              |
| organization_uid        | ORG01             |
| center_uid              | C01               |
| pharmacy_order_uid      | PO-A              |
| submission_attempt_uid  | ATT01             |
| integration_account_uid | INT01             |
| external_order_id       | EXT-O1            |
| observed_status         | rejected          |
| verified_at             | 2026-12-12T19:00Z |
| evidence_document_uid?  | —                 |
| created_by              | -                 |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

### fulfillment_allocation

**Usage:** Allocates approved prescription quantity to a pharmacy order item and records whether fulfillment remains active.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | FALLOC01          |
| central_account_uid     | CA01              |
| organization_uid        | ORG01             |
| center_uid              | C01               |
| prescription_item_uid   | RXI01             |
| pharmacy_order_item_uid | POI-A             |
| quantity                | 1                 |
| unit                    | vial              |
| status                  | closed_rejected   |
| created_by              | -                 |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

### wallet_hold_event

**Usage:** Records reservation, release or consumption history for wallet funds.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | WHE01             |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| wallet_hold_uid       | WH01              |
| event_type            | released          |
| amount                | 40.00             |
| currency              | USD               |
| occurred_at           | 2026-12-12T19:00Z |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### medication_ingredient

**Usage:** Stores an ingredient that may be part of a medication or compounded product.

| Column                | Example value      |
| --------------------- | ------------------ |
| id                    | 1                  |
| uid                   | ING01              |
| name                  | Example ingredient |
| status                | active             |
| created_by            | -                  |
| created_by_user_type  | system             |
| updated_by?           | —                  |
| updated_by_user_type? | —                  |
| created_at            | 2026-12-12T00:00Z  |

### pharmacy_product_ingredient

**Usage:** Records ingredients and strengths for a pharmacy-specific product, including an unmapped compounded product.

| Column                    | Example value     |
| ------------------------- | ----------------- |
| id                        | 1                 |
| uid                       | PING01            |
| pharmacy_product_uid      | SKU-A             |
| medication_ingredient_uid | ING01             |
| amount                    | 1.00              |
| unit                      | mg_per_mL         |
| created_by                | -                 |
| created_by_user_type      | system            |
| updated_by?               | —                 |
| updated_by_user_type?     | —                 |
| created_at                | 2026-12-12T00:00Z |

### medication_composition_item

**Usage:** Records each ingredient and strength in a global medication composition.

| Column                    | Example value     |
| ------------------------- | ----------------- |
| id                        | 1                 |
| uid                       | COMP01            |
| medication_catalog_uid    | MED01             |
| medication_ingredient_uid | ING01             |
| amount                    | 1.00              |
| unit                      | mg_per_mL         |
| created_by                | -                 |
| created_by_user_type      | system            |
| updated_by?               | —                 |
| updated_by_user_type?     | —                 |
| created_at                | 2026-12-12T00:00Z |

### pharmacy_routing_policy_version

**Usage:** Stores a versioned clinic-wide default routing policy, or an optional override for a clinic program and/or destination state.

| Column                 | Example value     |
| ---------------------- | ----------------- |
| id                     | 1                 |
| uid                    | ROUTEV01          |
| central_account_uid    | CA01              |
| organization_uid       | ORG01             |
| center_uid             | C01               |
| center_program_uid?    | CP01              |
| state_uid?             | STATE01           |
| version_no             | 1                 |
| price_lock_policy      | PENDING_DECISION  |
| tolerance_amount?      | —                 |
| tolerance_percent?     | —                 |
| currency?              | USD               |
| status                 | DRAFT             |
| effective_from?        | —                 |
| effective_to?          | —                 |
| approved_by_admin_uid? | —                 |
| created_by             | -                 |
| created_by_user_type   | system            |
| updated_by?            | —                 |
| updated_by_user_type?  | —                 |
| created_at             | 2026-12-12T00:00Z |

**Rules:** Null program and state identify the clinic-wide default; populated values identify an override. The program must belong to the same center and `state_uid` references `state.uid`. Prevent overlapping published periods for the same center, program and state scope. Preserve prior versions for existing orders. Candidate priority determines default and fallback order.

**Pending:** Decide precedence when both program-only and state-only overrides match, the price-lock and tolerance calculation, approvals, and who absorbs a cost difference. Do not assume the prototype's sample tolerance is an agreed contract.

### pharmacy_routing_candidate

**Usage:** Lists an eligible dispensing location and priority for a routing policy.

| Column                     | Example value     |
| -------------------------- | ----------------- |
| id                         | 1                 |
| uid                        | RCAND01           |
| central_account_uid        | CA01              |
| organization_uid           | ORG01             |
| center_uid                 | C01               |
| routing_policy_version_uid | ROUTEV01          |
| pharmacy_location_uid      | PHLOC01           |
| priority                   | 1                 |
| effective_from             | 2026-12-12T00:00Z |
| effective_to?              | —                 |
| created_by                 | -                 |
| created_by_user_type       | system            |
| updated_by?                | —                 |
| updated_by_user_type?      | —                 |
| created_at                 | 2026-12-12T00:00Z |

**Rules:** Both foreign keys reference the corresponding `uid`; the candidate inherits the policy's tenant. Priority is positive and unique within a policy version: 1 is the default, followed by fallbacks in ascending order. A location occurs at most once per policy version. On routing, verify destination coverage, product availability and provider registration; an entry alone does not establish eligibility. Confirm external order state before retrying or rerouting to avoid duplicate fulfillment.

### provider_fee_obligation

**Usage:** Records a provider fee owed by an explicitly identified party when the contract requires it.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | PFO01             |
| central_account_uid     | CA01              |
| organization_uid        | ORG01             |
| center_uid              | C01               |
| case_uid                | CASE01            |
| provider_engagement_uid | ENG01             |
| owing_party_uid         | BP-TO-CONFIRM     |
| provider_party_uid      | BP-PROVIDER       |
| amount                  | 25.00             |
| currency                | USD               |
| status                  | pending           |
| created_by              | -                 |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

### provider_payout

**Usage:** Tracks an actual or pending provider payout independently of patient payment.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | POUT01            |
| central_account_uid?  | CA01              |
| organization_uid?     | ORG01             |
| center_uid?           | C01               |
| payer_party_uid       | BP-TO-CONFIRM     |
| provider_party_uid    | BP-PROVIDER       |
| amount                | 25.00             |
| currency              | USD               |
| external_reference?   | —                 |
| status                | pending           |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### provider_payout_allocation

**Usage:** Links a payout to the provider fee obligation it settles.

| Column                      | Example value     |
| --------------------------- | ----------------- |
| id                          | 1                 |
| uid                         | POA01             |
| central_account_uid?        | CA01              |
| organization_uid?           | ORG01             |
| center_uid?                 | C01               |
| provider_payout_uid         | POUT01            |
| provider_fee_obligation_uid | PFO01             |
| amount                      | 25.00             |
| currency                    | USD               |
| created_by                  | -                 |
| created_by_user_type        | system            |
| updated_by?                 | —                 |
| updated_by_user_type?       | —                 |
| created_at                  | 2026-12-12T00:00Z |

### refill_request

**Usage:** Tracks a request for another fulfillment of an existing prescribed medicine.

| Column                | Example value     |
| --------------------- | ----------------- |
| id                    | 1                 |
| uid                   | REF01             |
| central_account_uid   | CA01              |
| organization_uid      | ORG01             |
| center_uid            | C01               |
| patient_uid           | P01               |
| case_uid              | CASE01            |
| prescription_item_uid | RXI01             |
| requested_at          | 2026-12-30T12:00Z |
| status                | review_pending    |
| created_by            | -                 |
| created_by_user_type  | system            |
| updated_by?           | —                 |
| updated_by_user_type? | —                 |
| created_at            | 2026-12-12T00:00Z |

### refill_review

**Usage:** Records the provider's review or determination for an individual refill.

| Column                  | Example value     |
| ----------------------- | ----------------- |
| id                      | 1                 |
| uid                     | RREV01            |
| central_account_uid     | CA01              |
| organization_uid        | ORG01             |
| center_uid              | C01               |
| refill_request_uid      | REF01             |
| provider_engagement_uid | ENG01             |
| clinical_decision_uid   | DEC03             |
| reviewed_at             | 2026-12-30T14:00Z |
| status                  | completed         |
| created_by              | -                 |
| created_by_user_type    | system            |
| updated_by?             | —                 |
| updated_by_user_type?   | —                 |
| created_at              | 2026-12-12T00:00Z |

### onboarding_application

**Usage:** Records a customer or admin onboarding request and its status. Customer submissions create linked tenant entities and an owner in pending status; an administrator approval activates them.

| Column                           | Example value      |
| -------------------------------- | ------------------ |
| id                               | 1                  |
| uid                              | ONB01              |
| central_account_uid?             | CA01               |
| organization_uid?                | ORG01              |
| center_uid?                      | C01                |
| initiated_by_type                | platform_admin     |
| initiated_by_platform_admin_uid? | ADM01              |
| initiated_by_customer_contact    | owner@example.test |
| existing_central_account_uid?    | —                  |
| central_account_name             | Wellness Group     |
| organization_name                | Wellness Texas     |
| initial_center_name?             | Hurst Clinic       |
| owner_name?                      | Alex Morgan        |
| owner_email                      | owner@example.test |
| owner_phone?                     | —                  |
| status                           | draft              |
| created_at                       | 2026-12-12T10:00Z  |
| updated_at                       | 2026-12-12T10:00Z  |
| created_by                       | -                  |
| created_by_user_type             | system             |
| updated_by?                      | —                  |
| updated_by_user_type?            | —                  |

### onboarding_event

**Usage:** Records each onboarding action or status change, such as application creation or owner invitation.

| Column                     | Example value     |
| -------------------------- | ----------------- |
| id                         | 1                 |
| uid                        | ONEV01            |
| central_account_uid?       | CA01              |
| organization_uid?          | ORG01             |
| center_uid?                | C01               |
| onboarding_application_uid | ONB01             |
| event_type                 | owner_invited     |
| actor_type                 | platform_admin    |
| actor_uid                  | ADM01             |
| occurred_at                | 2026-12-12T10:05Z |
| created_by                 | -                 |
| created_by_user_type       | system            |
| updated_by?                | —                 |
| updated_by_user_type?      | —                 |
| created_at                 | 2026-12-12T00:00Z |

### organization_user_invitation

**Usage:** Invites a customer owner or staff member to securely establish access to an account.

| Column                      | Example value      |
| --------------------------- | ------------------ |
| id                          | 1                  |
| uid                         | UINV01             |
| central_account_uid?        | CA01               |
| organization_uid?           | ORG01              |
| center_uid?                 | C01                |
| onboarding_application_uid? | ONB01              |
| intended_email              | owner@example.test |
| role_purpose                | initial_owner      |
| token_hash                  | secure-token-hash  |
| expires_at                  | 2026-12-19T10:00Z  |
| accepted_at?                | —                  |
| revoked_at?                 | —                  |
| status                      | pending            |
| created_by                  | -                  |
| created_by_user_type        | system             |
| updated_by?                 | —                  |
| updated_by_user_type?       | —                  |
| created_at                  | 2026-12-12T00:00Z  |

### onboarding_provisioning_attempt

**Usage:** Tracks each attempt to create the account, organization and center for an onboarding application.

| Column                     | Example value     |
| -------------------------- | ----------------- |
| id                         | 1                 |
| uid                        | OPA01             |
| central_account_uid?       | CA01              |
| organization_uid?          | ORG01             |
| center_uid?                | C01               |
| onboarding_application_uid | ONB01             |
| idempotency_key            | onboarding-01     |
| owner_user_uid?            | U01               |
| status                     | completed         |
| completed_at?              | 2026-12-12T10:10Z |
| created_by                 | -                 |
| created_by_user_type       | system            |
| updated_by?                | —                 |
| updated_by_user_type?      | —                 |
| created_at                 | 2026-12-12T00:00Z |
