# Patient confirmation after authentication

This is a proposed flow based on the Confirm details step in [the Paperwork prototype](../documentation/InspirelyMD%20Prototypes/InspirelyMD%20Paperwork.html). The prototype uses sample values and simulated interactions; it does not establish production behavior. See [the database schema plan](../DATABASE_SCHEMA_PLAN.md) for the proposed data structures.

## Flow

1. The patient opens the form invitation, authenticates and passes the required clinic-record and invitation access checks.
2. Show the clinic's patient record for review: legal name, date of birth, sex at birth, phone, email and home/shipping address. Show missing values as unknown; do not infer sex at birth from gender.
3. The patient chooses their current physical state, separately from their home/shipping state. Explain that clinical provider eligibility depends on the location relevant to review. If it differs from the address, show an appropriate message without assuming the patient is ineligible.
4. The patient can select contact channels: SMS, email, phone, voicemail and patient portal. An unset channel is unknown; preferences do not establish verified contact, consent to marketing or authority to disclose information.
5. The patient may provide a person who can speak with the clinic: name, relationship, contact and requested discussion topics. The prototype shows appointments, orders and shipping, treatment and results, and billing. This request does not automatically give that person portal access, legal authority or permission to receive information; verify and apply the approved authorization policy.
6. **Edit** opens the editable details; **Cancel** discards unsaved edits; **Save changes** validates and saves authorized changes. The prototype flags changes to name or date of birth for clinic notification; confirm which changes require staff review, notification, audit and additional identity verification. Contact changes do not automatically alter or verify a login identity.
7. **Looks right** explicitly confirms the current information and location. Record the confirmation and then proceed to agreements, health questions and review. Confirmation is not agreement, consent or form submission.

The prototype says answers save as the patient goes and can be resumed. Implement durable, tenant-scoped drafts and access checks before making that promise; decide how an expired or resent invitation resumes the same work. Preserve submitted evidence and handle save failures and concurrent edits.

## Planned data

| Requirement                                      | Data location                                                                                                   |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Legal name, date of birth, contact and language  | Existing `patient`; apply authorized change and audit rules.                                                    |
| Sex at birth                                     | The prototype displays this field; its data source and storage require a decision. Do not infer it from gender. |
| Home and shipping address                        | Existing `patient_address`; distinguish address types when they differ.                                         |
| Current physical state and explicit confirmation | Proposed `patient_details_confirmation`, scoped to the patient and invitation.                                  |
| Contact choices                                  | Proposed `patient_contact_preference`, per patient, center and channel.                                         |
| Person to speak with and requested topics        | Proposed `patient_representative`; authorization and proxy access are separate.                                 |

## Current source observations

- The patient details service reads and updates patient name, date of birth, phone and email and updates an existing primary address. It maps `patient.gender` to the displayed sex-at-birth field; that mapping does not establish those concepts are equivalent.
- The service currently returns a current-state fallback, a predefined contact-channel list and no representative. Updates to current state, contact methods and representative are returned in the response but have TODOs for persistence. Do not present these as saved until implemented and verified.
- The prototype's simulated autosave, clinic notification and representative choices are requirements to validate, not evidence of persistent delivery or disclosure authorization. Existing patient authentication and access checks must be reviewed against the planned invitation and account-link flow before exposing sensitive data.

## Decisions before implementation

- Confirm required fields, permitted sex-at-birth values, which identity changes require review, and whether an address should be created when none exists.
- Confirm state freshness, other-country handling, and when a provider's current license is checked.
- Define contact-channel consent by purpose, acceptable delivery content and verification; do not infer permission from a selected channel.
- Define representative authorization evidence, scope, verification, revocation and whether any guardian or portal proxy workflow is in scope.
- Define draft persistence, concurrency, data retention, confirmation history, resend behavior and the exact point at which a confirmation is considered complete.
