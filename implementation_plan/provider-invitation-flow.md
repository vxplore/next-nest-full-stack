# Provider invitation flow

- Proposed design; examples are fictional. See [database schema plan](../DATABASE_SCHEMA_PLAN.md) and [notification plan](common-notification-services.md).
- Provider invitation and notification creation code exists; the complete acceptance and delivery workflow below remains a proposed design.
- The invitation is platform-scoped. Tenant UIDs and `engagement_uid` are `NULL`.
- Use numeric `id` primary keys and unique eight-character UIDs for relationships.

## 1. Send invitation

### `provider_invitation`

| id  | uid        | provider_network_uid | provider_uid | intended_npi | data                                           | token_hash     | token_generation | status    | expires_at           | accepted_at |
| --- | ---------- | -------------------- | ------------ | ------------ | ---------------------------------------------- | -------------- | ---------------- | --------- | -------------------- | ----------- |
| 1   | `pinv0001` | `pnet0001`           | NULL         | `1234567890` | `{"first_name":"Alicia","last_name":"Moreno"}` | `hash-example` | 1                | `PENDING` | 2027-01-17T10:00:00Z | NULL        |
| 2   | `pinv0002` | NULL                 | NULL         | NULL         | `{"first_name":"Alex","last_name":"Lee"}`      | `hash-example` | 1                | `PENDING` | 2027-01-17T10:00:00Z | NULL        |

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

| Table                         | Example after acceptance                                    | Action                                                   |
| ----------------------------- | ----------------------------------------------------------- | -------------------------------------------------------- |
| `provider_invitation`         | `pinv0001`: `ACCEPTED`, `accepted_at` set                   | Update and consume the token.                            |
| `provider`                    | `prov0001`: Alicia Moreno, `PENDING_VERIFICATION`           | Create or link after approved identity matching.         |
| `provider_auth_identity`      | `paid0001`: provider `prov0001`, verified email             | Create or link under the approved account policy.        |
| `provider_network_membership` | `pnmb0001`: provider `prov0001`, group `pnet0001`, `ACTIVE` | Create or reuse only if the invitation selected a group. |
| `in_app_notification`         | `ian00001`: admin `admn0001`, invitation accepted           | Optional, according to notification policy.              |

- Validate identity, invitation scope, status, token and expiry before acceptance.
- If `provider_network_uid` is `NULL`, do not create a membership or modify a group.
- For a selected group, recheck its active status and atomically consume the invitation and create or reuse membership.
- Prevent duplicate memberships and concurrent acceptance; preserve membership history.
- Opening a link alone does not accept an invitation. Group membership grants no clinic or clinical permissions.
- Validate polymorphic notification source and recipient types, scope and authorization.

### Optional group example

| Table                         | uid        | Example data                                               |
| ----------------------------- | ---------- | ---------------------------------------------------------- |
| `provider_network`            | `pnet0001` | Example Provider Group; `ACTIVE`                           |
| `provider_network_membership` | `pnmb0001` | `provider_network_uid: pnet0001`; `provider_uid: prov0001` |

- A group is not created by accepting an invitation. A later group connection needs a separate authorized action.
- Confirm that provider groups and provider networks are the same business entity.

## 3. Provider onboarding and clinic connection

| Table                              | uid        | Example data                                                   |
| ---------------------------------- | ---------- | -------------------------------------------------------------- |
| `provider_license`                 | `plic0001` | provider `prov0001`; jurisdiction `TX`; verification `PENDING` |
| `document`                         | `docu0001` | Private credential document.                                   |
| `provider_document`                | `pdoc0001` | provider `prov0001`; license `plic0001`; document `docu0001`   |
| `provider_credential_verification` | `pver0001` | provider `prov0001`; license `plic0001`; decision `PENDING`    |
| `provider_engagement`              | `peng0001` | provider `prov0001`; center `cent0001`; status `PENDING`       |

- Credentials and verification are separate from invitation acceptance and group membership.
- A clinic engagement is a separate, authorized later action with matching tenant scope.
- Check credentials, jurisdiction, active clinic engagement and permissions before clinical actions.
- Protect documents and preserve verification history. NPI lookup alone does not verify a license.

## Resend and open decisions

- Resend rotates the token and generation; old links fail and stale queued sends are cancelled where possible.
- Revoked, expired or already consumed invitations cannot be accepted.
- Decide identity matching, recovery, invitation timing, expiry, rate limits, retries and audit retention.
- Confirm supported delivery providers, channel consent, templates and credential-review requirements.
- Reconcile the proposed fields and tables with Prisma before implementation and migrations.
