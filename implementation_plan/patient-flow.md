# Patient Portal Implementation Plan

## Goal

Allow a patient to use one portal account for records at multiple centers. Each center keeps its own patient record and clinical data; records are not automatically merged.

The table definitions and UID conventions are in [DATABASE_SCHEMA_PLAN.md](../DATABASE_SCHEMA_PLAN.md). This document is an implementation plan, not a statement that the proposed features already exist.

## Current progress

- The clinic patient API creates a center-scoped `patient` and `patient_address` in one operation.
- The current request contains `sendInvite`, but the creation service does not send an invitation.
- Patient account, identity, OTP, invitation, link and session tables are proposed in the schema plan and are not yet implemented in Prisma.

## Tables

| Table                                                      | Scope            | Purpose                                                                         |
| ---------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------- |
| `patient`                                                  | Center           | Patient demographics and contact details for one center.                        |
| `patient_address`                                          | Center           | Addresses for the center patient record.                                        |
| `patient_account`                                          | Platform         | One patient portal account, independent of any center.                          |
| `patient_auth_identity`                                    | Platform account | Verified phone or email used for sign-in.                                       |
| `patient_otp_challenge`                                    | Challenge        | Temporary signup, login or verification challenge; may exist before an account. |
| `patient_session`                                          | Platform account | Patient login sessions and refresh-token lifecycle.                             |
| `patient_invitation`                                       | Center patient   | Invitation to claim a specific center record.                                   |
| `patient_link_request`                                     | Center patient   | Pending identity verification or clinic review for a record link.               |
| `patient_account_link`                                     | Center patient   | Verified access link between an account and a center patient record.            |
| `intake_invitation`                                        | Center patient   | Invitation for assigned paperwork; separate from portal account access.         |
| `case_form_request`, `form_submission`, `consent_evidence` | Center patient   | Requested forms, submitted answers and recorded consents.                       |

## Flow 1: Clinic adds a patient

1. An authenticated clinic user enters patient details and address.
2. The backend takes the account, organization and center UIDs from the authenticated clinic context.
3. Create `patient` and `patient_address` together. The patient record alone does not grant portal access.
4. If invitation is requested, create a `patient_invitation` for that patient and center and send the invitation through the selected channel. Track delivery separately from access approval.
5. If invitation delivery fails, retain the patient record and show a retry option. Define the delivery and retry transaction strategy before implementation.

## Flow 2: Patient accepts an invitation

1. The patient opens the invitation. Validate its token, status, expiry and intended center record without exposing patient details.
2. Send an OTP to the intended phone or email and create a `patient_otp_challenge`. Verify the code, expiry and attempt limits; consume it once.
3. Create or authenticate the `patient_account` and its verified `patient_auth_identity`.
4. Perform the approved identity checks for the center record. If additional review is needed, create a `patient_link_request` for authorized clinic staff.
5. Once checks succeed, create an active `patient_account_link` and consume the invitation atomically with the link decision. If checks fail or are pending, no record access is granted.
6. Create a `patient_session` after authentication. The patient can then open the linked center and continue its paperwork.

## Flow 3: Patient signs up without an invitation

1. The patient enters a phone number or email, requests a code and verifies the `patient_otp_challenge`.
2. Create the `patient_account` and verified `patient_auth_identity`, or authenticate an existing account through the approved flow.
3. Allow the patient to request a connection to an existing clinic record. Phone, email or other matching details can identify candidates but cannot grant access by themselves.
4. Create a `patient_link_request` in the appropriate center scope after a candidate is identified. Do not disclose matching center names or health information before the required verification.
5. Authorized clinic staff review ambiguous or unverified matches. On approval, create `patient_account_link`; on rejection, leave the record inaccessible and provide the approved support process.

## Flow 4: Sign in and access multiple centers

1. Verify the chosen account identity and create or rotate a `patient_session`.
2. List only centers with an active `patient_account_link` for the authenticated account.
3. On every center-specific request, validate the account, link, patient status and matching center, organization and account UIDs.
4. Load forms, consents, orders and other records only within the authorized patient and center scope.
5. To add another center, repeat invitation or reviewed linking. Revoking one link must not delete the clinic record or revoke unrelated center links.

## Implementation order

1. Confirm identity-proofing evidence, review authority, consent or other applicable authorization, recovery, link revocation and shared-number policies.
2. Finalize Prisma models and migrations for account, identity, link, request, invitation, OTP and session tables. Preserve existing patient data and follow UID foreign-key conventions.
3. Implement clinic invitation creation, delivery, expiry, revocation and retry.
4. Implement separate send-code and verify-code endpoints, account creation, sign-in, session refresh and logout.
5. Implement invitation claims, link requests, clinic review and active-link authorization.
6. Implement patient portal screens and center selection using the shared API wrapper.
7. Connect center-scoped forms and consents after account linking is verified.
8. Test successful flows, duplicate records, shared or reassigned numbers, expired or replayed codes and invitations, revoked links, concurrent claims and cross-center access attempts.

## Security and open decisions

- Do not grant access or expose records based only on a matching phone number, email, invitation token or OTP.
- Protect contact details and tokens; store token hashes and a server-keyed verifier for OTPs, never raw codes. Enforce expiry, resend limits, failed-attempt limits and single use.
- Return generic public responses to avoid revealing whether an account or center record exists.
- Validate tenant boundaries and authorization in the backend. Domain selection and a valid patient session are not sufficient authorization.
- Define session cookie and domain behavior, account recovery, identity replacement, and notification delivery before implementation.
- Agree on how staff verify a person, which consent or other authorization is required, how disputes are corrected, and how minors or authorized proxies are handled. Proxy access needs a separate design.
