"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Anchor,
  Badge,
  Box,
  Button,
  Checkbox,
  Divider,
  Group,
  Loader,
  Paper,
  Radio,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconArrowLeft,
  IconCheck,
  IconCircleCheck,
  IconEdit,
} from "@tabler/icons-react";
import type { BuilderItem } from "@/components/clinic/clinic-form-builder/types";
import {
  fetchPatientHealthForm,
  savePatientHealthFormDraft,
  submitPatientHealthForm,
  type PatientDetails,
} from "@/lib/api/patient";

type AnswerMap = Record<string, string | string[]>;

type FormSection = {
  id: string;
  title: string;
  helpText: string;
  displayCondition?: BuilderItem["displayCondition"];
  items: BuilderItem[];
};

function groupSections(items: BuilderItem[]): FormSection[] {
  const sections: FormSection[] = [];
  let current: FormSection | null = null;

  for (const item of items) {
    if (item.type === "section") {
      if (current) sections.push(current);
      current = {
        id: item.id,
        title: item.label?.en || "Section",
        helpText: item.helpText?.en || "",
        displayCondition: item.displayCondition,
        items: [],
      };
      continue;
    }

    if (!current) {
      current = {
        id: "general",
        title: "Health questions",
        helpText: "",
        items: [],
      };
    }
    current.items.push(item);
  }

  if (current) sections.push(current);
  return sections;
}

function isConditionMet(
  cond: BuilderItem["displayCondition"] | undefined,
  answers: AnswerMap,
): boolean {
  if (!cond) return true;
  const val = answers[cond.questionId];
  if (Array.isArray(val)) {
    return val.some((v) => v.toLowerCase() === cond.value.toLowerCase());
  }
  return (val ?? "").toLowerCase() === cond.value.toLowerCase();
}

function validateQuestion(
  item: BuilderItem,
  value: string | string[] | undefined,
): string | null {
  if (item.type === "section" || item.type === "note") return null;
  const isEmpty =
    item.type === "multiple_choice"
      ? !Array.isArray(value) || value.length === 0
      : typeof value !== "string" || value.trim().length === 0;

  if (item.required && isEmpty) {
    return "This field is required.";
  }
  if (isEmpty) return null;

  if (item.type === "number_with_unit" && typeof value === "string") {
    const num = Number(value.trim());
    if (!Number.isFinite(num)) {
      return "Please enter a valid number.";
    }
    const min = item.settings?.min ? Number(item.settings.min) : undefined;
    const max = item.settings?.max ? Number(item.settings.max) : undefined;
    if (min !== undefined && Number.isFinite(min) && num < min) {
      return `Minimum value is ${min}.`;
    }
    if (max !== undefined && Number.isFinite(max) && num > max) {
      return `Maximum value is ${max}.`;
    }
  }
  return null;
}

type HealthFormStepProps = {
  mode: "questions" | "review";
  patientDetails: PatientDetails;
  onModeChange: (next: "questions" | "review") => void;
  onBackToDetails: () => void;
  onSavedChange: (saved: boolean) => void;
};

export default function HealthFormStep({
  mode,
  patientDetails,
  onModeChange,
  onBackToDetails,
  onSavedChange,
}: HealthFormStepProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [submissionUid, setSubmissionUid] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("Health questions");
  const [items, setItems] = useState<BuilderItem[]>([]);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sectionIndex, setSectionIndex] = useState(0);

  const draftTimerRef = useRef<number | null>(null);
  const hasHydratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    fetchPatientHealthForm()
      .then((form) => {
        if (!active) return;
        if (!form) {
          setItems([]);
          setSubmissionUid(null);
          return;
        }
        setSubmissionUid(form.submissionUid);
        setFormTitle(form.title || "Health questions");
        setItems(form.items as BuilderItem[]);
        setAnswers(form.answers ?? {});
        setSubmittedAt(form.submittedAt);

        if (form.hasDraft) {
          notifications.show({
            title: "Draft restored",
            message: "We restored your previously saved answers.",
            color: "blue",
          });
        }
        hasHydratedRef.current = true;
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : "Could not load health form.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (draftTimerRef.current) window.clearTimeout(draftTimerRef.current);
    };
  }, []);

  const visibleSections = useMemo(
    () =>
      groupSections(items).filter((sec) =>
        isConditionMet(sec.displayCondition, answers),
      ),
    [items, answers],
  );

  const currentSection = visibleSections[sectionIndex] ?? visibleSections[0];

  const completionPercent = useMemo(() => {
    const answerable = items.filter(
      (i) => i.type !== "section" && i.type !== "note",
    );
    if (answerable.length === 0) return 0;
    const answered = answerable.filter((i) => {
      const v = answers[i.id];
      return Array.isArray(v)
        ? v.length > 0
        : typeof v === "string" && v.trim().length > 0;
    }).length;
    return Math.round((answered / answerable.length) * 100);
  }, [items, answers]);

  function scheduleDraftSave(nextAnswers: AnswerMap) {
    if (!submissionUid || !hasHydratedRef.current || submittedAt) return;
    if (draftTimerRef.current) window.clearTimeout(draftTimerRef.current);
    draftTimerRef.current = window.setTimeout(() => {
      setSaving(true);
      savePatientHealthFormDraft({
        submissionUid,
        answers: nextAnswers,
        completionPercent,
      })
        .then(() => onSavedChange(true))
        .catch(() => {})
        .finally(() => setSaving(false));
    }, 600);
  }

  function updateAnswer(id: string, value: string | string[]) {
    setAnswers((prev) => {
      const next = { ...prev, [id]: value };
      scheduleDraftSave(next);
      return next;
    });
    if (errors[id]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }

  function validateSection(section: FormSection | undefined): boolean {
    if (!section) return true;
    const nextErrors: Record<string, string> = {};
    for (const item of section.items) {
      if (!isConditionMet(item.displayCondition, answers)) continue;
      const err = validateQuestion(item, answers[item.id]);
      if (err) nextErrors[item.id] = err;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleNext() {
    if (!validateSection(currentSection)) {
      notifications.show({
        title: "Check required fields",
        message: "Please answer the highlighted questions before continuing.",
        color: "red",
      });
      return;
    }

    if (submissionUid) {
      await savePatientHealthFormDraft({
        submissionUid,
        answers,
        completionPercent,
      }).catch(() => {});
      onSavedChange(true);
    }

    if (sectionIndex < visibleSections.length - 1) {
      setSectionIndex((prev) => prev + 1);
    } else {
      onModeChange("review");
    }
  }

  async function handleSubmit() {
    if (!submissionUid) return;
    setSubmitting(true);
    try {
      const res = await submitPatientHealthForm({
        submissionUid,
        answers,
        completionPercent: 100,
      });
      setSubmittedAt(res.submittedAt);
      onSavedChange(true);
      notifications.show({
        title: "Submitted",
        message: "Your health questions have been sent for provider review.",
        color: "teal",
      });
    } catch (err: unknown) {
      notifications.show({
        title: "Submission failed",
        message: err instanceof Error ? err.message : "Please try again.",
        color: "red",
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <Group justify="center" py="xl">
        <Loader size="sm" />
        <Text size="sm" c="dimmed">
          Loading health questions...
        </Text>
      </Group>
    );
  }

  if (loadError) {
    return (
      <Alert color="red" variant="light" title="Could not load form">
        {loadError}
      </Alert>
    );
  }

  if (submittedAt) {
    return (
      <Paper withBorder radius="md" p="xl" bg="white">
        <Stack align="center" gap="sm" ta="center">
          <IconCircleCheck size={40} color="#0f766e" />
          <Title order={2} fz={24}>
            You&apos;re all set!
          </Title>
          <Text size="sm" c="dimmed" maw={420}>
            Thank you, {patientDetails.firstName}. Your answers have been
            submitted to {patientDetails.clinicName} for provider review.
          </Text>
          <Badge color="teal" variant="light">
            Submitted
          </Badge>
        </Stack>
      </Paper>
    );
  }

  if (!submissionUid || visibleSections.length === 0) {
    return (
      <Stack gap="md">
        <Alert color="gray" variant="light" title="No intake form assigned">
          Your clinic has not published an intake form for this visit yet. You
          can still return to confirm your details.
        </Alert>
        <Group>
          <Button variant="default" onClick={onBackToDetails}>
            Back to confirm details
          </Button>
        </Group>
      </Stack>
    );
  }

  if (mode === "review") {
    return (
      <Stack gap="lg">
        <Stack gap={4}>
          <Anchor
            component="button"
            type="button"
            size="sm"
            c="dark"
            onClick={() => onModeChange("questions")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              width: "fit-content",
            }}
          >
            <IconArrowLeft size={14} /> Back to health questions
          </Anchor>
          <Title order={1} fz={28} fw={700}>
            Review your answers
          </Title>
          <Text size="sm" c="dimmed">
            Check everything below before sending it to your provider.
          </Text>
        </Stack>

        <Paper withBorder radius="md" p="md" bg="white">
          <Group justify="space-between" mb="xs">
            <Text fw={600} size="sm">
              Confirmed details
            </Text>
            <Button
              size="xs"
              variant="subtle"
              leftSection={<IconEdit size={13} />}
              onClick={onBackToDetails}
            >
              Edit
            </Button>
          </Group>
          <Divider mb="xs" />
          <Stack gap={6}>
            <Group>
              <Text size="xs" c="dimmed" w={120}>
                Name
              </Text>
              <Text size="sm" fw={500}>
                {patientDetails.legalName}
              </Text>
            </Group>
            <Group>
              <Text size="xs" c="dimmed" w={120}>
                Phone
              </Text>
              <Text size="sm">{patientDetails.phone || "—"}</Text>
            </Group>
            <Group>
              <Text size="xs" c="dimmed" w={120}>
                Email
              </Text>
              <Text size="sm">{patientDetails.email || "—"}</Text>
            </Group>
            <Group>
              <Text size="xs" c="dimmed" w={120}>
                Current state
              </Text>
              <Text size="sm">{patientDetails.currentState}</Text>
            </Group>
          </Stack>
        </Paper>

        {visibleSections.map((sec, idx) => (
          <Paper key={sec.id} withBorder radius="md" p="md" bg="white">
            <Group justify="space-between" mb="xs">
              <Text fw={600} size="sm">
                {sec.title}
              </Text>
              <Button
                size="xs"
                variant="subtle"
                leftSection={<IconEdit size={13} />}
                onClick={() => {
                  setSectionIndex(idx);
                  onModeChange("questions");
                }}
              >
                Edit
              </Button>
            </Group>
            <Divider mb="xs" />
            <Stack gap={8}>
              {sec.items
                .filter(
                  (q) =>
                    q.type !== "note" &&
                    isConditionMet(q.displayCondition, answers),
                )
                .map((q) => {
                  const val = answers[q.id];
                  const display = Array.isArray(val)
                    ? val.join(", ")
                    : val || "—";
                  return (
                    <Box key={q.id}>
                      <Text size="xs" c="dimmed">
                        {q.label?.en}
                      </Text>
                      <Text size="sm" fw={500}>
                        {display}
                      </Text>
                    </Box>
                  );
                })}
            </Stack>
          </Paper>
        ))}

        <Group justify="flex-end" gap="sm" pt="sm">
          <Button variant="default" onClick={() => onModeChange("questions")}>
            Back
          </Button>
          <Button
            color="red.8"
            loading={submitting}
            leftSection={<IconCheck size={15} />}
            onClick={handleSubmit}
          >
            Submit for review
          </Button>
        </Group>
      </Stack>
    );
  }

  return (
    <Stack gap="lg">
      <Stack gap={4}>
        <Group justify="space-between">
          <Anchor
            component="button"
            type="button"
            size="sm"
            c="dark"
            onClick={() => {
              if (sectionIndex > 0) setSectionIndex((prev) => prev - 1);
              else onBackToDetails();
            }}
            style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
          >
            <IconArrowLeft size={14} /> Back
          </Anchor>
          {saving && (
            <Text size="xs" c="dimmed">
              Saving draft...
            </Text>
          )}
        </Group>
        <Title order={1} fz={28} fw={700}>
          {currentSection?.title || formTitle}
        </Title>
        {currentSection?.helpText && (
          <Text size="sm" c="dimmed">
            {currentSection.helpText}
          </Text>
        )}
        <Text size="xs" c="dimmed">
          Section {sectionIndex + 1} of {visibleSections.length} ·{" "}
          {completionPercent}% complete
        </Text>
      </Stack>

      <Paper withBorder radius="md" p="lg" bg="white">
        <Stack gap="md">
          {currentSection?.items
            .filter((item) => isConditionMet(item.displayCondition, answers))
            .map((item) => {
              const label = item.label?.en || "";
              const helpText = item.helpText?.en || "";
              const val = answers[item.id];
              const error = errors[item.id];

              if (item.type === "note") {
                return (
                  <Alert key={item.id} color="gray" variant="light">
                    {label}
                  </Alert>
                );
              }

              if (item.type === "yes_no") {
                return (
                  <Radio.Group
                    key={item.id}
                    label={label}
                    description={helpText || undefined}
                    required={item.required}
                    error={error}
                    value={typeof val === "string" ? val : ""}
                    onChange={(v) => updateAnswer(item.id, v)}
                  >
                    <Group mt="xs">
                      <Radio value="Yes" label="Yes" />
                      <Radio value="No" label="No" />
                    </Group>
                  </Radio.Group>
                );
              }

              if (item.type === "single_choice") {
                return (
                  <Radio.Group
                    key={item.id}
                    label={label}
                    description={helpText || undefined}
                    required={item.required}
                    error={error}
                    value={typeof val === "string" ? val : ""}
                    onChange={(v) => updateAnswer(item.id, v)}
                  >
                    <Stack gap="xs" mt="xs">
                      {(item.options ?? []).map((opt) => (
                        <Radio
                          key={opt.en}
                          value={opt.en}
                          label={opt.en}
                        />
                      ))}
                    </Stack>
                  </Radio.Group>
                );
              }

              if (item.type === "multiple_choice") {
                const selected = Array.isArray(val) ? val : [];
                return (
                  <Checkbox.Group
                    key={item.id}
                    label={label}
                    description={helpText || undefined}
                    required={item.required}
                    error={error}
                    value={selected}
                    onChange={(v) => updateAnswer(item.id, v)}
                  >
                    <Stack gap="xs" mt="xs">
                      {(item.options ?? []).map((opt) => (
                        <Checkbox
                          key={opt.en}
                          value={opt.en}
                          label={opt.en}
                        />
                      ))}
                    </Stack>
                  </Checkbox.Group>
                );
              }

              if (item.type === "medication_list") {
                return (
                  <Textarea
                    key={item.id}
                    label={label}
                    description={helpText || undefined}
                    required={item.required}
                    error={error}
                    minRows={3}
                    value={typeof val === "string" ? val : ""}
                    onChange={(e) => updateAnswer(item.id, e.currentTarget.value)}
                  />
                );
              }

              return (
                <TextInput
                  key={item.id}
                  label={label}
                  description={helpText || undefined}
                  required={item.required}
                  error={error}
                  type={
                    item.type === "date"
                      ? "date"
                      : item.type === "number_with_unit"
                        ? "number"
                        : "text"
                  }
                  rightSection={
                    item.type === "number_with_unit" && item.settings?.unit ? (
                      <Text size="xs" c="dimmed" pr="xs">
                        {item.settings.unit}
                      </Text>
                    ) : undefined
                  }
                  value={typeof val === "string" ? val : ""}
                  onChange={(e) => updateAnswer(item.id, e.currentTarget.value)}
                />
              );
            })}
        </Stack>
      </Paper>

      <Group justify="flex-end" gap="sm">
        <Button
          variant="default"
          onClick={() => {
            if (sectionIndex > 0) setSectionIndex((prev) => prev - 1);
            else onBackToDetails();
          }}
        >
          Back
        </Button>
        <Button color="red.8" onClick={handleNext} miw={160}>
          {sectionIndex < visibleSections.length - 1
            ? "Next section"
            : "Review answers"}
        </Button>
      </Group>
    </Stack>
  );
}
