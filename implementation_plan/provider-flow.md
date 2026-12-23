# Provider Flow

This document combines the known EMR handoff and current project plans with the new provider-group and fee requirements. These are planned flows; the earlier EMR's behavior is not proof that the current project implements them.

## 1. Provider onboarding

- A super admin can create a provider independently of a clinic.
- A clinic searches by NPI and invites a provider. Verify identity and prevent duplicate provider records before connecting the provider to the clinic.
- If the provider is new, the invitation flow creates a provider record and starts the process of joining the InspirelyMD network.
- The provider completes onboarding, contact details, NPI, state licenses and required documents. Authorized reviewers verify credentials.
- An accepted invitation, clinic connection or network membership does not by itself grant permission to review cases or prescribe.

## 2. Provider group and network

- A provider group contains multiple providers. The InspirelyMD network is a platform-managed network that clinics can connect to.
- A provider may serve multiple clinics; each clinic connection and its permissions are tracked separately.
- A clinic may use its own provider or connect to a network. A case is assigned to an eligible individual provider, even when the clinic uses a group.
- Check the provider's clinic access, license, credential status and any pharmacy registration required for the case.
- Record applicable agreements, effective dates and responsible parties for providers, groups and clinics.

**Pending:** Define whether a group and a network are the same business entity, whether new providers join the network automatically or after verification, and how one provider serves a center through both clinic and network arrangements.

## 3. Patient forms and case review

1. A patient completes assigned forms through a secure invitation or the patient portal and submits them to the clinic.
2. The clinic reviews the information, may request corrections and can propose medicines for provider review.
3. The clinic sends the case to an eligible provider. The provider sees the relevant submitted form, answers, consents, patient information and proposed medicines in the provider portal, subject to authorized access.
4. The provider can ask the patient or clinic for clarification, a visit or lab results. These exchanges may repeat; retain the sender, recipient, time, response and version history.
5. The provider reviews the available evidence and may approve, change or decline treatment. A clinic's proposal is not a prescription.
6. When appropriate, the provider records prescription directions, quantity, refills and monitoring. Changes retain their history and require the applicable provider review.

## 4. Visits and provider fees

Provider fees can vary by service type and duration. Examples to configure include:

- In-person visit, subject to confirming whether this is the intended meaning of `on_visit`.
- Phone call.
- Video call.
- Different durations, such as 10 or 30 minutes.

The amounts above are not defined: each applicable fee should come from an approved agreement and rate effective when the service is booked or performed, according to the agreed rule. Store the service type, booked duration, rate, currency and payer with the relevant visit or fee record; preserve the rate used if a later price changes.

### When a visit exceeds its duration

- Charge the agreed fee for the booked duration.
- Allow a configured grace period without an extra charge, if the agreement permits it.
- Beyond that period, apply an additional fee only under a rule agreed to by the payer beforehand.
- Define extra-time rules separately for the patient charge and provider payout. Record the actual duration and applied rate.

For example, a 10-minute video call could have a 5-minute grace period; an agreed extra-time charge may apply at 17 minutes. The duration, grace period and amounts are examples, not approved rates.

**Pending:** Decide who sets rates, whether they vary by provider, group or clinic, how actual time affects the fee, and how cancellations, no-shows, rescheduling and extra time are charged.

## 5. Payment and payout

- The contract determines whether the clinic, platform or another party owes the provider fee.
- Track the provider's earned fee separately from a patient's program payment or clinic charge.
- A payout can be due to an individual provider or, if agreed and supported, a provider group. Confirm the legal payee and payout destination before payment.
- Require a provider or group invoice for payment, according to the contract. The invoice should identify the payer, payee, billing period, services, applicable rates, total and currency. Decide whether the provider submits it or the platform generates it for approval.
- Link the invoice to its provider fees and payout. Track invoice review and payment status; retain the invoice and record any correction or adjustment without replacing its history.
- Record the fee, payout status and any adjustments. A scheduled payout is not proof that funds were received.

**Pending:** Decide the invoice issuer and approval process, payee, payout schedule, trigger, fees, refunds, disputes and who bears each cost. The current schema plan describes individual provider obligations and payouts; group payout arrangements, provider invoice linkage and service-type/duration rate configuration need further design.

## References

- [Project flow](project-flow.md)
- [Database schema plan](../DATABASE_SCHEMA_PLAN.md)
- [Existing EMR handoff](../documentation/EMR_SYSTEM_HANDOFF.md)
