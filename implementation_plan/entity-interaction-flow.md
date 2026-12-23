# Entity Interaction Flow

This document describes how project parties and sections exchange information during the intended care flow. It is a planning document: prototypes and schema tables do not prove that these workflows are implemented. Business, clinical and payment decisions marked as pending require approval before implementation.

See the [entity list](project-entities.md), [schema plan](../DATABASE_SCHEMA_PLAN.md) and [project flow](project-flow.md).

## 1. Platform and clinic setup

| From → to                    | Interaction                                                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Platform admin → clinic      | Admin starts clinic onboarding, enters its details and reviews readiness. A clinic may also start onboarding itself.     |
| Clinic → users               | The clinic invites staff and grants access to authorized centers.                                                        |
| Admin / clinic → provider    | Admin can register a provider independently; a clinic may invite its own provider or connect an eligible network.        |
| Provider → platform / clinic | Provider supplies credentials; authorized reviewers check them. Engagement alone does not confirm prescribing authority. |
| Platform admin → pharmacy    | Admin registers a pharmacy, its locations and states served.                                                             |

## 2. Medication, formulary and program setup

| From → to                         | Interaction                                                                                                                                               |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pharmacy → medication catalogue   | Pharmacy products and their costs are maintained and can be mapped to a medication catalogue. The method of supplying partner data remains to be decided. |
| Clinic → formulary                | Clinic selects an eligible pharmacy product or enters details as shown in the prototype. It can configure dose details for review.                        |
| Platform / organization → program | An authorized owner creates a program draft and configures medications, screening, labs and forms as applicable.                                          |
| Clinic → program                  | Clinic enables an eligible program and configures the product offered to its patients.                                                                    |
| Platform / organization → form    | An authorized owner creates forms and versions; the program specifies form requirements.                                                                  |

**Pending:** Decide who may create shared versus clinic-only medications, and design structured dose ladders and their relationship to medication and program versions. Form-version selection and publication rules also need a decision.

## 3. Pricing between entities

| Price or charge                | Interaction                                                       | Meaning                                                                        |
| ------------------------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Pharmacy cost                  | Pharmacy → platform / clinic                                      | Cost of a pharmacy product. This is not the price shown to the patient.        |
| Clinic medication price        | Clinic configures the medication-related amount where applicable. | May differ from pharmacy cost; its role in each billing model needs agreement. |
| Patient program price          | Clinic → patient                                                  | Price and billing terms of the selected clinic program plan.                   |
| Platform or provider fee       | Platform / provider ↔ payer                                       | An agreed fee under the applicable policy and contract.                        |
| Shipping, tax or other charges | Payer → applicable recipient                                      | Added only when applicable and approved.                                       |

The platform prototype shows default prices and clinic overrides, but platform-level course and default-price templates still need design. Preserve the exact price and terms accepted for a patient's transaction; a later price change must not silently change those terms.

## 4. Patient intake to provider review

1. **Clinic → patient:** The clinic creates a patient record or an eligible patient starts from the clinic storefront. Portal-account linking and identity verification follow the approved patient flow.
2. **Clinic / program → patient:** The patient receives the required intake and consent forms for the relevant case or program.
3. **Patient → clinic / case:** The patient submits answers and consent. Preserve the form version, submission and applicable consent evidence.
4. **Clinic → case:** Authorized clinic staff review the available information and may add a **proposed medication** from the appropriate formulary, with relevant details for provider review. This is a proposal, not a prescription or clinical approval. Whether a proposal is required and which staff may add one remain to be confirmed.
5. **System → case:** Apply approved screening rules where applicable and record the result. A screening result does not replace a provider decision.
6. **Clinic / routing → provider:** Assign an eligible provider to the case after checking center access and the applicable credentials and permissions.
7. **Provider → case:** The provider reviews patient answers, consent, screening, proposed medication and other relevant evidence. The provider may approve, modify or decline the proposal, or request more information, a visit or labs.
8. **Provider → prescription:** If clinically appropriate and authorized, the provider records the decision and prescription. A clinic proposal alone does not authorize pharmacy fulfillment.

If the provider requests changes or additional information, the clinic and patient complete the requested step and the provider reviews again. Preserve the relevant versions and decision history.

## 5. Labs and visits

| From → to                   | Interaction                                                                                                     |
| --------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Provider / clinic → lab     | An authorized user prepares a clinically required lab order and sends it through an approved partner workflow.  |
| Lab → provider              | Lab returns the result; the provider reviews it and determines follow-up. Patient release rules remain pending. |
| Provider / clinic ↔ patient | A visit can be requested, scheduled and completed when needed for review.                                       |

## 6. Quote, payment and fulfillment

1. **Clinic / system → payer:** Present the applicable quote and obtain acceptance where required. The payer can be the clinic or patient according to the approved service and billing model.
2. **Payer → payment gateway:** Use an approved payment method and record payment operations and their results. Never store raw card details in project tables.
3. **Clinic / platform → pharmacy:** Once clinical and agreed payment conditions are satisfied, route and submit the prescription order to an eligible location.
4. **Pharmacy → platform / clinic:** Record submission results, acknowledgment, status changes and shipment tracking. An order submission is not the same as pharmacy acceptance.
5. **Platform / clinic → patient:** Share authorized order and tracking information. Reconcile charges, refunds and partner results separately.

Authorization, capture and pharmacy-submission order remain pending.

## 7. Follow-up, refill and exceptions

- **Patient → clinic / provider:** Submit a check-in, request a refill or provide additional information.
- **Provider → case:** Review new information and decide whether a new prescription, visit or labs are appropriate. A previous prescription is not automatic refill approval.
- **Clinic / platform → pharmacy:** For rejection or rerouting, verify the original pharmacy status and obtain any required clinical and payer approvals before sending a replacement. Avoid duplicate fulfillment.
- **Finance → payer / recipient:** Reconcile payment outcomes, refunds, fees and payouts under the agreed policies. Wallet posting rules remain a separate pending discussion.

## Cross-cutting rules

- Apply tenant scope, user permissions and patient access checks to every interaction.
- Record the responsible actor and preserve relevant program, form, price, clinical decision and order history.
- Validate and protect documents and integration credentials; external partner capabilities and delivery behavior require verification.
- Do not treat prototype sample data, schema proposals or legacy-system behavior as proof of a working implementation.
