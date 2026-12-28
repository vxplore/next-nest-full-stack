export type BuilderLocale = "en" | "es";

export type QuestionType =
  | "section"
  | "short_text"
  | "number_with_unit"
  | "yes_no"
  | "single_choice"
  | "multiple_choice"
  | "date"
  | "height_weight"
  | "medication_list"
  | "note"
  | "file_upload"
  | "signature";

export type ScreeningAction =
  "none" | "flag_for_provider" | "visit_required" | "auto_decline";

export type LocalizedText = {
  en: string;
  es: string;
};

export type BuilderItem = {
  id: string;
  type: QuestionType;
  label: LocalizedText;
  helpText: LocalizedText;
  required: boolean;
  options?: LocalizedText[];
  settings?: Record<string, string>;
  screeningCondition?: string;
  screeningAction: ScreeningAction;
  displayCondition?: {
    questionId: string;
    operator: "equals";
    value: string;
  };
};

export type FormBuilderDocument = {
  id: string;
  title: string;
  draftLabel: string; // e.g. "Draft v5 · unpublished"
  publishedMeta: string; // e.g. "v4 published 11/02/2026 · Used by 3 products"
  versionNumber: number; // e.g. 5
  estimatedMinutes: number;
  items: BuilderItem[];
};

export type FormVersionHistoryItem = {
  id: string;
  versionNumber: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  editedBy: string;
  questionCount: number;
  submissionsCount: number;
  isUsedByProgram: boolean;
  isLatestPublished: boolean;
  canEdit: boolean;
  canDelete: boolean;
};
