# InspirelyMD Project Flow Summary

## Purpose and source boundaries

This document summarizes the intended project flow across the platform-admin, clinic, provider and patient portals. It combines the current schema plan, implementation plans, project handoff and prototype screens.

- **Current project:** The NestJS and Next.js code in this repository. Source-level observations below are not proof that an API, integration or database is deployed or working end to end.
- **Existing EMR handoff:** [EMR_SYSTEM_HANDOFF.md](../documentation/EMR_SYSTEM_HANDOFF.md) describes an earlier application and reported workflows. Its capabilities and integrations must be verified before migration or reuse.
- **Prototypes:** The supplied HTML screens show proposed flows and sample data. Their button behavior, costs, clinical rules and statuses are not approved business rules or evidence of persistence.
- **Schema plan:** [DATABASE_SCHEMA_PLAN.md](../DATABASE_SCHEMA_PLAN.md) includes both existing and proposed tables. A table in that document is not necessarily in Prisma or the live database.

## Portals and responsibilities

| Portal or participant   | Main responsibility                                                                                                                            |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Platform admin          | Manage clinics, providers, shared catalogues, pharmacies, forms, screening, billing, support and audit.                                        |
| Clinic / organization   | Manage staff, patients, provider connections, products, forms, cases, orders and clinic billing.                                               |
| Provider                | Maintain credentials and clinic connections; review assigned cases, request further information, visits or labs, and make clinical decisions.  |
| Patient                 | Complete intake and consents, communicate, view authorized care and order information, and use the patient portal or storefront where enabled. |
| Pharmacy / lab partners | Receive authorized orders, return acknowledgements, status, shipment, requisition or result information through their approved integration.    |
| Finance / support       | Handle reconciliation, billing exceptions, refunds, rerouting and operational support with appropriate permissions.                            |

Portals are intended to support separate domains. Host selection, session cookies and backend authorization must be designed together. A URL, selected domain or authenticated session alone must not grant access to a clinic's data.

## Main flow at a glance

```mermaid
flowchart TD
    A[Platform setup and clinic onboarding] --> B[Providers, programs and pharmacy setup]
    B --> C[Clinic adds patient or patient starts storefront flow]
    C --> D[Patient verification, forms and consents]
    D --> E[Case and clinical screening]
    E --> F[Provider review]
    F -->|Needs information, visit or labs| D2[Additional workflow] --> F
    F -->|Declined| X[Record decision and notify]
    F -->|Approved| G[Quote and agreed payment process]
    G --> H[Pharmacy order draft and submission]
    H --> I[Pharmacy acknowledgement, shipment and tracking]
    I --> J[Follow-up and refill]
    G --> K[Invoicing, refunds and reconciliation]
```

The precise order of pricing, authorization, charge, pharmacy submission and capture is an open business and gateway decision. A draft, a successful payment and a pharmacy acceptance are separate events.

## 1. Platform and clinic onboarding

1. The platform admin manages reference data, provider and pharmacy relationships, shared programs, forms and screening configuration.
2. A clinic can begin onboarding itself, or a platform admin can onboard it. The proposed tenant hierarchy is `central_account → organization → center`.
3. The admin prototype has six steps: **Basics, Model, Providers, Pricing & pharmacies, Billing, Review & go live**.
4. The clinic model determines the service, payer, provider-review mode and screening configuration. Provider assignment, clinical approval and payment setup remain separate decisions.
5. The main contact is invited as a clinic user. Clinic branding and files require an authorized upload and storage flow.
6. Go-live must recheck approved readiness rules on the backend. Which missing items block activation remains to be agreed.

Key planned tables include `onboarding_application`, `onboarding_event`, `onboarding_provisioning_attempt`, `central_account`, `organization`, `center`, `center_branding`, organization-user access tables and `center_service_model`. See [clinic-onboarding-flow.md](clinic-onboarding-flow.md).

## 2. Provider onboarding and clinic access

1. A platform admin can add or invite a provider without immediately connecting that provider to a center.
2. A clinic can invite its own provider or attach the InspirelyMD network. The provider may connect to multiple centers.
3. The provider accepts the invitation, completes their profile and supplies required licenses and supporting documents. Authorized staff review credentials.
4. `provider_engagement` represents a center connection; network membership and pharmacy registration are separate relationships. An invitation or engagement alone does not establish a verified credential or permission to review cases.
5. Before assigning a case or prescribing, verify the required engagement, permissions, applicable state license, credential status and pharmacy registration where relevant.

The schema plan includes `provider`, `provider_invitation`, `provider_engagement`, provider network and membership tables, license, degree, specialty and document tables, credential verification and `pharmacy_provider_registration`. Required registration fields, provider verification and a provider serving one center through both clinic and network sources need agreement.

## 3. Programs, products and forms

1. Platform admins manage shared program categories, programs and versions. Organization-owned programs and forms are a proposed option with organization scope.
2. A program can have clinical configuration, medication choices, screening, labs and intake, check-in and consent requirements. Clinical content and screening rules require approved review.
3. A clinic enables an eligible published version as a `center_program`, configures its plans and patient-facing prices, makes required forms available and decides storefront visibility.
4. Pharmacy acquisition cost, clinic medication price and patient-facing program price are distinct. Store accepted program, form and price versions for each patient journey.
5. Define platform course templates, default prices, clinic overrides, version adoption, enrollment and subscription behavior before implementation.

Key tables include `program_category`, `program`, `program_version`, `center_program`, `center_program_plan`, `center_program_plan_version`, `form`, `form_version`, `center_form_version` and `program_form_requirement`. See [admin-program-flow.md](admin-program-flow.md).

## 4. Patient registration and portal access

1. The clinic creates a center-scoped patient record and address and can invite the patient to complete required paperwork. Alternatively, a patient can begin through a clinic's storefront where supported.
2. The proposed portal design uses a platform-level `patient_account`, verified `patient_auth_identity`, OTP challenges and sessions. Each clinic retains a separate `patient` record.
3. A verified `patient_account_link` grants access to one center patient record. An invitation or a matching phone number alone does not grant access; uncertain matches require approved identity checks or clinic review.
4. A patient linked to multiple centers sees only authorized centers. Forms, clinical data and orders remain scoped to the relevant center.
5. The patient completes assigned intake, consents and follow-up forms. A paperwork invitation is separate from a general portal-account link.

The clinic patient creation service currently writes `patient` and `patient_address`; the `sendInvite` input does not currently send an invitation. Patient portal account and linking tables remain proposed. See [patient-flow.md](patient-flow.md).

## 5. Case, screening and provider decision

1. The clinic or storefront starts a treatment case for a patient and program. Required forms and consent evidence are associated with the case.
2. Screening processes the approved rules and records its inputs and outcome. An automated result is not a provider's clinical approval; flagged, undecided or otherwise restricted results need the agreed review path.
3. A qualified and authorized provider is assigned. The provider reviews the patient's available information and proposed medicines, quantities, directions, refills and monitoring.
4. The provider can approve, change or decline, or request more information, a visit or labs. Preserve the provider, evidence, decision and version history.
5. If a proposed treatment or price changes, communicate the change and obtain the required payer decision before proceeding under the agreed policy.

Key planned tables include `treatment_case`, `case_form_request`, `form_submission`, `consent_evidence`, `screening_rule_version`, `screening_result`, `screening_review`, `case_provider_assignment`, `case_proposed_medication`, `clinical_decision`, `visit_request` and `appointment`.

## 6. Lab orders and results

1. Maintain lab partners and their test catalogue. Preserve external test codes as text, including leading zeroes.
2. Authorized clinic or provider users prepare lab orders when clinically required. Provider registration and lab-specific requirements must be verified.
3. Send through the approved lab integration, record acknowledgements and retrieve requisitions and results. Match each returned document/result to the right order and patient.
4. Providers review results; define when results are released to patients and what requires follow-up.

The handoff describes an HL7/FTPS workflow in the earlier EMR; endpoints, delivery behavior, scheduling and partner readiness are not confirmed for this project. Planned tables include `lab_partner`, `center_lab_partner`, `lab_test_catalog`, `lab_order`, `lab_order_item`, `lab_document`, `lab_result` and `lab_result_review`.

## 7. Pricing, billing and payment

1. The clinic model determines whether the clinic or patient is the intended payer. Pricing, platform fees, shipping, tax and any revenue share follow the approved contract and effective versions.
2. Save permitted payment-method tokens through the selected gateway; do not store raw card numbers or CVV. Record permission for future use when required.
3. Present the approved quote and obtain the necessary payer decision. Use idempotent requests and separate payment authorization, sale, capture, void and refund states.
4. The prototype proposes authorization after provider approval and capture after pharmacy acceptance. The earlier EMR handoff describes an NMI sale path. Confirm the gateway and exact transaction semantics before implementation.
5. Create invoices and allocations as appropriate; reconcile gateway results, refunds and uncertain outcomes before retrying. For clinic revenue share, calculate from eligible confirmed transactions under the approved policy and track payouts and adjustments separately.

Relevant planned tables include `billing_party`, `center_billing_policy_version`, `payment_method`, `payment_method_authorization`, `billing_quote`, `payment_request`, `payment_operation`, `invoice`, `refund_application`, `reconciliation_*`, `center_revenue_share_entry` and `center_payout`. See [clinic-onboarding-flow.md](clinic-onboarding-flow.md).

## 8. Pharmacy, fulfillment and tracking

1. The platform registers a pharmacy, its locations and state service areas. A pharmacy integration partner can represent multiple distinct dispensing locations.
2. Maintain pharmacy offers, medication mappings, prices and provider registrations. A clinic enables eligible products and configures default and fallback routing.
3. After the agreed clinical and payment conditions are satisfied, create pharmacy order drafts and submit to the selected pharmacy. Preserve prescription details, quantities, billable units, shipping and external identifiers.
4. Track submission attempts, acknowledgement, status events and shipments separately. Share only authorized tracking information with the patient.
5. For rejection, out-of-stock, cancellation or rerouting, verify the external pharmacy state first. Confirm clinical equivalence and any payer approval; do not duplicate fulfillment or silently change a patient's agreed price.

The current project has pharmacy registration, locations, coverage and geography APIs. The broader catalogue, routing, submission, tracking and financial workflows are planned. See [pharmacy-registration-api.md](pharmacy-registration-api.md).

## 9. Follow-up, visits and refills

- Patients and staff communicate through the appropriate authorized portal. The prototypes show messages, visits, check-ins, orders and progress views; their full data and delivery design still needs work.
- Refill requests may require updated forms, screening, provider review, lab work and payment under the approved program rules. A prior prescription or payment is not by itself approval for a new refill.
- Appointments, prescriptions, documents, refill requests and provider decisions must retain their source, status and history.

## 10. Cross-cutting requirements

- **Tenant and permissions:** Validate account, organization and center relationships and portal-specific permissions for every protected action. Platform-shared records are not permission to access another clinic's private data.
- **UID and audit:** Use the schema plan's UID foreign-key convention; record the actual actor and type. Preserve audit history, clinical evidence and financial decisions.
- **Versioning:** Preserve published program, form, price, screening and billing-policy versions and the exact versions used by cases and charges.
- **Files:** Use private document metadata and authorized access for branding and clinical documents. Confirm storage provider, access rules, retention, upload validation and lifecycle before implementation.
- **Integrations:** Keep partner credentials server-side; use verified events, idempotent processing, retries and reconciliation. A partner name or prototype status does not prove an active integration.
- **Migration:** Verify source identifiers and relationships; preserve history and reconcile external orders, payments and refunds. Use minimum-necessary sanitized data in development.

## Current project progress

The source currently contains:

- Platform-admin authentication; admin list APIs and pages for accounts, organizations, centers and organization users.
- Clinic authentication, self-onboarding, an admin onboarding-approval endpoint, and clinic patient create/list APIs.
- Pharmacy registration, location and state-service-area APIs, plus country/state reference models.
- Prisma models for the base admin, clinic onboarding, organization/center, pharmacy, branding and patient records.

The admin six-step onboarding wizard and the provider, program, form, patient portal, clinical, lab, payment and fulfillment flows described above are largely **planned**. Some UI pages may be placeholders. The schema plan's patient `name`/`gender` and timezone reference design also differ from the current Prisma model; reconcile them through a reviewed migration before treating the plan as implemented. No live database, external gateway or end-to-end workflow was verified for this summary.

## Priority decisions and implementation sequence

1. Confirm tenant access, ownership, provider registration and clinic onboarding/go-live rules.
2. Reconcile the schema plan with Prisma and the actual database; design reviewed migrations and seed/reference data.
3. Implement the admin onboarding wizard, provider engagement and credential verification.
4. Finalize program, pricing, form and clinic product models; implement clinic patient invitations and patient-account linking.
5. Agree on clinical screening, provider review, labs, prescription and refill rules with clinical owners.
6. Confirm pharmacy partner contracts and the payer, gateway, authorization/capture, refunds and payout flows before financial integration.
7. Add notifications, auditing, files, reconciliation and end-to-end tests throughout the above stages.

## Source documents

- [Schema plan](../DATABASE_SCHEMA_PLAN.md)
- [Clinic onboarding plan](clinic-onboarding-flow.md)
- [Admin program plan](admin-program-flow.md)
- [Patient portal plan](patient-flow.md)
- [Platform admin authentication](platform-admin-auth.md)
- [Pharmacy registration API](pharmacy-registration-api.md)
- [Existing EMR handoff](../documentation/EMR_SYSTEM_HANDOFF.md) and [project story](../documentation/Details.docx)
- [Prototype index](../documentation/InspirelyMD%20Prototypes/index.html), including admin, clinic, provider, paperwork and B2C flow prototypes.
