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
  createMasterQualification,
  createMasterSpecialty,
  updateMasterQualification,
  updateMasterSpecialty,
  type MasterDataKind,
  type MasterDataStatus,
  type MasterQualificationRecord,
  type MasterSpecialtyRecord,
} from "@/lib/api/super-admin/master-data";
import { FORM_STATUS_OPTIONS, KIND_LABELS, getErrorMessage } from "./constants";

type MasterDataItem = MasterQualificationRecord | MasterSpecialtyRecord;

type MasterDataFormModalProps = {
  opened: boolean;
  kind: MasterDataKind;
  item: MasterDataItem | null;
  onClose: () => void;
  onSaved: () => void;
};

type FormErrors = {
  name?: string;
  abbreviation?: string;
};

export default function MasterDataFormModal({
  opened,
  kind,
  item,
  onClose,
  onSaved,
}: MasterDataFormModalProps) {
  const isEdit = Boolean(item);
  const label = KIND_LABELS[kind].singular;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`${isEdit ? "Edit" : "Add"} ${label}`}
      centered
    >
      {opened ? (
        <MasterDataFormContent
          key={`${kind}-${item?.uid ?? "new"}`}
          kind={kind}
          item={item}
          onClose={onClose}
          onSaved={onSaved}
        />
      ) : null}
    </Modal>
  );
}

function MasterDataFormContent({
  kind,
  item,
  onClose,
  onSaved,
}: Omit<MasterDataFormModalProps, "opened">) {
  const isEdit = Boolean(item);
  const label = KIND_LABELS[kind].singular;

  const [name, setName] = useState(item?.name ?? "");
  const [abbreviation, setAbbreviation] = useState(
    item && "abbreviation" in item ? item.abbreviation : "",
  );
  const [status, setStatus] = useState<MasterDataStatus>(
    item?.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
  );
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validate(): boolean {
    const nextErrors: FormErrors = {};
    const trimmedName = name.trim();
    if (!trimmedName) {
      nextErrors.name = `${label} name is required.`;
    } else if (trimmedName.length > 150) {
      nextErrors.name = `${label} name must be 150 characters or fewer.`;
    }

    if (kind === "qualification") {
      const trimmedAbbr = abbreviation.trim();
      if (!trimmedAbbr) {
        nextErrors.abbreviation = "Abbreviation is required.";
      } else if (trimmedAbbr.length > 30) {
        nextErrors.abbreviation =
          "Abbreviation must be 30 characters or fewer.";
      }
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
      const trimmedName = name.trim();
      if (kind === "qualification") {
        const trimmedAbbr = abbreviation.trim();
        if (item) {
          await updateMasterQualification(item.uid, {
            name: trimmedName,
            abbreviation: trimmedAbbr,
            status,
          });
        } else {
          await createMasterQualification({
            name: trimmedName,
            abbreviation: trimmedAbbr,
            status,
          });
        }
      } else if (item) {
        await updateMasterSpecialty(item.uid, {
          name: trimmedName,
          status,
        });
      } else {
        await createMasterSpecialty({
          name: trimmedName,
          status,
        });
      }

      toast.success(`${label} ${isEdit ? "updated" : "created"} successfully.`);
      onSaved();
      onClose();
    } catch (error) {
      const message = getErrorMessage(
        error,
        `Failed to ${isEdit ? "update" : "create"} ${label.toLowerCase()}.`,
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
          label={`${label} Name`}
          placeholder={
            kind === "qualification"
              ? "e.g., Doctor of Medicine"
              : "e.g., Cardiology"
          }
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

        {kind === "qualification" ? (
          <TextInput
            label="Abbreviation"
            placeholder="e.g., MD"
            required
            maxLength={30}
            value={abbreviation}
            error={fieldErrors.abbreviation}
            disabled={submitting}
            onChange={(event) => {
              setAbbreviation(event.currentTarget.value);
              if (fieldErrors.abbreviation) {
                setFieldErrors((prev) => ({
                  ...prev,
                  abbreviation: undefined,
                }));
              }
            }}
          />
        ) : null}

        <Select
          label="Status"
          data={FORM_STATUS_OPTIONS}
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
          <Button type="submit" loading={submitting}>
            {isEdit ? "Save Changes" : `Create ${label}`}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
