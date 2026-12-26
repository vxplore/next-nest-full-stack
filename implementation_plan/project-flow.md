# InspirelyMD Project Flow

This document describes the intended business flow. Prototype screens are references; many steps still need implementation and business approval.

## 1. Clinic onboarding

- A platform admin onboards a clinic, or the clinic owner signs up.
- Set up clinic details, staff, service model and billing preferences.
- A super admin can create a provider. A clinic can search by NPI and invite a provider; a new provider starts the process of joining the InspirelyMD network.
- The clinic connects its own providers or an eligible platform provider network.
- A provider group can contain multiple providers, but each case is assigned to an eligible individual provider. Group and network rules remain to be confirmed.
- The clinic selects eligible pharmacies. Record applicable agreements, contract dates, services and rates for providers and pharmacies.
- Review the required details before activating the clinic.

## 2. Medicines and programs

- Platform admin maintains shared medicines, pharmacy offers, programs (`program`, `program_category`), and forms.
- `program_version` is the immutable release unit (`DRAFT` → `PUBLISHED` → `RETIRED`/`ARCHIVED`) for a program's clinical configuration, medications, and required forms:
  - Editing a `DRAFT` version does not affect live clinics; publishing freezes that version so existing clinics and historical cases remain tied to the exact rules active at the time.
  - Later clinical or structural changes create a new `program_version` (e.g., `v2`), allowing clinics to review and opt in without disrupting active patients. For MVP, `v1` can be auto-created and published behind the scenes while keeping the schema ready for multi-versioning.
- `program_category` is assigned on `program` (not `program_version`), so changing a program's category does not create a new `program_version` and does not break existing `center_program` or plan records; clinic/storefront listings reflect the updated category immediately (snapshot category at publish or case creation if historical reporting requires the original category).
- A medicine can be offered by multiple pharmacies. Record each offer's product details, availability and cost.
- The clinic enables a published `program_version` as a clinic product (`center_program`), selects pharmacy offers for its formulary, chooses default and backup pharmacies, and independently manages its own plans (`center_program_plan`) and versioned patient prices/billing terms (`center_program_plan_version`).
- Pharmacy cost and the price shown to the patient are separate.
- Admin or authorized clinic staff may configure dose guidance. The provider decides the patient's actual prescription and dose.

## 3. Forms and patient intake

- A program may have forms for one or multiple medicines, along with required consents.
- Questions can change based on selected medicines, prior answers, gender or other clinically approved conditions. Ask for relevant clinical information directly; do not assume it from gender alone.
- The patient completes assigned forms through a secure invitation link or the patient portal and submits them to the clinic. Keep the submitted version and any later changes.

## 4. Review and communication

- Clinic staff review the patient's information and may propose medicines for the case.
- The clinic can return the form to the patient for missing information, then receive it again.
- The clinic sends the case to an eligible provider. The provider can ask the clinic or patient for clarification, a visit or lab results.
- The provider can view the relevant submitted patient forms, answers, consents and proposed medicines in the provider portal, subject to access permissions.
- These steps can repeat. Keep a history of who sent, received, changed or approved each request and when.
- The provider reviews the case and decides whether to approve, change or decline treatment. A clinic proposal is not a prescription.

## 5. Medicine changes

- The clinic can propose adding, removing or replacing a medicine and send the updated plan to the patient for review.
- Check whether the change requires new questions, consent, provider review or a revised price.
- Keep previous versions and decisions. A provider must review clinical changes before an existing prescription is changed.

## 6. Payment

- The payer may be the clinic or patient, depending on the agreed service model.
- Payment timing can be at intake, after provider review or after pharmacy acceptance, according to the approved contract and payment provider's capabilities.
- Show the applicable price and obtain any required acceptance. A form submission, provider approval, payment and pharmacy acceptance are separate events.
- Define refund and cancellation rules for each payment stage. Do not store raw card details.
- Provider fees may vary by visit type and duration. An agreed grace period and extra-time fee can apply; the rules for patient charges and provider payouts may differ.
- Provider or group payment requires an invoice according to the agreement. Link the invoice to the relevant fees and payout; the issuer and approval process remain to be decided.

## 7. Pharmacy order and delivery

- The clinic manages orders and selects an eligible dispensing pharmacy based on the medicine, patient address, coverage and agreement.
- The pharmacy receives the approved prescription and normally ships to the patient's address. Clinic-operated fulfillment requires a separate approved workflow.
- The clinic can request a different pharmacy when permitted. Check the original pharmacy's order status before resending to avoid duplicate fulfillment.
- Recalculate cost, shipping and any price difference. Obtain required provider, clinic or patient approval before applying a change.
- Keep both the original order and the updated order history.

## 8. Wallet and financial adjustments

- A clinic wallet is planned to manage eligible credits, debits, holds and adjustments, including agreed pharmacy price differences.
- A wallet credit does not automatically mean a refund or cash withdrawal. Define ownership, funding, withdrawal, approvals and reconciliation before implementation.
- Preserve payment and wallet history; do not silently change a price the patient already accepted.

## 9. Withdrawal, cancellation and follow-up

- Removing a proposed medicine, withdrawing consent, cancelling a pharmacy order, stopping a prescription, refunding a payment and withdrawing wallet funds are separate actions.
- Record each request and its final outcome. A cancellation request does not mean the pharmacy has cancelled or the payment has been refunded.
- Patients can submit follow-up forms or refill requests. Providers review new information and decide whether further treatment is appropriate.

## Decisions still needed

- Provider and pharmacy contract terms, permissions and responsibilities.
- Provider group and network membership, fee rates, invoice approval and payout rules.
- Who can create shared medicines, change dose guidance and approve substitutions.
- Clinical rules for conditional questions and required forms.
- Payment timing, refunds, price changes and gateway behavior.
- Wallet balances, funding, holds, withdrawal and accounting rules.
- Pharmacy override, cancellation, shipping and exception handling.
