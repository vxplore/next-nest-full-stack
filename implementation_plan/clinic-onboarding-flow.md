# Clinic Onboarding Flow — Implementation Plan

## Scope

This plan covers all six steps when a platform admin adds a clinic. The prototype is a design reference; its sample data, fees, percentages and payment behavior are not approved rules. The proposed structures are documented in [DATABASE_SCHEMA_PLAN.md](../DATABASE_SCHEMA_PLAN.md).

The clinic hierarchy is `central_account → organization → center`. The admin may start a new hierarchy or use an existing central account where authorized. A center must belong to its specified organization and central account.

## Current progress

- Prisma contains the onboarding, account, organization, center, organization-user, branding, country, state and pharmacy models.
- Clinic self-onboarding and an admin approval endpoint exist. This does not mean the platform-admin six-step wizard is implemented.
- A super-admin-only `POST /api/admin/centers` creates a pending center under an existing central account and organization. Owner invitations, branding, and the remaining wizard configuration are not included in this base endpoint.
- The model, provider onboarding, clinic pricing, routing and billing structures below are plans; the respective Prisma models and wizard APIs still need implementation.
- The current center address is a single text field, so structured state-based pharmacy validation needs an agreed data source. Existing branding stores paths; a complete upload lifecycle remains to be implemented.
- The prototype shows save-and-resume, but its sample wizard is not evidence of persistent draft storage. Draft steps, validation and go-live transitions need implementation.

The existing handoff describes an NMI sale path, while the prototype proposes authorizing after provider approval and capturing after pharmacy acceptance. Do not implement or describe these as the same operation. Confirm the selected gateway and business rules first.

## Tables

| Table                                                                                                         | Purpose                                                                                           |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `onboarding_application`, `onboarding_event`, `onboarding_provisioning_attempt`                               | Onboarding request, events and provisioning attempts; additional draft-step support needs design. |
| `central_account`, `organization`, `center`                                                                   | Tenant hierarchy and clinic details.                                                              |
| `center_branding`, `document`                                                                                 | Clinic branding paths and planned file metadata.                                                  |
| `organization_user`, `organization_user_access`, `organization_user_invitation`                               | Clinic owner identity, center access and invitation.                                              |
| `center_service_model`                                                                                        | Service, payer, review mode and screening choice.                                                 |
| `provider`, `provider_engagement`, `provider_invitation`                                                      | Provider records, center relationships and invitations.                                           |
| `provider_network`, `provider_network_membership`, `center_provider_network`                                  | Network membership and attachment to a center.                                                    |
| `provider_license`, `provider_document`, `provider_credential_verification`, `pharmacy_provider_registration` | Provider credentials and relevant verification and registration.                                  |
| `center_pricing_policy`, `center_program`, `center_program_plan_version`                                      | Pricing rule and center program offerings.                                                        |
| `pharmacy`, `pharmacy_location`, `pharmacy_service_area`                                                      | Pharmacy locations and state coverage.                                                            |
| `pharmacy_routing_policy_version`, `pharmacy_routing_candidate`                                               | Default and ordered fallback pharmacy locations.                                                  |
| `lab_partner`, `center_lab_partner`                                                                           | Available labs and the clinic's enabled partners.                                                 |
| `form`, `form_version`, `center_form_version`, `program_form_requirement`                                     | Forms, versions, clinic assignments and program requirements.                                     |

| Table                                                             | Purpose                                                                    |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `center_service_model`                                            | Defines whether the clinic or patient pays and which service applies.      |
| `billing_party`                                                   | Identifies the contracted clinic, patient or other payer/payee.            |
| `center_billing_policy_version`                                   | Stores clinic billing method, invoice terms and authorization preference.  |
| `merchant_account`, `payment_method`                              | Identify the payment provider account and gateway-tokenized card.          |
| `payment_method_authorization`                                    | Records permission and evidence for agreed future use of a payment method. |
| `center_platform_fee_version`, `center_exam_fee`                  | Preserve applicable platform fees and review-only exam price.              |
| `center_revenue_share_policy_version`                             | Stores the clinic's B2C revenue-share terms.                               |
| `center_payout_destination`                                       | References a verified gateway-managed clinic payout destination.           |
| `center_revenue_share_entry`                                      | Records calculated share accruals and subsequent adjustments.              |
| `center_payout`, `center_payout_allocation`                       | Track clinic payouts and which share entries they settle.                  |
| `case_charge`, `charge_version`, `invoice`, `invoice_line`        | Record charges and invoices with historical amounts and sources.           |
| `payment_request`, `payment_operation`, `payment_operation_event` | Track payment intent, gateway actions and externally confirmed outcomes.   |
| `payment_application`, `refund_application`, `reconciliation_*`   | Allocate payments and refunds and reconcile gateway results.               |

The table list combines existing models and proposed schema. Presence in the schema plan does not establish implementation or a migrated database.

## Step 1: Basics

1. An authorized platform admin starts or resumes an onboarding draft. Record the application and initiating actor.
2. Capture clinic name, identifier, website, time zone, address and main contact. The prototype uses the identifier in order IDs, URLs and reports; define its format, uniqueness and post-go-live change policy.
3. Create or select the appropriate central account and organization, then create a pending center. Record provisioning and errors so retries do not duplicate tenant records.
4. Once the center exists, upload the logo and icon through separate authorized APIs, link file metadata and save their paths in `center_branding`.
5. Invite the main contact as the first clinic admin using `organization_user_invitation`; grant access through the appropriate organization-user access records after the required acceptance and checks. Email delivery and verification remain to be implemented.

**Validation:** Confirm the center's required email, address details, time zone and identifier. The prototype collects a structured state, but the current Prisma `center.address` is free text; resolve this before relying on pharmacy coverage checks.

## Step 2: Model

1. Choose **Review + Prescribe** or **Review only**.
2. Choose who pays: clinic (B2B) or patient (B2C). The prototype limits Review only to clinic payment; confirm the rule before enforcing it.
3. Choose clinic providers or the InspirelyMD network as the review mode; select the auto-decline preference.
4. Save a draft `center_service_model`. A mode choice does not itself connect or authorize a provider.

**Validation:** Confirm approved clinical screening rules and safeguards before enabling automatic decisions. Preserve published settings as versions.

## Step 3: Providers

1. Attach the InspirelyMD network if selected, and/or invite the clinic's own providers using NPI and email.
2. Track invitations and link provider records to the center with the correct engagement source. Attaching a network does not itself verify every provider.
3. Track licenses, supporting documents, credential review and pharmacy registration. Providers may review or prescribe only after required verification and permissions.
4. Check coverage for the states and services the clinic intends to offer. Define handling for the same provider connected through both clinic and network sources.

## Step 4: Pricing & pharmacies

1. For Review + Prescribe, choose catalogue default, markup percentage or fixed program pricing. Keep published patient-facing plan prices separate from pharmacy costs.
2. Choose a default pharmacy and order the fallback locations. Validate state coverage, location and product eligibility; recheck at order time.
3. Enable applicable lab partners. For Review only, skip pharmacy routing and configure the exam fee and labs.
4. Save draft pricing and routing versions. Confirm the catalogue price source, reroute cost tolerance and approval rules before publishing.

## Step 5: Billing

1. The admin selects card on file or invoice and supplies the billing contact and agreed invoice terms when applicable. Save an incomplete draft in `center_billing_policy_version`.
2. For a card, direct the clinic to the approved gateway's secure collection flow. Save only the token, gateway customer reference if required, and permitted card brand, last four digits and expiry in `payment_method`. Track gateway verification separately from card lifecycle and payment authorization. Do not store a raw card number or CVV.
3. Record the payer's permission for the intended future use and its terms/evidence in `payment_method_authorization`. Confirm signer authority and the selected gateway's requirements. Connect the usable, verified method to the clinic billing policy.
4. Choose manual or automatic clinic authorization only where the service model and contract allow it. Patient-paid flows use the patient's own authorized payment method.
5. Configure the agreed platform fee per applicable event. Use `center_exam_fee` for the review-only exam price, and do not add a second fee unless the contract explicitly requires it.
6. For an eligible patient-paid contract, configure a revenue-share policy and a gateway-managed payout destination. A clinic's payment card and payout destination serve different purposes.
7. Finance reviews the method and terms as required. Replacing a card creates a new billing-policy version; revocation or expiry blocks future use without rewriting historical charges.

## Step 6: Review & go live

- Recheck basics, the service model, provider attachment and verification status, pharmacy coverage or exam fee, and required consent templates. The prototype treats red items as blockers and allows some amber items to be completed later; agree on the real criteria.
- Validate the matching tenant, clinic billing party, published billing policy and finance approval as required by the chosen method.
- For card billing, verify the configured gateway method is usable and the required future-use permission is valid. For invoice billing, verify contact and contractual terms.
- If revenue share and payouts are required for the selected contract, check approved terms and a verified payout destination. These requirements must be confirmed; the current prototype does not prove the complete payout-readiness rule.
- Report missing or pending items to the admin. Revalidate on the backend when the admin selects Go live, then persist the approval and transition with an audit event. The onboarding status is separate from the payment provider's status.
- Assign approved consent form versions and invite the clinic admin as required. Define exactly which setup items block activation and which can remain pending.

## After onboarding: Charge and reconcile

1. Record the approved charge and its exact price or fee version. Calculate shipping, tax and other components according to confirmed rules.
2. Create an idempotent payment request for the confirmed payer. Clinic and patient payment methods must not be substituted for each other.
3. Follow the approved gateway flow. If authorization and capture are supported and selected, track the authorization and expiration, then capture or release it at the agreed trigger. An NMI sale is not an authorization hold.
4. Handle asynchronous provider results idempotently. When an outcome is unknown, reconcile with the gateway before retrying. Keep payment, clinical approval and pharmacy fulfillment statuses separate.
5. Record invoices, payment allocations, refunds and corrections against the original sources. Preserve historical snapshots and reconcile gateway totals.

## After onboarding: Calculate and pay revenue share

1. Calculate a share only from eligible confirmed captures and allocations using the applicable published policy. The basis, rounding, fees, tax, shipping, refunds, disputes and timing require contract approval.
2. Create idempotent `center_revenue_share_entry` records. Record refunds and corrections as linked adjustments, including after payout; never silently overwrite a posted entry.
3. Allocate eligible entries to `center_payout` and `center_payout_allocation`. Lock or otherwise protect balances so an entry cannot be allocated twice.
4. Send the payout through the approved provider and reconcile its final state. A scheduled payout is not a settled payout. Investigate uncertain outcomes before retrying and record reversals or recovery decisions separately.

## Implementation order and checks

1. Confirm the six-step business rules, the onboarding lifecycle, identity and authorization requirements, and legal parties and payment contracts.
2. Finalize Prisma models and reviewed migrations for agreed structures; apply UID foreign keys and matching tenant constraints. Resolve the current center address and file-upload gaps.
3. Implement resumable drafts, safe provisioning, branding upload and clinic-owner invitation.
4. Implement model, provider, pricing, routing and billing configuration with validation and audit history.
5. Implement backend go-live checks and approval; integrate providers, messaging, payment and payout services as separately approved.
6. Build the platform-admin wizard and test incomplete drafts, retries, duplicate submissions, cross-center access, missing provider coverage, unavailable pharmacies, unverified payment methods, changed policies and go-live blockers.
7. Test downstream payment events, authorization expiry, failed capture, refunds, payouts and reconciliation against the chosen providers.

## References

- [Project system handoff](../documentation/EMR_SYSTEM_HANDOFF.md)
- [Admin prototype](../documentation/InspirelyMD%20Prototypes/InspirelyMD%20Admin%20Prototype.html)
- [Stripe: separate authorization and capture](https://docs.stripe.com/payments/place-a-hold-on-a-payment-method) — an example of provider-specific expiry and payment-method limitations, not a decision to use Stripe.
- [Stripe: transfer reversals](https://docs.stripe.com/api/transfer_reversals) — an example of provider-specific payout recovery behavior.
