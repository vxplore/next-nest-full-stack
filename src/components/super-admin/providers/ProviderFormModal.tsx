"use client";

import {
  Alert,
  Button,
  Checkbox,
  Divider,
  Group,
  Modal,
  MultiSelect,
  NumberInput,
  Radio,
  Select,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { useState } from "react";
import { toast } from "@/components/commons/toast-message";
import {
  COMPLIANCE_STATUS_OPTIONS,
  CREDENTIAL_OPTIONS,
  US_STATE_CODES,
} from "./constants";
import type {
  ComplianceStatus,
  ProviderCredential,
  ProviderRecord,
} from "./types";

type ProviderFormModalProps = {
  opened: boolean;
  provider: ProviderRecord | null;
  providers?: ProviderRecord[];
  onClose: () => void;
  onSave: (record: ProviderRecord, isEdit: boolean) => void;
};

type FormErrors = {
  name?: string;
  npi?: string;
  licensedStates?: string;
  clinics?: string;
};

export default function ProviderFormModal({
  opened,
  provider,
  providers = [],
  onClose,
  onSave,
}: ProviderFormModalProps) {
  const isEdit = Boolean(provider);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={isEdit ? "Edit Provider" : "Add Provider"}
      centered
      size={isEdit ? "md" : "lg"}
    >
      {opened ? (
        isEdit ? (
          <ProviderFormContent
            key={provider?.uid ?? "edit-provider"}
            provider={provider}
            onClose={onClose}
            onSave={onSave}
          />
        ) : (
          <AddProviderContent
            key="new-provider"
            providers={providers}
            onClose={onClose}
            onSave={onSave}
          />
        )
      ) : null}
    </Modal>
  );
}

type AddErrors = {
  searchNpi?: string;
  name?: string;
  email?: string;
  phone?: string;
};

function AddProviderContent({
  providers,
  onClose,
  onSave,
}: {
  providers: ProviderRecord[];
  onClose: () => void;
  onSave: (record: ProviderRecord, isEdit: boolean) => void;
}) {
  const [searchNpi, setSearchNpi] = useState("");
  const [searchResult, setSearchResult] = useState<
    | { status: "found"; provider: ProviderRecord }
    | { status: "not_found"; npi: string }
    | null
  >(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryChannel, setDeliveryChannel] = useState<"email" | "whatsapp">(
    "email",
  );
  const [errors, setErrors] = useState<AddErrors>({});

  function handleSearchNpi() {
    const trimmed = searchNpi.trim();
    if (!/^\d{10}$/.test(trimmed)) {
      setErrors((prev) => ({
        ...prev,
        searchNpi: "Enter a valid 10-digit NPI.",
      }));
      setSearchResult(null);
      return;
    }

    setErrors((prev) => ({ ...prev, searchNpi: undefined }));
    const match = providers.find((item) => item.npi === trimmed);
    if (match) {
      setSearchResult({ status: "found", provider: match });
    } else {
      setSearchResult({ status: "not_found", npi: trimmed });
    }
  }

  function validateOnboarding(): boolean {
    const nextErrors: AddErrors = {};
    if (!name.trim()) {
      nextErrors.name = "Provider name is required.";
    }
    if (deliveryChannel === "email") {
      const trimmedEmail = email.trim();
      if (!trimmedEmail) {
        nextErrors.email = "Email is required.";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        nextErrors.email = "Enter a valid email address.";
      }
    } else {
      const normalizedPhone = phone.trim().replace(/[\s().-]/g, "");
      if (!normalizedPhone) {
        nextErrors.phone = "WhatsApp number is required.";
      } else if (!/^\+?[1-9]\d{7,14}$/.test(normalizedPhone)) {
        nextErrors.phone = "Enter a valid WhatsApp number with country code.";
      }
    }
    setErrors((prev) => ({
      searchNpi: prev.searchNpi,
      ...nextErrors,
    }));
    return Object.keys(nextErrors).length === 0;
  }

  function handleSendOnboardingLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validateOnboarding()) return;

    const recipient = deliveryChannel === "email" ? email.trim() : phone.trim();
    // const record: ProviderRecord = {
    //   uid: `prv_${Date.now().toString(36)}`,
    //   name: name.trim(),
    //   credential: "MD",
    //   npi: "Pending",
    //   licensedStates: [],
    //   group: null,
    //   clinics: "Pending onboarding",
    //   complianceStatus: "Restricted",
    //   isInvitation: true,
    //   complianceNote: `Onboarding link sent via ${deliveryChannel === "email" ? "email" : "WhatsApp"} to ${recipient}`,
    //   reviews30d: 0,
    // };

    // onSave(record, false);
    // toast.success(
    //   `Onboarding link sent to ${recipient} via ${deliveryChannel === "email" ? "email" : "WhatsApp"}.`,
    // );
    // onClose();

    console.log(name,recipient)
  }

  return (
    <Stack gap="md">
      <Alert color="cyan" variant="light" radius="md">
        Search by NPI for an onboarded provider. If they are not found, send an
        onboarding link so they can complete their own profile.
      </Alert>

      <Stack gap={6}>
        <Text size="sm" fw={500}>
          Search NPI
        </Text>
        <Group align="flex-start" gap="sm">
          <TextInput
            aria-label="Search NPI"
            placeholder="10-digit NPI"
            maxLength={10}
            value={searchNpi}
            error={errors.searchNpi}
            onChange={(event) => {
              setSearchNpi(event.currentTarget.value.replace(/\D/g, ""));
              if (errors.searchNpi) {
                setErrors((prev) => ({ ...prev, searchNpi: undefined }));
              }
              if (searchResult) setSearchResult(null);
            }}
            style={{ flex: 1 }}
          />
          <Button
            type="button"
            variant="outline"
            onClick={handleSearchNpi}
            miw={150}
          >
            Search
          </Button>
        </Group>

        {searchResult?.status === "found" ? (
          <Alert color="green" variant="light" radius="md" mt={4}>
            Provider already onboarded:{" "}
            <strong>{searchResult.provider.name}</strong> (
            {searchResult.provider.credential} · NPI {searchResult.provider.npi}
            ) — {searchResult.provider.complianceStatus}.
          </Alert>
        ) : null}

        {searchResult?.status === "not_found" ? (
          <Text size="xs" c="dimmed" mt={2}>
            No onboarded provider found for NPI {searchResult.npi}. Send an
            onboarding link below.
          </Text>
        ) : null}
      </Stack>

      <Divider />

      <form onSubmit={handleSendOnboardingLink} noValidate>
        <Stack gap="sm">
          <Text size="sm" fw={600}>
            Send Provider Onboarding Link
          </Text>

          <TextInput
            label="Provider Name"
            placeholder="e.g., Dr. Brady Veal"
            required
            value={name}
            error={errors.name}
            onChange={(event) => {
              setName(event.currentTarget.value);
              if (errors.name) {
                setErrors((prev) => ({ ...prev, name: undefined }));
              }
            }}
          />

          <Radio.Group
            label="Send onboarding link via"
            value={deliveryChannel}
            onChange={(value) => {
              if (value === "email" || value === "whatsapp") {
                setDeliveryChannel(value);
                setErrors((prev) => ({
                  ...prev,
                  email: undefined,
                  phone: undefined,
                }));
              }
            }}
          >
            <Group mt="xs">
              <Radio value="email" label="Email" />
              <Radio value="whatsapp" label="WhatsApp" />
            </Group>
          </Radio.Group>

          {deliveryChannel === "email" ? (
            <TextInput
              label="Email"
              type="email"
              required
              value={email}
              error={errors.email}
              onChange={(event) => {
                setEmail(event.currentTarget.value);
                if (errors.email) {
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
            />
          ) : (
            <TextInput
              label="WhatsApp Number"
              type="tel"
              placeholder="+1 555 123 4567"
              required
              value={phone}
              error={errors.phone}
              onChange={(event) => {
                setPhone(event.currentTarget.value);
                if (errors.phone) {
                  setErrors((prev) => ({ ...prev, phone: undefined }));
                }
              }}
            />
          )}

          <Text size="xs" c="dimmed">
            {deliveryChannel === "email"
              ? "The provider will receive the link by email and complete NPI, license, and address before clinic assignment."
              : "Include the country code. The provider will receive the link on WhatsApp and complete NPI, license, and address before clinic assignment."}
          </Text>

          <Group justify="flex-end" mt="xs">
            <Button variant="default" type="button" onClick={onClose}>
              Close
            </Button>
            <Button type="submit" className="btn-primary">
              Send Onboarding Link
            </Button>
          </Group>
        </Stack>
      </form>
    </Stack>
  );
}

function ProviderFormContent({
  provider,
  onClose,
  onSave,
}: Omit<ProviderFormModalProps, "opened">) {
  const isEdit = Boolean(provider);

  const [name, setName] = useState(provider?.name ?? "");
  const [credential, setCredential] = useState<ProviderCredential>(
    provider?.credential ?? "MD",
  );
  const [npi, setNpi] = useState(provider?.npi ?? "");
  const [licensedStates, setLicensedStates] = useState<string[]>(
    provider?.licensedStates ?? ["TX"],
  );
  const [group, setGroup] = useState(provider?.group ?? "");
  const [clinics, setClinics] = useState(provider?.clinics ?? "");
  const [complianceStatus, setComplianceStatus] = useState<ComplianceStatus>(
    provider?.complianceStatus ?? "Compliant",
  );
  const [complianceNote, setComplianceNote] = useState(
    provider?.complianceNote ?? "",
  );
  const [expiringWithin60Days, setExpiringWithin60Days] = useState(
    Boolean(provider?.expiringWithin60Days),
  );
  const [reviews30d, setReviews30d] = useState<number | string>(
    provider?.reviews30d ?? 0,
  );
  const [errors, setErrors] = useState<FormErrors>({});

  function validate(): boolean {
    const nextErrors: FormErrors = {};
    if (!name.trim()) {
      nextErrors.name = "Provider name is required.";
    }
    if (!/^\d{10}$/.test(npi.trim())) {
      nextErrors.npi = "NPI must be a 10-digit number.";
    }
    if (licensedStates.length === 0) {
      nextErrors.licensedStates = "Select at least one licensed state.";
    }
    if (!clinics.trim()) {
      nextErrors.clinics = "Clinic assignment is required.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate()) return;

    const record: ProviderRecord = {
      uid: provider?.uid ?? `prv_${Date.now().toString(36)}`,
      name: name.trim(),
      credential,
      npi: npi.trim(),
      licensedStates,
      group: group.trim() || null,
      clinics: clinics.trim(),
      complianceStatus,
      complianceNote: complianceNote.trim() || undefined,
      expiringWithin60Days,
      reviews30d: Number(reviews30d) || 0,
    };

    onSave(record, isEdit);
    toast.success(`Provider ${isEdit ? "updated" : "added"} successfully.`);
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="sm">
        <TextInput
          label="Provider Name"
          placeholder="e.g., Dr. Brady Veal"
          required
          value={name}
          error={errors.name}
          onChange={(event) => {
            setName(event.currentTarget.value);
            if (errors.name)
              setErrors((prev) => ({ ...prev, name: undefined }));
          }}
        />

        <Group grow>
          <Select
            label="Credential"
            data={CREDENTIAL_OPTIONS}
            value={credential}
            allowDeselect={false}
            onChange={(value) => {
              if (value) setCredential(value as ProviderCredential);
            }}
          />
          <TextInput
            label="NPI"
            placeholder="10-digit NPI"
            required
            maxLength={10}
            value={npi}
            error={errors.npi}
            onChange={(event) => {
              setNpi(event.currentTarget.value.replace(/\D/g, ""));
              if (errors.npi)
                setErrors((prev) => ({ ...prev, npi: undefined }));
            }}
          />
        </Group>

        <MultiSelect
          label="Licensed States"
          placeholder="Select states"
          required
          searchable
          data={US_STATE_CODES}
          value={licensedStates}
          error={errors.licensedStates}
          onChange={(values) => {
            setLicensedStates(values);
            if (errors.licensedStates) {
              setErrors((prev) => ({ ...prev, licensedStates: undefined }));
            }
          }}
        />

        <Group grow>
          <TextInput
            label="Provider Group"
            placeholder="e.g., Lone Star Clinical"
            value={group}
            onChange={(event) => setGroup(event.currentTarget.value)}
          />
          <TextInput
            label="Clinics"
            placeholder="e.g., Wellness Spot or 12 clinics"
            required
            value={clinics}
            error={errors.clinics}
            onChange={(event) => {
              setClinics(event.currentTarget.value);
              if (errors.clinics) {
                setErrors((prev) => ({ ...prev, clinics: undefined }));
              }
            }}
          />
        </Group>

        <Group grow>
          <Select
            label="Compliance Status"
            data={COMPLIANCE_STATUS_OPTIONS}
            value={complianceStatus}
            allowDeselect={false}
            onChange={(value) => {
              if (value) setComplianceStatus(value as ComplianceStatus);
            }}
          />
          <NumberInput
            label="Reviews (30 d)"
            min={0}
            value={reviews30d}
            onChange={setReviews30d}
          />
        </Group>

        <TextInput
          label="Compliance Note"
          placeholder="e.g., TX licence expires 12/14 · 24 days"
          value={complianceNote}
          onChange={(event) => setComplianceNote(event.currentTarget.value)}
        />

        <Checkbox
          label="Licence or credential expiring within 60 days"
          checked={expiringWithin60Days}
          onChange={(event) =>
            setExpiringWithin60Days(event.currentTarget.checked)
          }
        />

        <Group justify="flex-end" mt="xs">
          <Button variant="default" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="btn-primary">
            {isEdit ? "Save Changes" : "Add Provider"}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
