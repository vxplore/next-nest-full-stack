# Provider invitation flow

This is a proposed design for a super admin to invite a provider to the platform. It extends the provider invitation and notification sections of [DATABASE_SCHEMA_PLAN.md](../DATABASE_SCHEMA_PLAN.md). The tables and flows below are not evidence of implemented features or migrations. All names, identifiers, destinations, and dates are fictional.

## Flow

1. An authorized super admin enters the provider's first and last names, chooses an active provider group, enters an NPI when available, and chooses one or more delivery channels and their destinations: email, SMS, or WhatsApp. Email is not mandatory for a phone invitation. The invitation is platform-scoped and has no clinic selection.
2. If an NPI lookup is implemented, show its result for review. A lookup result does not establish that the recipient owns that identity or that their credentials are verified. Resolve existing providers and conflicting identities without silently merging them.
3. Create a pending invitation and a single-use token. In the same transaction, enqueue a notification for each chosen channel. A delivery worker sends the messages using the selected integrations.
4. The recipient opens a link and completes the agreed identity and account verification steps. Validate the invitation's token, generation, status, expiry, intended identity, scope and selected group. After the required verification checks, the onboarding API returns the permitted invitation data so the portal can prefill editable first and last name fields. Atomically consume the invitation and create the provider's group membership, or reuse an existing active membership; opening the link alone does not accept it.
5. The provider completes the required profile and credential submissions. An authorized reviewer records verification decisions. The clinic engagement and permissions are managed separately, and backend checks enforce them before clinical actions.
6. The admin can review invitation and channel delivery statuses, resend, or revoke. Resending rotates the token and invalidates previous links across every channel. A failed or delivered message is not proof of acceptance.

```text
Super admin -> provider_invitation -> notification (one per channel)
                                    -> notification_delivery_attempt (one or more attempts)
                                    -> notification_jobs (delivery work)
Recipient   -> identity verification -> invitation acceptance -> provider profile
            -> provider group membership
            -> credentials and verification -> clinic engagement and permissions
```

## Scope and identifiers

Numeric `id` values are internal primary keys. Internal relationships use unique eight-character `uid` values and `_uid` columns. Ordinary relationships use foreign keys; the polymorphic notification source requires backend validation because one foreign key cannot reference multiple source tables. For a super admin invitation, `central_account_uid`, `organization_uid`, and `center_uid` are all `NULL` on the invitation and its related external notifications, delivery attempts and jobs. Null tenant scope never grants access to all clinics; authorize platform actions independently. A provider is platform shared, while an engagement connects that provider to a particular clinic through a separate workflow.

The examples show a platform invitation created on January 10. `NULL` means not yet known or not applicable. The separate clinic engagement example below illustrates a possible later action. Additional audit fields follow the schema plan even where omitted from a table for readability.

## Invitation and delivery tables

### `provider_invitation` — proposed

One invitation records the intended provider and platform scope independently of the delivery channel. A provider record can be linked after the appropriate identity checks. A clinic engagement is a separate, clinic-scoped action and is not linked to this platform invitation.

For the super admin flow, add required `provider_network_uid` (example `pnet0001`) to identify the selected provider group. It references `provider_network.uid`. This design assumes the existing planned provider network is the same business entity as a provider group; confirm that naming decision before implementation.

| id  | uid        | central_account_uid | organization_uid | center_uid | provider_network_uid | provider_uid | engagement_uid | intended_npi | data                                           | token_hash     | token_generation | status    | expires_at           | accepted_at | revoked_at | created_by | created_by_user_type |
| --- | ---------- | ------------------- | ---------------- | ---------- | -------------------- | ------------ | -------------- | ------------ | ---------------------------------------------- | -------------- | ---------------: | --------- | -------------------- | ----------- | ---------- | ---------- | -------------------- |
| 1   | `pinv0001` | NULL                | NULL             | NULL       | `pnet0001`           | NULL         | NULL           | `1234567890` | `{"first_name":"Alicia","last_name":"Moreno"}` | `hash-example` |                1 | `PENDING` | 2027-01-17T10:00:00Z | NULL        | NULL       | `admn0001` | `PLATFORM_ADMIN`     |

`data` is a JSONB object with the original inviter-entered values. The backend validates permitted keys, types and lengths and returns only the fields needed for prefill after the required invitation and identity checks. The provider can correct the values before submitting a separately validated profile; keep the invitation snapshot for audit and apply access and retention controls. The name is not verified identity. Do not put tokens, passwords, authorization decisions or unrelated sensitive information in `data`; group, NPI, status and token fields remain separate.

The NPI is an intended identifier, not proof of identity or licensure. `created_by` identifies the actual authorized inviter under the plan's actor convention. The token hash is illustrative; never store the raw token here. Generate a high-entropy token, enforce expiry and single use, and consume it atomically. When linked, an engagement must belong to the same provider and clinic. A platform invitation cannot reference a clinic engagement.

### `provider_network` and `provider_network_membership` — proposed group connection

| Table                         | id  | uid        | Example data                                                                                                  |
| ----------------------------- | --- | ---------- | ------------------------------------------------------------------------------------------------------------- |
| `provider_network`            | 1   | `pnet0001` | name: Example Provider Group; status: `ACTIVE`                                                                |
| `provider_network_membership` | 1   | `pnmb0001` | provider_network_uid: `pnet0001`; provider_uid: `prov0001`; status: `ACTIVE`; effective_from: acceptance time |

On acceptance, resolve the intended provider, then create the membership and consume the invitation in the same transaction. If an active membership already exists for that provider and group, reuse it. Enforce duplicate prevention under concurrency and preserve membership history. Recheck that the group is active; if it is not, do not accept the invitation until an authorized admin resolves it. The membership connects the provider to the group but does not establish credential verification or grant clinic access, review or prescribing permissions.

### `notification` — proposed provider invitation fields

One row represents a send to one destination on one channel. Both example rows refer to the same invitation and token generation.

| id  | uid        | central_account_uid | organization_uid | center_uid | source_type           | source_uid | source_version | type                  | channel    | destination_snapshot     | message_content                                                                                                                            | template_version | status      |
| --- | ---------- | ------------------- | ---------------- | ---------- | --------------------- | ---------- | -------------: | --------------------- | ---------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------: | ----------- |
| 1   | `noti0001` | NULL                | NULL             | NULL       | `PROVIDER_INVITATION` | `pinv0001` |              1 | `PROVIDER_INVITATION` | `EMAIL`    | protected email snapshot | `{"subject":"Provider invitation","body":"Complete registration using the invitation link: [redacted]"}`                                   |                1 | `DELIVERED` |
| 2   | `noti0002` | NULL                | NULL             | NULL       | `PROVIDER_INVITATION` | `pinv0001` |              1 | `PROVIDER_INVITATION` | `WHATSAPP` | protected phone snapshot | `{"template_name":"provider_invitation","language":"en","parameters":{"provider_name":"Example Provider","invitation_link":"[redacted]"}}` |                1 | `SUBMITTED` |

`source_type` and `source_uid` identify the invitation and are the notification's only source relationship. Require both together, allowlist source types, and validate existence, type, matching tenant scope and authorization in the backend at creation and dispatch. Index the pair. Since a polymorphic UID cannot have a conventional foreign key to multiple tables, define deletion, concurrency and retention rules to prevent orphaned or stale delivery work. For provider invitations, `source_version` snapshots `token_generation` and must match the current generation before dispatch; other source types define their own version semantics.

Each row also has `message_content` as a validated PostgreSQL `JSONB` object. Examples below are redacted message snapshots; they are not exact copies of a delivered body containing a secret link.

```json
{
  "subject": "Provider invitation",
  "body": "Complete registration using the invitation link: [redacted]"
}
```

```json
{
  "template_name": "provider_invitation",
  "language": "en",
  "parameters": {
    "provider_name": "Example Provider",
    "invitation_link": "[redacted]"
  }
}
```

The first example is email content; the second is WhatsApp template content. SMS can use `{"body":"Complete registration using the invitation link: [redacted]"}`. JSONB is not encryption: apply access controls and retention to content. Keep the actual token-bearing link only in short-lived encrypted delivery storage, and remove it after use or expiry. Never place it in logs or delivery responses.

For an SMS invitation, create another notification with channel `SMS` and a protected phone destination. SMS and WhatsApp are separate channels even when using the same number. Normalize destinations, restrict and encrypt their storage as appropriate, and mask them in routine displays and logs. The destination is not automatically a verified login identity. Confirm channel consent, template and provider requirements before sending.

### `notification_delivery_attempt` — proposed delivery tracking

| id  | uid        | central_account_uid | organization_uid | center_uid | notification_uid | attempt_no | provider          | external_id       | provider_response                   | status      | attempted_at         |
| --- | ---------- | ------------------- | ---------------- | ---------- | ---------------- | ---------: | ----------------- | ----------------- | ----------------------------------- | ----------- | -------------------- |
| 1   | `ndat0001` | NULL                | NULL             | NULL       | `noti0001`       |          1 | `EMAIL_SERVICE`   | `email-example-1` | `{"accepted":true,"code":"QUEUED"}` | `DELIVERED` | 2027-01-10T10:01:00Z |
| 2   | `ndat0002` | NULL                | NULL             | NULL       | `noti0002`       |          1 | `MESSAGE_SERVICE` | `msg-example-1`   | `{"accepted":true,"code":"QUEUED"}` | `SUBMITTED` | 2027-01-10T10:01:00Z |

Each attempt references its notification and inherits its scope. Make `attempt_no` unique within the notification. An optional `provider_response` JSONB column stores a bounded, sanitized response per attempt. In the first example, the queued response records initial provider acceptance; the `DELIVERED` status assumes a later confirmed delivery callback. Remove secrets, destinations, message content and full links as needed, restrict access and set retention limits. Record only integration-confirmed outcomes and sanitized errors; process authenticated delivery callbacks idempotently and reconcile uncertain sends before retrying. Delivery and invitation acceptance have independent statuses; preserve callback history separately if required.

### `in_app_notification` — proposed portal inbox

| id  | uid        | recipient_type   | recipient_uid | central_account_uid | organization_uid | center_uid | source_type           | source_uid | title               | message                             | read_at |
| --- | ---------- | ---------------- | ------------- | ------------------- | ---------------- | ---------- | --------------------- | ---------- | ------------------- | ----------------------------------- | ------- |
| 1   | `ian00001` | `PLATFORM_ADMIN` | `admn0001`    | NULL                | NULL             | NULL       | `PROVIDER_INVITATION` | `pinv0001` | Invitation accepted | A provider accepted the invitation. | NULL    |

This notification is shown to one portal recipient; each recipient has an independent `read_at`. Recipient and source are polymorphic type/UID pairs, so the backend must validate their types, existence, tenant scope and authorization. Recheck current access when opening the source. Protect display content and avoid secrets; define retention and indexing for recipient and unread queries. It is separate from external delivery and may be created when an invitation is accepted, according to the approved notification policy.

### `notification_jobs` — proposed delivery queue

| id  | uid        | central_account_uid | organization_uid | center_uid | notification_uid | status      | available_at         | created_at           |
| --- | ---------- | ------------------- | ---------------- | ---------- | ---------------- | ----------- | -------------------- | -------------------- |
| 1   | `njob0001` | NULL                | NULL             | NULL       | `noti0001`       | `COMPLETED` | 2027-01-10T10:00:00Z | 2027-01-10T10:00:00Z |
| 2   | `njob0002` | NULL                | NULL             | NULL       | `noti0002`       | `COMPLETED` | 2027-01-10T10:00:00Z | 2027-01-10T10:00:00Z |

Each job references a notification and has matching tenant scope. Job completion means the worker completed its send operation, not that delivery or invitation acceptance occurred. Create the invitation, notifications and jobs transactionally. Workers claim jobs safely under concurrency and check invitation validity and token generation before sending. Define idempotency, retry, stale-claim recovery and cancellation before implementation. The shared `outbox_event` is a separate proposed mechanism for other workflows.

Asynchronous sending requires temporary access to the token-bearing link. Store any such payload encrypted with restricted access and a short lifetime, then delete it when no longer needed. Never put raw tokens or full invitation links in normal logs, delivery-attempt records, or provider error text. A race with an already dispatched message cannot be recalled; token validation must still reject the old generation.

## Provider onboarding tables

These tables are part of the broader proposed schema. They are shown to explain what happens after invitation acceptance; their fields and verification requirements need final design.

### `provider` and `provider_auth_identity`

| Table                    | id  | uid        | Example data                                                                                                        |
| ------------------------ | --- | ---------- | ------------------------------------------------------------------------------------------------------------------- |
| `provider`               | 1   | `prov0001` | name: Example Provider; npi: `1234567890`; status: `PENDING_VERIFICATION`                                           |
| `provider_auth_identity` | 1   | `paid0001` | provider_uid: `prov0001`; channel: `EMAIL`; identifier: protected provider email; verified_at: 2027-01-10T10:15:00Z |

The provider profile is separate from login identities and clinic access. The example status is proposed. Create or link a profile only under the approved identity matching and account recovery policy; a verified phone or email proves channel control, not professional identity. The provider's login identifier need not be the invitation destination. Provider sessions, if used, follow the planned `provider_session` design.

### `provider_license`, `provider_document`, and `provider_credential_verification`

| Table                              | id  | uid        | Example data                                                                                                               |
| ---------------------------------- | --- | ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| `provider_license`                 | 1   | `plic0001` | provider_uid: `prov0001`; jurisdiction: `TX`; number: `TX-EXAMPLE`; expires_at: 2028-12-31; verification_status: `PENDING` |
| `provider_document`                | 1   | `pdoc0001` | provider_uid: `prov0001`; provider_license_uid: `plic0001`; document_uid: `docu0001`                                       |
| `provider_credential_verification` | 1   | `pver0001` | provider_uid: `prov0001`; provider_license_uid: `plic0001`; decision: `PENDING`                                            |

Documents use the planned shared `document` record and authorized private storage. Credential and document records must belong to the same provider; preserve verification history. Exact checks, evidence, reviewer permissions and expiration rules remain decisions for the credentialing workflow. NPI lookup alone is not license verification.

### `provider_engagement` — proposed clinic connection

| id  | uid        | central_account_uid | organization_uid | center_uid | provider_uid | source   | status    |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------ | -------- | --------- |
| 1   | `peng0001` | `acct0001`          | `org00001`       | `cent0001` | `prov0001`   | `CLINIC` | `PENDING` |

This is an independent possible later clinic-scoped action, not created or authorized by accepting the platform invitation; its tenant UIDs belong to that clinic, and the platform invitation's `engagement_uid` remains `NULL`. The clinic connection and its permissions are separate from accepting the invitation and from credential verification. Before activating an engagement or allowing review or prescribing, enforce the approved credential, state, clinic and permission rules on the backend. An existing provider may have separate engagements with different clinics; each requires independent authorization.

## Resend, expiry and acceptance example

1. `pinv0001` starts with generation 1; the email and WhatsApp notifications both carry generation 1.
2. If the admin resends or changes a destination, atomically rotate the token, increment the invitation to generation 2 and enqueue new notifications. Invalidate all generation 1 links; cancel stale queued sends where possible.
3. If the provider accepts a valid generation 2 link, atomically set the invitation to `ACCEPTED`, record `accepted_at` and consume the token. Any other link for that invitation can no longer be used.
4. If revoked or expired, links cannot be accepted. A previously delivered message does not change that outcome.

## Decisions before implementation

- Define provider identity proof, NPI lookup behavior, duplicate and existing-account matching, manual review, and recovery when a recipient loses channel access.
- Confirm that provider groups and the planned provider networks are the same entity. Define whether provider records and clinic engagements are created before or after acceptance, allowed transitions, who approves each step, and how network providers connect to clinics.
- Define invitation expiry, duplicate pending invitations, allowed resend frequency, rate limits, idempotency, audit events and notification retention.
- Confirm email, SMS and WhatsApp service providers, supported delivery receipts, templates and recipient consent requirements. Do not assume integration support.
- Define credential evidence, state-specific verification, expiration and re-verification, and the exact clinical permissions that require each check.
- Reconcile proposed tables and fields with Prisma and the shared notification, document and identity designs; create migrations and enforce tenant consistency before implementation.
