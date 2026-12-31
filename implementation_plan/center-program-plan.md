# Center program plans and billing

This is a proposed product-editor design based on the clinic prototype. Existing models do not by themselves implement these workflows. Example UIDs and amounts are fictional; proposed fields and tables require design and migrations.

```text
center_program → center_program_plan → center_program_plan_version
  → billing option → billing option charge
  → patient enrollment (selected version and option)
    → enrollment charge → payment (including refund entries)
```

Each center-scoped table contains `central_account_uid`, `organization_uid`, and `center_uid`. Parent and child records must have matching tenant scope.

## `center_program_plan`

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_uid | name                      | status   |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | ------------------------- | -------- |
| 1   | `cpl00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | 3-month weight management | `ACTIVE` |

Identifies a center's plan for an enabled program.

## `center_program_plan_version`

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_plan_uid | version_no | course_duration_value | course_duration_unit | status      | effective_from       | effective_to         |
| --- | ---------- | ------------------- | ---------------- | ---------- | ----------------------- | ---------- | --------------------- | -------------------- | ----------- | -------------------- | -------------------- |
| 1   | `cpv00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpl00001`              | 1          | 3                     | `MONTH`              | `PUBLISHED` | 2027-01-01T00:00:00Z | 2027-04-01T00:00:00Z |
| 2   | `cpv00002` | `acc00001`          | `org00001`       | `ctr00001` | `cpl00001`              | 2          | 3                     | `MONTH`              | `PUBLISHED` | 2027-04-01T00:00:00Z | `NULL`               |

Preserves the course duration and offer period. Existing Prisma billing fields must be migrated if the proposed billing option and billing option charge tables are adopted.

## `center_program_plan_billing_option` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_plan_version_uid | name                     | billing_type   | currency | status   |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------------------- | ------------------------ | -------------- | -------- | -------- |
| 1   | `opt00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpv00001`                      | Pay in full              | `ONE_TIME`     | USD      | `ACTIVE` |
| 3   | `opt00003` | `acc00001`          | `org00001`       | `ctr00001` | `cpv00001`                      | Three-month subscription | `SUBSCRIPTION` | USD      | `ACTIVE` |

A version may offer one or more payment choices: `ONE_TIME` or a `SUBSCRIPTION` with separately defined renewal and cancellation terms.

## `center_program_plan_billing_option_charge` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | billing_option_uid | amount  | currency |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | ------- | -------- |
| 4   | `sch00004` | `acc00001`          | `org00001`       | `ctr00001` | `opt00001`         | 1099.00 | USD      |
| 5   | `sch00005` | `acc00001`          | `org00001`       | `ctr00001` | `opt00003`         | 1119.00 | USD      |

Defines the one-time charge or the subscription's initial charge. The actual charge trigger is undecided. The subscription rule below defines recurring charges every three months. Reconcile the initial and recurring amounts to avoid conflicting prices.

## `patient_program_enrollment` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | patient_uid | center_program_plan_version_uid | billing_option_uid | accepted_at          | starts_at            | status   |
| --- | ---------- | ------------------- | ---------------- | ---------- | ----------- | ------------------------------- | ------------------ | -------------------- | -------------------- | -------- |
| 1   | `enr00001` | `acc00001`          | `org00001`       | `ctr00001` | `pat00001`  | `cpv00001`                      | `opt00001`         | 2027-01-10T10:00:00Z | 2027-01-10T10:00:00Z | `ACTIVE` |
| 2   | `enr00002` | `acc00001`          | `org00001`       | `ctr00001` | `pat00002`  | `cpv00001`                      | `opt00003`         | 2027-01-10T10:00:00Z | 2027-01-10T10:00:00Z | `ACTIVE` |

Records the patient, selected plan version, and, once chosen, the billing option. The option must belong to the selected version and center. The examples show accepted active enrollments; a proposed `PENDING` enrollment may instead have a null billing option, `accepted_at`, and `starts_at` while the patient completes onboarding. It is not proof of acceptance, payment or activation. See `patient_program_enrollment` in [the database schema plan](../DATABASE_SCHEMA_PLAN.md) for scope and pending decisions.

For onboarding before a treatment case exists, create a `patient_form_invitation` for the pending enrollment and deliver its link. Create an enrollment-scoped `form_submission` only when the patient submits a form; signed agreements create consent evidence. How the invitation preserves its assigned form versions before submission, and how drafts and resend access work, remain open design decisions. These links are proposed, not existing enrollment or invitation functionality. Resolve a valid clinic plan version first; a program name alone is not a plan selection. Do not create a treatment case solely to send forms.

The proposed `treatment_case.enrollment_uid` links a later clinical request to the enrollment, with the same patient, center and underlying program version. One enrollment may have multiple cases; case review and enrollment/billing statuses remain independent. Standalone cases without enrollment are permitted only if the approved clinic workflow allows them. Define case creation and refill triggers before implementation.

## `enrollment_charge` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | enrollment_uid | billing_option_charge_uid | due_date   | amount_due | currency | status |
| --- | ---------- | ------------------- | ---------------- | ---------- | -------------- | ------------------------- | ---------- | ---------- | -------- | ------ |
| 1   | `chg00001` | `acc00001`          | `org00001`       | `ctr00001` | `enr00001`     | `sch00004`                | 2027-01-10 | 1099.00    | USD      | `PAID` |

Records an amount owed for an enrollment; the billing option charge describes the configured amount.

## `payment` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | purpose             | purpose_uid | payment_type | payment_mode | amount  | currency | status      | payment_date | payment_at           | created_at           |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------- | ----------- | ------------ | ------------ | ------- | -------- | ----------- | ------------ | -------------------- | -------------------- |
| 1   | `pay00001` | `acc00001`          | `org00001`       | `ctr00001` | `ENROLLMENT_CHARGE` | `chg00001`  | `FULL`       | `CARD`       | 1099.00 | USD      | `SUCCEEDED` | 2027-01-10   | 2027-01-10T10:00:00Z | 2027-01-10T09:59:00Z |
| 2   | `pay00002` | `acc00001`          | `org00001`       | `ctr00001` | `ENROLLMENT_CHARGE` | `chg00001`  | `REFUND`     | `CARD`       | -50.00  | USD      | `SUCCEEDED` | 2027-01-15   | 2027-01-15T12:00:00Z | 2027-01-15T11:59:00Z |

This common table records payments and refunds for purposes such as plans, medication, or shipping. `payment_date` is the payment or refund date; `payment_at` is the transaction timestamp in UTC and may be empty until confirmed; `created_at` is when the entry was created. Define the timezone used for the business date. `purpose_uid` identifies the record specified by `purpose`; here it refers to an enrollment charge. `payment_type` describes `FULL`, `PARTIAL`, `ADVANCE`, or `REFUND`; `payment_mode` describes the method. A refund is a negative entry; successful entries above net to USD 1,049.00. Reconcile the design with the schema plan's existing payment and refund structures before implementation.

## `center_program`

| id  | uid        | central_account_uid | organization_uid | center_uid | program_version_uid | name                            | program_category_uid | internal_sku | short_description              | tags             | product_status | status   |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------- | ------------------------------- | -------------------- | ------------ | ------------------------------ | ---------------- | -------------- | -------- |
| 1   | `cpr00001` | `acc00001`          | `org00001`       | `ctr00001` | `prv00001`          | Tirzepatide Weight Loss Program | `cat00001`           | WS-TIRZ      | Weekly treatment and check-ins | GLP-1, Injection | `LIVE`         | `ACTIVE` |

The product connects the clinic to a program version. Product name, category override, SKU, description, tags, and product status exist in the Prisma model. `LIVE`, `INVITE_ONLY`, and `DRAFT` need publication and access checks.

## `center_program_payment_policy_version` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_uid | version_no | hsa_fsa_eligible | pause_allowed | max_pause_months | refill_reminder_days | promo_codes_allowed | status  |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | ---------- | ---------------- | ------------- | ---------------- | -------------------- | ------------------- | ------- |
| 1   | `cpp00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | 1          | true             | true          | 2                | 10                   | true                | `DRAFT` |

Proposed versioned product settings for the pricing tab. Eligibility and receipt requirements require confirmation; a display badge alone does not establish eligibility. Define which policy and consent apply to existing enrollments.

## `center_program_subscription_rule` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | billing_option_uid | amount_per_cycle | currency | interval_value | interval_unit | renewal_mode | cancellation_policy | status  |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | ---------------- | -------- | -------------- | ------------- | ------------ | ------------------- | ------- |
| 1   | `csr00001` | `acc00001`          | `org00001`       | `ctr00001` | `opt00003`         | 1119.00          | USD      | 3              | `MONTH`       | `AUTO`       | To be agreed        | `DRAFT` |

Defines recurring terms for the subscription option, with a proposed $1,119 charge per three-month course. Define the initial charge, renewal anchor, authorization, notices, termination, and patient consent before implementation.

## `enrollment_pause` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | enrollment_uid | starts_at            | ends_at              | resumed_at | status      |
| --- | ---------- | ------------------- | ---------------- | ---------- | -------------- | -------------------- | -------------------- | ---------- | ----------- |
| 1   | `epa00001` | `acc00001`          | `org00001`       | `ctr00001` | `enr00002`     | 2027-02-01T00:00:00Z | 2027-03-01T00:00:00Z | `NULL`     | `SCHEDULED` |

Records a patient-specific pause for an eligible subscription. Decide how pauses affect charges, clinical care, refill dates, and resumption.

## `enrollment_price_change_notice` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | enrollment_uid | new_plan_version_uid | notice_at            | effective_at         | delivery_status | acceptance_status |
| --- | ---------- | ------------------- | ---------------- | ---------- | -------------- | -------------------- | -------------------- | -------------------- | --------------- | ----------------- |
| 1   | `ntc00001` | `acc00001`          | `org00001`       | `ctr00001` | `enr00002`     | `cpv00002`           | 2027-03-01T00:00:00Z | 2027-04-01T00:00:00Z | `PENDING`       | `UNDECIDED`       |

Tracks a proposed renewal-price notice and response. The prototype mentions 30 days' notice; consent, delivery evidence, and transition rules remain open. A notice alone does not change accepted terms.

## `center_program_promo` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_uid | code      | discount_type | discount_value | currency | effective_from       | effective_to         | status   |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | --------- | ------------- | -------------- | -------- | -------------------- | -------------------- | -------- |
| 1   | `pro00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | WELCOME10 | `PERCENT`     | 10             | `NULL`   | 2027-01-01T00:00:00Z | 2027-02-01T00:00:00Z | `ACTIVE` |

Illustrates a product promotion. Confirm code ownership, eligibility, limits, stacking, and whether existing promotion records should be reused. Record actual accepted discounts with enrollment or charge terms.

## `center_program_medication_route` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_uid | pharmacy_product_uid | pharmacy_location_uid | role      | priority | effective_from       | effective_to | status   |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | -------------------- | --------------------- | --------- | -------- | -------------------- | ------------ | -------- |
| 1   | `cmr00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | `prd00001`           | `loc00001`            | `PRIMARY` | 1        | 2027-01-01T00:00:00Z | `NULL`       | `ACTIVE` |
| 2   | `cmr00002` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | `prd00002`           | `loc00002`            | `BACKUP`  | 2        | 2027-01-01T00:00:00Z | `NULL`       | `ACTIVE` |

Associates formulary items with product routing and priority. Reconcile with planned `center_pharmacy_product` and pharmacy routing policies; validate product-location mapping and effective dates. An add-on needs explicit optional-selection rules.

## `center_program_dose_step` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_uid | sequence_no | dose_value | dose_unit | start_week | end_week | status  |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | ----------- | ---------- | --------- | ---------- | -------- | ------- |
| 1   | `dos00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | 1           | 2.5        | mg        | 1          | 4        | `DRAFT` |
| 2   | `dos00002` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | 2           | 5          | mg        | 5          | 8        | `DRAFT` |

Illustrates a product dose ladder, not patient dosing instructions. Version clinical configuration and link steps to the appropriate medication; licensed providers control patient-specific decisions and changes.

## `program_form_assignment_rule` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_uid | form_version_uid | purpose  | trigger       | effective_from       | effective_to | status   |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | ---------------- | -------- | ------------- | -------------------- | ------------ | -------- |
| 1   | `rul00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | `frmv0001`       | `INTAKE` | `FIRST_VISIT` | 2027-01-01T00:00:00Z | `NULL`       | `ACTIVE` |

Use the existing proposed rule in the schema plan for intake, refill check-ins, and consents. This example is center-scoped; shared program-level rules follow their own scope. Define consent validity and preserve the exact assigned form version and evidence.

## `center_program_lab_requirement` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_uid | lab_test_catalog_uid | trigger  | max_result_age_months | effective_from       | effective_to | status   |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | -------------------- | -------- | --------------------- | -------------------- | ------------ | -------- |
| 1   | `clr00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | `lab00001`           | `INTAKE` | 12                    | 2027-01-01T00:00:00Z | `NULL`       | `ACTIVE` |

Defines a proposed lab requirement and result-age rule. Reuse the planned lab catalog, orders, and results; confirm clinical eligibility and review rules.

## `center_program_listing_version` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_uid | version_no | title                   | badge        | highlights       | page_description          | safety_document_uid | show_spanish | status  |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | ---------- | ----------------------- | ------------ | ---------------- | ------------------------- | ------------------- | ------------ | ------- |
| 1   | `lst00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | 1          | Tirzepatide Weight Loss | Most popular | Weekly injection | Provider-guided treatment | `doc00001`          | true         | `DRAFT` |

Stores versioned storefront content. Price shown on the card must resolve to an eligible published offer, not a separate authoritative price. Use an approved versioned safety source; confirm whether the planned document model is appropriate.

## `center_program_listing_translation` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | listing_version_uid | language | title           | page_description                      | review_status | reviewed_at |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------- | -------- | --------------- | ------------------------------------- | ------------- | ----------- |
| 1   | `ltr00001` | `acc00001`          | `org00001`       | `ctr00001` | `lst00001`          | es       | Control de peso | Tratamiento guiado por un profesional | `DRAFT`       | `NULL`      |

Stores language-specific content and review state. Enabling a language must not publish an unreviewed translation.

## `center_program_availability_policy_version` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_uid | version_no | waitlist_enabled | notify_when_available | status  |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | ---------- | ---------------- | --------------------- | ------- |
| 1   | `avp00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | 1          | true             | true                  | `DRAFT` |

Stores the prototype's waitlist settings. Decide publication, effective dates, patient consent, and notification eligibility before activation.

## `center_program_waitlist` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_uid | state_code | contact_reference | consent_status | status    |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | ---------- | ----------------- | -------------- | --------- |
| 1   | `wlt00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | TX         | `ref00002`        | `PENDING`      | `WAITING` |

Records interest in an unavailable state. Define contact storage, consent, deduplication, retention, and notifications. Availability should be derived from current clinic, pharmacy service-area, and clinical rules; do not equate a pharmacy route with clinical eligibility.

## `center_program_approval` — proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_uid | approver_uid | approver_type | decision   | decided_at           |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | ------------ | ------------- | ---------- | -------------------- |
| 1   | `apr00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | `prv00002`   | `PROVIDER`    | `APPROVED` | 2027-01-01T00:00:00Z |

Illustrates product approval evidence. Define the authorized approver, scope, exact version, revocation, and relationship to clinical review before using approval for publication.

## `center_program_activity` — existing `audit_event` planned; product view proposed

| id  | uid        | central_account_uid | organization_uid | center_uid | center_program_uid | actor_uid  | action               | occurred_at          |
| --- | ---------- | ------------------- | ---------------- | ---------- | ------------------ | ---------- | -------------------- | -------------------- |
| 1   | `evt00001` | `acc00001`          | `org00001`       | `ctr00001` | `cpr00001`         | `usr00001` | `PLAN_PRICE_CHANGED` | 2027-01-01T00:00:00Z |

Illustrates a product activity view backed by the planned audit event, not necessarily a separate table. Record actor type, source, relevant version and change evidence; restrict sensitive audit data.

## Rules and open decisions

- Use numeric IDs and unique eight-character UIDs with UID-based foreign keys. Enforce matching tenant scope in relationships and authorization.
- Preserve published terms, accepted versions, and payment history. Use UTC half-open availability periods, prevent overlapping published periods, and review cascade deletes.
- Define patient acceptance, charge timing, provider references, idempotency, retries, refunds, and reconciliation. The prototype's charge after provider approval and pharmacy acceptance is not implemented by these examples.
- Payments use positive amounts and refunds use negative amounts. Pending or failed entries do not change the paid balance. Define how refunds link to successful original payments in the same tenant and currency, and how to prevent over-refunds under concurrency; preserve attempts and provider references.
- Validate `purpose_uid` against the record type and tenant scope selected by `purpose`; a polymorphic UID cannot use one ordinary foreign key for multiple target tables. Decide how to enforce referential integrity and allocate payments covering multiple charges before implementation.
- Define recurring renewals, pause, cancellation, month-end dates, time zones, proration, taxes, discounts, and price-change notices before automation. Storefront visibility is separate from eligibility, enrollment, and payment.
- Keep patient prices separate from pharmacy costs. Use fixed-precision amounts and currency; decide how patient-specific terms are recorded.
- Define clinical case creation triggers and the secure paperwork invitation flow before implementation. An invitation alone must not grant full patient-record access.
- The prototype's estimated pharmacy cost and margin are calculated views based on stated assumptions, not patient prices. Active-patient, sales, refill, and dose-step counts require defined query and status rules.
- Define product approval evidence, availability and waitlist notification settings, content review, medication routing, lab rules, and reminders before implementation. Reuse shared pharmacy, form, lab, notification, and audit structures rather than duplicating them.
