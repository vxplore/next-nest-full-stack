# Provider invitation flow

- Proposed design; examples are fictional. See [database schema plan](../DATABASE_SCHEMA_PLAN.md) and [notification plan](common-notification-services.md).
- Provider invitation and notification creation code exists; the complete acceptance and delivery workflow below remains a proposed design.
- The invitation is platform-scoped. Tenant UIDs and `engagement_uid` are `NULL`.
- Use numeric `id` primary keys and unique eight-character UIDs for relationships.
- The provider network is the overall network; each provider group is a separate `provider_group` entity within it. Prisma includes an invitation group reference, but group membership remains proposed. The current invitation form submission is commented out, and the invitation API does not yet accept the group selection.

## Flow and schema coverage

1. The super admin sends a platform invitation, optionally selecting a provider group.
2. The provider opens the link, chooses to accept, and completes the required recipient verification. Successful acceptance consumes the invitation and links or creates the provider account.
3. The provider authenticates and starts a provider session, then completes account setup: profile, state licenses, qualifications, specialties, and supporting documents as required. If the acceptance verification satisfies the approved authentication policy, the same verification may establish the session immediately after acceptance.
4. An authorized admin reviews the submitted credentials. Clinic connection and permission to work on cases are separate later steps.

The [database schema plan](../DATABASE_SCHEMA_PLAN.md) contains `provider_invitation`, `provider`, `provider_auth_identity`, `provider_otp_challenge`, `provider_session`, `provider_license`, `document`, `provider_document`, `provider_credential_verification`, `provider_qualification`, `provider_specialty`, and their related master tables. It also describes optional group membership and clinic engagement. Several of these tables or fields are proposed, and their presence in the plan does not establish that the onboarding workflow is implemented.

The plan does not yet define a complete pre-account verification challenge: `provider_otp_challenge` requires an existing `provider_auth_identity`. It also does not define dedicated onboarding progress, submission, or completion records, nor all detailed profile and document requirements. Resolve these gaps and the identity matching policy before implementation; do not assume an invitation token or delivery destination alone proves the provider's professional identity.

## 1. Send invitation

### `provider_invitation`

| id  | uid        | provider_group_uid | provider_uid | intended_npi | data                                           | token_hash     | token_generation | status    | expires_at           | accepted_at |
| --- | ---------- | ------------------ | ------------ | ------------ | ---------------------------------------------- | -------------- | ---------------- | --------- | -------------------- | ----------- |
| 1   | `pinv0001` | `pgrp0001`         | NULL         | `1234567890` | `{"first_name":"Alicia","last_name":"Moreno"}` | `hash-example` | 1                | `PENDING` | 2027-01-17T10:00:00Z | NULL        |
| 2   | `pinv0002` | NULL               | NULL         | NULL         | `{"first_name":"Alex","last_name":"Lee"}`      | `hash-example` | 1                | `PENDING` | 2027-01-17T10:00:00Z | NULL        |

- The super admin selects email, SMS or WhatsApp; email and provider group are optional.
- `data` retains validated inviter-entered names for editable prefill after verification.
- NPI and contact destinations do not prove identity or professional credentials.
- Store only a high-entropy token's hash; validate expiry, generation and single use.
- The selected group, when present, must exist and be active.

### `notification`

| id  | uid        | central_account_uid | organization_uid | center_uid | source_type           | source_uid | source_version | type                  | channel    | destination_snapshot | message_content                                                                | template_version | status      |
| --- | ---------- | ------------------- | ---------------- | ---------- | --------------------- | ---------- | -------------- | --------------------- | ---------- | -------------------- | ------------------------------------------------------------------------------ | ---------------- | ----------- |
| 1   | `noti0001` | NULL                | NULL             | NULL       | `PROVIDER_INVITATION` | `pinv0001` | 1              | `PROVIDER_INVITATION` | `EMAIL`    | Protected email      | `{"subject":"Provider invitation","body":"Complete registration: [redacted]"}` | 1                | `DELIVERED` |
| 2   | `noti0002` | NULL                | NULL             | NULL       | `PROVIDER_INVITATION` | `pinv0001` | 1              | `PROVIDER_INVITATION` | `WHATSAPP` | Protected phone      | `{"template_name":"provider_invitation","invitation_link":"[redacted]"}`       | 1                | `SUBMITTED` |

### `notification_jobs`

| id  | uid        | central_account_uid | organization_uid | center_uid | notification_uid | status      | attempts | max_attempts | available_at         | completed_at         |
| --- | ---------- | ------------------- | ---------------- | ---------- | ---------------- | ----------- | -------- | ------------ | -------------------- | -------------------- |
| 1   | `njob0001` | NULL                | NULL             | NULL       | `noti0001`       | `COMPLETED` | 1        | 5            | 2027-01-10T10:00:00Z | 2027-01-10T10:01:00Z |
| 2   | `njob0002` | NULL                | NULL             | NULL       | `noti0002`       | `COMPLETED` | 1        | 5            | 2027-01-10T10:00:00Z | 2027-01-10T10:01:00Z |

### `notification_delivery_attempt`

| id  | uid        | central_account_uid | organization_uid | center_uid | notification_uid | attempt_no | provider          | external_id       | provider_response                   | status      | attempted_at         |
| --- | ---------- | ------------------- | ---------------- | ---------- | ---------------- | ---------- | ----------------- | ----------------- | ----------------------------------- | ----------- | -------------------- |
| 1   | `ndat0001` | NULL                | NULL             | NULL       | `noti0001`       | 1          | `EMAIL_SERVICE`   | `email-example-1` | `{"accepted":true,"code":"QUEUED"}` | `DELIVERED` | 2027-01-10T10:01:00Z |
| 2   | `ndat0002` | NULL                | NULL             | NULL       | `noti0002`       | 1          | `MESSAGE_SERVICE` | `msg-example-1`   | `{"accepted":true,"code":"QUEUED"}` | `SUBMITTED` | 2027-01-10T10:01:00Z |

- Create one notification per channel and destination, plus delivery work, in the invitation transaction.
- Delivery attempts are separate; job completion or delivery does not mean acceptance.
- The first attempt's `DELIVERED` status assumes a later confirmed delivery callback; its response shows the initial queued result.
- Example message content is redacted; it does not contain the actual invitation link.
- Validate notification source, scope and authorization; dispatch only the current token generation.
- Protect destinations and message content. Keep token-bearing links only in short-lived encrypted delivery storage; never log them.
- Use safe retries, unique attempt numbers and authenticated, idempotent delivery callbacks.

## 2. Accept invitation

The provider opens the link and chooses **Accept invitation**. This begins acceptance; the invitation becomes `ACCEPTED` only after the required recipient verification and identity matching succeed. Acceptance and authentication are separate outcomes, although a verification that satisfies the approved authentication policy can also authenticate the provider and establish an onboarding session immediately after acceptance.

| Table                       | Example after acceptance                                    | Action                                                   |
| --------------------------- | ----------------------------------------------------------- | -------------------------------------------------------- |
| `provider_invitation`       | `pinv0001`: `ACCEPTED`, `accepted_at` set                   | Update and consume the token.                            |
| `provider`                  | `prov0001`: Alicia Moreno, `PENDING_VERIFICATION`           | Create or link after approved identity matching.         |
| `provider_auth_identity`    | `paid0001`: provider `prov0001`, verified email             | Create or link under the approved account policy.        |
| `provider_group_membership` | `pgmb0001`: provider `prov0001`, group `pgrp0001`, `ACTIVE` | Create or reuse only if the invitation selected a group. |
| `in_app_notification`       | `ian00001`: admin `admn0001`, invitation accepted           | Optional, according to notification policy.              |

- Validate recipient identity, invitation scope, status, token and expiry before acceptance. Choose and specify a pre-account verification mechanism; the existing planned OTP challenge requires an auth identity.
- Create or link the provider and permitted login identity under the approved matching policy. Do not silently merge conflicting accounts or use an unverified destination as a verified login.
- Atomically consume the pending invitation, link its `provider_uid`, and create or link the provider and verified identity as appropriate. Handle concurrent acceptance so the invitation is consumed only once.
- If `provider_group_uid` is `NULL`, do not create a membership or modify a group.
- For a selected group, recheck its active status and atomically consume the invitation and create or reuse membership.
- Prevent duplicate memberships and concurrent acceptance; preserve membership history.
- Opening a link alone does not accept an invitation. Group membership grants no clinic or clinical permissions.
- Validate polymorphic notification source and recipient types, scope and authorization.

### Optional group example

| Table                       | uid        | Example data                                             |
| --------------------------- | ---------- | -------------------------------------------------------- |
| `provider_group`            | `pgrp0001` | Example Provider Group; `ACTIVE`                         |
| `provider_group_membership` | `pgmb0001` | `provider_group_uid: pgrp0001`; `provider_uid: prov0001` |

- A group is not created by accepting an invitation. A later group connection needs a separate authorized action.
- A group is an entity within the overall provider network; membership connects a provider to that group.

## 3. Authenticate and start account setup

| Table                    | uid        | Example data                                                  |
| ------------------------ | ---------- | ------------------------------------------------------------- |
| `provider_auth_identity` | `paid0001` | provider `prov0001`; verified login identifier                |
| `provider_otp_challenge` | `potp0001` | identity `paid0001`; time-limited challenge, when OTP is used |
| `provider_session`       | `pses0001` | provider `prov0001`; onboarding session; no clinic selection  |
| `provider`               | `prov0001` | profile for Alicia Moreno; status `PENDING_VERIFICATION`      |

- Authenticate with the approved login method. If acceptance verification meets that policy, it may be reused to create a session immediately; otherwise, require a separate login. Future visits require authentication under the normal login policy. An OTP is optional until the authentication policy is decided; never store raw codes or session tokens.
- The provider session supports onboarding before clinic connection. Limit access to the provider's own onboarding data and require appropriate authorization for every request.
- Prefill permitted invitation details after the required checks; the provider can correct them and submit validated profile information. Keep the inviter's original snapshot unchanged.
- Define required profile fields, contact verification, authentication methods, session expiry, recovery, and onboarding progress and completion before implementation.

## 4. Complete provider profile and credentials

| Table                    | uid        | Example data                                                        |
| ------------------------ | ---------- | ------------------------------------------------------------------- |
| `provider`               | `prov0001` | Name and NPI; additional required profile fields to be confirmed    |
| `provider_license`       | `plic0001` | provider `prov0001`; jurisdiction `TX`; verification `PENDING`      |
| `provider_license`       | `plic0002` | provider `prov0001`; jurisdiction `CA`; verification `PENDING`      |
| `master_qualification`   | `qual0001` | Shared qualification: Doctor of Medicine                            |
| `provider_qualification` | `pqua0001` | provider `prov0001`; qualification `qual0001`; verification pending |
| `master_specialty`       | `spec0001` | Shared specialty: Family Medicine                                   |
| `provider_specialty`     | `pspc0001` | provider `prov0001`; specialty `spec0001`                           |
| `document`               | `docu0001` | Private credential document                                         |
| `provider_document`      | `pdoc0001` | provider `prov0001`; license `plic0001`; document `docu0001`        |

- Add a separate license for each state and license number, including applicable active and expiration dates. A submitted or expired license is not a verified, current license.
- Link supporting documents to the provider and, when applicable, the matching license or qualification. Upload and access must be authorized; validate file type and size and protect stored files.
- Qualifications and specialties are recorded separately when required. Their associations do not by themselves verify a license or establish board certification.
- Define which profile fields, licenses, documents, qualifications and specialties are mandatory, and how draft, submitted, correction-requested and completed setup states are represented. The existing `provider` profile and plan do not fully specify these requirements.

## 5. Credential review and clinic connection

| Table                              | uid        | Example data                                                     |
| ---------------------------------- | ---------- | ---------------------------------------------------------------- |
| `provider_credential_verification` | `pver0001` | provider `prov0001`; license `plic0001`; admin review `APPROVED` |
| `provider_engagement`              | `peng0001` | provider `prov0001`; center `cent0001`; status `PENDING`         |

- Credentials and verification are separate from invitation acceptance and group membership.
- Record each completed review with its reviewer, outcome and review time. Request corrections and retain prior decisions where applicable; define the review and resubmission states before implementation.
- A clinic engagement is a separate, authorized later action with matching tenant scope.
- Check credentials, jurisdiction, active clinic engagement and permissions before clinical actions.
- Protect documents and preserve verification history. NPI lookup alone does not verify a license.

## Resend and open decisions

- Resend rotates the token and generation; old links fail and stale queued sends are cancelled where possible.
- Revoked, expired or already consumed invitations cannot be accepted.
- If provider rejection is supported, propose a `REJECTED` status and `rejected_at` on `provider_invitation`; define verification and concurrency rules for rejection. The shared `InvitationStatus` enum also applies to organization invitations and must be reviewed before changing it. A separate event table is optional if a full invitation action history is required.
- Decide identity matching, recovery, invitation timing, expiry, rate limits, retries and audit retention.
- Confirm supported delivery providers, channel consent, templates and credential-review requirements.
- Confirm pre-account verification, onboarding progress storage, required profile fields and document types, review outcomes, and account setup completion criteria.
- The current Prisma models do not yet match every planned field or table: in particular, reconcile group membership, qualification and specialty links, and qualification-linked credential documents and reviews before migrations or implementation.
- Reconcile the proposed fields and tables with Prisma before implementation and migrations.
