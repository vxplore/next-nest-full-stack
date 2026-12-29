# Common notification services

This document proposes shared NestJS services for email, SMS, WhatsApp and in-app notifications across the super admin, organization, provider and patient portals. It complements [provider-invitation-flow.md](provider-invitation-flow.md) and [DATABASE_SCHEMA_PLAN.md](../DATABASE_SCHEMA_PLAN.md). The services, tables and examples below are a plan, not evidence of implemented features. No email, SMS or WhatsApp provider has been selected.

## Current project

- NestJS and Next.js run in one Node.js process. Server modules are registered in `server/modules/app.module.ts`.
- `server/common/services/otp-delivery.service.ts` logs development OTPs rather than sending messages. Clinic onboarding explicitly disables OTP delivery in production, and its challenge state and rate limiter are process-local.
- The clinic forms service has a TODO for dispatching intake links. Provider invitations and their delivery tables remain proposed.
- `server/modules/file-upload/file-outbox.service.ts` provides a file-specific queue pattern; it is not a messaging queue. The storage module demonstrates provider selection through NestJS dependency injection.
- ClinicPe's separate provider delivery, logging and template-resolution services are useful references. This project should preserve its own NestJS architecture, tenant rules and notification schema.

## Goals and responsibilities

One shared notification module sends messages for all portals. Organize provider configuration by channel and templates by purpose or portal. A provider invitation and a patient invitation can share the same email adapter while using different templates and business authorization.

The originating feature owns its business action: for example, the provider invitation service creates and validates invitation tokens. The notification module owns message validation, channel selection, job creation, provider delivery and attempt tracking. An in-app notification is an independent portal inbox record; external delivery status does not determine whether it is read.

## Proposed folders

```text
server/modules/notification/
  notification.module.ts
  notification.service.ts
  notification-job.service.ts
  notification-worker.service.ts
  in-app-notification.service.ts
  config/
    email.config.ts
    sms.config.ts
    whatsapp.config.ts
  providers/
    email/
      email.provider.ts
    sms/
      sms.provider.ts
    whatsapp/
      whatsapp.provider.ts
  templates/
    provider/
      invitation.template.ts
    patient/
      intake-invitation.template.ts
    clinic/
      onboarding-otp.template.ts
```

These are suggested paths, not existing files. Add real adapters only after the delivery providers are selected. Modules should import the notification module through NestJS dependency injection rather than instantiate adapters in feature services. Keep server-side configuration and secrets out of `NEXT_PUBLIC_` variables and the frontend.

## Channel configuration and templates

| Concern                                    | Location                                                        | Example                                                 |
| ------------------------------------------ | --------------------------------------------------------------- | ------------------------------------------------------- |
| Channel availability and adapter selection | `config/email.config.ts`, `sms.config.ts`, `whatsapp.config.ts` | Email enabled, but no provider configured               |
| Sender and provider credentials            | Server-side configuration or approved secret store              | Sender identity and provider credentials, once selected |
| Message wording and variables              | `templates/<portal>/<purpose>.template.ts`                      | Provider invitation or patient intake invitation        |
| Business permissions and token creation    | Originating feature module                                      | Super admin creates a provider invitation               |

Use typed template inputs, channel-specific validation, explicit template versions and safe HTML rendering where applicable. WhatsApp template name, language and parameters must match the selected provider's requirements. Store the channel-specific message snapshot in `notification.message_content` as JSONB; JSONB itself is not encryption.

The default proposal is one platform-configured sender per channel. Tenant-specific sender accounts, settings precedence, ownership and fallback are future decisions. Do not silently send using a different clinic's account or switch channels without an approved policy.

## Provider not configured

No external delivery provider is currently selected. The shared configuration and job service detects an unconfigured channel and returns `PROVIDER_NOT_CONFIGURED` without invoking an adapter; it must never claim a message was sent. A non-production fake adapter may simulate outcomes for tests or local development only when explicitly enabled. It must clearly label simulated results and never be selected automatically in production.

Example provider invitation:

1. An authorized super admin creates the invitation and selects email.
2. The invitation, `notification` and `notification_jobs` records are created in one database transaction.
3. The worker identifies that the email provider is not configured and marks the job `BLOCKED` with reason `PROVIDER_NOT_CONFIGURED`. The invitation remains pending and the notification is not marked sent.
4. The UI can show: “Invitation created, but email delivery is not configured.” Do not confuse this state with delivery or provider acceptance.
5. After configuration, an authorized retry checks the invitation, destination, expiry and token generation again. An expired or revoked invitation requires the appropriate new invitation or resend flow.

A provider-unavailable job must not be retried in a tight loop or consume delivery attempts indefinitely. Define who can view and retry blocked jobs, and whether blocked jobs expire automatically. Actual provider invocation failures and unknown outcomes are distinct from configuration blocking.

## Proposed data and workflow

```text
Feature action
  -> business record, notification and notification_jobs in one transaction
  -> worker claims job and validates source, scope, expiry and configuration
  -> channel adapter sends through the selected provider
  -> notification_delivery_attempt records sanitized outcome
  -> authenticated callback updates delivery state when supported

Business event -> in_app_notification -> recipient's portal inbox
```

| Table                           | Responsibility                                                                                                                                                                   |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `notification`                  | One external message for one destination and channel; includes `source_type`, `source_uid`, optional `source_version`, protected destination snapshot and JSONB message content. |
| `notification_jobs`             | Scheduling, claiming, blocking, retries and recovery for a notification.                                                                                                         |
| `notification_delivery_attempt` | One provider invocation and its sanitized response or error metadata per attempt.                                                                                                |
| `in_app_notification`           | Portal display content and per-recipient `read_at`; separate from external sending.                                                                                              |

Use eight-character UIDs for new entities. Enforce tenant consistency and authorization in the backend. `source_type` and `source_uid` are a polymorphic pair, not a conventional foreign key to every source table: allowlist types, validate source existence and scope, and define deletion and concurrency rules. For provider invitations, `source_version` snapshots `token_generation`; reject stale queued messages after rotation.

Message creation, provider submission, provider acceptance, confirmed delivery, invitation acceptance and credential approval are different states. Job completion does not prove delivery. In-app recipients must be checked against their current access when opening the related source.

## Security and delivery reliability

- Validate and normalize email addresses and international phone numbers before queueing. Mask destinations in interfaces and logs; protect stored snapshots and define retention.
- Store a redacted JSONB content snapshot when a message contains an OTP or invitation link. Keep the sendable secret only in short-lived encrypted, access-restricted delivery storage; remove it on expiry or completion. Never log raw OTPs, full invitation links or unredacted provider responses.
- Claim jobs atomically across workers, use bounded retry with backoff, and recover abandoned claims. Treat provider timeouts as unknown when acceptance is uncertain; reconcile before retrying when supported to avoid duplicates. Define idempotency and callback deduplication per provider.
- Store a bounded sanitized provider response per attempt. Validate callback authentication according to the selected provider, handle duplicates and out-of-order events, and retain callback history if required.
- Define notification preferences, channel consent, sender identity, WhatsApp template approval and content rules with the selected integrations. Do not include unnecessary patient or clinical information.
- The worker lifecycle must fit the existing combined Node process, including clean shutdown and recovery; decide deployment and scaling before enabling delivery.

## Implementation stages

1. **Contracts and configuration:** Define channel interfaces, typed messages and results, configuration validation and non-production fake adapters. Implement explicit `PROVIDER_NOT_CONFIGURED` behavior.
2. **Database and queue:** Reconcile the proposed schema with Prisma, add migrations, implement notification and job creation in the feature transaction, then add worker claiming, attempt tracking and blocked-job handling.
3. **Templates and portal inbox:** Add versioned channel templates and the independent in-app notification service, with tenant-aware access and unread/read operations as required.
4. **Real adapters:** Choose and configure providers, implement channel adapters and supported authenticated delivery callbacks. Test in provider sandboxes before enabling production sends.
5. **Feature integration:** Connect provider invitations first. Integrate intake invitations after their secure access flow is defined. Replace clinic onboarding OTP delivery only after moving challenges and rate limits from process memory to shared expiring storage and defining partial email/SMS failure behavior.

## Validation and decisions

Test channel validation, missing configuration, blocked and authorized retry states, fake-provider isolation, message redaction, transaction rollback, concurrent claims, retry and unknown outcomes, callback duplication, invitation expiry and token rotation, and tenant boundaries. Test partial OTP delivery without incorrectly reporting both channels as sent. Run provider sandbox tests only after credentials and test recipients are authorized.

Before implementation, decide providers, sender accounts, template ownership, callback support, worker deployment, message retention, consent rules and operational permissions. Decide whether email must be implemented before SMS and WhatsApp or whether all three are required together. Existing source and schema do not establish these choices or live delivery behavior.
