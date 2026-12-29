# Center program plan and billing structure

This document proposes a structure for a clinic's program plans, the terms a patient accepts, and the charges and payments that follow. Example rows and prices are fictional. Existing Prisma models do not by themselves implement the flows below.

## Tables

| Table                                 | Purpose                                                               | Status                                                                  |
| ------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `center_program_plan`                 | Identifies a clinic's plan for an enabled program.                    | Prisma model exists.                                                    |
| `center_program_plan_version`         | Stores versioned course terms and offer availability.                 | Prisma model exists; refinements below are proposed.                    |
| `center_program_plan_billing_option`  | Defines a payment choice under a plan version.                        | Proposed.                                                               |
| `center_program_plan_charge_schedule` | Defines the amount and timing of charges for a billing option.        | Proposed.                                                               |
| `patient_program_enrollment`          | Records the plan version, selected billing option and accepted terms. | Proposed.                                                               |
| `enrollment_charge`                   | Records each amount due under an enrollment.                          | Proposed.                                                               |
| `payment_transaction`                 | Records payment attempts and results against charges.                 | Proposed; reconcile with existing payment design before implementation. |
| `payment_refund`                      | Records refunds associated with payments.                             | Proposed; reconcile with existing payment design before implementation. |

```text
center_program -> center_program_plan -> center_program_plan_version
                                             |-> center_program_plan_billing_option
                                             |      -> center_program_plan_charge_schedule
                                             |-> patient_program_enrollment (selected option)
                                                    -> enrollment_charge
                                                         -> payment_transaction
                                                              -> payment_refund
```

## Connected example data

Assume account `acc00001`, organization `org00001`, center `ctr00001`, and enabled Weight Management program `cpr00001`. IDs and UIDs are illustrative; tenant UID columns and audit columns are omitted from some tables for readability. Amounts are USD.

### `center_program_plan`

| id  | uid        | center_uid | center_program_uid | name                      | status   |
| --- | ---------- | ---------- | ------------------ | ------------------------- | -------- |
| 1   | `cpl00001` | `ctr00001` | `cpr00001`         | 3-month weight management | `ACTIVE` |

### `center_program_plan_version`

| id  | uid        | center_program_plan_uid | version_no | course_duration_value | course_duration_unit | status      | effective_from       | effective_to         |
| --- | ---------- | ----------------------- | ---------- | --------------------- | -------------------- | ----------- | -------------------- | -------------------- |
| 1   | `cpv00001` | `cpl00001`              | 1          | 3                     | `MONTH`              | `PUBLISHED` | 2027-01-01T00:00:00Z | 2027-04-01T00:00:00Z |
| 2   | `cpv00002` | `cpl00001`              | 2          | 3                     | `MONTH`              | `PUBLISHED` | 2027-04-01T00:00:00Z | `NULL`               |

Version 1 is selectable before April 1; version 2 becomes selectable at that boundary. Publication status and effective dates must both be considered when selecting an offer. The current Prisma model stores one `billing_type`, amount and interval directly on the version; the multiple-option structure below is proposed and requires a migration.

### `center_program_plan_billing_option` — proposed

One version can offer several billing choices. A patient selects one option when accepting the plan.

| id  | uid        | center_program_plan_version_uid | name                       | billing_type   | currency | status   |
| --- | ---------- | ------------------------------- | -------------------------- | -------------- | -------- | -------- |
| 1   | `opt00001` | `cpv00001`                      | Pay in full                | `ONE_TIME`     | USD      | `ACTIVE` |
| 2   | `opt00002` | `cpv00001`                      | Three monthly installments | `INSTALLMENTS` | USD      | `ACTIVE` |
| 3   | `opt00003` | `cpv00002`                      | Three monthly installments | `INSTALLMENTS` | USD      | `ACTIVE` |

| Proposed billing type | Meaning                                                               | Example                                                          |
| --------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `ONE_TIME`            | One charge for the course.                                            | USD 1,099 once.                                                  |
| `INSTALLMENTS`        | A fixed number of charges for the course.                             | USD 383 per month for three months.                              |
| `SUBSCRIPTION`        | Recurring charges subject to explicit renewal and cancellation terms. | USD 150 monthly until cancellation, subject to the agreed rules. |

These are proposed business types. The current Prisma enum supports `ONE_TIME` and `RECURRING`; it does not yet implement multiple choices, installments or subscription renewal rules. Subscription examples require decisions on course duration, renewal, cancellation and patient consent before use.

For example, a separate ongoing-care plan could offer the following proposed subscription option:

| Plan version | Option UID | Billing type   | Charge              | Renewal                              | Cancellation                                   |
| ------------ | ---------- | -------------- | ------------------- | ------------------------------------ | ---------------------------------------------- |
| `cpv00007`   | `opt00007` | `SUBSCRIPTION` | USD 150 every month | Automatic, subject to accepted terms | As defined by the accepted cancellation policy |

This option belongs to `cpv00007`, not to the fixed three-month plan above. Its recurrence, renewal and cancellation fields and patient consent evidence remain to be designed; no subscription is implied by a fixed installment schedule.

### `center_program_plan_charge_schedule` — proposed

| id  | uid        | billing_option_uid | sequence_no | due_rule                  | amount   | currency |
| --- | ---------- | ------------------ | ----------- | ------------------------- | -------- | -------- |
| 1   | `sch00001` | `opt00002`         | 1           | At enrollment             | 383.00   | USD      |
| 2   | `sch00002` | `opt00002`         | 2           | 1 month after enrollment  | 383.00   | USD      |
| 3   | `sch00003` | `opt00002`         | 3           | 2 months after enrollment | 383.00   | USD      |
| 4   | `sch00004` | `opt00003`         | 1           | At enrollment             | 400.00   | USD      |
| 5   | `sch00005` | `opt00003`         | 2           | 1 month after enrollment  | 400.00   | USD      |
| 6   | `sch00006` | `opt00003`         | 3           | 2 months after enrollment | 400.00   | USD      |
| 7   | `sch00008` | `opt00001`         | 1           | At enrollment             | 1,099.00 | USD      |

The `due_rule` values describe behavior, not a finalized database encoding. Define structured anchor, offset value and unit fields before implementation. These rows cover one-time and fixed-installment choices; subscriptions need a separate recurring schedule rule and explicit termination terms.

### `patient_program_enrollment` — proposed

| id  | uid        | center_uid | patient_uid | center_program_plan_version_uid | billing_option_uid | accepted_at          | starts_at            | status   |
| --- | ---------- | ---------- | ----------- | ------------------------------- | ------------------ | -------------------- | -------------------- | -------- |
| 1   | `enr00001` | `ctr00001` | `pat00001`  | `cpv00001`                      | `opt00002`         | 2027-01-10T10:00:00Z | 2027-01-10T10:00:00Z | `ACTIVE` |

The enrollment keeps its accepted version and selected option even after version 2 becomes available. The option must belong to that version and the same center. Patient-specific discounts or other agreed changes require an explicit accepted-terms snapshot or adjustment design.

### `enrollment_charge` — proposed

| id  | uid        | enrollment_uid | charge_schedule_uid | sequence_no | due_at               | amount_due | currency | status    |
| --- | ---------- | -------------- | ------------------- | ----------- | -------------------- | ---------- | -------- | --------- |
| 1   | `chg00001` | `enr00001`     | `sch00001`          | 1           | 2027-01-10T10:00:00Z | 383.00     | USD      | `PAID`    |
| 2   | `chg00002` | `enr00001`     | `sch00002`          | 2           | 2027-02-10T10:00:00Z | 383.00     | USD      | `PENDING` |
| 3   | `chg00003` | `enr00001`     | `sch00003`          | 3           | 2027-03-10T10:00:00Z | 383.00     | USD      | `PENDING` |

### `payment_transaction` — proposed

| id  | uid        | enrollment_charge_uid | attempt_no | amount | currency | status      |
| --- | ---------- | --------------------- | ---------- | ------ | -------- | ----------- |
| 1   | `pay00001` | `chg00001`            | 1          | 383.00 | USD      | `SUCCEEDED` |

### `payment_refund` — proposed

| id  | uid        | payment_transaction_uid | amount | currency | status      | reason                  |
| --- | ---------- | ----------------------- | ------ | -------- | ----------- | ----------------------- |
| 1   | `ref00001` | `pay00001`              | 50.00  | USD      | `SUCCEEDED` | Approved partial refund |

## Additional project flow examples

These scenarios use the same fictional account and organization as the examples above. Tables and fields described as proposed are design examples, not implemented behavior. All center-scoped records must carry matching account, organization and center UIDs. Statuses and lifecycle transitions below require agreement.

### One-time payment for a one-month course

Downtown clinic offers a separate one-month plan. The charge is for the whole course, not a monthly subscription.

| Table                                 | Example row                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------ |
| `center_program_plan`                 | `cpl00005` → center `ctr00001`, program `cpr00001`, name `1-month weight management` |
| `center_program_plan_version`         | `cpv00005` → plan `cpl00005`, version 1, duration 1 month, `PUBLISHED`               |
| `center_program_plan_billing_option`  | `opt00005` → version `cpv00005`, `ONE_TIME`                                          |
| `center_program_plan_charge_schedule` | `sch00007` → option `opt00005`, sequence 1, due at enrollment, USD 399.00            |
| `patient_program_enrollment`          | `enr00002` → patient `pat00002`, accepted version `cpv00005`, option `opt00005`      |
| `enrollment_charge`                   | `chg00004` → enrollment `enr00002`, schedule `sch00007`, USD 399.00 due              |

The billing option and schedule are proposed; the existing version model must be migrated to avoid duplicate billing sources of truth.

### Two clinics offer the same program at different prices

Northside (`ctr00002`) enables the same published program version through its own center program. It owns its own plan and prices; it does not reuse Downtown's enrollment or patient records.

| Center               | Center program | Plan       | Plan version | Example price               |
| -------------------- | -------------- | ---------- | ------------ | --------------------------- |
| Downtown `ctr00001`  | `cpr00001`     | `cpl00001` | `cpv00001`   | Three charges of USD 383.00 |
| Northside `ctr00002` | `cpr00002`     | `cpl00006` | `cpv00006`   | Three charges of USD 400.00 |

Both center programs may reference the same eligible published program version. Each plan version and its schedules must match its own center and tenant scope.

### Patient opens a paperwork link and signs up

For `enr00001`, assume the clinic has created a treatment case and an intake requirement. The relationship from a treatment case to an enrollment is proposed and must be finalized.

| Step | Table                                                               | Example                                                                                                |
| ---- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1    | `program_form_assignment_rule`                                      | `rul00001` requires published intake form version `frmv0001` for the applicable program at enrollment. |
| 2    | `treatment_case`                                                    | `cas00001` belongs to `pat00001` and is associated with `enr00001` under the proposed relationship.    |
| 3    | `case_form_request`                                                 | `req00001` assigns `frmv0001` to `cas00001` using `rul00001`.                                          |
| 4    | `intake_invitation`                                                 | `inv00001` is scoped to `pat00001` and `ctr00001`, with a token hash and expiry.                       |
| 5    | `invitation_form_request`                                           | `ifr00001` links `inv00001` to `req00001`.                                                             |
| 6    | `patient_account`, `patient_auth_identity`, `patient_otp_challenge` | The patient creates or signs into account `pac00001` and verifies an email or phone identity.          |
| 7    | `patient_session`, `patient_account_link`                           | A session is created; a center-record link is granted only after the required identity checks.         |
| 8    | `form_submission`                                                   | `sub00001` stores answers for `req00001` and the exact form version `frmv0001`.                        |

The invitation grants only the intended paperwork access after the required checks; possession of a link or verification code alone does not grant full record access. Store only the invitation token hash, support expiry and revocation, and define secure delivery and resend behavior. The existing Prisma `form_submission` has no `form_request_uid`; adding it is proposed. Sending email or SMS links is not implemented by these example rows.

### Existing patient returns and a link is resent

Patient `pat00001` already has account `pac00001` and an active, verified link to the same center record. The patient signs in using an existing identity, and access is checked for `ctr00001` and the requested paperwork. If the original invitation expires, a staff member may issue a replacement invitation for the still-open request. Record the replacement and revoke the old usable token according to policy; do not create a second patient or enrollment merely because a link was resent. Delivery and identity checks remain separate from the invitation's state.

### New plan version does not change an existing enrollment

The example enrollment `enr00001` accepted `cpv00001` in January. When `cpv00002` becomes available on April 1, a new eligible patient may accept the new terms; `enr00001` remains linked to its original version and charge schedule. A patient-specific move to another version requires an explicit transition and acceptance policy. A clinical `program_version` change is separate from a center plan price change.

### Failed payment and retry

For the second charge `chg00002` of USD 383.00, a first attempt may fail and a later attempt may succeed. The charge remains the same obligation; attempts are separate records.

| Payment UID | Charge UID | Attempt | Amount     | Example status |
| ----------- | ---------- | ------- | ---------- | -------------- |
| `pay00002`  | `chg00002` | 1       | USD 383.00 | `FAILED`       |
| `pay00003`  | `chg00002` | 2       | USD 383.00 | `SUCCEEDED`    |

The failed attempt must not mark the charge paid. Reconcile the successful result with the payment provider using idempotent processing; provider integration, retry rules and exact statuses remain to be designed. Refunds refer to an actual successful payment and do not delete it.

## Rules and decisions

- Use unique eight-character UIDs and UID-based foreign keys; preserve numeric IDs. Enforce matching account, organization and center scope across parent and child rows and in backend authorization.
- Published offer, billing option and schedule terms should be immutable. Create a new version for changed terms; drafts may be edited. Preserve accepted versions and payment history, and review existing cascade deletes before implementation.
- Treat availability as a UTC half-open interval: `effective_from <= time < effective_to`; a null end is open-ended. Prevent overlapping published offer periods for the same plan transactionally and with database constraints where possible.
- Store patient-facing charge amounts separately from pharmacy costs. Use fixed-precision monetary values, currency, positive durations and validated schedule rules. A refund does not erase its original payment.
- Define enrollment acceptance, charge creation, payment idempotency, provider references, retries, refunds, and reconciliation before implementation. Payment processing must not rely on a plan price alone.
- Decide month-end billing dates, time zones, cancellations, pauses, proration, taxes, discounts, subscription renewals and patient notices before automating them.
- The current plan version stores `billing_type`, `amount_per_charge` and interval fields. Migrate these into the appropriate option and schedule or recurring rule; do not maintain conflicting sources of truth. Each enrollment's chosen option must belong to its selected plan version and tenant.
- Storefront visibility is separate from publication, eligibility, enrollment and payment. Define each check explicitly.

## Suggested implementation order

1. Agree on one-time, fixed-installment and subscription terms, availability rules and schedule representation.
2. Update and migrate the plan-version, billing-option and schedule models, including tenant, history and effective-period constraints.
3. Add enrollment with references to the accepted version, selected option and patient-specific agreed terms.
4. Design charge, payment and refund records together with the selected payment provider and existing project payment models.
5. Implement authorized APIs and UI, then test version transitions, tenant boundaries, accepted terms and payment outcomes.
