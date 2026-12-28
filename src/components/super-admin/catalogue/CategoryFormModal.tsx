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
import { useState } from "react";
import { toast } from "@/components/commons/toast-message";
import {
  createProgramCategory,
  updateProgramCategory,
  type CategoryStatus,
  type ProgramCategoryItem,
} from "@/lib/api/super-admin/catalogue";
import {
  CATEGORY_CODE_PATTERN,
  CATEGORY_FORM_STATUS_OPTIONS,
  getErrorMessage,
} from "./constants";

type CategoryFormModalProps = {
  opened: boolean;
  item: ProgramCategoryItem | null;
  existingCodes: string[];
  onClose: () => void;
  onSaved: () => void;
};

type FormErrors = {
  code?: string;
  name?: string;
};

export default function CategoryFormModal({
  opened,
  item,
  existingCodes,
  onClose,
  onSaved,
}: CategoryFormModalProps) {
  const isEdit = Boolean(item);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`${isEdit ? "Edit" : "Add"} Category`}
      centered
    >
      {opened ? (
        <CategoryFormContent
          key={item?.uid ?? "new-category"}
          item={item}
          existingCodes={existingCodes}
          onClose={onClose}
          onSaved={onSaved}
        />
      ) : null}
    </Modal>
  );
}

function CategoryFormContent({
  item,
  existingCodes,
  onClose,
  onSaved,
}: Omit<CategoryFormModalProps, "opened">) {
  const isEdit = Boolean(item);

  const [code, setCode] = useState(item?.code ?? "");
  const [name, setName] = useState(item?.name ?? "");
  const [status, setStatus] = useState<CategoryStatus>(
    item?.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
  );
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validate(): boolean {
    const nextErrors: FormErrors = {};
    const normalizedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();

    if (!normalizedCode) {
      nextErrors.code = "Category code is required.";
    } else if (normalizedCode.length > 100) {
      nextErrors.code = "Category code must be 100 characters or fewer.";
    } else if (!CATEGORY_CODE_PATTERN.test(normalizedCode)) {
      nextErrors.code =
        "Code may contain uppercase letters, numbers, and single underscores.";
    }

    if (!trimmedName) {
      nextErrors.name = "Category name is required.";
    } else if (trimmedName.length > 150) {
      nextErrors.name = "Category name must be 150 characters or fewer.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate() || submitting) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        status,
      };

      if (item) {
        await updateProgramCategory(item.uid, payload);
      } else {
        await createProgramCategory(payload);
      }

      toast.success(
        `Program category ${isEdit ? "updated" : "created"} successfully.`,
      );
      onSaved();
      onClose();
    } catch (error) {
      const message = getErrorMessage(
        error,
        `Failed to ${isEdit ? "update" : "create"} program category.`,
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

        <TextInput
          label="Category Name"
          placeholder="e.g., GLP-1 Weight Loss"
          required
          maxLength={150}
          value={name}
          error={fieldErrors.name}
          disabled={submitting}
          onChange={(event) => {
            const nextName = event.currentTarget.value;
            setName(nextName);
            if (!isEdit) {
              setCode(generateCategoryCode(nextName, existingCodes));
              if (fieldErrors.code) {
                setFieldErrors((prev) => ({ ...prev, code: undefined }));
              }
            }
            if (fieldErrors.name) {
              setFieldErrors((prev) => ({ ...prev, name: undefined }));
            }
          }}
        />

        <TextInput
          label="Category Code"
          description={
            isEdit
              ? "Category codes cannot be changed after creation."
              : "Generated automatically from the category name."
          }
          placeholder="Generated from category name"
          required
          maxLength={100}
          value={code}
          error={fieldErrors.code}
          disabled
        />

        <Select
          label="Status"
          data={CATEGORY_FORM_STATUS_OPTIONS}
          value={status}
          allowDeselect={false}
          disabled={submitting}
          onChange={(value) => {
            if (value === "ACTIVE" || value === "INACTIVE") {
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
          <Button type="submit" loading={submitting} className="btn-primary">
            {isEdit ? "Save Changes" : "Create Category"}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

function generateCategoryCode(name: string, existingCodes: string[]): string {
  const base =
    name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "CATEGORY";

  const normalizedBase = base.slice(0, 100);
  const usedCodes = new Set(
    existingCodes.map((existingCode) => existingCode.toUpperCase()),
  );
  if (!usedCodes.has(normalizedBase)) return normalizedBase;

  let suffix = 2;
  let candidate = "";
  do {
    const suffixText = `_${suffix}`;
    candidate = `${base.slice(0, 100 - suffixText.length)}${suffixText}`;
    suffix += 1;
  } while (usedCodes.has(candidate));

  return candidate;
}
