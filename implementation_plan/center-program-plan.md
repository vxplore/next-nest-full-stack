# Center program plan and billing structure

This document proposes a structure for a clinic's program plans, the terms a patient accepts, and the charges and payments that follow. Example rows and prices are fictional. Existing Prisma models do not by themselves implement the flows below.

## Tables

| Table                                 | Purpose                                                                        | Status                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `center_program_plan`                 | Identifies a clinic's plan for an enabled program.                             | Prisma model exists.                                                    |
| `center_program_plan_version`         | Stores versioned course duration, price, billing terms and offer availability. | Prisma model exists; refinements below are proposed.                    |
| `center_program_plan_charge_schedule` | Defines the amount and timing of one or more charges for a plan version.       | Proposed.                                                               |
| `patient_program_enrollment`          | Records the plan version and patient-specific terms accepted by a patient.     | Proposed.                                                               |
| `enrollment_charge`                   | Records each amount due under an enrollment.                                   | Proposed.                                                               |
| `payment_transaction`                 | Records payment attempts and results against charges.                          | Proposed; reconcile with existing payment design before implementation. |
| `payment_refund`                      | Records refunds associated with payments.                                      | Proposed; reconcile with existing payment design before implementation. |

```text
center_program -> center_program_plan -> center_program_plan_version
                                             |-> center_program_plan_charge_schedule
                                             |-> patient_program_enrollment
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

| id  | uid        | center_program_plan_uid | version_no | course_duration_value | course_duration_unit | billing_type   | status      | effective_from       | effective_to         |
| --- | ---------- | ----------------------- | ---------- | --------------------- | -------------------- | -------------- | ----------- | -------------------- | -------------------- |
| 1   | `cpv00001` | `cpl00001`              | 1          | 3                     | `MONTH`              | `INSTALLMENTS` | `PUBLISHED` | 2027-01-01T00:00:00Z | 2027-04-01T00:00:00Z |
| 2   | `cpv00002` | `cpl00001`              | 2          | 3                     | `MONTH`              | `INSTALLMENTS` | `PUBLISHED` | 2027-04-01T00:00:00Z | `NULL`               |

`INSTALLMENTS` is a proposed billing type; the current Prisma enum uses `ONE_TIME` and `RECURRING`. Version 1 is selectable before April 1; version 2 becomes selectable at that boundary. Publication status and effective dates must both be considered when selecting an offer.

### `center_program_plan_charge_schedule` — proposed

| id  | uid        | center_program_plan_version_uid | sequence_no | due_rule                  | amount | currency |
| --- | ---------- | ------------------------------- | ----------- | ------------------------- | ------ | -------- |
| 1   | `sch00001` | `cpv00001`                      | 1           | At enrollment             | 383.00 | USD      |
| 2   | `sch00002` | `cpv00001`                      | 2           | 1 month after enrollment  | 383.00 | USD      |
| 3   | `sch00003` | `cpv00001`                      | 3           | 2 months after enrollment | 383.00 | USD      |
| 4   | `sch00004` | `cpv00002`                      | 1           | At enrollment             | 400.00 | USD      |
| 5   | `sch00005` | `cpv00002`                      | 2           | 1 month after enrollment  | 400.00 | USD      |
| 6   | `sch00006` | `cpv00002`                      | 3           | 2 months after enrollment | 400.00 | USD      |

The `due_rule` values describe behavior, not a finalized database encoding. Define structured anchor, offset value and unit fields before implementation. These examples are fixed installments, not indefinite subscriptions.

### `patient_program_enrollment` — proposed

| id  | uid        | center_uid | patient_uid | center_program_plan_version_uid | accepted_at          | starts_at            | status   |
| --- | ---------- | ---------- | ----------- | ------------------------------- | -------------------- | -------------------- | -------- |
| 1   | `enr00001` | `ctr00001` | `pat00001`  | `cpv00001`                      | 2027-01-10T10:00:00Z | 2027-01-10T10:00:00Z | `ACTIVE` |

The enrollment keeps its accepted version even after version 2 becomes available. Patient-specific discounts or other agreed changes require an explicit accepted-terms snapshot or adjustment design.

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

## Rules and decisions

- Use unique eight-character UIDs and UID-based foreign keys; preserve numeric IDs. Enforce matching account, organization and center scope across parent and child rows and in backend authorization.
- Published offer and schedule terms should be immutable. Create a new version for changed terms; drafts may be edited. Preserve accepted versions and payment history, and review existing cascade deletes before implementation.
- Treat availability as a UTC half-open interval: `effective_from <= time < effective_to`; a null end is open-ended. Prevent overlapping published offer periods for the same plan transactionally and with database constraints where possible.
- Store patient-facing charge amounts separately from pharmacy costs. Use fixed-precision monetary values, currency, positive durations and validated schedule rules. A refund does not erase its original payment.
- Define enrollment acceptance, charge creation, payment idempotency, provider references, retries, refunds, and reconciliation before implementation. Payment processing must not rely on a plan price alone.
- Decide month-end billing dates, time zones, cancellations, pauses, proration, taxes, discounts, subscription renewals and patient notices before automating them.
- The current plan version already stores `amount_per_charge` and interval fields. Decide whether the proposed schedule replaces them or has a clearly defined relationship; do not maintain conflicting sources of truth.
- Storefront visibility is separate from publication, eligibility, enrollment and payment. Define each check explicitly.

## Suggested implementation order

1. Agree on one-time versus fixed-installment terms, availability rules and schedule representation.
2. Update and migrate the plan-version and schedule models, including tenant, history and effective-period constraints.
3. Add enrollment with a reference to the accepted version and patient-specific agreed terms.
4. Design charge, payment and refund records together with the selected payment provider and existing project payment models.
5. Implement authorized APIs and UI, then test version transitions, tenant boundaries, accepted terms and payment outcomes.
