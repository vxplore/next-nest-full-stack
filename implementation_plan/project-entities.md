# InspirelyMD Project Entities

This document groups the main parties and functional entities in the project flow. It is a business overview; for table fields and relationships, see the [database schema plan](../DATABASE_SCHEMA_PLAN.md).

The schema plan and prototypes contain proposed features as well as existing work. A name in this list does not mean that its table, API, portal or integration is implemented or deployed.

## Parties and organizations

| Party                     | Responsibility                                                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Platform admin            | Manages the platform, clinics, shared catalogues and partners.                                                                                    |
| Central account           | Top level of the clinic tenant hierarchy.                                                                                                         |
| Organization              | Groups centers and organization users within an account.                                                                                          |
| Center / clinic           | Provides care, manages patients and offers programs.                                                                                              |
| Organization user         | Clinic owner, administrator or staff member with granted access.                                                                                  |
| Provider                  | Reviews cases and makes clinical decisions. May work with a clinic or a provider network.                                                         |
| Patient                   | Receives care and may access authorized clinic records through the patient portal.                                                                |
| Pharmacy                  | Supplies medications through one or more dispensing locations.                                                                                    |
| Lab partner               | Performs tests and provides results.                                                                                                              |
| Finance and support users | Handle billing, reconciliation and operational issues according to permissions. These are responsibilities, not necessarily separate user tables. |

Tenant hierarchy: central account, organization, then center. Provider engagement links a provider to a center; network membership is a separate relationship. A patient account can be linked to authorized patient records at multiple centers.

## Clinical and product sections

- **Medication and formulary:** Medication catalogue, ingredients, pharmacy products, medication mappings, clinic-selected products and dose details. Whether clinics can create shared catalogue items is still a decision.
- **Program and product:** Categories, programs and versions; a clinic enables a program and configures its plans and prices. The clinic prototype calls its offering a product.
- **Forms and consents:** Forms and versions, intake and check-in requests, submissions and consent evidence. Form ownership and required versions must follow the approved program rules.
- **Screening:** Rule versions, screening inputs, results and reviews. A screening result is separate from a provider's clinical decision.
- **Treatment case:** A patient's care request, forms, provider assignment and proposed medications.
- **Provider decision:** Approval, rejection, requested changes and the evidence considered.
- **Visits and appointments:** Consultation requests, appointments and their events.
- **Lab orders:** Test catalogue, lab orders and items, documents, results and provider reviews.
- **Prescriptions and refills:** Prescriptions, items, related documents and refill requests or reviews.

## Pharmacy and delivery

- **Coverage and routing:** Pharmacy locations, served states, provider registration, clinic pharmacy settings and routing priorities.
- **Pharmacy orders:** Orders, items, submission attempts, partner events, cancellations and reroutes.
- **Shipments:** Shipment items, tracking and delivery events.

A pharmacy's service area describes where a particular location can fulfill orders. Pharmacy cost, clinic medication price and patient-facing program price are separate values.

## Financial sections

- **Pricing and billing:** Clinic pricing policies, fees, quotes, charges, invoices and credit notes.
- **Payments:** Payment methods and permissions, payment requests and operations, refunds and reconciliation.
- **Revenue share and payouts:** Policy versions, clinic or provider earnings, payout destinations and allocations.
- **Wallet and ledger:** Accounts, funding, holds, journals and entries. Posting and concurrency rules still require discussion.

The order of payment authorization, capture and pharmacy submission remains a business and gateway decision.

## Shared platform sections

- **Access and security:** User identities, sessions, roles, permissions, invitations and OTP challenges.
- **Reference data:** Countries, states, time zones, provider degrees and specialties.
- **Documents and files:** Branding, credentials, clinical documents and their storage metadata.
- **Integrations:** Partner accounts, external mappings, events and synchronization.
- **Notifications and audit:** Notifications, delivery attempts, activity and actor history.

## Main flow

1. Platform setup and clinic onboarding.
2. Configure provider access, pharmacies, programs and forms.
3. Register or link a patient; complete intake and consents.
4. Create a case, run applicable screening and obtain provider review.
5. When approved, follow the agreed prescription, payment and pharmacy-order process.
6. Track delivery, follow-up and refills.

See the [project flow](project-flow.md), [clinic onboarding plan](clinic-onboarding-flow.md), [admin program plan](admin-program-flow.md) and [patient flow plan](patient-flow.md) for details and unresolved decisions.
