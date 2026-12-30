import {
  BadRequestException,
  InternalServerErrorException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  CreatedByUserType,
  FormCategory,
  FormOwnerType,
  FormSubmissionStatus,
  FormVersionStatus,
  ScreeningAction,
  Status,
} from "../../../../prisma/generated/prisma/enums";
import { Prisma } from "../../../../prisma/generated/prisma/client";
import { createUid } from "../../../common/uid";
import { PrismaService } from "../../prisma/prisma.service";
import type { ClinicRequest } from "../auth/clinic-access.guard";
import type {
  CreateFormDto,
  CreateSubmissionDto,
  IntakeFormsQueryDto,
  ListFormsQueryDto,
} from "./dto/forms.dto";

type ClinicUser = NonNullable<ClinicRequest["clinicUser"]>;
type BuilderItemInput = {
  id?: string;
  type: string;
  label?: { en?: string; es?: string };
  helpText?: { en?: string; es?: string };
  required?: boolean;
  options?: Array<{ en?: string; es?: string }>;
  settings?: Record<string, string>;
  screeningCondition?: string;
  screeningAction?: string;
  displayCondition?: {
    questionId?: string;
    operator?: string;
    value?: string;
  };
};
type BuilderInput = {
  id?: string;
  title?: string;
  draftLabel?: string;
  publishedMeta?: string;
  versionNumber?: number;
  estimatedMinutes?: number;
  items?: BuilderItemInput[];
};

type FormSchemaTranslation = {
  uid: string;
  locale: string;
  label: string;
  help_text: string | null;
};
type FormSchemaOption = {
  uid: string;
  value: string;
  sort_order: number;
  translations: Array<{
    uid: string;
    locale: string;
    label: string;
  }>;
};
type FormSchemaRule = {
  uid: string;
  condition_expr: string;
  action: string;
  priority: number;
  is_active: boolean;
  audit_note: string | null;
  created_by: string | null;
  created_by_user_type: string | null;
  created_at: string;
  updated_at: string;
};
type FormSchemaQuestion = {
  uid: string;
  type: string;
  sort_order: number;
  required: boolean;
  settings: Prisma.InputJsonObject | null;
  translations: FormSchemaTranslation[];
  options: FormSchemaOption[];
  screening_rules: FormSchemaRule[];
};
type FormSchema = {
  schemaVersion: 1;
  uid: string;
  version: number;
  questions: FormSchemaQuestion[];
};
type FormVersionRecord = {
  uid: string;
  version_no: number;
  status: FormVersionStatus;
  estimated_minutes: number;
  program_version_uid: string | null;
  schema_snapshot: Prisma.JsonValue;
  published_at: Date | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: Date;
  updated_at: Date;
};
type FormRecord = {
  uid: string;
  owner_type: FormOwnerType;
  latest_published_version_uid: string | null;
  translations: Array<{
    locale: string;
    title: string;
    description?: string | null;
  }>;
  versions: FormVersionRecord[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function schemaError(path: string): never {
  throw new InternalServerErrorException(
    `Stored form schema is invalid at ${path}`,
  );
}

function readString(value: unknown, path: string): string {
  if (typeof value !== "string") return schemaError(path);
  return value;
}

function readNumber(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value))
    return schemaError(path);
  return value;
}

function readNullableString(value: unknown, path: string): string | null {
  if (value === null || value === undefined) return null;
  return readString(value, path);
}

function isJsonValue(value: unknown): value is Prisma.JsonValue {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return true;
  }
  if (Array.isArray(value)) return value.every(isJsonValue);
  return isRecord(value) && Object.values(value).every(isJsonValue);
}

function readSchemaTranslation(
  value: unknown,
  path: string,
): FormSchemaTranslation {
  if (!isRecord(value)) return schemaError(path);
  return {
    uid: readString(value.uid, `${path}.uid`),
    locale: readString(value.locale, `${path}.locale`),
    label: readString(value.label, `${path}.label`),
    help_text: readNullableString(value.help_text, `${path}.help_text`),
  };
}

function readSchemaOption(value: unknown, path: string): FormSchemaOption {
  if (!isRecord(value) || !Array.isArray(value.translations))
    return schemaError(path);
  return {
    uid: readString(value.uid, `${path}.uid`),
    value: readString(value.value, `${path}.value`),
    sort_order: readNumber(value.sort_order, `${path}.sort_order`),
    translations: value.translations.map((translation, index) => {
      const translationPath = `${path}.translations[${index}]`;
      if (!isRecord(translation)) return schemaError(translationPath);
      return {
        uid: readString(translation.uid, `${translationPath}.uid`),
        locale: readString(translation.locale, `${translationPath}.locale`),
        label: readString(translation.label, `${translationPath}.label`),
      };
    }),
  };
}

function readSchemaRule(value: unknown, path: string): FormSchemaRule {
  if (!isRecord(value)) return schemaError(path);
  if (typeof value.is_active !== "boolean") {
    return schemaError(`${path}.is_active`);
  }
  return {
    uid: readString(value.uid, `${path}.uid`),
    condition_expr: readString(value.condition_expr, `${path}.condition_expr`),
    action: readString(value.action, `${path}.action`),
    priority: readNumber(value.priority, `${path}.priority`),
    is_active: value.is_active,
    audit_note: readNullableString(value.audit_note, `${path}.audit_note`),
    created_by: readNullableString(value.created_by, `${path}.created_by`),
    created_by_user_type: readNullableString(
      value.created_by_user_type,
      `${path}.created_by_user_type`,
    ),
    created_at: readString(value.created_at, `${path}.created_at`),
    updated_at: readString(value.updated_at, `${path}.updated_at`),
  };
}

function readSchemaQuestion(value: unknown, index: number): FormSchemaQuestion {
  const path = `questions[${index}]`;
  if (
    !isRecord(value) ||
    !Array.isArray(value.translations) ||
    !Array.isArray(value.options) ||
    !Array.isArray(value.screening_rules)
  ) {
    return schemaError(path);
  }
  const settings = value.settings ?? null;
  if (settings !== null && (!isRecord(settings) || !isJsonValue(settings))) {
    return schemaError(`${path}.settings`);
  }
  if (typeof value.required !== "boolean") {
    return schemaError(`${path}.required`);
  }
  return {
    uid: readString(value.uid, `${path}.uid`),
    type: readString(value.type, `${path}.type`),
    sort_order: readNumber(value.sort_order, `${path}.sort_order`),
    required: value.required,
    settings: settings === null ? null : (settings as Prisma.InputJsonObject),
    translations: value.translations.map((translation, translationIndex) =>
      readSchemaTranslation(
        translation,
        `${path}.translations[${translationIndex}]`,
      ),
    ),
    options: value.options.map((option, optionIndex) =>
      readSchemaOption(option, `${path}.options[${optionIndex}]`),
    ),
    screening_rules: value.screening_rules.map((rule, ruleIndex) =>
      readSchemaRule(rule, `${path}.screening_rules[${ruleIndex}]`),
    ),
  };
}

function readFormSchema(
  value: Prisma.JsonValue | null,
  versionUid: string,
  versionNumber: number,
): FormSchema {
  if (!isRecord(value) || !Array.isArray(value.questions)) {
    return schemaError(`version ${versionUid}`);
  }
  return {
    schemaVersion: 1,
    uid: typeof value.uid === "string" ? value.uid : versionUid,
    version: typeof value.version === "number" ? value.version : versionNumber,
    questions: value.questions.map(readSchemaQuestion),
  };
}

function getDisplayCondition(item: BuilderItemInput) {
  if (item.displayCondition) return item.displayCondition;
  const condition = item.settings?.displayCondition as unknown;
  if (!condition || typeof condition !== "object" || Array.isArray(condition)) {
    return undefined;
  }
  return condition as BuilderItemInput["displayCondition"];
}

const typeFromDb: Record<string, string> = {
  SECTION: "section",
  NOTE: "note",
  SHORT_TEXT: "short_text",
  NUMBER_WITH_UNIT: "number_with_unit",
  YES_NO: "yes_no",
  SINGLE_CHOICE: "single_choice",
  MULTIPLE_CHOICE: "multiple_choice",
  DATE: "date",
  HEIGHT_WEIGHT: "height_weight",
  MEDICATION_LIST: "medication_list",
  FILE_UPLOAD: "file_upload",
  SIGNATURE: "signature",
};
const typeToDb = Object.fromEntries(
  Object.entries(typeFromDb).map(([db, ui]) => [ui, db]),
) as Record<string, string>;
const actionFromDb: Record<string, string> = {
  NONE: "none",
  FLAG_FOR_PROVIDER: "flag_for_provider",
  VISIT_REQUIRED: "visit_required",
  AUTO_DECLINE: "auto_decline",
};
const actionToDb = Object.fromEntries(
  Object.entries(actionFromDb).map(([db, ui]) => [ui, db]),
) as Record<string, ScreeningAction>;

@Injectable()
export class FormsService {
  constructor(private readonly prisma: PrismaService) {}

  private scope(user: ClinicUser) {
    return {
      central_account_uid: user.centralAccountUid,
      organization_uid: user.organizationUid,
    };
  }
  private organizationFormScope(user: ClinicUser): Prisma.formWhereInput {
    return {
      owner_type: FormOwnerType.ORGANIZATION,
      ...this.scope(user),
      OR: [{ center_uid: user.centerUid }, { center_uid: null }],
    };
  }
  private actor(user: ClinicUser) {
    return {
      created_by: user.uid,
      created_by_user_type: CreatedByUserType.ORGANIZATION_USER,
      updated_by: user.uid,
      updated_by_user_type: CreatedByUserType.ORGANIZATION_USER,
    };
  }

  async list(query: ListFormsQueryDto, user: ClinicUser) {
    const categoryText = query.category ?? query.tab;
    const category =
      categoryText === "patient_intakes"
        ? FormCategory.PATIENT_INTAKE
        : categoryText === "clinical_intakes"
          ? FormCategory.CLINICAL_INTAKE
          : categoryText === "consents"
            ? FormCategory.CONSENT
            : categoryText === "PATIENT_INTAKE" ||
                categoryText === "CLINICAL_INTAKE" ||
                categoryText === "CONSENT"
              ? categoryText
              : undefined;
    const tenantFormsWhere: Prisma.formWhereInput = {
      status: Status.ACTIVE,
      OR: [
        { owner_type: FormOwnerType.PLATFORM },
        this.organizationFormScope(user),
      ],
    };
    const where: Prisma.formWhereInput = {
      ...tenantFormsWhere,
      ...(category ? { category } : {}),
    };
    if (query.search)
      where.translations = {
        some: { title: { contains: query.search, mode: "insensitive" } },
      };
    const forms = await this.prisma.form.findMany({
      where,
      include: {
        translations: true,
        versions: {
          orderBy: { version_no: "desc" },
          include: {
            form_assignment_rules: {
              where: {
                status: Status.ACTIVE,
                center_program: {
                  status: Status.ACTIVE,
                  ...(user.centerUid ? { center_uid: user.centerUid } : {}),
                },
              },
              select: {
                center_program: { select: { name: true } },
              },
            },
          },
        },
      },
      orderBy: { updated_at: "desc" },
    });
    const map = forms.map((form) => {
      const version =
        form.versions.find((v) => v.status === FormVersionStatus.DRAFT) ??
        form.versions.find((v) => v.status === FormVersionStatus.PUBLISHED);
      const schema = version
        ? readFormSchema(
            version.schema_snapshot,
            version.uid,
            version.version_no,
          )
        : null;
      const title =
        form.translations.find((t) => t.locale === "en")?.title ??
        form.translations[0]?.title ??
        "Untitled form";
      const hasPublished = form.versions.some(
        (v) => v.status === FormVersionStatus.PUBLISHED,
      );
      const status =
        version?.status === FormVersionStatus.PUBLISHED
          ? "Published"
          : hasPublished
            ? "In review"
            : "Draft";
      const usedByProducts = Array.from(
        new Set(
          form.versions
            .flatMap((v) => v.form_assignment_rules)
            .map((rule) => rule.center_program?.name)
            .filter((name): name is string => Boolean(name)),
        ),
      );
      return {
        id: form.uid,
        uid: form.uid,
        category: form.category,
        title,
        name: title,
        locales: form.translations.map((t) => t.locale.toUpperCase()),
        usedByProducts,
        usedBy: usedByProducts.length ? usedByProducts.join(", ") : "—",
        questionsCount:
          schema?.questions.filter(
            (question) => !["SECTION", "NOTE"].includes(question.type),
          ).length ?? 0,
        questions: schema?.questions.length ?? 0,
        version: version ? `v${version.version_no}` : "—",
        lastEditedDate: form.updated_at.toISOString(),
        lastEdited: `${form.updated_at.toLocaleDateString()} · ${form.updated_by ?? "Clinic user"}`,
        author: form.updated_by,
        status,
      };
    });
    const [patientIntakes, clinicalIntakes, consents, submissions] =
      await Promise.all([
        this.prisma.form.count({
          where: { ...tenantFormsWhere, category: FormCategory.PATIENT_INTAKE },
        }),
        this.prisma.form.count({
          where: {
            ...tenantFormsWhere,
            category: FormCategory.CLINICAL_INTAKE,
          },
        }),
        this.prisma.form.count({
          where: { ...tenantFormsWhere, category: FormCategory.CONSENT },
        }),
        this.prisma.form_submission.count({
          where: this.submissionScope(user),
        }),
      ]);
    const counts = { patientIntakes, clinicalIntakes, consents, submissions };
    const filtered = map.filter(
      (row) =>
        !query.status ||
        query.status === "Any" ||
        row.status.toLowerCase() === query.status.toLowerCase() ||
        row.status === query.status.toUpperCase(),
    );
    const total = filtered.length;
    const start = (query.page - 1) * query.limit;
    return {
      data: filtered.slice(start, start + query.limit),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
      counts,
    };
  }

  async create(dto: CreateFormDto, user: ClinicUser) {
    const title = dto.title.trim();
    if (!title) throw new BadRequestException("Title is required");
    const versionUid = createUid();
    const form = await this.prisma.$transaction(async (tx) => {
      const created = await tx.form.create({
        data: {
          uid: createUid(),
          central_account_uid: user.centralAccountUid,
          organization_uid: user.organizationUid,
          owner_type: FormOwnerType.ORGANIZATION,
          category: dto.category ?? FormCategory.PATIENT_INTAKE,
          center_uid: user.centerUid,
          ...this.actor(user),
          translations: {
            create: ["en", "es"].map((locale) => ({
              uid: createUid(),
              locale,
              title,
              description: dto.description ?? null,
            })),
          },
          versions: {
            create: {
              uid: versionUid,
              central_account_uid: user.centralAccountUid,
              organization_uid: user.organizationUid,
              version_no: 1,
              status: FormVersionStatus.DRAFT,
              schema_snapshot: {
                schemaVersion: 1,
                uid: versionUid,
                version: 1,
                questions: [],
              },
              ...this.actor(user),
            },
          },
        },
      });
      return created;
    });
    return this.builder(form.uid, user);
  }

  async createDraft(
    dto: CreateFormDto,
    user: ClinicUser,
    document: BuilderInput,
  ) {
    const form = await this.create(dto, user);
    return this.saveDraft(
      form.id,
      { ...document, title: dto.title.trim() },
      user,
    );
  }

  async createAndPublish(
    dto: CreateFormDto,
    user: ClinicUser,
    document: BuilderInput,
  ) {
    const form = await this.create(dto, user);
    await this.saveDraft(
      form.id,
      { ...document, title: dto.title.trim() },
      user,
    );
    return this.publish(form.id, user);
  }

  private async findForm(formId: string, user: ClinicUser) {
    const record = await this.prisma.form.findFirst({
      where: {
        uid: formId,
        status: Status.ACTIVE,
        OR: [
          { owner_type: FormOwnerType.PLATFORM },
          this.organizationFormScope(user),
        ],
      },
      include: {
        translations: true,
        versions: {
          orderBy: { version_no: "desc" },
          include: {
            form_assignment_rules: {
              where: {
                status: Status.ACTIVE,
                center_program: {
                  status: Status.ACTIVE,
                  ...(user.centerUid ? { center_uid: user.centerUid } : {}),
                },
              },
              select: {
                center_program: { select: { name: true } },
              },
            },
          },
        },
      },
    });
    if (!record) throw new NotFoundException("Form not found");
    return record;
  }

  async delete(formId: string, user: ClinicUser) {
    const form = await this.prisma.form.findFirst({
      where: {
        uid: formId,
        status: Status.ACTIVE,
        ...this.organizationFormScope(user),
      },
      include: {
        versions: {
          select: { uid: true },
        },
      },
    });
    if (!form) throw new NotFoundException("Form not found");

    const versionIds = form.versions.map((version) => version.uid);
    const submissionCount = await this.prisma.form_submission.count({
      where: {
        form_uid: form.uid,
        form_version_uid: { in: versionIds },
      },
    });
    if (submissionCount > 0) {
      throw new BadRequestException(
        "Forms with patient submissions cannot be deleted",
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.form_translation.deleteMany({ where: { form_uid: form.uid } });
      await tx.form_version.deleteMany({ where: { form_uid: form.uid } });
      await tx.form.delete({
        where: {
          uid: form.uid,
          central_account_uid: user.centralAccountUid,
          organization_uid: user.organizationUid,
        },
      });
    });

    return { id: form.uid };
  }

  async builder(formId: string, user: ClinicUser) {
    const form = await this.findForm(formId, user);
    const version =
      form.versions.find((v) => v.status === FormVersionStatus.DRAFT) ??
      form.versions.find((v) => v.status === FormVersionStatus.PUBLISHED) ??
      form.versions[0];
    if (!version) throw new NotFoundException("Form version not found");
    return this.builderDocument(form, version);
  }

  private builderDocument(form: FormRecord, version: FormVersionRecord) {
    const published = form.versions.find(
      (v) => v.status === FormVersionStatus.PUBLISHED,
    );
    const title =
      form.translations.find((t) => t.locale === "en")?.title ??
      form.translations[0]?.title ??
      "Untitled form";
    const schema = readFormSchema(
      version.schema_snapshot,
      version.uid,
      version.version_no,
    );
    const items = schema.questions.map((q) => {
      const en = q.translations.find(
        (translation) => translation.locale === "en",
      );
      const es = q.translations.find(
        (translation) => translation.locale === "es",
      );
      const rule = q.screening_rules.find((candidate) => candidate.is_active);
      return {
        id: q.uid,
        type: typeFromDb[q.type],
        label: { en: en?.label ?? "", es: es?.label ?? "" },
        helpText: { en: en?.help_text ?? "", es: es?.help_text ?? "" },
        required: q.required,
        ...(q.settings &&
        typeof q.settings === "object" &&
        !Array.isArray(q.settings)
          ? {
              settings: Object.fromEntries(
                Object.entries(q.settings)
                  .filter(([key]) => key !== "displayCondition")
                  .map(([key, value]) => [key, String(value)]),
              ),
            }
          : {}),
        ...(q.options.length
          ? {
              options: q.options.map((o) => ({
                en:
                  o.translations.find(
                    (translation) => translation.locale === "en",
                  )?.label ?? o.value,
                es:
                  o.translations.find(
                    (translation) => translation.locale === "es",
                  )?.label ?? o.value,
              })),
            }
          : {}),
        ...(rule ? { screeningCondition: rule.condition_expr } : {}),
        screeningAction: actionFromDb[rule?.action ?? "NONE"],
        ...(q.settings &&
        typeof q.settings === "object" &&
        !Array.isArray(q.settings) &&
        "displayCondition" in q.settings &&
        q.settings.displayCondition &&
        typeof q.settings.displayCondition === "object" &&
        !Array.isArray(q.settings.displayCondition)
          ? {
              displayCondition: q.settings.displayCondition as {
                questionId: string;
                operator: "equals";
                value: string;
              },
            }
          : {}),
      };
    });
    for (const [index, item] of items.entries()) {
      const condition = item.displayCondition;
      const conditionValue = condition?.value;
      if (
        !condition?.questionId ||
        !conditionValue ||
        items.some((candidate) => candidate.id === condition.questionId)
      ) {
        continue;
      }
      const earlierQuestions = items.slice(0, index);
      const matchingSources = earlierQuestions.filter((candidate) => {
        if (
          candidate.type !== "yes_no" &&
          candidate.type !== "single_choice" &&
          candidate.type !== "multiple_choice"
        ) {
          return false;
        }
        const answers =
          candidate.type === "yes_no"
            ? ["Yes", "No", "Sí"]
            : (candidate.options ?? []).flatMap((option) => [
                option.en,
                option.es,
              ]);
        return answers.includes(conditionValue);
      });
      if (matchingSources.length === 1) {
        item.displayCondition = {
          ...condition,
          questionId: matchingSources[0].id,
        };
      }
    }
    return {
      id: form.uid,
      title,
      draftLabel: `Draft v${version.version_no}${version.status === FormVersionStatus.PUBLISHED ? " · published" : " · unpublished"}`,
      publishedMeta: published
        ? `v${published.version_no} published ${published.published_at?.toLocaleDateString() ?? ""}`
        : "Not yet published",
      versionNumber: version.version_no,
      estimatedMinutes: version.estimated_minutes,
      items,
    };
  }

  async versionHistory(formId: string, user: ClinicUser) {
    const form = await this.findForm(formId, user);
    const submissionCounts = await Promise.all(
      form.versions.map((version) =>
        this.prisma.form_submission.count({
          where: { form_uid: form.uid, form_version_uid: version.uid },
        }),
      ),
    );
    const editorUids = [
      ...new Set(
        form.versions
          .map((version) => version.updated_by ?? version.created_by)
          .filter((uid): uid is string => Boolean(uid)),
      ),
    ];
    const editors = editorUids.length
      ? await this.prisma.organization_user.findMany({
          where: {
            uid: { in: editorUids },
            central_account_uid: user.centralAccountUid,
          },
          select: { uid: true, name: true, email: true },
        })
      : [];
    const editorNames = new Map(
      editors.map((editor) => [
        editor.uid,
        editor.name.trim() || editor.email || "Clinic user",
      ]),
    );

    return form.versions.map((version, index) => {
      const schema = readFormSchema(
        version.schema_snapshot,
        version.uid,
        version.version_no,
      );
      const submissionsCount = submissionCounts[index] ?? 0;
      const editorUid = version.updated_by ?? version.created_by;
      return {
        id: version.uid,
        versionNumber: version.version_no,
        status: version.status,
        createdAt: version.created_at.toISOString(),
        updatedAt: version.updated_at.toISOString(),
        publishedAt: version.published_at?.toISOString() ?? null,
        editedBy: editorUid
          ? (editorNames.get(editorUid) ?? "Clinic user")
          : "—",
        questionCount: schema.questions.filter(
          (question) => !["SECTION", "NOTE"].includes(question.type),
        ).length,
        submissionsCount,
        isUsedByProgram: Boolean(version.program_version_uid),
        isLatestPublished: form.latest_published_version_uid === version.uid,
        canEdit: form.owner_type === FormOwnerType.ORGANIZATION,
        canDelete:
          form.owner_type === FormOwnerType.ORGANIZATION &&
          form.versions.length > 1 &&
          !version.program_version_uid &&
          submissionsCount === 0,
      };
    });
  }

  async versionDocument(formId: string, versionId: string, user: ClinicUser) {
    const form = await this.findForm(formId, user);
    const version = form.versions.find(
      (candidate) => candidate.uid === versionId,
    );
    if (!version) throw new NotFoundException("Form version not found");
    return this.builderDocument(form, version);
  }

  async restoreVersion(formId: string, versionId: string, user: ClinicUser) {
    const form = await this.findForm(formId, user);
    if (form.owner_type !== FormOwnerType.ORGANIZATION) {
      throw new BadRequestException("Platform-owned forms cannot be edited");
    }
    const source = form.versions.find((version) => version.uid === versionId);
    if (!source) throw new NotFoundException("Form version not found");
    const drafts = form.versions.filter(
      (version) => version.status === FormVersionStatus.DRAFT,
    );
    if (drafts.length === 1 && drafts[0].uid === source.uid) {
      return this.builderDocument(form, source);
    }

    readFormSchema(source.schema_snapshot, source.uid, source.version_no);
    const uid = createUid();
    const versionNumber =
      Math.max(0, ...form.versions.map((version) => version.version_no)) + 1;
    const schema = {
      ...(source.schema_snapshot as Prisma.InputJsonObject),
      schemaVersion: 1,
      uid,
      version: versionNumber,
    } as Prisma.InputJsonValue;

    await this.prisma.$transaction(async (tx) => {
      if (drafts.length) {
        await tx.form_version.updateMany({
          where: {
            form_uid: form.uid,
            status: FormVersionStatus.DRAFT,
          },
          data: {
            status: FormVersionStatus.ARCHIVED,
            updated_by: user.uid,
            updated_by_user_type: CreatedByUserType.ORGANIZATION_USER,
          },
        });
      }
      await tx.form_version.create({
        data: {
          uid,
          form_uid: form.uid,
          central_account_uid: user.centralAccountUid,
          organization_uid: user.organizationUid,
          version_no: versionNumber,
          status: FormVersionStatus.DRAFT,
          estimated_minutes: source.estimated_minutes,
          schema_snapshot: schema,
          ...this.actor(user),
        },
      });
      await tx.form.update({
        where: {
          uid: form.uid,
          central_account_uid: user.centralAccountUid,
          organization_uid: user.organizationUid,
        },
        data: {
          updated_by: user.uid,
          updated_by_user_type: CreatedByUserType.ORGANIZATION_USER,
        },
      });
    });
    return this.builder(formId, user);
  }

  async deleteVersion(formId: string, versionId: string, user: ClinicUser) {
    const form = await this.findForm(formId, user);
    if (form.owner_type !== FormOwnerType.ORGANIZATION) {
      throw new BadRequestException("Platform-owned forms cannot be edited");
    }
    const version = form.versions.find(
      (candidate) => candidate.uid === versionId,
    );
    if (!version) throw new NotFoundException("Form version not found");
    if (form.versions.length <= 1) {
      throw new BadRequestException(
        "The only version of a form cannot be deleted",
      );
    }
    const submissionsCount = await this.prisma.form_submission.count({
      where: { form_uid: form.uid, form_version_uid: version.uid },
    });
    if (submissionsCount > 0) {
      throw new BadRequestException(
        "This version cannot be deleted because it has patient submissions",
      );
    }
    if (version.program_version_uid) {
      throw new BadRequestException(
        "This version cannot be deleted because it is used by a program",
      );
    }

    const fallbackPublishedVersion =
      form.latest_published_version_uid === version.uid
        ? (form.versions.find(
            (candidate) =>
              candidate.uid !== version.uid &&
              candidate.status === FormVersionStatus.PUBLISHED,
          ) ?? null)
        : null;
    await this.prisma.$transaction(async (tx) => {
      if (form.latest_published_version_uid === version.uid) {
        await tx.form.update({
          where: {
            uid: form.uid,
            central_account_uid: user.centralAccountUid,
            organization_uid: user.organizationUid,
          },
          data: {
            latest_published_version_uid: fallbackPublishedVersion?.uid ?? null,
            updated_by: user.uid,
            updated_by_user_type: CreatedByUserType.ORGANIZATION_USER,
          },
        });
      }
      await tx.form_version.delete({ where: { uid: version.uid } });
    });
    return { id: version.uid };
  }

  async saveDraft(formId: string, document: BuilderInput, user: ClinicUser) {
    const form = await this.findForm(formId, user);
    if (form.owner_type !== FormOwnerType.ORGANIZATION)
      throw new BadRequestException("Platform-owned forms cannot be edited");
    const formTitle = document.title?.trim();
    if (!formTitle) throw new BadRequestException("Form name is required");
    const builderItems = document.items ?? [];
    const questionUids = builderItems.map(() => createUid());
    const questionUidByBuilderId = new Map<string, string>();
    for (const [index, item] of builderItems.entries()) {
      if (item.id) questionUidByBuilderId.set(item.id, questionUids[index]);
    }
    const questions = builderItems.map((item, index): FormSchemaQuestion => {
      const type = typeToDb[item.type];
      if (!type) {
        throw new BadRequestException(
          `Unsupported question type: ${item.type}`,
        );
      }
      this.validateQuestionSettings(item, builderItems, index);
      const displayCondition = getDisplayCondition(item);
      const sourceQuestionUid = displayCondition?.questionId
        ? questionUidByBuilderId.get(displayCondition.questionId)
        : undefined;
      if (displayCondition && !sourceQuestionUid) {
        throw new BadRequestException(
          "Conditional display references a question that could not be saved",
        );
      }
      const settings: Record<string, Prisma.InputJsonValue> = {};
      for (const [key, value] of Object.entries(item.settings ?? {})) {
        if (key !== "displayCondition") settings[key] = value;
      }
      if (displayCondition) {
        settings.displayCondition = {
          ...displayCondition,
          questionId: sourceQuestionUid,
        } as Prisma.InputJsonValue;
      }
      const now = new Date().toISOString();
      const conditionExpr = item.screeningCondition?.trim();
      const action =
        actionToDb[item.screeningAction ?? "none"] ?? ScreeningAction.NONE;
      return {
        uid: questionUids[index],
        type,
        sort_order: index,
        required: Boolean(item.required),
        settings: Object.keys(settings).length ? settings : null,
        translations: (["en", "es"] as const).map((locale) => ({
          uid: createUid(),
          locale,
          label: item.label?.[locale] ?? "",
          help_text: item.helpText?.[locale] || null,
        })),
        options: (item.options ?? []).map((option, optionIndex) => ({
          uid: createUid(),
          value: `option_${optionIndex + 1}`,
          sort_order: optionIndex,
          translations: (["en", "es"] as const).map((locale) => ({
            uid: createUid(),
            locale,
            label: option[locale] ?? "",
          })),
        })),
        screening_rules: conditionExpr
          ? [
              {
                uid: createUid(),
                condition_expr: conditionExpr,
                action,
                priority: index,
                is_active: true,
                audit_note: null,
                created_by: user.uid,
                created_by_user_type: CreatedByUserType.ORGANIZATION_USER,
                created_at: now,
                updated_at: now,
              },
            ]
          : [],
      };
    });
    const existingDraft = form.versions.find(
      (version) => version.status === FormVersionStatus.DRAFT,
    );
    const draftUid = existingDraft?.uid ?? createUid();
    const versionNumber =
      existingDraft?.version_no ??
      Math.max(0, ...form.versions.map((version) => version.version_no)) + 1;
    const schema: FormSchema = {
      schemaVersion: 1,
      uid: draftUid,
      version: versionNumber,
      questions,
    };
    await this.prisma.$transaction(async (tx) => {
      if (existingDraft) {
        await tx.form_version.update({
          where: {
            uid: draftUid,
            central_account_uid: user.centralAccountUid,
            organization_uid: user.organizationUid,
            status: FormVersionStatus.DRAFT,
          },
          data: {
            estimated_minutes: document.estimatedMinutes ?? 4,
            schema_snapshot: schema as Prisma.InputJsonValue,
            updated_by: user.uid,
            updated_by_user_type: CreatedByUserType.ORGANIZATION_USER,
          },
        });
      } else {
        await tx.form_version.create({
          data: {
            uid: draftUid,
            form_uid: form.uid,
            central_account_uid: user.centralAccountUid,
            organization_uid: user.organizationUid,
            version_no: versionNumber,
            status: FormVersionStatus.DRAFT,
            estimated_minutes: document.estimatedMinutes ?? 4,
            schema_snapshot: schema as Prisma.InputJsonValue,
            ...this.actor(user),
          },
        });
      }
      await tx.form.update({
        where: {
          uid: form.uid,
          central_account_uid: user.centralAccountUid,
          organization_uid: user.organizationUid,
        },
        data: {
          updated_by: user.uid,
          updated_by_user_type: CreatedByUserType.ORGANIZATION_USER,
          translations: {
            updateMany: ["en", "es"].map((locale) => ({
              where: { locale },
              data: { title: formTitle },
            })),
          },
        },
      });
    });
    return this.builder(form.uid, user);
  }

  private validateQuestionSettings(
    item: BuilderItemInput,
    items: BuilderItemInput[],
    itemIndex: number,
  ) {
    const settings = item.settings ?? {};
    const condition = getDisplayCondition(item);
    if (condition) {
      if (!condition.questionId || !condition.value?.trim()) {
        throw new BadRequestException(
          "Conditional display needs a source question and answer",
        );
      }
      const sourceIndex = items.findIndex(
        (candidate) => candidate.id === condition.questionId,
      );
      if (sourceIndex < 0 || sourceIndex >= itemIndex) {
        throw new BadRequestException(
          "Conditional display must reference an earlier question",
        );
      }
      const source = items[sourceIndex];
      if (
        !source ||
        source.type === "section" ||
        source.type === "file_upload" ||
        source.type === "signature" ||
        source.type === "medication_list" ||
        source.type === "height_weight"
      ) {
        throw new BadRequestException(
          "Choose an earlier question that has selectable answers",
        );
      }
    }
    if (
      item.type === "date" &&
      settings.minDate &&
      settings.maxDate &&
      settings.minDate > settings.maxDate
    ) {
      throw new BadRequestException(
        "The earliest allowed date must not be after the latest date",
      );
    }
    if (
      item.type === "number_with_unit" &&
      settings.min &&
      settings.max &&
      Number(settings.min) > Number(settings.max)
    ) {
      throw new BadRequestException(
        "The minimum value must not exceed the maximum value",
      );
    }
    if (item.type === "file_upload") {
      const size = Number(settings.maxFileSizeMb ?? 10);
      if (!Number.isFinite(size) || size < 1 || size > 100) {
        throw new BadRequestException(
          "Maximum file size must be between 1 and 100 MB",
        );
      }
      const extensions = (settings.allowedFileTypes ?? "pdf,jpg,jpeg,png")
        .split(",")
        .map((type) => type.trim());
      if (
        !extensions.length ||
        extensions.some((type) => !/^[a-z0-9]{1,10}$/i.test(type))
      ) {
        throw new BadRequestException(
          "Allowed file types must be comma-separated extensions",
        );
      }
    }
    if (
      ["single_choice", "multiple_choice"].includes(item.type) &&
      !item.options?.length
    ) {
      throw new BadRequestException(
        "Choice questions need at least one option",
      );
    }
  }

  async publish(formId: string, user: ClinicUser) {
    const form = await this.findForm(formId, user);
    if (form.owner_type !== FormOwnerType.ORGANIZATION)
      throw new BadRequestException("Platform-owned forms cannot be published");
    const draft = form.versions.find(
      (v) => v.status === FormVersionStatus.DRAFT,
    );
    if (!draft) throw new BadRequestException("No draft version to publish");
    readFormSchema(draft.schema_snapshot, draft.uid, draft.version_no);
    const snapshot = draft.schema_snapshot as Prisma.InputJsonValue;
    await this.prisma.$transaction(async (tx) => {
      await tx.form_version.update({
        where: {
          uid: draft.uid,
          central_account_uid: user.centralAccountUid,
          organization_uid: user.organizationUid,
          status: FormVersionStatus.DRAFT,
        },
        data: {
          status: FormVersionStatus.PUBLISHED,
          published_at: new Date(),
          published_by: user.uid,
          published_by_type: CreatedByUserType.ORGANIZATION_USER,
          schema_snapshot: snapshot,
          updated_by: user.uid,
          updated_by_user_type: CreatedByUserType.ORGANIZATION_USER,
        },
      });
      await tx.form.update({
        where: {
          uid: form.uid,
          central_account_uid: user.centralAccountUid,
          organization_uid: user.organizationUid,
        },
        data: {
          latest_published_version_uid: draft.uid,
          updated_by: user.uid,
          updated_by_user_type: CreatedByUserType.ORGANIZATION_USER,
        },
      });
    });
    return this.builder(form.uid, user);
  }

  private submissionScope(user: ClinicUser) {
    return {
      central_account_uid: user.centralAccountUid,
      organization_uid: user.organizationUid,
      center_uid: user.centerUid,
    };
  }

  async intakeList(query: IntakeFormsQueryDto, user: ClinicUser) {
    const scope = this.submissionScope(user);
    const statuses: Record<string, FormSubmissionStatus[]> = {
      pending_review: [
        FormSubmissionStatus.SUBMITTED,
        FormSubmissionStatus.UNDER_REVIEW,
      ],
      awaiting_patient: [
        FormSubmissionStatus.SENT,
        FormSubmissionStatus.IN_PROGRESS,
      ],
      completed: [FormSubmissionStatus.SUBMITTED],
    };
    const base: Prisma.form_submissionWhereInput = {
      ...scope,
      ...(statuses[query.queue]
        ? { status: { in: statuses[query.queue] } }
        : {}),
      ...(query.program
        ? {
            form: {
              versions: {
                some: {
                  program_version: {
                    program: {
                      name: { equals: query.program, mode: "insensitive" },
                    },
                  },
                },
              },
            },
          }
        : {}),
      ...(query.provider ? { assigned_provider_uid: query.provider } : {}),
      ...(query.state
        ? {
            patient: {
              addresses: {
                some: { state: { equals: query.state, mode: "insensitive" } },
              },
            },
          }
        : {}),
    };
    if (query.search)
      base.OR = [
        { uid: { contains: query.search, mode: "insensitive" } },
        {
          patient: {
            name: { contains: query.search, mode: "insensitive" },
          },
        },
        { patient: { email: { contains: query.search, mode: "insensitive" } } },
        {
          form: {
            translations: {
              some: { title: { contains: query.search, mode: "insensitive" } },
            },
          },
        },
      ];
    const [
      total,
      all,
      pending,
      awaiting,
      completed,
      programs,
      providers,
      states,
    ] = await Promise.all([
      this.prisma.form_submission.count({ where: base }),
      this.prisma.form_submission.count({ where: scope }),
      this.prisma.form_submission.count({
        where: { ...scope, status: { in: statuses.pending_review } },
      }),
      this.prisma.form_submission.count({
        where: { ...scope, status: { in: statuses.awaiting_patient } },
      }),
      this.prisma.form_submission.count({
        where: { ...scope, status: FormSubmissionStatus.SUBMITTED },
      }),
      this.prisma.form_submission.findMany({
        where: scope,
        distinct: ["form_uid"],
        include: {
          form: {
            include: {
              translations: true,
              versions: {
                include: { program_version: { include: { program: true } } },
              },
            },
          },
        },
      }),
      this.prisma.form_submission.findMany({
        where: { ...scope, assigned_provider_uid: { not: null } },
        distinct: ["assigned_provider_uid"],
        include: { assigned_provider: true },
      }),
      this.prisma.patient_address.findMany({
        where: {
          center_uid: user.centerUid,
          state: { not: null },
          status: Status.ACTIVE,
        },
        distinct: ["state"],
        select: { state: true },
      }),
    ]);
    const rows = await this.prisma.form_submission.findMany({
      where: base,
      orderBy: { last_activity_at: query.sortOrder },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: {
        patient: {
          include: {
            addresses: {
              where: { status: Status.ACTIVE },
              orderBy: { is_default: "desc" },
              take: 1,
            },
          },
        },
        form: {
          include: {
            translations: true,
            versions: {
              include: { program_version: { include: { program: true } } },
            },
          },
        },
        assigned_provider: true,
      },
    });
    return {
      data: rows.map((r) => ({
        id: r.uid,
        patientId: r.patient_uid,
        patientName: r.patient.name,
        patientDob: r.patient.dob?.toISOString().slice(0, 10) ?? "",
        patientState: r.patient.addresses[0]?.state ?? "",
        templateName:
          r.form.translations.find((t) => t.locale === "en")?.title ??
          r.form.translations[0]?.title ??
          "Form",
        program:
          r.form.versions.find((version) => version.program_version?.program)
            ?.program_version?.program.name ?? "—",
        status: r.status,
        completionPercent: r.completion_percent,
        sentAt: r.sent_at?.toISOString() ?? null,
        submittedAt: r.submitted_at?.toISOString() ?? null,
        assignedProvider: r.assigned_provider?.name ?? null,
        lastActivity: r.last_activity_at.toISOString(),
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
      counts: {
        all,
        pendingReview: pending,
        awaitingPatient: awaiting,
        completed,
      },
      facets: {
        programs: [
          ...new Set(
            programs.map(
              (p) =>
                p.form.versions.find(
                  (version) => version.program_version?.program,
                )?.program_version?.program.name ?? "—",
            ),
          ),
        ],
        providers: providers
          .map((p) => p.assigned_provider?.name)
          .filter((x): x is string => Boolean(x)),
        states: states
          .map((s) => s.state)
          .filter((x): x is string => Boolean(x)),
      },
    };
  }

  async resend(submissionId: string, user: ClinicUser) {
    const where = { uid: submissionId, ...this.submissionScope(user) };
    const found = await this.prisma.form_submission.findFirst({ where });
    if (!found) throw new NotFoundException("Intake submission not found");
    if (
      found.status !== FormSubmissionStatus.SENT &&
      found.status !== FormSubmissionStatus.IN_PROGRESS &&
      found.status !== FormSubmissionStatus.EXPIRED
    )
      throw new BadRequestException(
        "Only awaiting-patient forms can be resent",
      );
    const now = new Date();
    await this.prisma.form_submission.update({
      where: { uid: found.uid, ...this.submissionScope(user) },
      data: { sent_at: now, last_activity_at: now },
    });
    // TODO: Dispatch the intake link by the configured email/SMS notification provider.
    return { ok: true };
  }

  async createSubmission(dto: CreateSubmissionDto, user: ClinicUser) {
    const form = await this.findForm(dto.form_uid, user);
    const versionUid = form.latest_published_version_uid;
    if (!versionUid)
      throw new BadRequestException("Form has no published version");
    const patient = await this.prisma.patient.findFirst({
      where: { uid: dto.patient_uid, ...this.submissionScope(user) },
    });
    if (!patient) throw new NotFoundException("Patient not found");
    const record = await this.prisma.form_submission.create({
      data: {
        uid: createUid(),
        ...this.submissionScope(user),
        patient_uid: patient.uid,
        form_uid: form.uid,
        form_version_uid: versionUid,
        assigned_provider_uid: dto.assigned_provider_uid,
        status: FormSubmissionStatus.SENT,
        sent_at: new Date(),
        created_by: user.uid,
        created_by_user_type: CreatedByUserType.ORGANIZATION_USER,
      },
    });
    return { id: record.uid };
  }
}
