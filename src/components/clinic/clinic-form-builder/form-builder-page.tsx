"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type {
  BuilderItem,
  BuilderLocale,
  FormBuilderDocument,
  FormVersionHistoryItem,
  QuestionType,
  ScreeningAction,
} from "./types";
import type { FormCategory } from "@/lib/api/clinic/forms";
import {
  createAndPublishForm,
  createFormDraft,
  fetchFormBuilder,
  fetchFormVersion,
  fetchFormVersionHistory,
  publishFormVersion,
  deleteFormVersion,
  restoreFormVersion,
  saveFormDraft,
} from "@/lib/api/clinic/form-builder";
import {
  getDefaultPresentation,
  getQuestionPresentation,
  PRESENTATION_OPTIONS,
  withDefaultPresentations,
} from "./presentation-options";

const PALETTE: Array<{
  type: QuestionType;
  label: string;
  defaultTitle: string;
}> = [
  { type: "section", label: "Section", defaultTitle: "New section" },
  {
    type: "short_text",
    label: "Short text",
    defaultTitle: "New short text question",
  },
  {
    type: "number_with_unit",
    label: "Number with unit",
    defaultTitle: "New number question",
  },
  { type: "yes_no", label: "Yes / No", defaultTitle: "New yes/no question" },
  {
    type: "single_choice",
    label: "Single choice",
    defaultTitle: "New single choice question",
  },
  {
    type: "multiple_choice",
    label: "Multiple choice",
    defaultTitle: "New multiple choice question",
  },
  { type: "date", label: "Date", defaultTitle: "New date question" },
  {
    type: "height_weight",
    label: "Height & weight",
    defaultTitle: "Height and weight",
  },
  {
    type: "medication_list",
    label: "Medication list",
    defaultTitle: "Current medications",
  },
  {
    type: "note",
    label: "Note / instructions",
    defaultTitle: "Important note",
  },
  {
    type: "file_upload",
    label: "File upload",
    defaultTitle: "New file upload question",
  },
  { type: "signature", label: "Signature", defaultTitle: "Patient signature" },
];

const TYPE_BADGE_LABELS: Record<QuestionType, string> = {
  section: "Section",
  short_text: "Short text",
  number_with_unit: "Number with unit",
  yes_no: "Yes / No",
  single_choice: "Single choice",
  multiple_choice: "Multiple choice",
  date: "Date",
  height_weight: "Height & weight",
  medication_list: "Medication list",
  note: "Note / instructions",
  file_upload: "File upload",
  signature: "Signature",
};

const SCREENING_ACTIONS: Array<{
  value: ScreeningAction;
  title: string;
  description: string;
}> = [
  { value: "none", title: "No rule", description: "" },
  {
    value: "flag_for_provider",
    title: "Flag for provider",
    description: "Highlight the answer in the summary",
  },
  {
    value: "visit_required",
    title: "Visit required",
    description: "Book a live visit; skips the review queue",
  },
  {
    value: "auto_decline",
    title: "Auto-decline",
    description: "Send the patient a kind message",
  },
];

const FALLBACK_DOC: FormBuilderDocument = {
  id: "glp-1-weight-loss-intake",
  title: "GLP-1 weight loss intake",
  draftLabel: "Draft v5 · unpublished",
  publishedMeta:
    "v4 published 11/02/2026 · Used by 3 products · Edits don't reach patients until you publish",
  versionNumber: 5,
  estimatedMinutes: 4,
  items: [
    {
      id: "sec-1",
      type: "section",
      label: { en: "About you", es: "Sobre ti" },
      helpText: { en: "", es: "" },
      required: false,
      screeningAction: "none",
    },
    {
      id: "q-1",
      type: "height_weight",
      label: {
        en: "Your height and current weight",
        es: "Tu estatura y peso actual",
      },
      helpText: { en: "", es: "" },
      required: true,
      screeningCondition: "BMI under 27",
      screeningAction: "auto_decline",
    },
    {
      id: "q-2",
      type: "yes_no",
      label: {
        en: "Have you or a family member had medullary thyroid cancer or MEN2?",
        es: "¿Tú o un familiar han tenido cáncer medular de tiroides o MEN2?",
      },
      helpText: { en: "", es: "" },
      required: true,
      screeningCondition: "Yes",
      screeningAction: "auto_decline",
    },
    {
      id: "q-3",
      type: "yes_no",
      label: {
        en: "Are you pregnant, breastfeeding or planning a pregnancy?",
        es: "¿Estás embarazada, amamantando o planeas un embarazo?",
      },
      helpText: { en: "", es: "" },
      required: true,
      screeningCondition: "Yes",
      screeningAction: "auto_decline",
    },
    {
      id: "q-4",
      type: "multiple_choice",
      label: {
        en: "Do you have any of these conditions?",
        es: "¿Tienes alguna de estas condiciones?",
      },
      helpText: { en: "", es: "" },
      required: true,
      options: [
        { en: "Pancreatitis", es: "Pancreatitis" },
        { en: "Gallbladder disease", es: "Enfermedad de la vesícula" },
      ],
      screeningCondition: "Pancreatitis or gallbladder",
      screeningAction: "visit_required",
    },
  ],
};

type MedicationRow = {
  medicine: string;
  dose: string;
  frequency: string;
};

function readMedicationRows(
  value: string | string[] | undefined,
): MedicationRow[] {
  if (typeof value !== "string" || !value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed))
      return [{ medicine: value, dose: "", frequency: "" }];
    return parsed.filter(
      (row): row is MedicationRow =>
        row !== null &&
        typeof row === "object" &&
        typeof row.medicine === "string" &&
        typeof row.dose === "string" &&
        typeof row.frequency === "string",
    );
  } catch {
    return [{ medicine: value, dose: "", frequency: "" }];
  }
}

function MedicationListField({
  item,
  locale,
  answer,
  onAnswerChange,
  fieldClassName,
  isMobile = false,
}: {
  item: BuilderItem;
  locale: BuilderLocale;
  answer: string | string[] | undefined;
  onAnswerChange: (questionId: string, value: string | string[]) => void;
  fieldClassName: string;
  isMobile?: boolean;
}) {
  const savedRows = readMedicationRows(answer).filter(
    (row) => row.medicine || row.dose || row.frequency,
  );
  const [draft, setDraft] = useState<MedicationRow>({
    medicine: "",
    dose: "",
    frequency: "",
  });
  const labels =
    locale === "es"
      ? {
          medicine: "Medicamento",
          dose: "Dosis",
          frequency: "Frecuencia",
          remove: "Eliminar",
          add: "Agregar",
          medicinePlaceholder: "p. ej. lisinopril",
          dosePlaceholder: "p. ej. 10 mg",
          frequencyPlaceholder: "Una vez al día",
        }
      : {
          medicine: "Medicine",
          dose: "Dose",
          frequency: "How often",
          remove: "Remove",
          add: "Add",
          medicinePlaceholder: "e.g. lisinopril",
          dosePlaceholder: "e.g. 10 mg",
          frequencyPlaceholder: "Once a day",
        };

  function removeRow(index: number) {
    onAnswerChange(
      item.id,
      JSON.stringify(savedRows.filter((_, rowIndex) => rowIndex !== index)),
    );
  }

  function addRow() {
    if (!draft.medicine.trim()) return;
    onAnswerChange(item.id, JSON.stringify([...savedRows, draft]));
    setDraft({ medicine: "", dose: "", frequency: "" });
  }

  return (
    <div className="mt-3 space-y-3">
      {savedRows.map((row, index) => (
        <div
          key={`${item.id}-medication-${index}`}
          className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">
              {row.medicine}
            </p>
            {(row.dose || row.frequency) && (
              <p className="mt-0.5 text-xs text-slate-500">
                {[row.dose, row.frequency].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => removeRow(index)}
            className="shrink-0 text-sm text-slate-500 hover:text-rose-700"
          >
            {labels.remove}
          </button>
        </div>
      ))}
      <div
        className={`grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 ${
          isMobile ? "" : "sm:grid-cols-[1fr_1fr_1fr_auto]"
        }`}
      >
        {(
          [
            ["medicine", labels.medicine, labels.medicinePlaceholder],
            ["dose", labels.dose, labels.dosePlaceholder],
            ["frequency", labels.frequency, labels.frequencyPlaceholder],
          ] as const
        ).map(([key, title, placeholder]) => (
          <label key={key} className="text-xs text-slate-600">
            {title}
            <input
              type="text"
              value={draft[key]}
              placeholder={
                key === "medicine"
                  ? item.settings?.placeholder || placeholder
                  : placeholder
              }
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  [key]: event.target.value,
                }))
              }
              className={fieldClassName}
            />
          </label>
        ))}
        <button
          type="button"
          disabled={!draft.medicine.trim()}
          onClick={addRow}
          className="h-11 self-end rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + {labels.add}
        </button>
      </div>
    </div>
  );
}

function formatDateAnswer(value: string, format: string): string {
  const isFormatted =
    format === "dd-mm-yyyy" || format === "mm-dd-yyyy"
      ? /^\d{2}-\d{2}-\d{4}$/.test(value)
      : format === "mm-yyyy"
        ? /^\d{2}-\d{4}$/.test(value)
        : /^\d{4}-\d{2}-\d{2}$/.test(value);
  if (isFormatted) return value;
  const [year, month, day] = value.split("-");
  if (!year || !month) return value;
  switch (format) {
    case "dd-mm-yyyy":
      return day ? `${day}-${month}-${year}` : value;
    case "mm-dd-yyyy":
      return day ? `${month}-${day}-${year}` : value;
    case "mm-yyyy":
      return `${month}-${year}`;
    default:
      return value;
  }
}

function renderMarkdownToHtml(markdown: string): string {
  const escaped = markdown
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const inline = (text: string) =>
    text
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(
        /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
        '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
      );

  const lines = escaped.split(/\r?\n/);
  const out: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      out.push("</ul>");
      inUl = false;
    }
    if (inOl) {
      out.push("</ol>");
      inOl = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      closeLists();
      continue;
    }
    if (trimmed.startsWith("### ")) {
      closeLists();
      out.push(`<h3>${inline(trimmed.slice(4))}</h3>`);
    } else if (trimmed.startsWith("## ")) {
      closeLists();
      out.push(`<h2>${inline(trimmed.slice(3))}</h2>`);
    } else if (trimmed.startsWith("# ")) {
      closeLists();
      out.push(`<h1>${inline(trimmed.slice(2))}</h1>`);
    } else if (/^[-*]\s+/.test(trimmed)) {
      if (inOl) {
        out.push("</ol>");
        inOl = false;
      }
      if (!inUl) {
        out.push("<ul>");
        inUl = true;
      }
      out.push(`<li>${inline(trimmed.replace(/^[-*]\s+/, ""))}</li>`);
    } else if (/^\d+\.\s+/.test(trimmed)) {
      if (inUl) {
        out.push("</ul>");
        inUl = false;
      }
      if (!inOl) {
        out.push("<ol>");
        inOl = true;
      }
      out.push(`<li>${inline(trimmed.replace(/^\d+\.\s+/, ""))}</li>`);
    } else {
      closeLists();
      out.push(`<p>${inline(trimmed)}</p>`);
    }
  }
  closeLists();
  return out.join("");
}

function evaluateAfterTextTemplate(
  template: string,
  items: BuilderItem[],
  answers: Record<string, string | string[]>,
): string {
  if (!template.includes("{{")) return template;

  const vars: Record<string, string | number> = {};
  for (const it of items) {
    const key = it.settings?.variableId?.trim() || it.id;
    const raw = answers[it.id];
    if (it.type === "height_weight" && typeof raw === "string") {
      const [hStr = "", wStr = ""] = raw.split("|");
      const h = Number(hStr);
      const w = Number(wStr);
      vars[`${key}.height`] = hStr.trim() && Number.isFinite(h) ? h : "";
      vars[`${key}.weight`] = wStr.trim() && Number.isFinite(w) ? w : "";
    } else if (Array.isArray(raw)) {
      vars[key] = raw.join(", ");
    } else if (typeof raw === "string" && raw.trim() !== "") {
      const n = Number(raw.trim());
      vars[key] = Number.isFinite(n) ? n : raw.trim();
    } else {
      vars[key] = "";
    }
  }

  return template.replace(/\{\{([^}]+)\}\}/g, (_, rawExpr: string) => {
    const expr = rawExpr.trim();
    if (
      /\b(window|document|globalThis|fetch|eval|Function|process|require|import)\b/.test(
        expr,
      )
    ) {
      return "";
    }
    const resolved = expr.replace(/[A-Za-z_][A-Za-z0-9_.]*/g, (ident) => {
      if (ident in vars) return JSON.stringify(vars[ident]);
      return ident;
    });
    try {
      const result = Function(`"use strict"; return (${resolved});`)();
      if (result === null || result === undefined || result === false) {
        return "";
      }
      if (typeof result === "number") {
        if (!Number.isFinite(result)) return "";
        return Number.isInteger(result) ? String(result) : result.toFixed(1);
      }
      return String(result);
    } catch {
      return "";
    }
  });
}

function matchesDisplayCondition(
  item: BuilderItem,
  answers: Record<string, string | string[]>,
): boolean {
  const primary = item.displayCondition;
  if (!primary) return true;

  let extras: Array<{ questionId: string; value: string }> = [];
  if (item.settings?.extraConditions) {
    try {
      const parsed = JSON.parse(item.settings.extraConditions);
      if (Array.isArray(parsed)) extras = parsed;
    } catch {
      extras = [];
    }
  }
  const all = [primary, ...extras].filter((c) => c.questionId);
  if (all.length === 0) return true;

  const op = item.settings?.conditionOperator === "or" ? "or" : "and";
  if (op === "or") {
    return all.some((c) => answerMatches(answers[c.questionId], c.value));
  }
  return all.every((c) => answerMatches(answers[c.questionId], c.value));
}

function validatePreviewQuestion(
  item: BuilderItem,
  value: string | string[] | undefined,
  locale: BuilderLocale,
): string | null {
  if (item.type === "section" || item.type === "note") return null;

  const isEs = locale === "es";
  const isEmpty =
    item.type === "multiple_choice"
      ? !Array.isArray(value) || value.length === 0
      : typeof value !== "string" || value.trim().length === 0;

  if (item.required && isEmpty) {
    return isEs ? "Este campo es obligatorio." : "This field is required.";
  }
  if (isEmpty) return null;

  if (item.type === "number_with_unit" && typeof value === "string") {
    const num = Number(value.trim());
    if (!Number.isFinite(num)) {
      return isEs
        ? "Ingresa un número válido."
        : "Please enter a valid number.";
    }
    const min = item.settings?.min ? Number(item.settings.min) : undefined;
    const max = item.settings?.max ? Number(item.settings.max) : undefined;
    if (min !== undefined && Number.isFinite(min) && num < min) {
      return isEs ? `El valor mínimo es ${min}.` : `Minimum value is ${min}.`;
    }
    if (max !== undefined && Number.isFinite(max) && num > max) {
      return isEs ? `El valor máximo es ${max}.` : `Maximum value is ${max}.`;
    }
  }

  if (item.type === "short_text" && typeof value === "string") {
    const trimmed = value.trim();
    const minLen = item.settings?.minLength
      ? Number(item.settings.minLength)
      : undefined;
    const maxLen = item.settings?.maxLength
      ? Number(item.settings.maxLength)
      : undefined;
    if (minLen !== undefined && Number.isFinite(minLen) && trimmed.length < minLen) {
      return isEs
        ? `Debe tener al menos ${minLen} caracteres.`
        : `Must be at least ${minLen} characters.`;
    }
    if (maxLen !== undefined && Number.isFinite(maxLen) && trimmed.length > maxLen) {
      return isEs
        ? `No puede exceder ${maxLen} caracteres.`
        : `Must be at most ${maxLen} characters.`;
    }
    if (
      item.settings?.textFormat === "email" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
    ) {
      return isEs
        ? "Ingresa un correo electrónico válido."
        : "Please enter a valid email address.";
    }
    if (
      item.settings?.textFormat === "phone" &&
      !/^[+\d\s().-]{7,20}$/.test(trimmed)
    ) {
      return isEs
        ? "Ingresa un número de teléfono válido."
        : "Please enter a valid phone number.";
    }
  }

  if (item.type === "date" && typeof value === "string") {
    if (Number.isNaN(Date.parse(value))) {
      return isEs
        ? "Ingresa una fecha válida."
        : "Please enter a valid date.";
    }
    if (item.settings?.minDate && value < item.settings.minDate) {
      return isEs
        ? `La fecha debe ser igual o posterior a ${item.settings.minDate}.`
        : `Date must be on or after ${item.settings.minDate}.`;
    }
    if (item.settings?.maxDate && value > item.settings.maxDate) {
      return isEs
        ? `La fecha debe ser igual o anterior a ${item.settings.maxDate}.`
        : `Date must be on or before ${item.settings.maxDate}.`;
    }
  }

  if (item.type === "multiple_choice" && Array.isArray(value)) {
    const minSel = item.settings?.minSelections
      ? Number(item.settings.minSelections)
      : undefined;
    const maxSel = item.settings?.maxSelections
      ? Number(item.settings.maxSelections)
      : undefined;
    if (minSel !== undefined && Number.isFinite(minSel) && value.length < minSel) {
      return isEs
        ? `Selecciona al menos ${minSel} opciones.`
        : `Select at least ${minSel} option(s).`;
    }
    if (maxSel !== undefined && Number.isFinite(maxSel) && value.length > maxSel) {
      return isEs
        ? `Selecciona como máximo ${maxSel} opciones.`
        : `Select at most ${maxSel} option(s).`;
    }
  }

  return null;
}

function renderPatientQuestion(
  item: BuilderItem,
  locale: BuilderLocale,
  answers: Record<string, string | string[]>,
  onAnswerChange: (questionId: string, value: string | string[]) => void,
  isMobile = false,
  allItems: BuilderItem[] = [],
) {
  const label = item.label[locale] || item.label.en || "Question";
  const helpText = item.helpText[locale] || item.helpText.en;
  const fieldClassName =
    "mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-500";
  const presentation = getQuestionPresentation(item);
  let field: ReactNode;

  if (item.type === "note") {
    const noteStyle = {
      info: "border-sky-200 bg-sky-50 text-sky-950",
      declaration: "border-slate-300 bg-slate-50 text-slate-900",
      warning: "border-amber-300 bg-amber-50 text-amber-950",
    }[presentation];
    const contentFormat =
      (item.settings?.contentFormat as "normal" | "html" | "md" | undefined) ??
      "normal";
    const rawNoteContent = item.settings?.content ?? "";
    const noteContent = rawNoteContent
      ? evaluateAfterTextTemplate(rawNoteContent, allItems, answers)
      : "";
    return (
      <aside
        className={
          contentFormat === "html"
            ? undefined
            : `rounded-lg border p-4 ${noteStyle}`
        }
        aria-label={label}
      >
        {label && label !== "Important note" && (
          <h3 className="font-semibold">{label}</h3>
        )}
        {noteContent && contentFormat === "html" && (
          <div
            className="text-sm leading-relaxed"
            dangerouslySetInnerHTML={{ __html: noteContent }}
          />
        )}
        {noteContent && contentFormat === "md" && (
          <div
            className="space-y-2 text-sm leading-relaxed [&_a]:underline [&_code]:rounded [&_code]:bg-black/5 [&_code]:px-1 [&_code]:py-0.5 [&_h1]:text-base [&_h1]:font-semibold [&_h2]:text-sm [&_h2]:font-semibold [&_h3]:text-sm [&_h3]:font-medium [&_li]:ml-4 [&_ol]:list-decimal [&_ul]:list-disc"
            dangerouslySetInnerHTML={{
              __html: renderMarkdownToHtml(noteContent),
            }}
          />
        )}
        {noteContent && contentFormat === "normal" && (
          <p className="whitespace-pre-line text-sm leading-relaxed">
            {noteContent}
          </p>
        )}
      </aside>
    );
  }

  if (item.type === "yes_no") {
    return (
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">
            {label}
            {item.required && <span className="ml-1 text-rose-600">*</span>}
          </p>
          {helpText && (
            <p className="mt-1 text-sm text-slate-500">{helpText}</p>
          )}
        </div>
        <div
          className={`flex shrink-0 gap-2 ${presentation === "segmented" ? "rounded-lg bg-slate-100 p-1" : ""}`}
        >
          {[locale === "es" ? "Sí" : "Yes", "No"].map((option) => (
            <label
              key={option}
              className={`cursor-pointer rounded-lg px-4 py-2.5 text-sm font-medium ${
                presentation === "segmented"
                  ? answers[item.id] === option
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600"
                  : "border border-slate-300 bg-white text-slate-900"
              }`}
            >
              <input
                type="radio"
                name={`preview-${item.id}`}
                checked={answers[item.id] === option}
                onChange={() => onAnswerChange(item.id, option)}
                className={
                  presentation === "segmented" ? "sr-only" : "accent-slate-900"
                }
              />
              {option}
            </label>
          ))}
        </div>
      </div>
    );
  }

  switch (item.type) {
    case "section":
      return (
        <div
          className={
            presentation === "card"
              ? "rounded-lg border border-slate-200 bg-slate-50 p-4"
              : "border-b border-slate-200 pb-2 pt-3"
          }
        >
          <h2 className="text-base font-semibold text-slate-900">{label}</h2>
          {helpText && (
            <p className="mt-1 text-sm text-slate-600">{helpText}</p>
          )}
        </div>
      );
    case "short_text":
      field =
        presentation === "multi_line" ? (
          <textarea
            rows={4}
            maxLength={Number(item.settings?.maxLength) || 500}
            placeholder={
              item.settings?.placeholder ||
              (locale === "es" ? "Escribe tu respuesta" : "Enter your answer")
            }
            value={typeof answers[item.id] === "string" ? answers[item.id] : ""}
            onChange={(event) => onAnswerChange(item.id, event.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-500"
          />
        ) : (
          <input
            type="text"
            maxLength={Number(item.settings?.maxLength) || 500}
            placeholder={
              item.settings?.placeholder ||
              (locale === "es" ? "Escribe tu respuesta" : "Enter your answer")
            }
            value={typeof answers[item.id] === "string" ? answers[item.id] : ""}
            onChange={(event) => onAnswerChange(item.id, event.target.value)}
            className={fieldClassName}
          />
        );
      break;
    case "number_with_unit":
      field =
        presentation === "slider" ? (
          <div className="mt-2 flex items-center gap-3">
            <input
              type="range"
              min={item.settings?.min ?? "0"}
              max={item.settings?.max ?? "100"}
              step={item.settings?.step ?? "1"}
              value={
                typeof answers[item.id] === "string" && answers[item.id] !== ""
                  ? answers[item.id]
                  : (item.settings?.min ?? "0")
              }
              onChange={(event) => onAnswerChange(item.id, event.target.value)}
              className="min-w-0 flex-1 accent-slate-900"
              aria-label={label}
            />
            <div className="flex w-28 shrink-0 items-center">
              <input
                type="number"
                min={item.settings?.min ?? "0"}
                max={item.settings?.max ?? "100"}
                step={item.settings?.step ?? "1"}
                value={
                  typeof answers[item.id] === "string" ? answers[item.id] : ""
                }
                onChange={(event) =>
                  onAnswerChange(item.id, event.target.value)
                }
                className="h-10 min-w-0 w-full rounded-l-lg border border-slate-300 px-2 text-sm"
                aria-label={label}
              />
              {item.settings?.unit && (
                <span className="rounded-r-lg border border-l-0 border-slate-300 px-2 py-2 text-xs text-slate-600">
                  {item.settings.unit}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div
            className={`flex items-center gap-2 ${presentation === "compact" ? "max-w-xs" : ""}`}
          >
            <input
              type="number"
              min={item.settings?.min}
              max={item.settings?.max}
              step={item.settings?.step}
              placeholder={
                item.settings?.placeholder ||
                (locale === "es" ? "Ingresa un número" : "Enter a number")
              }
              value={
                typeof answers[item.id] === "string" ? answers[item.id] : ""
              }
              onChange={(event) => onAnswerChange(item.id, event.target.value)}
              className={fieldClassName}
            />
            {item.settings?.unit && (
              <span className="text-sm text-slate-600">
                {item.settings.unit}
              </span>
            )}
          </div>
        );
      break;
    case "single_choice":
    case "multiple_choice":
      field =
        item.type === "single_choice" && presentation === "dropdown" ? (
          <select
            value={typeof answers[item.id] === "string" ? answers[item.id] : ""}
            onChange={(event) => onAnswerChange(item.id, event.target.value)}
            className={fieldClassName}
          >
            <option value="">
              {locale === "es" ? "Selecciona una opción" : "Select an option"}
            </option>
            {(item.options ?? []).map((option, index) => {
              const value = option[locale] || option.en;
              return (
                <option key={`${item.id}-${index}`} value={value}>
                  {value ||
                    (locale === "es"
                      ? `Opción ${index + 1}`
                      : `Option ${index + 1}`)}
                </option>
              );
            })}
          </select>
        ) : (
          <div
            className={`mt-3 ${
              presentation === "chips" ? "flex flex-wrap gap-2" : "space-y-2"
            }`}
          >
            {(item.options ?? []).map((option, index) => {
              const value = option[locale] || option.en;
              const isChecked =
                item.type === "single_choice"
                  ? answers[item.id] === value
                  : Array.isArray(answers[item.id]) &&
                    answers[item.id].includes(value);
              return (
                <label
                  key={`${item.id}-${index}`}
                  className={`flex cursor-pointer items-center gap-2 text-sm ${
                    presentation === "chips"
                      ? `rounded-full border px-4 py-2 ${
                          isChecked
                            ? "border-slate-900 bg-slate-100"
                            : "border-slate-300 bg-white"
                        }`
                      : "rounded-lg border border-slate-300 px-4 py-3"
                  }`}
                >
                  <input
                    type={item.type === "single_choice" ? "radio" : "checkbox"}
                    name={`preview-${item.id}`}
                    checked={isChecked}
                    onChange={() => {
                      if (item.type === "single_choice") {
                        onAnswerChange(item.id, value);
                        return;
                      }
                      const answer = answers[item.id];
                      const current: string[] = Array.isArray(answer)
                        ? answer
                        : [];
                      onAnswerChange(
                        item.id,
                        current.includes(value)
                          ? current.filter((answer) => answer !== value)
                          : [...current, value],
                      );
                    }}
                    className="accent-slate-900"
                  />
                  {value ||
                    (locale === "es"
                      ? `Opción ${index + 1}`
                      : `Option ${index + 1}`)}
                </label>
              );
            })}
          </div>
        );
      break;
    case "date":
      field = (() => {
        const format = item.settings?.dateFormat ?? "yyyy-mm-dd";
        const answerValue = answers[item.id];
        const answer = typeof answerValue === "string" ? answerValue : "";
        const placeholderByFormat: Record<string, string> = {
          "dd-mm-yyyy": "DD-MM-YYYY",
          "mm-dd-yyyy": "MM-DD-YYYY",
          "mm-yyyy": "MM-YYYY",
          "yyyy-mm-dd": "YYYY-MM-DD",
        };
        const patternByFormat: Record<string, string> = {
          "dd-mm-yyyy": "\\d{2}-\\d{2}-\\d{4}",
          "mm-dd-yyyy": "\\d{2}-\\d{2}-\\d{4}",
          "mm-yyyy": "\\d{2}-\\d{4}",
          "yyyy-mm-dd": "\\d{4}-\\d{2}-\\d{2}",
        };
        const parsedDate =
          item.settings?.showAge === "true" && answer
            ? new Date(answer)
            : null;
        const computedAge =
          parsedDate && !Number.isNaN(parsedDate.getTime())
            ? Math.max(
                0,
                Math.floor(
                  (Date.now() - parsedDate.getTime()) /
                    (365.25 * 24 * 60 * 60 * 1000),
                ),
              )
            : null;
        return (
          <div className="space-y-2">
            <input
              type="text"
              inputMode="numeric"
            maxLength={format === "mm-yyyy" ? 7 : 10}
            pattern={patternByFormat[format] ?? patternByFormat["yyyy-mm-dd"]}
            placeholder={
              item.settings?.placeholder ||
              placeholderByFormat[format] ||
              placeholderByFormat["yyyy-mm-dd"]
            }
            value={formatDateAnswer(answer, format)}
            onChange={(event) => onAnswerChange(item.id, event.target.value)}
            className={`${fieldClassName} ${presentation === "compact" ? "max-w-xs" : ""}`}
          />
            {computedAge !== null && (
              <div className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                <span>{locale === "es" ? "Edad:" : "Age:"}</span>
                <span className="font-semibold text-slate-900">
                  {computedAge} {locale === "es" ? "años" : "years"}
                </span>
              </div>
            )}
          </div>
        );
      })();
      break;
    case "height_weight":
      field = (
        <div
          className={`grid gap-3 ${presentation === "side_by_side" && !isMobile ? "sm:grid-cols-2" : "grid-cols-1"}`}
        >
          {[
            locale === "es" ? "Estatura" : "Height",
            locale === "es" ? "Peso" : "Weight",
          ].map((name, index) => (
            <label key={name} className="block text-sm text-slate-700">
              {name}
              <input
                type="number"
                value={
                  typeof answers[item.id] === "string"
                    ? ((answers[item.id] as string).split("|")[index] ?? "")
                    : ""
                }
                onChange={(event) => {
                  const values =
                    typeof answers[item.id] === "string"
                      ? (answers[item.id] as string).split("|")
                      : ["", ""];
                  values[index] = event.target.value;
                  onAnswerChange(item.id, values.join("|"));
                }}
                className={fieldClassName}
              />
            </label>
          ))}
        </div>
      );
      break;
    case "medication_list":
      field =
        presentation === "compact" ? (
          <input
            type="text"
            placeholder={
              item.settings?.placeholder ||
              (locale === "es"
                ? "Enumera tus medicamentos actuales"
                : "List your current medications")
            }
            value={typeof answers[item.id] === "string" ? answers[item.id] : ""}
            onChange={(event) => onAnswerChange(item.id, event.target.value)}
            className={fieldClassName}
          />
        ) : presentation === "text_area" ? (
          <textarea
            rows={3}
            placeholder={
              item.settings?.placeholder ||
              (locale === "es"
                ? "Enumera tus medicamentos actuales"
                : "List your current medications")
            }
            value={typeof answers[item.id] === "string" ? answers[item.id] : ""}
            onChange={(event) => onAnswerChange(item.id, event.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />
        ) : (
          <MedicationListField
            item={item}
            locale={locale}
            answer={answers[item.id]}
            onAnswerChange={onAnswerChange}
            fieldClassName={fieldClassName}
            isMobile={isMobile}
          />
        );
      break;
    case "file_upload":
      field = (
        <label
          className={`mt-2 block cursor-pointer rounded-lg border border-dashed border-slate-300 text-sm ${
            presentation === "dropzone"
              ? "bg-slate-50 p-6 text-center"
              : "w-fit bg-white px-4 py-3"
          }`}
        >
          <span>
            {locale === "es" ? "Seleccionar archivo" : "Choose a file"}
          </span>
          <input type="file" className="sr-only" aria-label={label} />
        </label>
      );
      break;
    case "signature":
      field = (
        <div
          className={
            presentation === "declaration"
              ? "mt-2 rounded-lg border border-slate-200 bg-slate-50 p-4"
              : ""
          }
        >
          {presentation === "declaration" && (
            <p className="text-sm text-slate-700">
              {locale === "es"
                ? "Confirmo que la información es correcta."
                : "I confirm that the information above is accurate."}
            </p>
          )}
          <input
            type="text"
            placeholder={
              locale === "es"
                ? "Escribe tu nombre completo"
                : "Type your full name"
            }
            value={typeof answers[item.id] === "string" ? answers[item.id] : ""}
            onChange={(event) => onAnswerChange(item.id, event.target.value)}
            className={`${fieldClassName} ${presentation === "declaration" ? "border-0 border-b border-slate-400 bg-transparent px-0 shadow-none" : ""}`}
          />
        </div>
      );
      break;
  }

  return (
    <div>
      <label className="block text-sm font-medium text-slate-900">
        {label}
        {item.required && <span className="ml-1 text-rose-600">*</span>}
      </label>
      {helpText && <p className="mt-1 text-sm text-slate-500">{helpText}</p>}
      {field}
    </div>
  );
}

function answerMatches(
  answer: string | string[] | undefined,
  expected: string,
) {
  const cond = expected.trim();
  if (!cond) return false;

  if (Array.isArray(answer)) {
    if (cond.startsWith("!=") || cond.startsWith("!")) {
      const target = cond.replace(/^(!=|!)\s*/, "");
      return !answer.includes(target);
    }
    return answer.includes(cond);
  }

  const val = (answer ?? "").trim();
  if (!val) return false;

  const numMatch = cond.match(/^(>=|<=|!=|>|<)\s*(.+)$/);
  if (numMatch) {
    const [, op, rhsRaw] = numMatch;
    const rhs = rhsRaw.trim();
    if (op === "!=") return val.toLowerCase() !== rhs.toLowerCase();
    const lhsNum = Number(val);
    const rhsNum = Number(rhs);
    if (Number.isFinite(lhsNum) && Number.isFinite(rhsNum)) {
      if (op === ">=") return lhsNum >= rhsNum;
      if (op === "<=") return lhsNum <= rhsNum;
      if (op === ">") return lhsNum > rhsNum;
      if (op === "<") return lhsNum < rhsNum;
    }
    return false;
  }

  if (cond.startsWith("!")) {
    const target = cond.slice(1).trim();
    return val.toLowerCase() !== target.toLowerCase();
  }

  return val.toLowerCase() === cond.toLowerCase();
}

type PreviewSection = {
  id: string;
  label: BuilderItem["label"];
  helpText: BuilderItem["helpText"];
  subformName: BuilderItem["label"];
  displayCondition?: BuilderItem["displayCondition"];
  items: BuilderItem[];
};

function getPreviewSections(items: BuilderItem[]): PreviewSection[] {
  const sections: PreviewSection[] = [];
  let currentSection: PreviewSection | null = null;

  for (const item of items) {
    if (item.type === "section") {
      if (currentSection) sections.push(currentSection);
      currentSection = {
        id: item.id,
        label: item.label,
        helpText: item.helpText,
        displayCondition: item.displayCondition,
        subformName: {
          en: item.settings?.subformName_en ?? item.settings?.subformName ?? "",
          es: item.settings?.subformName_es ?? item.settings?.subformName ?? "",
        },
        items: [],
      };
      continue;
    }

    if (!currentSection) {
      currentSection = {
        id: "general",
        label: { en: "General", es: "General" },
        helpText: { en: "", es: "" },
        subformName: { en: "", es: "" },
        items: [],
      };
    }
    currentSection.items.push(item);
  }

  if (currentSection) sections.push(currentSection);
  return sections.length
    ? sections
    : [
        {
          id: "general",
          label: { en: "General", es: "General" },
          helpText: { en: "", es: "" },
          subformName: { en: "", es: "" },
          items: [],
        },
      ];
}

function getDisplayAnswerOptions(item: BuilderItem, locale: BuilderLocale) {
  if (item.type === "yes_no") {
    return locale === "es" ? ["Sí", "No"] : ["Yes", "No"];
  }
  if (item.type === "single_choice" || item.type === "multiple_choice") {
    return (item.options ?? [])
      .map((option) => option[locale] || option.en)
      .filter(Boolean);
  }
  return [];
}

function screeningBadge(item: BuilderItem) {
  if (item.type === "section" || item.screeningAction === "none") return null;
  const cond = item.screeningCondition || "Condition";
  if (item.screeningAction === "auto_decline") {
    return {
      text: `Screening:${cond} — Auto-decline`,
      className: "border-rose-200 bg-rose-50 text-rose-700",
    };
  }
  if (item.screeningAction === "visit_required") {
    return {
      text: `Screening:${cond} — Visit required`,
      className: "border-amber-200 bg-amber-50 text-amber-800",
    };
  }
  return {
    text: `Screening:${cond} — Flag for provider`,
    className: "border-slate-200 bg-slate-100 text-slate-700",
  };
}

export function FormBuilderPage({
  formId,
  initialCategory = "PATIENT_INTAKE",
}: {
  formId: string;
  initialCategory?: FormCategory;
}) {
  const router = useRouter();
  const isNewForm = formId === "new";
  const initialDocument = withDefaultPresentations(
    isNewForm
      ? {
          id: "new",
          title: "Untitled form",
          draftLabel: "Unsaved changes",
          publishedMeta: "Not yet published",
          versionNumber: 1,
          estimatedMinutes: 4,
          items: [],
        }
      : FALLBACK_DOC,
  );
  const [doc, setDoc] = useState<FormBuilderDocument>(initialDocument);
  const [savedDoc, setSavedDoc] =
    useState<FormBuilderDocument>(initialDocument);
  const [savedFormId, setSavedFormId] = useState<string | null>(
    isNewForm ? null : formId,
  );
  const [formCategory] = useState<FormCategory>(initialCategory);
  const [discardChanges, setDiscardChanges] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(
    null,
  );
  const [initialLoadComplete, setInitialLoadComplete] = useState(isNewForm);
  const [selectedId, setSelectedId] = useState<string>(
    FALLBACK_DOC.items[0].id,
  );
  const [locale, setLocale] = useState<BuilderLocale>("en");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewAnswers, setPreviewAnswers] = useState<
    Record<string, string | string[]>
  >({});
  const [previewErrors, setPreviewErrors] = useState<Record<string, string>>(
    {},
  );
  const [previewStepIndex, setPreviewStepIndex] = useState(0);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
    "desktop",
  );
  const [previewStepsOpen, setPreviewStepsOpen] = useState(true);
  const [previewSubmitted, setPreviewSubmitted] = useState(false);
  const [previewHardStop, setPreviewHardStop] = useState<string | null>(null);
  const [versionHistoryOpen, setVersionHistoryOpen] = useState(false);
  const [versionHistory, setVersionHistory] = useState<
    FormVersionHistoryItem[]
  >([]);
  const [isLoadingVersionHistory, setIsLoadingVersionHistory] = useState(false);
  const [versionHistoryError, setVersionHistoryError] = useState("");
  const [versionPreview, setVersionPreview] =
    useState<FormBuilderDocument | null>(null);
  const [versionPreviewAnswers, setVersionPreviewAnswers] = useState<
    Record<string, string | string[]>
  >({});
  const [deletingVersionId, setDeletingVersionId] = useState<string | null>(
    null,
  );
  const [isVersionActionPending, setIsVersionActionPending] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [banner, setBanner] = useState<string>("");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (isNewForm) return;
    const controller = new AbortController();
    fetchFormBuilder(formId, controller.signal)
      .then((loaded) => {
        const normalized = withDefaultPresentations(loaded);
        setDoc(normalized);
        setSavedDoc(normalized);
        setInitialLoadComplete(true);
        if (normalized.items[0]) setSelectedId(normalized.items[0].id);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Unable to load form draft.",
        );
      });
    return () => controller.abort();
  }, [formId, isNewForm]);

  const questionCount = useMemo(
    () => doc.items.filter((i) => !["section", "note"].includes(i.type)).length,
    [doc.items],
  );
  const hasUnsavedChanges =
    initialLoadComplete &&
    (savedFormId === null || JSON.stringify(doc) !== JSON.stringify(savedDoc));

  function navigateBack() {
    if (hasUnsavedChanges) {
      setPendingNavigation("/clinic/forms");
      setDiscardChanges(true);
      return;
    }
    router.push("/clinic/forms");
  }

  const selectedItem = useMemo(
    () => doc.items.find((i) => i.id === selectedId) ?? doc.items[0] ?? null,
    [doc.items, selectedId],
  );
  const previewSections = useMemo(
    () =>
      getPreviewSections(doc.items).filter((section) =>
        matchesDisplayCondition(
          {
            id: section.id,
            type: "section",
            label: section.label,
            helpText: section.helpText,
            required: false,
            displayCondition: section.displayCondition,
            screeningAction: "none",
            screeningCondition: "",
          } as BuilderItem,
          previewAnswers,
        ),
      ),
    [doc.items, previewAnswers],
  );
  const currentPreviewStepIndex = Math.min(
    previewStepIndex,
    previewSections.length - 1,
  );
  const currentPreviewStep = previewSections[currentPreviewStepIndex];
  const previewScrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    previewScrollRef.current?.scrollTo({ top: 0 });
  }, [currentPreviewStepIndex]);

  function addItem(type: QuestionType) {
    const spec = PALETTE.find((p) => p.type === type)!;
    const newItem: BuilderItem = {
      // eslint-disable-next-line react-hooks/purity
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      label: { en: spec.defaultTitle, es: spec.defaultTitle },
      helpText: { en: "", es: "" },
      required: type !== "section" && type !== "note",
      options:
        type === "single_choice" || type === "multiple_choice"
          ? [
              { en: "Option 1", es: "Opción 1" },
              { en: "Option 2", es: "Opción 2" },
            ]
          : undefined,
      screeningCondition: "",
      screeningAction: "none",
      settings: { presentation: getDefaultPresentation(type) },
    };

    setDoc((prev) => ({ ...prev, items: [...prev.items, newItem] }));
    setSelectedId(newItem.id);
    setBanner("");
  }

  function moveItem(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= doc.items.length) return;
    setDoc((prev) => {
      const next = [...prev.items];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, items: next };
    });
  }

  function removeItem(id: string) {
    setDoc((prev) => {
      const next = prev.items.filter((item) => item.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id ?? "");
      }
      return { ...prev, items: next };
    });
  }

  function updateSelected(updater: (item: BuilderItem) => BuilderItem) {
    if (!selectedItem) return;
    setDoc((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === selectedItem.id ? updater(item) : item,
      ),
    }));
  }

  function validatePreviewStep(stepIndex: number): boolean {
    const step = previewSections[stepIndex];
    if (!step) return true;
    const nextErrors: Record<string, string> = {};
    for (const item of step.items) {
      if (
        item.displayCondition &&
        !answerMatches(
          previewAnswers[item.displayCondition.questionId],
          item.displayCondition.value,
        )
      ) {
        continue;
      }
      const err = validatePreviewQuestion(
        item,
        previewAnswers[item.id],
        locale,
      );
      if (err) {
        nextErrors[item.id] = err;
      }
    }
    setPreviewErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setPreviewHardStop(null);
      return false;
    }

    for (const item of step.items) {
      if (!matchesDisplayCondition(item, previewAnswers)) continue;
      if (
        item.screeningAction === "auto_decline" &&
        answerMatches(
          previewAnswers[item.id],
          item.screeningCondition || "Yes",
        )
      ) {
        setPreviewHardStop(
          locale === "es"
            ? "No podemos continuar: según tus respuestas, este tratamiento no es seguro o elegible en este momento. Consulta a un proveedor en persona."
            : "Unable to continue: based on your answers, this treatment is not safe or eligible right now. Please consult a provider in person.",
        );
        return false;
      }
    }
    setPreviewHardStop(null);
    return true;
  }

  function setPreviewAnswer(questionId: string, value: string | string[]) {
    setPreviewHardStop(null);
    setPreviewErrors((current) => {
      if (!current[questionId]) return current;
      const next = { ...current };
      delete next[questionId];
      return next;
    });
    setPreviewAnswers((current) => {
      const next = { ...current, [questionId]: value };
      const changedIndex = doc.items.findIndex(
        (item) => item.id === questionId,
      );
      for (const item of doc.items.slice(changedIndex + 1)) {
        if (
          item.displayCondition?.questionId === questionId &&
          !answerMatches(value, item.displayCondition.value)
        ) {
          delete next[item.id];
        }
      }
      return next;
    });
  }

  function updateSetting(key: string, value: string) {
    updateSelected((item) => ({
      ...item,
      settings: { ...item.settings, [key]: value },
    }));
  }

  function addChoiceOption() {
    updateSelected((item) => ({
      ...item,
      options: [...(item.options ?? []), { en: "", es: "" }],
    }));
  }

  function updateChoiceOption(index: number, value: string) {
    updateSelected((item) => ({
      ...item,
      options: (item.options ?? []).map((option, optionIndex) =>
        optionIndex === index ? { ...option, [locale]: value } : option,
      ),
    }));
  }

  function removeChoiceOption(index: number) {
    updateSelected((item) => ({
      ...item,
      options: (item.options ?? []).filter(
        (_, optionIndex) => optionIndex !== index,
      ),
    }));
  }

  async function handleSaveDraft(): Promise<boolean> {
    setIsSaving(true);
    setError("");
    setBanner("");
    try {
      if (!savedFormId) {
        const saved = await createFormDraft(doc.title, formCategory, doc);
        const createdId = saved.id;
        setSavedFormId(createdId);
        window.history.replaceState(
          null,
          "",
          `/clinic/forms/${encodeURIComponent(createdId)}`,
        );
        setDoc(saved);
        setSavedDoc(saved);
        setBanner("Draft saved.");
        return true;
      }
      const saved = await saveFormDraft(savedFormId, doc);
      setDoc(saved);
      setSavedDoc(saved);
      setBanner("Draft saved.");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save draft.");
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function handlePublish(): Promise<boolean> {
    setIsPublishing(true);
    setError("");
    setBanner("");
    try {
      if (!savedFormId) {
        const published = await createAndPublishForm(
          doc.title,
          formCategory,
          doc,
        );
        setSavedFormId(published.id);
        window.history.replaceState(
          null,
          "",
          `/clinic/forms/${encodeURIComponent(published.id)}`,
        );
        setDoc(published);
        setSavedDoc(published);
        setBanner(`Published v${published.versionNumber}.`);
        return true;
      }
      const saved = await saveFormDraft(savedFormId, doc);
      const published = await publishFormVersion(savedFormId, saved);
      setDoc(published);
      setSavedDoc(published);
      setBanner(`Published v${published.versionNumber}.`);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish form.");
      return false;
    } finally {
      setIsPublishing(false);
    }
  }

  async function openVersionHistory() {
    if (!savedFormId) return;
    setVersionHistoryError("");
    setVersionPreview(null);
    setDeletingVersionId(null);
    if (hasUnsavedChanges) {
      const saved = await handleSaveDraft();
      if (!saved) return;
    }
    setVersionHistoryOpen(true);
    setIsLoadingVersionHistory(true);
    try {
      setVersionHistory(await fetchFormVersionHistory(savedFormId));
    } catch (err) {
      setVersionHistoryError(
        err instanceof Error ? err.message : "Unable to load version history.",
      );
    } finally {
      setIsLoadingVersionHistory(false);
    }
  }

  async function viewVersion(versionId: string) {
    if (!savedFormId) return;
    setVersionHistoryError("");
    setIsVersionActionPending(true);
    try {
      const historicalDocument = await fetchFormVersion(savedFormId, versionId);
      setVersionPreview(withDefaultPresentations(historicalDocument));
      setVersionPreviewAnswers({});
    } catch (err) {
      setVersionHistoryError(
        err instanceof Error ? err.message : "Unable to load this version.",
      );
    } finally {
      setIsVersionActionPending(false);
    }
  }

  async function editVersion(versionId: string) {
    if (!savedFormId) return;
    setVersionHistoryError("");
    setIsVersionActionPending(true);
    try {
      const restoredDocument = withDefaultPresentations(
        await restoreFormVersion(savedFormId, versionId),
      );
      setDoc(restoredDocument);
      setSavedDoc(restoredDocument);
      if (restoredDocument.items[0]) {
        setSelectedId(restoredDocument.items[0].id);
      }
      setPreviewAnswers({});
      setPreviewOpen(false);
      setVersionHistoryOpen(false);
      setVersionPreview(null);
      setBanner(`Restored as draft v${restoredDocument.versionNumber}.`);
    } catch (err) {
      setVersionHistoryError(
        err instanceof Error ? err.message : "Unable to restore this version.",
      );
    } finally {
      setIsVersionActionPending(false);
    }
  }

  async function confirmDeleteVersion(versionId: string) {
    if (!savedFormId) return;
    setVersionHistoryError("");
    setIsVersionActionPending(true);
    try {
      await deleteFormVersion(savedFormId, versionId);
      setVersionHistory((current) =>
        current.filter((version) => version.id !== versionId),
      );
      setDeletingVersionId(null);
      if (versionPreview?.id === versionId) setVersionPreview(null);
    } catch (err) {
      setVersionHistoryError(
        err instanceof Error ? err.message : "Unable to delete this version.",
      );
    } finally {
      setIsVersionActionPending(false);
    }
  }

  let questionNumber = 0;

  return (
    <div className="min-h-screen bg-slate-50/70 px-3 py-5 sm:px-6 text-slate-900">
      {/* Top header */}
      <header className="mx-auto flex flex-wrap items-start justify-between gap-4 pb-5">
        <div>
          <button
            type="button"
            onClick={navigateBack}
            className="text-[12px] font-medium text-slate-500 hover:text-slate-900"
          >
            ← Forms
          </button>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <label className="sr-only" htmlFor="form-title">
              Form name
            </label>
            <input
              id="form-title"
              type="text"
              value={doc.title}
              onChange={(event) =>
                setDoc((current) => ({ ...current, title: event.target.value }))
              }
              placeholder="Form name"
              maxLength={150}
              className="w-full max-w-xl border-0 bg-transparent p-0 text-[22px] font-semibold tracking-tight text-slate-900 placeholder:text-slate-400 focus:ring-0 focus:outline-none"
            />
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
              {doc.draftLabel}
            </span>
          </div>
          <p className="mt-0.5 text-[12px] text-slate-500">
            {doc.publishedMeta}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openVersionHistory}
            disabled={isSaving || isLoadingVersionHistory}
            className="h-9 rounded-md border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            {isLoadingVersionHistory ? "Loading versions…" : "Version history"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (previewOpen) {
                setPreviewOpen(false);
              } else {
                setPreviewStepIndex(0);
                setPreviewOpen(true);
              }
            }}
            className="h-9 rounded-md border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-800 hover:bg-slate-50"
          >
            {previewOpen ? "Back to editor" : "Preview as patient"}
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={isSaving}
            className="h-9 rounded-md border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            {isSaving ? "Saving…" : "Save draft"}
          </button>
          <button
            type="button"
            onClick={handlePublish}
            disabled={isPublishing}
            className="h-9 rounded-md bg-slate-900 px-4 text-[13px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {isPublishing ? "Publishing…" : `Publish v${doc.versionNumber}`}
          </button>
        </div>
      </header>

      {(error || banner) && (
        <div className="mx-auto mb-4 ">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2 text-[12px] text-rose-700"
            >
              {error}
            </div>
          )}
          {banner && (
            <div
              role="status"
              className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-[12px] text-emerald-800"
            >
              {banner}
            </div>
          )}
        </div>
      )}

      {discardChanges && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDiscardChanges(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="unsaved-changes-title"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <h2
              id="unsaved-changes-title"
              className="text-lg font-semibold text-slate-900"
            >
              You have unsaved changes
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Save your changes as a draft or publish them before leaving.
              Cancel keeps you in the editor.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setDiscardChanges(false)}
                className="h-9 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setDoc(savedDoc);
                  setDiscardChanges(false);
                  setError("");
                  if (pendingNavigation) router.push(pendingNavigation);
                }}
                className="h-9 rounded-md border border-rose-200 bg-white px-4 text-sm font-medium text-rose-700 hover:bg-rose-50"
              >
                Discard changes
              </button>
              <button
                type="button"
                disabled={isSaving || isPublishing}
                onClick={async () => {
                  const saved = await handleSaveDraft();
                  if (saved) {
                    setDiscardChanges(false);
                    if (pendingNavigation) router.push(pendingNavigation);
                  }
                }}
                className="h-9 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                {isSaving ? "Saving…" : "Save draft"}
              </button>
              <button
                type="button"
                disabled={isSaving || isPublishing}
                onClick={async () => {
                  const published = await handlePublish();
                  if (published) {
                    setDiscardChanges(false);
                    if (pendingNavigation) router.push(pendingNavigation);
                  }
                }}
                className="h-9 rounded-md bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {isPublishing ? "Publishing…" : "Publish"}
              </button>
            </div>
            {error && (
              <p role="alert" className="mt-3 text-sm text-rose-700">
                {error}
              </p>
            )}
          </section>
        </div>
      )}

      {versionHistoryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6"
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !isVersionActionPending
            ) {
              setVersionHistoryOpen(false);
              setVersionPreview(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="form-version-history-title"
            className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="form-version-history-title"
                  className="text-lg font-semibold text-slate-900"
                >
                  {versionPreview ? "Version preview" : "Form version history"}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {versionPreview
                    ? `${versionPreview.title} · v${versionPreview.versionNumber}`
                    : `Saved versions for ${doc.title || "this form"}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setVersionHistoryOpen(false);
                  setVersionPreview(null);
                }}
                disabled={isVersionActionPending}
                aria-label="Close version history"
                className="rounded-md px-2 py-1 text-xl leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
              >
                ×
              </button>
            </div>

            {versionHistoryError && (
              <div
                role="alert"
                className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700"
              >
                {versionHistoryError}
              </div>
            )}

            {versionPreview ? (
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setVersionPreview(null)}
                  className="mb-4 text-sm font-medium text-slate-700 hover:text-slate-950"
                >
                  ← Back to versions
                </button>
                <div className="rounded-lg border border-slate-200 bg-white p-5 sm:p-8">
                  <div className="mb-7 border-b border-slate-200 pb-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {locale === "es"
                        ? "Vista previa histórica"
                        : "Historical preview"}
                    </p>
                    <h3 className="mt-2 text-xl font-semibold text-slate-900">
                      {versionPreview.title}
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {versionPreview.items.map((item) => {
                      const condition = item.displayCondition;
                      if (
                        condition &&
                        !answerMatches(
                          versionPreviewAnswers[condition.questionId],
                          condition.value,
                        )
                      ) {
                        return null;
                      }
                      return (
                        <div
                          key={item.id}
                          className={
                            item.settings?.width === "half"
                              ? "sm:col-span-1"
                              : "sm:col-span-2"
                          }
                        >
                          {renderPatientQuestion(
                            item,
                            locale,
                            versionPreviewAnswers,
                            (questionId, value) =>
                              setVersionPreviewAnswers((current) => ({
                                ...current,
                                [questionId]: value,
                              })),
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : isLoadingVersionHistory ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Loading version history…
              </p>
            ) : versionHistory.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                No saved versions found.
              </p>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-190 border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                      <th className="px-3 py-3 font-medium">Version</th>
                      <th className="px-3 py-3 font-medium">Status</th>
                      <th className="px-3 py-3 font-medium">Date</th>
                      <th className="px-3 py-3 font-medium">Edited by</th>
                      <th className="px-3 py-3 font-medium">Questions</th>
                      <th className="px-3 py-3 font-medium">Responses</th>
                      <th className="px-3 py-3 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {versionHistory.map((version) => {
                      const versionDate =
                        version.publishedAt ?? version.updatedAt;
                      const dateLabel = new Intl.DateTimeFormat(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(versionDate));
                      const statusLabel =
                        version.status === "PUBLISHED" &&
                        version.isLatestPublished
                          ? "Published · current"
                          : version.status.charAt(0) +
                            version.status.slice(1).toLowerCase();
                      return (
                        <tr
                          key={version.id}
                          className="border-b border-slate-100 last:border-0"
                        >
                          <td className="px-3 py-3 font-semibold text-slate-900">
                            v{version.versionNumber}
                          </td>
                          <td className="px-3 py-3">
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                              {statusLabel}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-slate-600">
                            {dateLabel}
                          </td>
                          <td className="px-3 py-3 text-slate-600">
                            {version.editedBy}
                          </td>
                          <td className="px-3 py-3 text-slate-600">
                            {version.questionCount}
                          </td>
                          <td className="px-3 py-3 text-slate-600">
                            {version.submissionsCount}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex justify-end gap-2">
                              {deletingVersionId === version.id ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setDeletingVersionId(null)}
                                    disabled={isVersionActionPending}
                                    className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      confirmDeleteVersion(version.id)
                                    }
                                    disabled={isVersionActionPending}
                                    className="rounded-md bg-rose-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-800 disabled:opacity-50"
                                  >
                                    {isVersionActionPending
                                      ? "Deleting…"
                                      : "Confirm"}
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => viewVersion(version.id)}
                                    disabled={isVersionActionPending}
                                    className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                  >
                                    View
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => editVersion(version.id)}
                                    disabled={
                                      isVersionActionPending || !version.canEdit
                                    }
                                    className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeletingVersionId(version.id)
                                    }
                                    disabled={
                                      isVersionActionPending ||
                                      !version.canDelete
                                    }
                                    title={
                                      version.canDelete
                                        ? "Delete this version"
                                        : version.submissionsCount > 0
                                          ? "Versions used by patient submissions cannot be deleted"
                                          : version.isUsedByProgram
                                            ? "Versions used by a program cannot be deleted"
                                            : "The last remaining version cannot be deleted"
                                    }
                                    className="rounded-md border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {previewOpen ? (
        /* Patient screen: a framed display with its own scroll area and footer */
        <div
          className={`mx-auto flex h-[calc(100dvh-7rem)] min-h-[28rem] w-full flex-col overflow-hidden rounded-2xl border-[6px] border-slate-800 bg-slate-50 shadow-2xl transition-all sm:rounded-3xl sm:border-[12px] ${
            previewDevice === "mobile" ? "max-w-[390px]" : "max-w-7xl"
          }`}
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2 text-xs">
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setPreviewDevice("desktop")}
                className={`rounded px-2.5 py-1 font-medium ${
                  previewDevice === "desktop"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Desktop
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewDevice("mobile");
                  setPreviewStepsOpen(false);
                }}
                className={`rounded px-2.5 py-1 font-medium ${
                  previewDevice === "mobile"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Mobile
              </button>
            </div>
            {!previewSubmitted && (
              <button
                type="button"
                onClick={() => setPreviewStepsOpen((v) => !v)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
              >
                {previewStepsOpen
                  ? locale === "es"
                    ? "Ocultar temas"
                    : "Hide topics"
                  : locale === "es"
                    ? "Temas de salud"
                    : "Health topics"}
              </button>
            )}
          </div>

          <div
            ref={previewScrollRef}
            className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6"
          >
          {previewSubmitted ? (
            <div className="mx-auto my-8 max-w-md rounded-xl border border-emerald-200 bg-white p-6 text-center shadow-sm">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-700">
                ✓
              </div>
              <h2 className="text-lg font-semibold text-slate-900">
                {locale === "es"
                  ? "Formulario completado (Vista previa)"
                  : "Form completed (Preview)"}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {locale === "es"
                  ? "Todas las validaciones pasaron correctamente. En modo vista previa, las respuestas no se guardan."
                  : "All validations passed. In preview mode, patient responses are not saved."}
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewSubmitted(false);
                    setPreviewStepIndex(0);
                    setPreviewAnswers({});
                    setPreviewErrors({});
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                >
                  {locale === "es" ? "Reiniciar vista previa" : "Restart preview"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewSubmitted(false);
                    setPreviewOpen(false);
                  }}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                  {locale === "es" ? "Volver al editor" : "Back to editor"}
                </button>
              </div>
            </div>
          ) : (
          <div
            className={`grid gap-6 ${
              previewDevice === "desktop" && previewStepsOpen
                ? "lg:grid-cols-[minmax(0,1fr)_260px]"
                : "grid-cols-1"
            }`}
          >
            <main className="min-w-0">
              <button
                type="button"
                onClick={() =>
                  currentPreviewStepIndex > 0
                    ? setPreviewStepIndex(currentPreviewStepIndex - 1)
                    : setPreviewOpen(false)
                }
                className="mb-7 text-sm font-medium text-slate-700 hover:text-slate-950"
              >
                ← {locale === "es" ? "Atrás" : "Back"}
              </button>
              <div className="mb-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {doc.title ||
                    (locale === "es" ? "Formulario" : "Patient form")}
                </p>
                {currentPreviewStep.subformName[locale] && (
                  <p className="mt-2 text-sm font-medium text-slate-600">
                    {currentPreviewStep.subformName[locale]}
                  </p>
                )}
                <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                  {currentPreviewStep.label[locale] ||
                    currentPreviewStep.label.en ||
                    (locale === "es" ? "Sección" : "Section")}
                </h1>
                {currentPreviewStep.helpText[locale] && (
                  <p className="mt-2 text-sm text-slate-600">
                    {currentPreviewStep.helpText[locale]}
                  </p>
                )}
                <p className="mt-2 text-sm text-slate-500">
                  {locale === "es"
                    ? `Paso ${currentPreviewStepIndex + 1} de ${previewSections.length}`
                    : `Step ${currentPreviewStepIndex + 1} of ${previewSections.length}`}
                </p>
                <div className="mt-4 inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setLocale("en")}
                    aria-pressed={locale === "en"}
                    className={`rounded px-3 py-1.5 font-medium ${locale === "en" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"}`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocale("es")}
                    aria-pressed={locale === "es"}
                    className={`rounded px-3 py-1.5 font-medium ${locale === "es" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"}`}
                  >
                    Español
                  </button>
                </div>
              </div>

              {previewHardStop && (
                <div
                  role="alert"
                  className="mb-4 rounded-lg border border-rose-300 bg-rose-50 p-4 text-sm font-medium text-rose-900"
                >
                  {previewHardStop}
                </div>
              )}

              <form
                onSubmit={(event) => event.preventDefault()}
                className={`grid grid-cols-1 gap-3 ${
                  previewDevice === "mobile" ? "" : "sm:grid-cols-2"
                }`}
              >
                {currentPreviewStep.items.map((item) => {
                  if (!matchesDisplayCondition(item, previewAnswers)) {
                    return null;
                  }
                  const itemError = previewErrors[item.id];
                  return (
                    <div
                      key={item.id}
                      className={`rounded-lg border bg-white p-4 sm:p-5 ${
                        itemError ? "border-rose-400 ring-1 ring-rose-200" : "border-slate-200"
                      } ${
                        previewDevice === "mobile"
                          ? "col-span-1"
                          : item.settings?.width === "half"
                            ? "sm:col-span-1"
                            : "sm:col-span-2"
                      }`}
                    >
                      {renderPatientQuestion(
                        item,
                        locale,
                        previewAnswers,
                        setPreviewAnswer,
                        previewDevice === "mobile",
                        doc.items,
                      )}
                      {item.settings?.afterText && (
                        <p className="mt-2 text-xs text-slate-600">
                          {evaluateAfterTextTemplate(
                            item.settings.afterText,
                            doc.items,
                            previewAnswers,
                          )}
                        </p>
                      )}
                      {item.screeningAction &&
                        item.screeningAction !== "none" &&
                        answerMatches(
                          previewAnswers[item.id],
                          item.screeningCondition || "Yes",
                        ) && (
                          <div
                            className={`mt-2.5 rounded-md border px-3 py-2 text-xs font-medium ${
                              item.screeningAction === "auto_decline"
                                ? "border-rose-200 bg-rose-50 text-rose-800"
                                : item.screeningAction === "visit_required"
                                  ? "border-amber-200 bg-amber-50 text-amber-800"
                                  : "border-sky-200 bg-sky-50 text-sky-800"
                            }`}
                          >
                            {item.screeningAction === "auto_decline"
                              ? locale === "es"
                                ? "Rechazo automático: esta respuesta no es elegible."
                                : "Auto-decline triggered: this answer is not eligible."
                              : item.screeningAction === "visit_required"
                                ? locale === "es"
                                  ? "Visita requerida: se necesitará una consulta en vivo."
                                  : "Visit required: a live provider visit will be required."
                                : locale === "es"
                                  ? "Marcado para revisión del proveedor."
                                  : "Flagged for provider review."}
                          </div>
                        )}
                      {itemError && (
                        <p
                          role="alert"
                          className="mt-2 text-xs font-medium text-rose-600"
                        >
                          {itemError}
                        </p>
                      )}
                    </div>
                  );
                })}
                {currentPreviewStep.items.length === 0 && (
                  <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500 sm:col-span-2">
                    {locale === "es"
                      ? "Esta sección aún no tiene preguntas."
                      : "This section has no questions yet."}
                  </p>
                )}
              </form>
            </main>

            {previewStepsOpen && (
              <aside
                className={
                  previewDevice === "mobile"
                    ? "absolute inset-y-0 right-0 z-20 w-64 overflow-y-auto border-l border-slate-200 bg-white p-3 shadow-xl"
                    : "h-fit rounded-lg border border-slate-200 bg-white p-3 lg:sticky lg:top-5"
                }
              >
              <h2 className="mb-2 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {locale === "es" ? "Temas de salud" : "Health topics"}
              </h2>
              <nav aria-label={locale === "es" ? "Secciones" : "Form sections"}>
                <ol className="space-y-1">
                  {previewSections.map((section, index) => (
                    <li key={section.id}>
                      <button
                        type="button"
                        aria-current={
                          index === currentPreviewStepIndex ? "step" : undefined
                        }
                        onClick={() => setPreviewStepIndex(index)}
                        className={`flex w-full items-center gap-3 rounded-md px-2.5 py-2.5 text-left text-sm ${
                          index === currentPreviewStepIndex
                            ? "bg-slate-100 font-semibold text-slate-900"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] ${
                            index < currentPreviewStepIndex
                              ? "border-emerald-700 bg-emerald-700 text-white"
                              : index === currentPreviewStepIndex
                                ? "border-slate-900 text-slate-900"
                                : "border-slate-300 text-transparent"
                          }`}
                        >
                          {index < currentPreviewStepIndex ? "✓" : ""}
                        </span>
                        <span>
                          {section.label[locale] ||
                            section.label.en ||
                            (locale === "es" ? "Sección" : "Section")}
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </nav>
              <p className="mt-3 border-t border-slate-100 px-2 pt-3 text-xs leading-relaxed text-slate-500">
                {locale === "es"
                  ? "Vista previa: las respuestas no se guardan ni se envían."
                  : "Preview only: answers are not saved or submitted."}
              </p>
            </aside>
            )}
          </div>
          )}

          </div>

          <footer
            className={`flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 bg-white px-4 py-3 ${
              previewDevice === "mobile"
                ? ""
                : "sm:flex-row sm:justify-end sm:px-6"
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setPreviewOpen(false);
                setBanner(
                  "Preview closed. Patient responses were not saved.",
                );
              }}
              className={`min-h-11 w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 ${
                previewDevice === "mobile" ? "" : "sm:w-auto sm:min-w-56"
              }`}
            >
              {locale === "es"
                ? "Guardar y terminar después"
                : "Save and finish later"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!validatePreviewStep(currentPreviewStepIndex)) {
                  previewScrollRef.current?.scrollTo({
                    top: 0,
                    behavior: "smooth",
                  });
                  return;
                }
                if (currentPreviewStepIndex < previewSections.length - 1) {
                  setPreviewStepIndex(currentPreviewStepIndex + 1);
                  return;
                }
                setPreviewSubmitted(true);
              }}
              className={`min-h-11 w-full rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 ${
                previewDevice === "mobile" ? "" : "sm:w-auto sm:min-w-56"
              }`}
            >
              {currentPreviewStepIndex < previewSections.length - 1
                ? locale === "es"
                  ? "Siguiente"
                  : "Next"
                : locale === "es"
                  ? "Enviar formulario"
                  : "Submit form"}
            </button>
          </footer>
        </div>
      ) : (
        /* Main 3-column builder */
        <div className="mx-auto grid grid-cols-1 items-start gap-5 lg:grid-cols-[210px_minmax(0,1fr)_330px]">
          {/* Left: Add a question */}
          <aside className="rounded-lg border border-slate-200 bg-white p-3.5">
            <h2 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Add a question
            </h2>
            <p className="mb-3 px-2 text-[11px] leading-relaxed text-slate-500">
              Sections become patient steps. Questions below a section belong to
              that step.
            </p>
            <div className="space-y-1">
              {PALETTE.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => addItem(item.type)}
                  className="flex w-full items-center gap-2.5 rounded-md border border-transparent px-2.5 py-2 text-left text-[13px] font-medium text-slate-700 hover:border-slate-200 hover:bg-slate-50"
                >
                  <span className="text-slate-400">+</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </aside>

          {/* Center: Question list */}
          <main className="max-h-[calc(100vh-6.5rem)] overflow-y-auto scrollbar-none rounded-lg border border-slate-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-[13px] font-semibold text-slate-800">
                {questionCount} {questionCount === 1 ? "question" : "questions"} ·
                about {Math.max(1, Math.round(questionCount / 4))}{" "}
                {Math.max(1, Math.round(questionCount / 4)) === 1
                  ? "minute"
                  : "minutes"}
              </p>

              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[12px]">
                <button
                  type="button"
                  onClick={() => setLocale("en")}
                  className={`rounded px-2.5 py-1 font-medium ${
                    locale === "en"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLocale("es")}
                  className={`rounded px-2.5 py-1 font-medium ${
                    locale === "es"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Español
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {doc.items.map((item, idx) => {
                const isSection = item.type === "section";
                const isNote = item.type === "note";
                const isUnderSection =
                  !isSection &&
                  doc.items.slice(0, idx).some((prev) => prev.type === "section");
                const isLastInSection =
                  isUnderSection &&
                  (idx === doc.items.length - 1 ||
                    doc.items[idx + 1]?.type === "section");
                const indexLabel = isSection
                  ? "§"
                  : isNote
                    ? "i"
                    : String(++questionNumber);
                const isSelected = selectedItem?.id === item.id;
                const badge = screeningBadge(item);

                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedId(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedId(item.id);
                      }
                    }}
                    className={`relative flex cursor-pointer items-start justify-between gap-4 rounded-lg border px-4 py-3.5 transition-colors ${
                      isUnderSection ? "ml-6" : ""
                    } ${
                      isSelected
                        ? "border-slate-900 ring-1 ring-slate-900"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {isUnderSection && (
                      <>
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute -left-3.5 -top-2.5 w-px bg-slate-200 ${
                            isLastInSection ? "bottom-1/2" : "bottom-0"
                          }`}
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -left-3.5 top-1/2 h-px w-3.5 bg-slate-200"
                        />
                      </>
                    )}
                    <div className="flex items-start gap-3.5">
                      <span className="mt-0.5 w-4 text-center text-[12px] font-medium text-slate-400">
                        {indexLabel}
                      </span>
                      <div>
                        <div className="text-[13px] font-semibold text-slate-900">
                          {item.label[locale] || item.label.en}
                          {item.required && (
                            <span className="ml-1 text-rose-500">*</span>
                          )}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                            {TYPE_BADGE_LABELS[item.type]}
                          </span>
                          {badge && (
                            <span
                              className={`rounded border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                            >
                              {badge.text}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1.5 text-[12px] text-slate-400"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        aria-label="Move up"
                        disabled={idx === 0}
                        onClick={() => moveItem(idx, -1)}
                        className="rounded px-1.5 py-0.5 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        aria-label="Move down"
                        disabled={idx === doc.items.length - 1}
                        onClick={() => moveItem(idx, 1)}
                        className="rounded px-1.5 py-0.5 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        aria-label="Delete item"
                        onClick={() => removeItem(item.id)}
                        className="rounded px-1.5 py-0.5 text-rose-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </main>

          {/* Right: Question settings */}
          <aside className="max-h-[calc(100vh-6.5rem)] overflow-y-auto scrollbar-none rounded-lg border border-slate-200 bg-white p-5 pt-0 lg:sticky lg:top-5">
            <h2 className="sticky top-0 -mx-5 mt-5 mb-4 border-b border-slate-100 bg-white px-5 py-3.5 text-[14px] font-semibold text-slate-900">
              Question settings
            </h2>
            {!selectedItem ? (
              <p className="mt-4 text-[12px] text-slate-500">
                Select a question or section to edit its settings.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    {selectedItem.type === "section"
                      ? "Section topic"
                      : selectedItem.type === "note"
                        ? "Note title"
                        : "Question"}
                  </label>
                  <input
                    type="text"
                    value={selectedItem.label[locale]}
                    onChange={(e) => {
                      const value = e.target.value;
                      updateSelected((item) => ({
                        ...item,
                        label: { ...item.label, [locale]: value },
                      }));
                    }}
                    className="mt-1.5 h-9 w-full rounded-md border border-slate-300 px-3 text-[13px] text-slate-900 focus:border-slate-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-[1fr_auto] items-end gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-slate-700">
                      Type
                    </label>
                    <select
                      value={selectedItem.type}
                      onChange={(e) => {
                        const nextType = e.target.value as QuestionType;
                        updateSelected((item) => ({
                          ...item,
                          type: nextType,
                          settings: {
                            ...item.settings,
                            presentation: getDefaultPresentation(nextType),
                          },
                          required:
                            nextType === "section" || nextType === "note"
                              ? false
                              : item.required,
                          options:
                            (nextType === "single_choice" ||
                              nextType === "multiple_choice") &&
                            !item.options?.length
                              ? [{ en: "Option 1", es: "Opción 1" }]
                              : item.options,
                        }));
                      }}
                      className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[13px] text-slate-900 focus:border-slate-500 focus:outline-none"
                    >
                      {PALETTE.map((p) => (
                        <option key={p.type} value={p.type}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pb-1">
                    <div className="text-[11px] font-medium text-slate-700">
                      Required
                    </div>
                    <label className="mt-1 inline-flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedItem.required}
                        disabled={
                          selectedItem.type === "section" ||
                          selectedItem.type === "note"
                        }
                        onChange={(e) =>
                          updateSelected((item) => ({
                            ...item,
                            required: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-slate-900"
                      />
                      <span className="text-[12px] text-slate-600">
                        {selectedItem.required
                          ? "Patient must answer"
                          : "Optional"}
                      </span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-slate-700">
                    Help text
                  </label>
                  <textarea
                    rows={3}
                    value={selectedItem.helpText[locale]}
                    onChange={(e) => {
                      const value = e.target.value;
                      updateSelected((item) => ({
                        ...item,
                        helpText: { ...item.helpText, [locale]: value },
                      }));
                    }}
                    placeholder="Shown under the question"
                    className="mt-1.5 w-full rounded-md border border-slate-300 p-2.5 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
                  />
                </div>

                {selectedItem.type === "section" && (
                  <section className="border-t border-slate-100 pt-4">
                    <label className="block text-[12px] font-medium text-slate-700">
                      Subform name
                      <input
                        type="text"
                        value={
                          selectedItem.settings?.[
                            locale === "en"
                              ? "subformName_en"
                              : "subformName_es"
                          ] ??
                          selectedItem.settings?.subformName ??
                          ""
                        }
                        onChange={(event) =>
                          updateSetting(
                            locale === "en"
                              ? "subformName_en"
                              : "subformName_es",
                            event.target.value,
                          )
                        }
                        placeholder="e.g. Health history"
                        className="mt-1.5 h-9 w-full rounded-md border border-slate-300 px-3 text-[13px]"
                      />
                    </label>
                    <p className="mt-1 text-[11px] text-slate-500">
                      The question above is the section topic; this name appears
                      as its subform heading.
                    </p>
                  </section>
                )}

                {selectedItem.type !== "section" &&
                  selectedItem.type !== "note" && (
                    <section className="space-y-2 border-t border-slate-100 pt-4">
                      <label className="block text-[12px] font-medium text-slate-700">
                        Variable ID
                        <input
                          type="text"
                          value={selectedItem.settings?.variableId ?? ""}
                          onChange={(e) =>
                            updateSetting(
                              "variableId",
                              e.target.value.replace(/[^A-Za-z0-9_]/g, ""),
                            )
                          }
                          placeholder={selectedItem.id}
                          className="mt-1.5 h-8 w-full rounded-md border border-slate-300 px-2.5 font-mono text-[12px]"
                        />
                      </label>
                      <p className="text-[11px] text-slate-500">
                        {selectedItem.type === "height_weight"
                          ? `Use {{ ${selectedItem.settings?.variableId || selectedItem.id}.height }} and {{ ${selectedItem.settings?.variableId || selectedItem.id}.weight }} in equations.`
                          : `Use {{ ${selectedItem.settings?.variableId || selectedItem.id} }} in equations.`}
                      </p>
                      <label className="block text-[12px] font-medium text-slate-700">
                        Bottom text / equation
                        <input
                          type="text"
                          value={selectedItem.settings?.afterText ?? ""}
                          onChange={(e) =>
                            updateSetting("afterText", e.target.value)
                          }
                          placeholder="e.g. BMI: {{ (hw.weight / (hw.height * hw.height)) * 703 }}"
                          className="mt-1.5 h-8 w-full rounded-md border border-slate-300 px-2.5 text-[12px]"
                        />
                      </label>
                    </section>
                  )}

                {selectedItem.type === "short_text" && (
                  <section className="space-y-2 border-t border-slate-100 pt-4">
                    <span className="block text-[12px] font-medium text-slate-700">
                      Text constraints
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] text-slate-600">
                        Min length
                        <input
                          type="number"
                          min={0}
                          value={selectedItem.settings?.minLength ?? ""}
                          onChange={(e) =>
                            updateSetting("minLength", e.target.value)
                          }
                          placeholder="e.g. 2"
                          className="mt-1 h-8 w-full rounded-md border border-slate-300 px-2.5 text-[12px]"
                        />
                      </label>
                      <label className="text-[11px] text-slate-600">
                        Max length
                        <input
                          type="number"
                          min={1}
                          value={selectedItem.settings?.maxLength ?? ""}
                          onChange={(e) =>
                            updateSetting("maxLength", e.target.value)
                          }
                          placeholder="e.g. 200"
                          className="mt-1 h-8 w-full rounded-md border border-slate-300 px-2.5 text-[12px]"
                        />
                      </label>
                    </div>
                    <label className="block text-[11px] text-slate-600">
                      Format validation
                      <select
                        value={selectedItem.settings?.textFormat ?? "none"}
                        onChange={(e) =>
                          updateSetting("textFormat", e.target.value)
                        }
                        className="mt-1 h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px]"
                      >
                        <option value="none">Any text</option>
                        <option value="email">Email address</option>
                        <option value="phone">Phone number</option>
                      </select>
                    </label>
                  </section>
                )}

                {selectedItem.type === "date" && (
                  <section className="space-y-2 border-t border-slate-100 pt-4">
                    <span className="block text-[12px] font-medium text-slate-700">
                      Date constraints
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] text-slate-600">
                        Min date
                        <input
                          type="date"
                          value={selectedItem.settings?.minDate ?? ""}
                          onChange={(e) =>
                            updateSetting("minDate", e.target.value)
                          }
                          className="mt-1 h-8 w-full rounded-md border border-slate-300 px-2 text-[12px]"
                        />
                      </label>
                      <label className="text-[11px] text-slate-600">
                        Max date
                        <input
                          type="date"
                          value={selectedItem.settings?.maxDate ?? ""}
                          onChange={(e) =>
                            updateSetting("maxDate", e.target.value)
                          }
                          className="mt-1 h-8 w-full rounded-md border border-slate-300 px-2 text-[12px]"
                        />
                      </label>
                    </div>
                    <label className="flex items-center gap-2 pt-1 text-[11px] text-slate-600">
                      <input
                        type="checkbox"
                        checked={selectedItem.settings?.showAge === "true"}
                        onChange={(e) =>
                          updateSetting(
                            "showAge",
                            e.target.checked ? "true" : "false",
                          )
                        }
                        className="rounded border-slate-300"
                      />
                      <span>Calculate &amp; display age (for DOB)</span>
                    </label>
                  </section>
                )}

                {selectedItem.type === "file_upload" && (
                  <section className="space-y-2 border-t border-slate-100 pt-4">
                    <span className="block text-[12px] font-medium text-slate-700">
                      File upload constraints
                    </span>
                    <label className="block text-[11px] text-slate-600">
                      Accepted file types
                      <input
                        type="text"
                        value={selectedItem.settings?.acceptedFileTypes ?? ""}
                        onChange={(e) =>
                          updateSetting("acceptedFileTypes", e.target.value)
                        }
                        placeholder="e.g. .pdf,.jpg,.png"
                        className="mt-1 h-8 w-full rounded-md border border-slate-300 px-2.5 text-[12px]"
                      />
                    </label>
                    <label className="block text-[11px] text-slate-600">
                      Max file size (MB)
                      <input
                        type="number"
                        min={1}
                        value={selectedItem.settings?.maxFileSizeMB ?? ""}
                        onChange={(e) =>
                          updateSetting("maxFileSizeMB", e.target.value)
                        }
                        placeholder="e.g. 10"
                        className="mt-1 h-8 w-full rounded-md border border-slate-300 px-2.5 text-[12px]"
                      />
                    </label>
                  </section>
                )}

                {selectedItem.type === "multiple_choice" && (
                  <section className="space-y-2 border-t border-slate-100 pt-4">
                    <span className="block text-[12px] font-medium text-slate-700">
                      Selection constraints
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] text-slate-600">
                        Min selections
                        <input
                          type="number"
                          min={0}
                          value={selectedItem.settings?.minSelections ?? ""}
                          onChange={(e) =>
                            updateSetting("minSelections", e.target.value)
                          }
                          placeholder="e.g. 1"
                          className="mt-1 h-8 w-full rounded-md border border-slate-300 px-2.5 text-[12px]"
                        />
                      </label>
                      <label className="text-[11px] text-slate-600">
                        Max selections
                        <input
                          type="number"
                          min={1}
                          value={selectedItem.settings?.maxSelections ?? ""}
                          onChange={(e) =>
                            updateSetting("maxSelections", e.target.value)
                          }
                          placeholder="e.g. 3"
                          className="mt-1 h-8 w-full rounded-md border border-slate-300 px-2.5 text-[12px]"
                        />
                      </label>
                    </div>
                  </section>
                )}

                {selectedItem.type === "note" && (
                  <section className="space-y-2 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-medium text-slate-700">
                        Note content
                      </span>
                      <div
                        role="group"
                        aria-label="Note content format"
                        className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]"
                      >
                        {(
                          [
                            { id: "normal", label: "Normal" },
                            { id: "html", label: "HTML / CSS" },
                            { id: "md", label: "MD" },
                          ] as const
                        ).map((opt) => {
                          const active =
                            ((selectedItem.settings?.contentFormat as
                              | string
                              | undefined) ?? "normal") === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updateSetting("contentFormat", opt.id)
                              }
                              className={`rounded px-2 py-0.5 font-medium transition-colors ${
                                active
                                  ? "bg-slate-900 text-white"
                                  : "text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <textarea
                      rows={5}
                      value={selectedItem.settings?.content ?? ""}
                      onChange={(event) =>
                        updateSetting("content", event.target.value)
                      }
                      placeholder={
                        selectedItem.settings?.contentFormat === "html"
                          ? "<div>Paste HTML and CSS here...</div>"
                          : selectedItem.settings?.contentFormat === "md"
                            ? "Write **Markdown** instructions..."
                            : "Write instructions or a declaration for the patient."
                      }
                      className="w-full rounded-md border border-slate-300 p-2.5 font-mono text-[13px]"
                    />
                    <p className="text-[11px] leading-relaxed text-slate-500">
                      {selectedItem.settings?.contentFormat === "html"
                        ? "HTML and inline/embedded CSS will be rendered in the patient preview."
                        : selectedItem.settings?.contentFormat === "md"
                          ? "Markdown formatting (headings, bold, italic, lists, links) will be rendered in the patient preview."
                          : "Text is displayed safely with line breaks."}
                    </p>
                  </section>
                )}

                {[
                  "short_text",
                  "number_with_unit",
                  "single_choice",
                  "date",
                  "medication_list",
                  "signature",
                ].includes(selectedItem.type) && (
                  <label className="block border-t border-slate-100 pt-4 text-[12px] font-medium text-slate-700">
                    Patient placeholder
                    <input
                      type="text"
                      value={selectedItem.settings?.placeholder ?? ""}
                      onChange={(event) =>
                        updateSetting("placeholder", event.target.value)
                      }
                      placeholder="Shown inside the empty field"
                      className="mt-1.5 h-9 w-full rounded-md border border-slate-300 px-3 text-[13px]"
                    />
                  </label>
                )}

                <section className="space-y-2 border-t border-slate-100 pt-4">
                  <div>
                    <label
                      htmlFor="patient-presentation"
                      className="block text-[12px] font-medium text-slate-700"
                    >
                      Patient display style
                    </label>
                    <select
                      id="patient-presentation"
                      value={getQuestionPresentation(selectedItem)}
                      onChange={(event) =>
                        updateSetting("presentation", event.target.value)
                      }
                      className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[13px] text-slate-900 focus:border-slate-500 focus:outline-none"
                    >
                      {PRESENTATION_OPTIONS[selectedItem.type].map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Controls how patients see this field in the form.
                    </p>
                  </div>
                  {selectedItem.type !== "section" && (
                    <div>
                      <label
                        htmlFor="patient-field-width"
                        className="block text-[12px] font-medium text-slate-700"
                      >
                        Field width
                      </label>
                      <select
                        id="patient-field-width"
                        value={selectedItem.settings?.width ?? "full"}
                        onChange={(event) =>
                          updateSetting("width", event.target.value)
                        }
                        className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[13px]"
                      >
                        <option value="full">Full row</option>
                        <option value="half">
                          Half row (pair with next field)
                        </option>
                      </select>
                    </div>
                  )}
                </section>

                {(selectedItem.type === "single_choice" ||
                  selectedItem.type === "multiple_choice") && (
                  <section className="space-y-2 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[12px] font-semibold text-slate-900">
                        Answer options
                      </h3>
                      <button
                        type="button"
                        onClick={addChoiceOption}
                        className="text-[12px] font-medium text-slate-700 underline"
                      >
                        Add option
                      </button>
                    </div>
                    {(selectedItem.options ?? []).map((option, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          aria-label={`Option ${index + 1}`}
                          value={option[locale]}
                          onChange={(event) =>
                            updateChoiceOption(index, event.target.value)
                          }
                          placeholder={`Option ${index + 1}`}
                          className="h-9 min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-[13px] text-slate-900"
                        />
                        <button
                          type="button"
                          aria-label={`Remove option ${index + 1}`}
                          onClick={() => removeChoiceOption(index)}
                          disabled={(selectedItem.options?.length ?? 0) <= 1}
                          className="rounded px-2 py-1 text-rose-600 disabled:opacity-40"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <p className="text-[11px] text-slate-500">
                      Editing {locale === "en" ? "English" : "Spanish"} labels.
                    </p>
                  </section>
                )}

                {selectedItem.type === "date" && (
                  <section className="space-y-3 border-t border-slate-100 pt-4">
                    <label className="block text-[12px] text-slate-700">
                      Patient date format
                      <select
                        value={
                          selectedItem.settings?.dateFormat ?? "yyyy-mm-dd"
                        }
                        onChange={(event) =>
                          updateSetting("dateFormat", event.target.value)
                        }
                        className="mt-1 block h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-[13px]"
                      >
                        <option value="dd-mm-yyyy">DD-MM-YYYY</option>
                        <option value="mm-dd-yyyy">MM-DD-YYYY</option>
                        <option value="mm-yyyy">MM-YYYY</option>
                        <option value="yyyy-mm-dd">YYYY-MM-DD</option>
                      </select>
                    </label>
                    <h3 className="text-[12px] font-semibold text-slate-900">
                      Allowed date range
                    </h3>
                    <label className="block text-[12px] text-slate-700">
                      Earliest date
                      <input
                        type="date"
                        value={selectedItem.settings?.minDate ?? ""}
                        onChange={(event) =>
                          updateSetting("minDate", event.target.value)
                        }
                        className="mt-1 block h-9 w-full rounded-md border border-slate-300 px-3 text-[13px]"
                      />
                    </label>
                    <label className="block text-[12px] text-slate-700">
                      Latest date
                      <input
                        type="date"
                        value={selectedItem.settings?.maxDate ?? ""}
                        onChange={(event) =>
                          updateSetting("maxDate", event.target.value)
                        }
                        className="mt-1 block h-9 w-full rounded-md border border-slate-300 px-3 text-[13px]"
                      />
                    </label>
                  </section>
                )}

                {selectedItem.type === "file_upload" && (
                  <section className="space-y-3 border-t border-slate-100 pt-4">
                    <h3 className="text-[12px] font-semibold text-slate-900">
                      File upload limits
                    </h3>
                    <label className="block text-[12px] text-slate-700">
                      Maximum file size (MB)
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={selectedItem.settings?.maxFileSizeMb ?? "10"}
                        onChange={(event) =>
                          updateSetting("maxFileSizeMb", event.target.value)
                        }
                        className="mt-1 block h-9 w-full rounded-md border border-slate-300 px-3 text-[13px]"
                      />
                    </label>
                    <label className="block text-[12px] text-slate-700">
                      Allowed file types
                      <input
                        type="text"
                        value={
                          selectedItem.settings?.allowedFileTypes ??
                          "pdf,jpg,jpeg,png"
                        }
                        onChange={(event) =>
                          updateSetting("allowedFileTypes", event.target.value)
                        }
                        placeholder="pdf,jpg,png"
                        className="mt-1 block h-9 w-full rounded-md border border-slate-300 px-3 text-[13px]"
                      />
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Comma-separated extensions, without dots.
                    </p>
                  </section>
                )}

                {selectedItem.type === "short_text" && (
                  <section className="space-y-3 border-t border-slate-100 pt-4">
                    <h3 className="text-[12px] font-semibold text-slate-900">
                      Text limits
                    </h3>
                    <label className="block text-[12px] text-slate-700">
                      Maximum characters
                      <input
                        type="number"
                        min="1"
                        max="5000"
                        value={selectedItem.settings?.maxLength ?? "500"}
                        onChange={(event) =>
                          updateSetting("maxLength", event.target.value)
                        }
                        className="mt-1 block h-9 w-full rounded-md border border-slate-300 px-3 text-[13px]"
                      />
                    </label>
                  </section>
                )}

                {selectedItem.type === "number_with_unit" && (
                  <section className="space-y-3 border-t border-slate-100 pt-4">
                    <h3 className="text-[12px] font-semibold text-slate-900">
                      Number limits
                    </h3>
                    <label className="block text-[12px] text-slate-700">
                      Minimum
                      <input
                        type="number"
                        value={selectedItem.settings?.min ?? ""}
                        onChange={(event) =>
                          updateSetting("min", event.target.value)
                        }
                        className="mt-1 block h-9 w-full rounded-md border border-slate-300 px-3 text-[13px]"
                      />
                    </label>
                    <label className="block text-[12px] text-slate-700">
                      Maximum
                      <input
                        type="number"
                        value={selectedItem.settings?.max ?? ""}
                        onChange={(event) =>
                          updateSetting("max", event.target.value)
                        }
                        className="mt-1 block h-9 w-full rounded-md border border-slate-300 px-3 text-[13px]"
                      />
                    </label>
                    <label className="block text-[12px] text-slate-700">
                      Step
                      <input
                        type="number"
                        min="0.01"
                        step="any"
                        value={selectedItem.settings?.step ?? "1"}
                        onChange={(event) =>
                          updateSetting("step", event.target.value)
                        }
                        className="mt-1 block h-9 w-full rounded-md border border-slate-300 px-3 text-[13px]"
                      />
                    </label>
                    <label className="block text-[12px] text-slate-700">
                      Unit
                      <input
                        type="text"
                        value={selectedItem.settings?.unit ?? ""}
                        onChange={(event) =>
                          updateSetting("unit", event.target.value)
                        }
                        placeholder="e.g. kg, cm"
                        className="mt-1 block h-9 w-full rounded-md border border-slate-300 px-3 text-[13px]"
                      />
                    </label>
                  </section>
                )}

                <section className="space-y-3 border-t border-slate-100 pt-4">
                  <h3 className="text-[12px] font-semibold text-slate-900">
                    Conditional display
                  </h3>
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    Show this question only when an earlier answer matches.
                  </p>
                  {(() => {
                    const selectedIndex = doc.items.findIndex(
                      (item) => item.id === selectedItem.id,
                    );
                    const sources = doc.items
                      .slice(0, selectedIndex)
                      .filter((item) =>
                        ["yes_no", "single_choice", "multiple_choice"].includes(
                          item.type,
                        ),
                      );
                    const source = sources.find(
                      (item) =>
                        item.id === selectedItem.displayCondition?.questionId,
                    );
                    const sourceOptions = source
                      ? getDisplayAnswerOptions(source, locale)
                      : [];
                    return (
                      <>
                        <label className="block text-[12px] font-medium text-slate-700">
                          Show when this earlier question
                          <select
                            value={
                              selectedItem.displayCondition?.questionId ?? ""
                            }
                            onChange={(event) => {
                              const questionId = event.target.value;
                              const nextSource = sources.find(
                                (item) => item.id === questionId,
                              );
                              const options = nextSource
                                ? getDisplayAnswerOptions(nextSource, locale)
                                : [];
                              updateSelected((item) => ({
                                ...item,
                                displayCondition:
                                  questionId && options[0]
                                    ? {
                                        questionId,
                                        operator: "equals",
                                        value: options[0],
                                      }
                                    : undefined,
                              }));
                            }}
                            className="mt-1 block h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-[12px]"
                          >
                            <option value="">Always show</option>
                            {sources.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.label[locale] ||
                                  item.label.en ||
                                  "Untitled question"}
                              </option>
                            ))}
                          </select>
                        </label>
                        {selectedItem.displayCondition && source && (
                          <label className="block text-[12px] font-medium text-slate-700">
                            Answer is
                            <select
                              value={selectedItem.displayCondition.value}
                              onChange={(event) =>
                                updateSelected((item) => ({
                                  ...item,
                                  displayCondition: item.displayCondition
                                    ? {
                                        ...item.displayCondition,
                                        value: event.target.value,
                                      }
                                    : undefined,
                                }))
                              }
                              className="mt-1 block h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-[12px]"
                            >
                              {sourceOptions.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                        {sources.length === 0 && (
                          <p className="rounded-md bg-amber-50 p-2 text-[11px] text-amber-800">
                            Add an earlier Yes / No, Single choice, or Multiple
                            choice question to use conditional display.
                          </p>
                        )}
                      </>
                    );
                  })()}
                </section>

                <div className="border-t border-slate-100 pt-4">
                  <div className="text-[12px] font-semibold text-slate-900">
                    Screening rule
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Runs before providers see the case.
                  </p>

                  {selectedItem.type === "section" ||
                  selectedItem.type === "note" ? (
                    <div className="mt-3">
                      <div className="text-[12px] font-medium text-slate-700">
                        Rules
                      </div>
                      <p className="mt-0.5 text-[12px] text-slate-400">
                        {selectedItem.type === "section"
                          ? "Sections don't have rules"
                          : "Notes don&apos;t have screening rules"}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      <div>
                        <label className="block text-[12px] font-medium text-slate-700">
                          When the answer
                        </label>
                        <input
                          type="text"
                          value={selectedItem.screeningCondition ?? ""}
                          onChange={(e) =>
                            updateSelected((item) => ({
                              ...item,
                              screeningCondition: e.target.value,
                            }))
                          }
                          placeholder="Choose a condition"
                          className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-[13px] text-slate-900 placeholder:text-slate-400"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="text-[12px] font-medium text-slate-700">
                          Then
                        </div>
                        {SCREENING_ACTIONS.map((rule) => {
                          const active =
                            selectedItem.screeningAction === rule.value;
                          return (
                            <label
                              key={rule.value}
                              className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-2.5 text-[12px] ${
                                active
                                  ? "border-slate-900 bg-slate-50"
                                  : "border-slate-200 hover:bg-slate-50/70"
                              }`}
                            >
                              <input
                                type="radio"
                                name="screeningAction"
                                checked={active}
                                onChange={() =>
                                  updateSelected((item) => ({
                                    ...item,
                                    screeningAction: rule.value,
                                  }))
                                }
                                className="mt-0.5 accent-slate-900"
                              />
                              <div>
                                <div className="font-medium text-slate-900">
                                  {rule.title}
                                </div>
                                {rule.description && (
                                  <div className="text-[11px] text-slate-500">
                                    {rule.description}
                                  </div>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <p className="border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-500">
                  Automated screening — provider must verify. Rules are stored
                  with each result and can be audited.
                </p>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
