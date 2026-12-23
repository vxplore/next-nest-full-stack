# Platform Admin Program Flow — Implementation Plan

## Purpose

Describe how platform admins manage programs in the catalogue and how a clinic can enable a program as a product. The [admin prototype](../documentation/InspirelyMD%20Prototypes/InspirelyMD%20Admin%20Prototype.html) and [clinic prototype](../documentation/InspirelyMD%20Prototypes/InspirelyMD%20Clinic%20Prototype.html) are design references, not implemented features.

The admin prototype lists program category, course durations, active clinics, intake/check-in versions and status. Its program detail shows medications, a dose ladder, screening rules, labs, form templates, pricing and storefront content. Its New program action opens a sample program detail; it does not establish a complete working creation flow.

## Related tables in the schema plan

| Table                                                                                    | Purpose                                                                         |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `program_category`                                                                       | Shared program category, such as weight loss.                                   |
| `program`                                                                                | Program identity, name, category and platform or organization ownership.        |
| `program_version`                                                                        | Versioned program configuration and publication status.                         |
| `form`, `form_version`                                                                   | Platform or organization intake, check-in and consent forms and their versions. |
| `program_form_requirement`                                                               | Forms required by a program version and their purpose.                          |
| `screening_rule_version`                                                                 | Program screening rules and their approved version.                             |
| `medication_catalog`, `pharmacy_product`, `pharmacy_product_medication_mapping`          | Canonical medications, pharmacy offers and their mappings.                      |
| `lab_partner`, `lab_test_catalog`                                                        | Lab partners and available tests.                                               |
| `center_program`                                                                         | Enables a program version for one center.                                       |
| `center_program_plan`, `center_program_plan_version`                                     | Center-specific course plans, patient prices and billing terms.                 |
| `center_pricing_policy`, `pharmacy_product_price`                                        | Clinic pricing rule and pharmacy costs or clinic medication prices.             |
| `center_form_version`                                                                    | Makes a form version available to a center.                                     |
| `pharmacy_routing_policy_version`, `pharmacy_routing_candidate`, `pharmacy_service_area` | Pharmacy routing priorities and state coverage.                                 |

Table definitions are in [DATABASE_SCHEMA_PLAN.md](../DATABASE_SCHEMA_PLAN.md). These program, form and plan tables are currently schema proposals, not Prisma models or completed APIs.

## Platform admin flow

1. **Choose or create a category.** Select an active `program_category`. One category per program is the current proposed design; category management permissions still need agreement.
2. **Create the program.** Save a draft `program` with platform ownership and a `program_version`. Platform-owned programs have no account or organization UID; organization-owned programs belong to their organization and account.
3. **Configure clinical content.** Select medications, intended dose steps, required labs, screening rules and refill guidance. Clinical decisions, dosing and screening behavior require approved clinical review. The current plan does not yet define all of these relationships as structured program-version tables.
4. **Configure forms.** Select intake, check-in and consent requirements using `form`, `form_version` and `program_form_requirement`. Forms can be prepared before the program or linked while it is a draft. Define which published form version is selected at assignment or case creation; the current requirement links the form identity, not a specific version.
5. **Define catalogue courses and pricing.** The prototype shows one-, three- and six-month courses, a default markup and clinic overrides. The existing plan versions course duration and patient price at the **center plan** level. A platform-level course/default-price template and its relationship to center plans still need design.
6. **Review and publish.** Validate required content, authorized actors and clinical approval. Publish a specific `program_version`; subsequent changes create a new version. Publishing a platform program does not automatically publish it on every clinic storefront.
7. **Monitor adoption.** List draft and published versions and derive active clinic counts from valid `center_program` records. Define how updates are offered to clinics and when existing patients transition to a new version.

## Clinic product flow

1. A center selects an eligible published platform program or an organization-owned program available to that center.
2. Create `center_program` for the chosen program version. Validate the account, organization and center scope. A center cannot use another organization's private program or form.
3. Configure center plans and publish `center_program_plan_version` records with duration, patient price and billing terms. These are distinct from pharmacy acquisition cost.
4. Make required form versions available using `center_form_version`. Check that program form requirements, consents, medications, provider coverage and pharmacy routing are ready.
5. Configure the clinic's storefront listing and availability, then publish or keep the product invite-only according to approved rules. The prototype illustrates these options; their complete storage design is pending.
6. When a patient enrolls, preserve the exact accepted plan version, price and applicable form/program versions. Patient enrollment or subscription storage and renewal rules still need design.

## Relationships and rules

```text
program_category → program → program_version → center_program
                              │                       └→ center_program_plan → center_program_plan_version
                              └→ program_form_requirement → form → form_version
                                                               └→ center_form_version
```

- Foreign keys reference unique `uid` columns. Center-scoped records carry the matching `central_account_uid`, `organization_uid` and `center_uid`.
- Platform programs and forms are shared only according to approved publication and access rules. Organization-owned content is private to that organization unless a separate approved sharing mechanism is designed.
- A published program or plan version must preserve history. A new version or price must not silently change an existing patient's accepted terms.
- Program publication, clinic enablement and storefront visibility are separate decisions.
- Patient-facing program price and pharmacy cost are separate. Do not expose pharmacy acquisition cost to patients.

## Gaps and decisions before implementation

- Define structured tables or validated versioned configuration for program medications, dose ladders, course templates, lab requirements, refill reminders and storefront content.
- Define platform default pricing, per-clinic overrides, currency and how center plans are created from catalogue templates.
- Define form-version selection, consent requirements and clinical approval before publishing or enrolling a patient.
- Define clinic adoption and update behavior, tenant permissions, state availability and the checks that block storefront publication.
- Add a patient enrollment/subscription relationship to the exact accepted plan version; decide renewals, price changes and notices.
- Design draft, review, publish, retire and rollback behavior with audit history and safe version transitions.

## Suggested implementation order

1. Approve ownership, permissions, clinical review and publication rules.
2. Complete the missing schema decisions; create Prisma models and reviewed migrations with UID foreign keys and tenant constraints.
3. Implement category, program, version and form-requirement APIs with DTO validation, response wrappers and Swagger.
4. Implement medication, course, lab and screening configuration after the clinical and data designs are approved.
5. Implement center enablement, plan pricing, form assignment and storefront readiness checks.
6. Build the admin catalogue and clinic product screens; test version history, tenant boundaries, access control, price snapshots and draft/publish transitions.
