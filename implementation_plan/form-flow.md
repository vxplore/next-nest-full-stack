# Form flow and JSON implementation plan

This is the agreed direction for form definitions, not a description of a completed implementation. The handoff and `Details.docx` describe clinic-sent paperwork and patient intake. The admin, clinic and paperwork prototypes provide design examples; their sample rules and interactions are not approved clinical requirements.

## Ownership and access

- Platform admins can create shared forms. Organizations and centers can create forms within their authorized scope.
- A center can use an eligible platform form, its organization's form or its own form. It cannot use another center's private form.
- The planned `form` and `form_version` carry the applicable account, organization and center UIDs. Platform-owned forms have no tenant UIDs; organization-owned forms have no center UID.
- Enforce ownership, roles and tenant relationships on the backend for every read and write. A missing tenant UID does not give unrestricted access.
- The clinic prototype groups forms into patient intakes, clinical intakes, consents and submissions. Confirm the exact categories and permissions before implementation.

## Form definition

Use these three tables for the form definition:

| Table | Purpose |
| --- | --- |
| `form` | Form identity, category, ownership and status. |
| `form_translation` | Form title and description for each language. |
| `form_version` | Draft or published definition in `schema_json`. |

Separate question, option, question-translation and screening-rule definition tables are not part of the planned JSON-only design. This does not remove the need for separate records for assignments, patient submissions, consent evidence and audit history.

- `version_no` identifies the form content version; `schema_version` inside JSON identifies the JSON format.
- Store sections, questions, option values, question and section translations, layout, validation, conditions and screening configuration in the JSON.
- Give every question and option a stable key. Save answers by question key; do not use translated labels as keys.
- Support English and Spanish and allow more languages. Define fallback behavior when a translation is missing.
- Use structured JSON for inputs and layout. Formatted content, such as consent text, may use a sanitized HTML content block; allow only approved markup, disallow scripts and unsafe URLs, and sanitize on the server and before rendering. HTML must not define executable form logic.
- Patient answers and uploaded file contents do not belong in the form definition. Store authorized file references in answers; validate uploads and enforce private access.

## Example definition

This illustrates the proposed format; field names and supported operators need a formal contract before implementation. The form title is in `form_translation`.

```json
{
  "schema_version": 1,
  "sections": [
    {
      "key": "personal_details",
      "title": { "en": "Personal details", "es": "Datos personales" },
      "layout": { "type": "card", "columns": 2 },
      "questions": [
        {
          "key": "first_name",
          "type": "text",
          "label": { "en": "First name", "es": "Nombre" },
          "required": true,
          "layout": { "column_span": 1 }
        },
        {
          "key": "last_name",
          "type": "text",
          "label": { "en": "Last name", "es": "Apellido" },
          "required": true,
          "layout": { "column_span": 1 }
        },
        {
          "key": "has_allergies",
          "type": "yes_no",
          "label": { "en": "Do you have allergies?", "es": "¿Tiene alergias?" },
          "required": true,
          "layout": { "column_span": 2 }
        },
        {
          "key": "allergy_details",
          "type": "text",
          "label": { "en": "Describe your allergies", "es": "Describa sus alergias" },
          "required": true,
          "layout": { "column_span": 2 },
          "visible_when": {
            "all": [
              { "source": "answer", "key": "has_allergies", "operator": "equals", "value": true }
            ]
          }
        }
      ]
    }
  ]
}
```

The first two inputs appear side by side; the next input uses the full row. Allergy details appear only when the answer is yes. Required validation applies only when the question is visible.

## Builder, conditions and screening

- Support sections and card layouts, order, responsive rows and column spans, translated labels and help text, required fields, and type-specific validation.
- Prototype input examples include text, number with unit, yes/no, single and multiple choice, date, height and weight, medication list, file upload and signature. Confirm supported types and each answer format before building them.
- Conditions can use previous answers and approved patient or case facts such as age, gender and selected medicines. Support grouped AND/OR conditions and predefined, typed operators; reject invalid references and cycles. Define behavior for missing or declined facts. Do not infer clinical facts from gender.
- Evaluate the same visibility and validation rules on the client and server. Decide whether hidden answers are cleared or retained as inactive, and prevent inactive answers from affecting screening.
- Keep screening separate from visibility. The prototype shows outcomes such as a flag, visit required and auto-decline; approved clinical owners must define, version and review rules and actions. A screening result is not a provider approval or prescription.
- Validate the whole JSON contract before publication, including supported schema version, unique keys, translations, types, layout, options, validation and condition dependencies. Do not execute arbitrary expressions or scripts.

## Draft, publication and program use

1. An authorized user creates a form and edits a draft version. Provide preview and save draft.
2. Review and publish an immutable version. Changes to published content create a new draft version. The prototype shows existing in-progress forms finishing on the old version; adopt that behavior for assigned requests.
3. A program version can identify forms and purposes such as intake, check-in and consent through `program_form_requirement`. A form can be prepared before the program or linked while it is a draft.
4. `center_form_version` makes an eligible form version available to a clinic. Before assignment, validate ownership and select an eligible published version; record the exact version on the request. A center-private form must not become a requirement for other centers through a shared program.
5. Preserve the exact version and language shown for each response. Because `form_translation` is not versioned, decide how to preserve historical titles and descriptions before allowing edits to published translations.

## Patient and care-team flow

1. A clinic selects a patient and program, creates a case and assigns applicable forms. A B2C patient may start from a clinic storefront and program.
2. The patient accesses assigned forms using a scoped, expiring invitation with the required identity verification, or through the authorized patient portal. A link alone is not consent or permission to view all records.
3. The patient can save a draft, resume, review and submit. Store answers in `form_submission.answers_json`, keyed by question keys, with the exact version and language. Validate all submitted values on the server.
4. Record consent and signature evidence separately, including the accepted version and signer. Preserve signed submissions; record later corrections through an auditable amendment or a new submission.
5. Authorized clinic staff review the paperwork and prepare the case. An assigned provider can view relevant submissions and consents within their access scope.
6. Clinic or provider can request clarification and return the case or form to the patient; this can repeat. Keep the original submission, subsequent responses and an audit trail of actors, times and transitions. Define whether each return creates a new request or revision before implementation.

## Implementation and verification

- Reconcile the planned `program_form_requirement` relationship with Prisma's existing direct form-version/program-version link. Define deterministic version selection and whether clinic-specific additions or overrides are allowed.
- Current Prisma models include separate question, option, screening-rule and answer tables plus `schema_snapshot`; the planned JSON-only definition and response flow is not yet implemented. Inventory existing data and API consumers, migrate and validate definitions and responses without losing version history, then retire the old write paths. Do not maintain conflicting sources of truth.
- Reconcile the planned center ownership fields, authorization, invitation, submission and consent models with Prisma and existing APIs; design migrations before changing production data.
- Define JSON schema versions, migration and backward compatibility, missing translations, form-title history, upload constraints, consent evidence, hidden-answer handling, concurrent draft edits, expiration and form return/revision rules.
- Test tenant isolation, program-to-form version selection, drafts and immutable published versions, both languages, responsive layout, conditional questions including missing facts, server-side validation, uploads, resume, consent evidence, repeat review loops and historical submissions after a new publication.

Sources: `DATABASE_SCHEMA_PLAN.md`, `documentation/Details.docx`, `documentation/EMR_SYSTEM_HANDOFF.md`, and the admin, clinic and paperwork HTML prototypes in `documentation/InspirelyMD Prototypes/`.
