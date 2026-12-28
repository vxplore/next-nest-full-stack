import type { BuilderItem, FormBuilderDocument, QuestionType } from "./types";

export type PresentationOption = {
  value: string;
  label: string;
};

export const PRESENTATION_OPTIONS: Record<
  QuestionType,
  readonly PresentationOption[]
> = {
  section: [
    { value: "heading", label: "Simple heading" },
    { value: "card", label: "Intro card" },
  ],
  note: [
    { value: "info", label: "Information" },
    { value: "declaration", label: "Declaration" },
    { value: "warning", label: "Important notice" },
  ],
  short_text: [
    { value: "single_line", label: "Single-line field" },
    { value: "multi_line", label: "Multiline field" },
  ],
  number_with_unit: [
    { value: "standard", label: "Standard field" },
    { value: "compact", label: "Compact field" },
    { value: "slider", label: "Slider with value" },
  ],
  yes_no: [
    { value: "segmented", label: "Segmented buttons" },
    { value: "radio", label: "Radio buttons" },
  ],
  single_choice: [
    { value: "chips", label: "Choice chips" },
    { value: "radio_list", label: "Radio list" },
    { value: "dropdown", label: "Dropdown" },
  ],
  multiple_choice: [
    { value: "chips", label: "Choice chips" },
    { value: "checkbox_list", label: "Checkbox list" },
  ],
  date: [
    { value: "standard", label: "Standard date field" },
    { value: "compact", label: "Compact date field" },
  ],
  height_weight: [
    { value: "side_by_side", label: "Side-by-side fields" },
    { value: "stacked", label: "Stacked fields" },
  ],
  medication_list: [
    { value: "structured_rows", label: "Repeatable medication rows" },
    { value: "text_area", label: "Multiline list" },
    { value: "compact", label: "Compact field" },
  ],
  file_upload: [
    { value: "dropzone", label: "Dropzone" },
    { value: "button", label: "File picker" },
  ],
  signature: [
    { value: "typed", label: "Typed signature" },
    { value: "declaration", label: "Confirmation card" },
  ],
};

export function getQuestionPresentation(item: BuilderItem): string {
  const options = PRESENTATION_OPTIONS[item.type];
  const configured = item.settings?.presentation;
  return options.some((option) => option.value === configured)
    ? configured!
    : options[0].value;
}

export function getDefaultPresentation(type: QuestionType): string {
  return PRESENTATION_OPTIONS[type][0].value;
}

export function withDefaultPresentations(
  document: FormBuilderDocument,
): FormBuilderDocument {
  return {
    ...document,
    items: document.items.map((item) => ({
      ...item,
      settings: {
        ...item.settings,
        presentation: getQuestionPresentation(item),
      },
    })),
  };
}
