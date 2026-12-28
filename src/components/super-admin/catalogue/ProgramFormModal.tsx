"use client";

import {
  Alert,
  Button,
  Group,
  Modal,
  Select,
  Stack,
  TextInput,
} from "@mantine/core";
import { useEffect, useMemo, useState } from "react";
import { toast } from "@/components/commons/toast-message";
import {
  createProgram,
  getActiveProgramCategories,
  updateProgram,
  type ProgramCategoryOption,
  type ProgramListItem,
  type ProgramStatus,
} from "@/lib/api/super-admin/catalogue";
import { PROGRAM_FORM_STATUS_OPTIONS, getErrorMessage } from "./constants";

type ProgramFormModalProps = {
  opened: boolean;
  item: ProgramListItem | null;
  onClose: () => void;
  onSaved: () => void;
};

type FormErrors = {
  name?: string;
  programCategoryUid?: string;
};

export default function ProgramFormModal({
  opened,
  item,
  onClose,
  onSaved,
}: ProgramFormModalProps) {
  const isEdit = Boolean(item);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`${isEdit ? "Edit" : "Add"} Program`}
      centered
    >
      {opened ? (
        <ProgramFormContent
          key={item?.uid ?? "new-program"}
          item={item}
          onClose={onClose}
          onSaved={onSaved}
        />
      ) : null}
    </Modal>
  );
}

function ProgramFormContent({
  item,
  onClose,
  onSaved,
}: Omit<ProgramFormModalProps, "opened">) {
  const isEdit = Boolean(item);

  const [name, setName] = useState(item?.name ?? "");
  const [programCategoryUid, setProgramCategoryUid] = useState<string | null>(
    item?.categoryUid ?? null,
  );
  const [status, setStatus] = useState<
    Extract<ProgramStatus, "DRAFT" | "ACTIVE">
  >(item?.status === "DRAFT" ? "DRAFT" : "ACTIVE");
  const [categories, setCategories] = useState<ProgramCategoryOption[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadActiveCategories() {
      try {
        const data = await getActiveProgramCategories(controller.signal);
        setCategories(data);
        setCategoriesError(null);
      } catch (error) {
        if (controller.signal.aborted) return;
        setCategoriesError(
          getErrorMessage(error, "Unable to load active categories."),
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingCategories(false);
        }
      }
    }

    loadActiveCategories();
    return () => controller.abort();
  }, []);

  const categoryOptions = useMemo(() => {
    const options = categories.map((category) => ({
      value: category.uid,
      label: `${category.name} (${category.code})`,
    }));

    if (
      item &&
      !categories.some((category) => category.uid === item.categoryUid)
    ) {
      options.unshift({
        value: item.categoryUid,
        label: `${item.category} (${item.categoryCode})`,
      });
    }

    return options;
  }, [categories, item]);

  function validate(): boolean {
    const nextErrors: FormErrors = {};
    const trimmedName = name.trim();

    if (!trimmedName) {
      nextErrors.name = "Program name is required.";
    } else if (trimmedName.length > 150) {
      nextErrors.name = "Program name must be 150 characters or fewer.";
    }

    if (!programCategoryUid) {
      nextErrors.programCategoryUid = "Category is required.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate() || submitting || !programCategoryUid) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        name: name.trim(),
        programCategoryUid,
        status,
      };

      if (item) {
        await updateProgram(item.uid, payload);
      } else {
        await createProgram(payload);
      }

      toast.success(`Program ${isEdit ? "updated" : "created"} successfully.`);
      onSaved();
      onClose();
    } catch (error) {
      const message = getErrorMessage(
        error,
        `Failed to ${isEdit ? "update" : "create"} program.`,
      );
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="md">
        {submitError ? (
          <Alert color="red" variant="light">
            {submitError}
          </Alert>
        ) : null}

        {categoriesError ? (
          <Alert color="yellow" variant="light">
            {categoriesError}
          </Alert>
        ) : null}

        <TextInput
          label="Program Name"
          placeholder="e.g., GLP-1 Weight Loss — Semaglutide"
          required
          maxLength={150}
          value={name}
          error={fieldErrors.name}
          disabled={submitting}
          onChange={(event) => {
            setName(event.currentTarget.value);
            if (fieldErrors.name) {
              setFieldErrors((prev) => ({ ...prev, name: undefined }));
            }
          }}
        />

        <Select
          label="Category"
          placeholder={
            loadingCategories
              ? "Loading active categories..."
              : "Select an active category"
          }
          required
          searchable
          data={categoryOptions}
          value={programCategoryUid}
          error={fieldErrors.programCategoryUid}
          disabled={submitting || loadingCategories}
          onChange={(value) => {
            setProgramCategoryUid(value);
            if (fieldErrors.programCategoryUid) {
              setFieldErrors((prev) => ({
                ...prev,
                programCategoryUid: undefined,
              }));
            }
          }}
        />

        <Select
          label="Status"
          data={PROGRAM_FORM_STATUS_OPTIONS}
          value={status}
          allowDeselect={false}
          disabled={submitting}
          onChange={(value) => {
            if (value === "DRAFT" || value === "ACTIVE") {
              setStatus(value);
            }
          }}
        />

        <Group justify="flex-end" mt="xs">
          <Button
            variant="default"
            type="button"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            loading={submitting}
            disabled={loadingCategories}
            className="btn-primary"
          >
            {isEdit ? "Save Changes" : "Create Program"}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
