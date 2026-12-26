"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Alert,
  Anchor,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  Divider,
  FileButton,
  Group,
  Loader,
  NumberInput,
  Paper,
  Radio,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Stepper,
  Switch,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import {
  IconArrowLeft,
  IconCircleCheck,
  IconCircleX,
  IconUpload,
} from "@tabler/icons-react";
import { getCountries, type CountryDetail } from "@/lib/api/countries";
import {
  deleteTemporaryFile,
  getFileDownloadUrl,
  uploadTemporaryFile,
} from "@/lib/api/files";
import {
  checkClinicIdentifier,
  createClinicBasics,
  saveClinicServiceModel,
  type CreateClinicBasicsResponse,
} from "@/lib/api/super-admin/clinic";
import { ApiError } from "@/lib/api/super-admin/client";
import { toast } from "@/components/commons/toast-message";

const steps = [
  "Basics",
  "Model",
  "Providers",
  "Pricing & pharmacies",
  "Billing",
  "Review & go live",
] as const;

const draftStorageKey = "super-admin:add-clinic:draft";
const consentOptions = ["HIPAA", "Telehealth", "Program", "Membership"];

const fallbackTimezoneOptions = [
  { value: "America/New_York", label: "America/New_York (Eastern)" },
];

const fallbackCountryOptions = [{ value: "US", label: "United States" }];

type ProviderInvite = {
  name: string;
  npi: string;
  specialty: string;
  location: string;
  status: string;
};

type LabPartner = {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
};

type ClinicDraft = {
  clinicName: string;
  organizationName: string;
  identifier: string;
  website: string;
  country: string;
  timezone: string;
  logoName: string;
  logoPath: string;
  logoFileUid: string;
  logoOwnershipToken: string;
  iconName: string;
  iconPath: string;
  iconFileUid: string;
  iconOwnershipToken: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  serviceModel: "REVIEW_PRESCRIBE" | "REVIEW_ONLY";
  payer: "B2B" | "B2C";
  reviewer: "OWN_PROVIDERS" | "INSPIRELYMD_NETWORK";
  autoDecline: boolean;
  attachNetworkProviders: boolean;
  providerNpi: string;
  providerEmail: string;
  invitedProviders: ProviderInvite[];
  examFee: string;
  pharmacies: Record<string, boolean>;
  labs: LabPartner[];
  billingMethod: "CARD" | "INVOICE";
  autoAuthorise: boolean;
  cardOnFile: boolean;
  cardEnding: string;
  sendCardLinkNotice: boolean;
  revenueShare: boolean;
  consentTemplates: string[];
};

const initialDraft: ClinicDraft = {
  clinicName: "",
  organizationName: "",
  identifier: "",
  website: "",
  country: "US",
  timezone: "America/New_York",
  logoName: "",
  logoPath: "",
  logoFileUid: "",
  logoOwnershipToken: "",
  iconName: "",
  iconPath: "",
  iconFileUid: "",
  iconOwnershipToken: "",
  street: "",
  city: "",
  state: "",
  zip: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  serviceModel: "REVIEW_PRESCRIBE",
  payer: "B2C",
  reviewer: "INSPIRELYMD_NETWORK",
  autoDecline: true,
  attachNetworkProviders: false,
  providerNpi: "",
  providerEmail: "",
  invitedProviders: [],
  examFee: "",
  pharmacies: {},
  labs: [
    {
      id: "inspire-lab",
      name: "Inspire Lab",
      description: "In-house · results in 24–48 h",
      enabled: false,
    },
    {
      id: "quest",
      name: "Quest Diagnostics",
      description: "Patient service centres nationwide",
      enabled: false,
    },
    {
      id: "labcorp",
      name: "Labcorp",
      description: "Draw sites nationwide",
      enabled: false,
    },
    {
      id: "at-home",
      name: "At-home kits",
      description: "Finger-prick kits mailed to the patient",
      enabled: false,
    },
  ],
  billingMethod: "CARD",
  autoAuthorise: false,
  cardOnFile: false,
  cardEnding: "",
  sendCardLinkNotice: false,
  revenueShare: false,
  consentTemplates: [],
};

const stringKeys = [
  "clinicName",
  "organizationName",
  "identifier",
  "website",
  "country",
  "timezone",
  "logoName",
  "iconName",
  "street",
  "city",
  "state",
  "zip",
  "contactName",
  "contactEmail",
  "contactPhone",
  "providerNpi",
  "providerEmail",
  "examFee",
  "cardEnding",
] as const;

type StringDraftKey = (typeof stringKeys)[number];

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Card withBorder radius="md" p={{ base: "sm", sm: "lg" }}>
      <Stack gap="md">
        <div>
          <Title order={3} size="h5">
            {title}
          </Title>
          {description && (
            <Text c="dimmed" size="xs" mt={2}>
              {description}
            </Text>
          )}
        </div>
        <Divider />
        {children}
      </Stack>
    </Card>
  );
}

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

type UploadedImageValue = {
  name: string;
  path: string;
  fileUid: string;
  ownershipToken: string;
};

function UploadField({
  label,
  description,
  value,
  onChange,
  accept,
}: {
  label: string;
  description: string;
  value: UploadedImageValue;
  onChange: (next: UploadedImageValue) => void;
  accept: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>("");

  useEffect(() => {
    if (!value.fileUid) {
      setPreviewUrl("");
      return;
    }
    let cancelled = false;
    getFileDownloadUrl(value.fileUid, value.ownershipToken || undefined)
      .then((res) => {
        if (!cancelled) setPreviewUrl(res.url);
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [value.fileUid, value.ownershipToken]);

  async function handleFileSelect(file: File | null) {
    if (!file) return;

    const allowedTypes = accept
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    const fileType = file.type.trim().toLowerCase();

    if (allowedTypes.length > 0 && !allowedTypes.includes(fileType)) {
      toast.error(
        `Invalid file type for ${label}. Allowed: ${allowedTypes.join(", ")}.`,
      );
      return;
    }
    if (file.size <= 0) {
      toast.error("Selected file is empty.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error(`${label} must be 10 MB or smaller.`);
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadTemporaryFile(file);
      onChange({
        name: uploaded.originalFilename,
        path: `temp/${uploaded.uid}/${uploaded.storedFilename}`,
        fileUid: uploaded.uid,
        ownershipToken: uploaded.ownershipToken,
      });
      toast.success(`${label} uploaded.`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : `Failed to upload ${label}.`;
      toast.error(message);
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove() {
    if (value.fileUid) {
      await deleteTemporaryFile(
        value.fileUid,
        value.ownershipToken || undefined,
      ).catch(() => undefined);
    }
    setPreviewUrl("");
    onChange({ name: "", path: "", fileUid: "", ownershipToken: "" });
  }

  return (
    <div>
      <Text size="sm" fw={500} mb={6}>
        {label}
      </Text>
      <Paper withBorder radius="md" p="xs">
        <Group justify="space-between" align="center" wrap="nowrap" gap="sm">
          <Group gap="sm" wrap="nowrap" className="min-w-0 flex-1">
            <Paper
              withBorder
              radius="sm"
              px={previewUrl ? 0 : "xs"}
              py={previewUrl ? 0 : 6}
              className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden"
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={value.name || label}
                  className="h-full w-full object-contain"
                />
              ) : (
                <Text size="xs" fw={600} truncate>
                  {value.name ? value.name.slice(0, 8) : "+"}
                </Text>
              )}
            </Paper>
            <div className="min-w-0 flex-1">
              <Text size="xs" fw={600} truncate>
                {value.name || "No file yet"}
              </Text>
              <Text size="xs" c="dimmed" lineClamp={2}>
                {description}
              </Text>
            </div>
          </Group>
          <Group gap="xs" wrap="nowrap" className="shrink-0">
            {value.name && (
              <Button
                type="button"
                variant="subtle"
                color="red"
                size="xs"
                disabled={uploading}
                onClick={handleRemove}
              >
                Remove
              </Button>
            )}
            <FileButton accept={accept} onChange={handleFileSelect}>
              {(props) => (
                <Button
                  {...props}
                  variant="default"
                  size="xs"
                  loading={uploading}
                  leftSection={<IconUpload size={14} />}
                  className="shrink-0"
                >
                  Upload
                </Button>
              )}
            </FileButton>
          </Group>
        </Group>
      </Paper>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Group justify="space-between" align="flex-start" wrap="nowrap" gap="md">
      <div className="min-w-0 flex-1">
        <Text size="sm" fw={500} c={disabled ? "dimmed" : undefined}>
          {label}
        </Text>
        {description && (
          <Text size="xs" c="dimmed" mt={2}>
            {description}
          </Text>
        )}
      </div>
      <Switch
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.checked)}
        aria-label={label}
      />
    </Group>
  );
}

function ChoiceCard({
  selected,
  title,
  description,
  footnote,
  disabled = false,
  onSelect,
}: {
  selected: boolean;
  title: string;
  description: string;
  footnote?: string;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <Paper
      withBorder
      radius="md"
      p="sm"
      onClick={() => {
        if (!disabled) onSelect();
      }}
      className={`transition ${
        disabled
          ? "cursor-not-allowed opacity-55"
          : "cursor-pointer hover:border-blue-500"
      }`}
      style={
        selected
          ? {
              borderColor: "var(--theme-primary)",
              backgroundColor: "var(--theme-secondary-foreground)",
            }
          : undefined
      }
    >
      <Group align="flex-start" wrap="nowrap" gap="sm">
        <Radio
          checked={selected}
          disabled={disabled}
          onChange={onSelect}
          mt={2}
          aria-label={title}
          color="gray"
        />
        <div className="min-w-0 flex-1">
          <Text size="sm" fw={600}>
            {title}
          </Text>
          <Text size="xs" c="dimmed" mt={4}>
            {description}
          </Text>
          {footnote && (
            <Text size="xs" c="dimmed" mt={6} fw={500}>
              {footnote}
            </Text>
          )}
        </div>
      </Group>
    </Paper>
  );
}

function ReviewRow({
  title,
  detail,
  complete,
  action,
  onAction,
}: {
  title: string;
  detail: string;
  complete: boolean;
  action?: string;
  onAction?: () => void;
}) {
  const StatusIcon = complete ? IconCircleCheck : IconCircleX;

  return (
    <Group justify="space-between" align="center" wrap="wrap" gap="sm" py="xs">
      <Group
        align="flex-start"
        wrap="nowrap"
        gap="sm"
        className="min-w-0 flex-1"
      >
        <StatusIcon
          size={18}
          className={`mt-0.5 shrink-0 ${
            complete ? "text-green-600" : "text-red-600"
          }`}
          aria-label={complete ? "Complete" : "Action required"}
        />
        <div className="min-w-0 flex-1">
          <Text size="sm" fw={600}>
            {title}
          </Text>
          <Text size="xs" c="dimmed" mt={2}>
            {detail}
          </Text>
        </div>
      </Group>
      {action && onAction && (
        <Button variant="default" size="xs" onClick={onAction}>
          {action}
        </Button>
      )}
    </Group>
  );
}

export default function AddClinicPage() {
  const router = useRouter();
  const [draft, setDraft] = useState<ClinicDraft>(initialDraft);
  const [currentStep, setCurrentStep] = useState(0);
  const [notice, setNotice] = useState("");
  const [savingStep, setSavingStep] = useState(false);
  const [savedClinic, setSavedClinic] =
    useState<CreateClinicBasicsResponse | null>(null);
  const [savedServiceModelUid, setSavedServiceModelUid] = useState<
    string | null
  >(null);
  const [goLivePreviewComplete, setGoLivePreviewComplete] = useState(false);
  const [countries, setCountries] = useState<CountryDetail[]>([]);
  const [identifierCheck, setIdentifierCheck] = useState<{
    status: "idle" | "checking" | "available" | "taken" | "error";
    checkedValue: string;
    message: string;
  }>({ status: "idle", checkedValue: "", message: "" });

  useEffect(() => {
    const trimmed = draft.identifier.trim();
    if (!trimmed || savedClinic) {
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setIdentifierCheck({
        status: "checking",
        checkedValue: trimmed,
        message: "Checking availability...",
      });

      checkClinicIdentifier(trimmed, controller.signal)
        .then((res) => {
          if (cancelled) return;
          setIdentifierCheck({
            status: res.available ? "available" : "taken",
            checkedValue: trimmed,
            message: res.available
              ? "Identifier is available."
              : "This identifier already exists.",
          });
        })
        .catch((error) => {
          if (
            cancelled ||
            (error instanceof DOMException && error.name === "AbortError")
          ) {
            return;
          }
          setIdentifierCheck({
            status: "error",
            checkedValue: trimmed,
            message: "",
          });
        });
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [draft.identifier, savedClinic]);

  useEffect(() => {
    let cancelled = false;
    getCountries()
      .then((data) => {
        if (cancelled) return;
        setCountries(data);
        setDraft((current) => {
          const selectedCountry = data.find(
            (country) => country.iso2 === current.country,
          );
          const timezones = selectedCountry?.timezones ?? [];
          if (
            timezones.length === 0 ||
            timezones.some((item) => item.iana_name === current.timezone)
          ) {
            return current;
          }
          const defaultTimezone =
            timezones.find((item) => item.is_default) ?? timezones[0];
          return defaultTimezone
            ? { ...current, timezone: defaultTimezone.iana_name }
            : current;
        });
      })
      .catch(() => {
        if (!cancelled) setCountries([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const countryOptions = useMemo(() => {
    const options = countries
      .filter((country) => country.iso2 && country.name)
      .map((country) => ({
        value: country.iso2,
        label: country.name,
      }));
    return options.length > 0 ? options : fallbackCountryOptions;
  }, [countries]);

  const timezoneOptions = useMemo(() => {
    const selectedCountry = countries.find(
      (country) => country.iso2 === draft.country,
    );
    const timezones = selectedCountry?.timezones ?? [];
    const options = timezones.map((item) => ({
      value: item.iana_name,
      label:
        item.display_name && item.display_name !== item.iana_name
          ? `${item.iana_name} (${item.display_name})`
          : item.iana_name,
    }));
    return options.length > 0 ? options : fallbackTimezoneOptions;
  }, [countries, draft.country]);

  const stateOptions = useMemo(() => {
    const selectedCountry = countries.find(
      (country) => country.iso2 === draft.country,
    );
    const states = selectedCountry?.states ?? [];
    return states
      .filter((state) => (state.code || state.name) && state.name)
      .map((state) => ({
        value: state.code || state.name,
        label: state.name,
      }));
  }, [countries, draft.country]);

  useEffect(() => {
    try {
      window.localStorage.removeItem(draftStorageKey);
    } catch {
      // Ignore storage errors when clearing legacy draft data.
    }
  }, []);

  function updateField(name: StringDraftKey, value: string) {
    if (name === "identifier" && !value.trim()) {
      setIdentifierCheck({ status: "idle", checkedValue: "", message: "" });
    }
    setDraft((current) => ({ ...current, [name]: value }));
    setGoLivePreviewComplete(false);
  }

  function updateDraft<K extends keyof ClinicDraft>(
    key: K,
    value: ClinicDraft[K],
  ) {
    setDraft((current) => {
      const next = { ...current, [key]: value };
      if (
        key === "serviceModel" &&
        value === "REVIEW_ONLY" &&
        next.payer === "B2C"
      ) {
        next.payer = "B2B";
      }
      return next;
    });
    setGoLivePreviewComplete(false);
  }

  function hasValidBasics() {
    return Boolean(
      draft.clinicName.trim() &&
      draft.organizationName.trim() &&
      draft.identifier.trim() &&
      draft.street.trim() &&
      draft.city.trim() &&
      draft.state.trim() &&
      draft.zip.trim() &&
      draft.contactName.trim() &&
      draft.contactEmail.trim(),
    );
  }

  async function ensureBasicsSaved(): Promise<CreateClinicBasicsResponse | null> {
    if (savedClinic) {
      return savedClinic;
    }

    if (!hasValidBasics()) {
      toast.error(
        "Please fill in all required clinic, address, and contact fields.",
      );
      return null;
    }

    const trimmedIdentifier = draft.identifier.trim();
    if (
      identifierCheck.status === "taken" &&
      identifierCheck.checkedValue === trimmedIdentifier
    ) {
      toast.error(
        "This clinic identifier already exists. Please choose another.",
      );
      return null;
    }

    if (
      identifierCheck.checkedValue !== trimmedIdentifier ||
      identifierCheck.status === "checking" ||
      identifierCheck.status === "error"
    ) {
      const checkResult = await checkClinicIdentifier(trimmedIdentifier);
      if (!checkResult.available) {
        setIdentifierCheck({
          status: "taken",
          checkedValue: trimmedIdentifier,
          message: "This identifier already exists.",
        });
        toast.error(
          "This clinic identifier already exists. Please choose another.",
        );
        return null;
      }
      setIdentifierCheck({
        status: "available",
        checkedValue: trimmedIdentifier,
        message: "Identifier is available.",
      });
    }

    const saved = await createClinicBasics({
      clinicName: draft.clinicName.trim(),
      organizationName: draft.organizationName.trim(),
      identifier: draft.identifier.trim(),
      website: draft.website.trim() || undefined,
      country: draft.country.trim() || undefined,
      timezone: draft.timezone.trim() || undefined,
      logoPath: draft.logoPath.trim() || draft.logoName.trim() || undefined,
      iconPath: draft.iconPath.trim() || draft.iconName.trim() || undefined,
      logoFileUid: draft.logoFileUid.trim() || undefined,
      iconFileUid: draft.iconFileUid.trim() || undefined,
      street: draft.street.trim(),
      city: draft.city.trim(),
      state: draft.state.trim(),
      zip: draft.zip.trim(),
      contactName: draft.contactName.trim(),
      contactEmail: draft.contactEmail.trim(),
      contactPhone: draft.contactPhone.trim() || undefined,
    });
    setSavedClinic(saved);
    return saved;
  }

  async function persistServiceModel() {
    setSavingStep(true);
    setNotice("");
    try {
      const clinic = await ensureBasicsSaved();
      if (!clinic) {
        return;
      }

      const savedModel = await saveClinicServiceModel(clinic.centerUid, {
        serviceType:
          draft.serviceModel === "REVIEW_ONLY"
            ? "REVIEW_ONLY"
            : "REVIEW_AND_PRESCRIBE",
        payerType: draft.payer === "B2B" ? "CLINIC" : "PATIENT",
        providerReviewMode:
          draft.reviewer === "OWN_PROVIDERS" ? "CLINIC" : "NETWORK",
        autoDeclineEnabled: draft.autoDecline,
      });
      setSavedServiceModelUid(savedModel.uid);
      setNotice(
        `Saved clinic basics (center: ${clinic.centerUid}) and service model (${savedModel.uid}).`,
      );
      toast.success("Clinic basics and service model saved to database.");
    } catch (error) {
      const message =
        error instanceof ApiError || error instanceof Error
          ? error.message
          : "Failed to save clinic service model.";
      toast.error(message);
    } finally {
      setSavingStep(false);
    }
  }

  function handleNext(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCurrentStep((step) => Math.min(step + 1, steps.length - 1));
    setNotice("");
    setGoLivePreviewComplete(false);
  }

  function goToStep(step: number) {
    setCurrentStep(step);
    setNotice("");
    setGoLivePreviewComplete(false);
  }

  function handleExit() {
    router.push("/super-admin/clinic");
  }

  function addProviderPreview() {
    if (!/^\d{10}$/.test(draft.providerNpi.trim())) {
      setNotice("Enter a valid 10-digit NPI to preview a provider lookup.");
      return;
    }
    if (!draft.providerEmail.trim()) {
      setNotice("Enter an invite email before adding this provider.");
      return;
    }
    if (
      draft.invitedProviders.some(
        (provider) => provider.npi === draft.providerNpi,
      )
    ) {
      setNotice("This NPI is already in the provider list.");
      return;
    }

    setDraft((current) => ({
      ...current,
      invitedProviders: [
        ...current.invitedProviders,
        {
          name: "NPPES preview provider",
          npi: current.providerNpi,
          specialty: "Provider details from preview",
          location: `${current.city}, ${current.state}`,
          status: "Awaiting InspirelyMD verification",
        },
      ],
    }));
    setNotice(
      "Provider added to this local preview. No NPPES request was sent.",
    );
  }

  function togglePharmacy(id: string) {
    setDraft((current) => ({
      ...current,
      pharmacies: {
        ...current.pharmacies,
        [id]: !(current.pharmacies[id] ?? true),
      },
    }));
  }

  function toggleLab(id: string) {
    setDraft((current) => ({
      ...current,
      labs: current.labs.map((lab) =>
        lab.id === id ? { ...lab, enabled: !lab.enabled } : lab,
      ),
    }));
  }

  function attachDemoCard() {
    setDraft((current) => ({
      ...current,
      cardOnFile: true,
      cardEnding: "4242",
    }));
    setNotice("Demo card attached locally. No payment details were collected.");
  }

  const clinicBasicsComplete = Boolean(
    draft.clinicName.trim() &&
    draft.organizationName.trim() &&
    draft.identifier.trim() &&
    draft.street.trim() &&
    draft.city.trim() &&
    draft.state.trim() &&
    draft.zip.trim() &&
    draft.contactName.trim() &&
    draft.contactEmail.trim(),
  );
  const paymentComplete = draft.billingMethod === "INVOICE" || draft.cardOnFile;
  const providerSetupComplete =
    draft.reviewer !== "INSPIRELYMD_NETWORK" || draft.attachNetworkProviders;
  const pricingComplete = Number(draft.examFee) > 0;
  const consentComplete = draft.consentTemplates.length > 0;
  const canGoLive =
    clinicBasicsComplete &&
    providerSetupComplete &&
    pricingComplete &&
    paymentComplete &&
    consentComplete;
  const activeLabs = draft.labs.filter((lab) => lab.enabled);
  const activePharmacies = Object.entries(draft.pharmacies)
    .filter(([, enabled]) => enabled)
    .map(([id]) => id);
  const modelSummary = [
    draft.serviceModel === "REVIEW_ONLY"
      ? "Review only (GFE)"
      : "Review + Prescribe",
    draft.payer,
    draft.reviewer === "INSPIRELYMD_NETWORK"
      ? "InspirelyMD network"
      : "Own providers",
    `auto-decline ${draft.autoDecline ? "on" : "off"}`,
  ].join(" · ");

  return (
    <div className="mx-auto w-full max-w-9xl pb-6">
      <Group justify="space-between" align="flex-end" mb="lg" wrap="wrap">
        <div>
          <Breadcrumbs mb={6} separator="·">
            <Anchor
              component={Link}
              href="/super-admin/clinic"
              size="xs"
              fw={600}
            >
              <Group gap={4} wrap="nowrap">
                <IconArrowLeft size={14} />
                <span>Clinics</span>
              </Group>
            </Anchor>
            <Text size="xs" c="dimmed">
              Platform admin › Network › Clinics
            </Text>
          </Breadcrumbs>
          <Group align="baseline" gap="sm" wrap="wrap">
            <Title order={2} size="h3">
              Add clinic
            </Title>
            <Text c="dimmed" size="sm">
              {draft.clinicName || "New clinic"}
            </Text>
          </Group>
        </div>

        <Button variant="default" onClick={handleExit}>
          Cancel
        </Button>
      </Group>

      <Card withBorder radius="md" p="md" mb="lg">
        <Stepper
          active={currentStep}
          onStepClick={(step) => {
            if (step <= currentStep) goToStep(step);
          }}
          allowNextStepsSelect={false}
          size="sm"
          color="gray"
        >
          {steps.map((step) => (
            <Stepper.Step key={step} label={step} />
          ))}
        </Stepper>
      </Card>

      <form
        onSubmit={handleNext}
        className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]"
      >
        <Stack gap="md" className="min-w-0">
          {notice && (
            <Alert
              color="green"
              variant="light"
              withCloseButton
              onClose={() => setNotice("")}
            >
              <Text size="sm">{notice}</Text>
            </Alert>
          )}

          {currentStep === 0 && (
            <>
              <SectionCard title="Clinic">
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                  <TextInput
                    label="Clinic name"
                    value={draft.clinicName}
                    onChange={(event) =>
                      updateField("clinicName", event.currentTarget.value)
                    }
                    placeholder="Clinic name"
                    required
                  />
                  <TextInput
                    label="Organization name"
                    value={draft.organizationName}
                    onChange={(event) =>
                      updateField("organizationName", event.currentTarget.value)
                    }
                    placeholder="Organization name"
                    required
                  />
                  <TextInput
                    label="Identifier"
                    description={
                      identifierCheck.status === "available" ? (
                        <Text component="span" size="xs" c="green">
                          {identifierCheck.message}
                        </Text>
                      ) : identifierCheck.status === "checking" ? (
                        identifierCheck.message
                      ) : (
                        "Used in order IDs, URLs and reports. Suggested from the name."
                      )
                    }
                    value={draft.identifier}
                    onChange={(event) =>
                      updateField("identifier", event.currentTarget.value)
                    }
                    placeholder="CRM-0059"
                    error={
                      identifierCheck.status === "taken"
                        ? identifierCheck.message
                        : undefined
                    }
                    rightSection={
                      identifierCheck.status === "checking" ? (
                        <Loader size="xs" />
                      ) : identifierCheck.status === "available" ? (
                        <IconCircleCheck
                          size={16}
                          className="text-green-600"
                          aria-label="Identifier available"
                        />
                      ) : identifierCheck.status === "taken" ? (
                        <IconCircleX
                          size={16}
                          className="text-red-600"
                          aria-label="Identifier already exists"
                        />
                      ) : undefined
                    }
                    required
                  />
                  <TextInput
                    label="Website"
                    type="url"
                    value={draft.website}
                    onChange={(event) =>
                      updateField("website", event.currentTarget.value)
                    }
                    placeholder="https://clinic.example"
                  />
                  <Select
                    label="Country"
                    data={countryOptions}
                    value={draft.country}
                    onChange={(value) => {
                      if (!value) return;
                      const selectedCountry = countries.find(
                        (country) => country.iso2 === value,
                      );
                      const timezones = selectedCountry?.timezones ?? [];
                      const defaultTimezone =
                        timezones.find((item) => item.is_default) ??
                        timezones[0];
                      setDraft((current) => ({
                        ...current,
                        country: value,
                        state: current.country !== value ? "" : current.state,
                        timezone:
                          defaultTimezone &&
                          !timezones.some(
                            (item) => item.iana_name === current.timezone,
                          )
                            ? defaultTimezone.iana_name
                            : current.timezone,
                      }));
                      setGoLivePreviewComplete(false);
                    }}
                    searchable
                    required
                  />
                  <Select
                    label="Time zone"
                    data={timezoneOptions}
                    value={draft.timezone}
                    onChange={(value) => {
                      if (value) updateField("timezone", value);
                    }}
                    required
                  />
                </SimpleGrid>

                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                  <UploadField
                    label="Logo"
                    description="SVG or PNG, max 10 MB. Storefront, emails, invoices."
                    value={{
                      name: draft.logoName,
                      path: draft.logoPath,
                      fileUid: draft.logoFileUid,
                      ownershipToken: draft.logoOwnershipToken,
                    }}
                    onChange={(next) =>
                      setDraft((current) => ({
                        ...current,
                        logoName: next.name,
                        logoPath: next.path,
                        logoFileUid: next.fileUid,
                        logoOwnershipToken: next.ownershipToken,
                      }))
                    }
                    accept="image/png,image/svg+xml"
                  />
                  <UploadField
                    label="Icon"
                    description="Square PNG, max 10 MB. Favicon and app icon."
                    value={{
                      name: draft.iconName,
                      path: draft.iconPath,
                      fileUid: draft.iconFileUid,
                      ownershipToken: draft.iconOwnershipToken,
                    }}
                    onChange={(next) =>
                      setDraft((current) => ({
                        ...current,
                        iconName: next.name,
                        iconPath: next.path,
                        iconFileUid: next.fileUid,
                        iconOwnershipToken: next.ownershipToken,
                      }))
                    }
                    accept="image/png"
                  />
                </SimpleGrid>
              </SectionCard>

              <SectionCard title="Address">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <TextInput
                      label="Street"
                      value={draft.street}
                      onChange={(event) =>
                        updateField("street", event.currentTarget.value)
                      }
                      placeholder="Street address"
                      required
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <TextInput
                      label="City"
                      value={draft.city}
                      onChange={(event) =>
                        updateField("city", event.currentTarget.value)
                      }
                      placeholder="City"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:col-span-4">
                    {stateOptions.length > 0 ? (
                      <Select
                        label="State"
                        data={stateOptions}
                        value={draft.state || null}
                        onChange={(value) => updateField("state", value ?? "")}
                        placeholder="Select state"
                        searchable
                        required
                      />
                    ) : (
                      <TextInput
                        label="State"
                        value={draft.state}
                        onChange={(event) =>
                          updateField("state", event.currentTarget.value)
                        }
                        placeholder="State"
                        required
                      />
                    )}
                    <TextInput
                      label="ZIP"
                      value={draft.zip}
                      onChange={(event) =>
                        updateField("zip", event.currentTarget.value)
                      }
                      placeholder="ZIP code"
                      required
                    />
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Main contact"
                description="Gets onboarding emails and becomes the first clinic admin."
              >
                <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
                  <TextInput
                    label="Name"
                    value={draft.contactName}
                    onChange={(event) =>
                      updateField("contactName", event.currentTarget.value)
                    }
                    placeholder="Contact name"
                    required
                  />
                  <TextInput
                    label="Email"
                    type="email"
                    value={draft.contactEmail}
                    onChange={(event) =>
                      updateField("contactEmail", event.currentTarget.value)
                    }
                    placeholder="name@clinic.com"
                    required
                  />
                  <TextInput
                    label="Phone"
                    type="tel"
                    value={draft.contactPhone}
                    onChange={(event) =>
                      updateField("contactPhone", event.currentTarget.value)
                    }
                    placeholder="(555) 381-2204"
                  />
                </SimpleGrid>
              </SectionCard>
            </>
          )}

          {currentStep === 1 && (
            <>
              <SectionCard
                title="Service"
                description="What InspirelyMD does for this clinic."
              >
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
                  <ChoiceCard
                    selected={draft.serviceModel === "REVIEW_PRESCRIBE"}
                    title="Review + Prescribe"
                    description="A provider reviews each case and prescribes. We route the order to a pharmacy and track it to the door."
                    footnote="Programs, pharmacies and orders turned on"
                    onSelect={() =>
                      updateDraft("serviceModel", "REVIEW_PRESCRIBE")
                    }
                  />
                  <ChoiceCard
                    selected={draft.serviceModel === "REVIEW_ONLY"}
                    title="Review only (GFE)"
                    description="A provider completes a Good Faith Exam and clears the patient for treatment at the clinic. No prescriptions or pharmacy orders."
                    footnote="For med spas and aesthetics clinics"
                    onSelect={() => updateDraft("serviceModel", "REVIEW_ONLY")}
                  />
                </SimpleGrid>
              </SectionCard>

              <SectionCard
                title="Who pays?"
                description={
                  draft.serviceModel === "REVIEW_ONLY"
                    ? "Review only clinics are billed per exam."
                    : "Choose how patients are billed for the program."
                }
              >
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
                  <ChoiceCard
                    selected={draft.payer === "B2B"}
                    title="Clinic pays (B2B)"
                    description="We authorise the clinic’s card after approval and capture when a pharmacy accepts. The clinic bills its own patients."
                    footnote="Per-exam fee on the monthly statement"
                    onSelect={() => updateDraft("payer", "B2B")}
                  />
                  <ChoiceCard
                    selected={draft.payer === "B2C"}
                    title="Patient pays (B2C)"
                    description="Patients buy on a branded storefront. Checkout saves the card; it’s authorised after approval and captured when a pharmacy accepts."
                    footnote={
                      draft.serviceModel === "REVIEW_ONLY"
                        ? "Not available for Review only"
                        : "Patient checkout and revenue share enabled"
                    }
                    disabled={draft.serviceModel === "REVIEW_ONLY"}
                    onSelect={() => updateDraft("payer", "B2C")}
                  />
                </SimpleGrid>
              </SectionCard>

              <SectionCard title="Who reviews cases?">
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
                  <ChoiceCard
                    selected={draft.reviewer === "OWN_PROVIDERS"}
                    title="Own providers"
                    description="The clinic’s providers review in the provider workspace. InspirelyMD verifies their credentials first."
                    footnote="Needs a verified provider in every state served"
                    onSelect={() => updateDraft("reviewer", "OWN_PROVIDERS")}
                  />
                  <ChoiceCard
                    selected={draft.reviewer === "INSPIRELYMD_NETWORK"}
                    title="InspirelyMD network"
                    description="InspirelyMD Providers, our own credentialed group, review with AI-assisted summaries."
                    footnote="Licensed in 41 states · fastest go-live"
                    onSelect={() =>
                      updateDraft("reviewer", "INSPIRELYMD_NETWORK")
                    }
                  />
                </SimpleGrid>
              </SectionCard>

              <SectionCard title="Screening">
                <ToggleRow
                  label="Auto-decline"
                  description="Screening can decline clear contraindications (e.g. thyroid cancer history) with a kind message. Patients are never charged."
                  checked={draft.autoDecline}
                  onChange={(checked) => updateDraft("autoDecline", checked)}
                />
              </SectionCard>

              <Group justify="flex-end">
                <Button
                  type="button"
                  loading={savingStep}
                  onClick={persistServiceModel}
                  className="btn-primary"
                >
                  {savedServiceModelUid
                    ? "Update Basics & Model (Temporary)"
                    : "Save Basics & Model (Temporary)"}
                </Button>
              </Group>
            </>
          )}

          {currentStep === 2 && (
            <>
              <SectionCard title="InspirelyMD network">
                <ToggleRow
                  label="Attach InspirelyMD Providers"
                  description="Required for the InspirelyMD network review mode. 14 providers licensed in FL, registered with all 4 pharmacies."
                  checked={draft.attachNetworkProviders}
                  onChange={(checked) =>
                    updateDraft("attachNetworkProviders", checked)
                  }
                  disabled={draft.reviewer !== "INSPIRELYMD_NETWORK"}
                />
              </SectionCard>

              <SectionCard
                title="Invite the clinic’s own providers"
                description="Optional · look up by NPI"
              >
                <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <TextInput
                      label="NPI"
                      value={draft.providerNpi}
                      onChange={(event) =>
                        updateField("providerNpi", event.currentTarget.value)
                      }
                      placeholder="10-digit NPI"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <TextInput
                      label="Invite email"
                      type="email"
                      value={draft.providerEmail}
                      onChange={(event) =>
                        updateField("providerEmail", event.currentTarget.value)
                      }
                      placeholder="provider@clinic.com"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Group gap="xs" grow>
                      <Button variant="default" onClick={addProviderPreview}>
                        Look up
                      </Button>
                      <Button onClick={addProviderPreview}>Add</Button>
                    </Group>
                  </div>
                </div>
                <Text size="xs" c="dimmed">
                  Provider details are represented with local preview data.
                  NPPES and invitation APIs are not connected.
                </Text>
              </SectionCard>

              <SectionCard
                title="Invited providers"
                description={`${draft.invitedProviders.length} provider${draft.invitedProviders.length === 1 ? "" : "s"}`}
              >
                {draft.invitedProviders.length === 0 ? (
                  <Text size="sm" c="dimmed" py="xs">
                    No clinic providers added yet.
                  </Text>
                ) : (
                  <Table.ScrollContainer minWidth={560}>
                    <Table highlightOnHover verticalSpacing="sm">
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th>Provider</Table.Th>
                          <Table.Th>NPI</Table.Th>
                          <Table.Th>Status</Table.Th>
                          <Table.Th ta="right">Action</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {draft.invitedProviders.map((provider) => (
                          <Table.Tr key={provider.npi}>
                            <Table.Td>
                              <Text size="sm" fw={600}>
                                {provider.name}
                              </Text>
                              <Text size="xs" c="dimmed">
                                {provider.specialty} · {provider.location}
                              </Text>
                            </Table.Td>
                            <Table.Td>
                              <Text size="sm">{provider.npi}</Text>
                            </Table.Td>
                            <Table.Td>
                              <Badge color="yellow" variant="light">
                                {provider.status}
                              </Badge>
                            </Table.Td>
                            <Table.Td ta="right">
                              <Button
                                size="xs"
                                variant="subtle"
                                color="red"
                                onClick={() =>
                                  updateDraft(
                                    "invitedProviders",
                                    draft.invitedProviders.filter(
                                      (entry) => entry.npi !== provider.npi,
                                    ),
                                  )
                                }
                              >
                                Remove
                              </Button>
                            </Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  </Table.ScrollContainer>
                )}
              </SectionCard>
            </>
          )}

          {currentStep === 3 && (
            <>
              {draft.serviceModel === "REVIEW_ONLY" && (
                <Alert
                  color="blue"
                  variant="light"
                  title="No pharmacies needed"
                >
                  <Text size="sm">
                    Review only clinics don’t order medication. Confirm the exam
                    fee and labs, then continue.
                  </Text>
                </Alert>
              )}

              {draft.serviceModel === "REVIEW_PRESCRIBE" && (
                <SectionCard
                  title="Pharmacy routing"
                  description="Choose the pharmacies available to this clinic."
                >
                  <Stack gap="sm">
                    {[
                      [
                        "coastal",
                        "Coastal Pharmacy",
                        "Tampa, FL · local delivery",
                      ],
                      [
                        "network",
                        "InspirelyMD network pharmacy",
                        "National coverage",
                      ],
                    ].map(([id, name, description]) => (
                      <ToggleRow
                        key={id}
                        label={name}
                        description={description}
                        checked={draft.pharmacies[id] ?? true}
                        onChange={() => togglePharmacy(id)}
                      />
                    ))}
                  </Stack>
                </SectionCard>
              )}

              <SectionCard title="Exam fee">
                <Group align="flex-start" justify="space-between" wrap="wrap">
                  <div>
                    <Text size="sm" fw={500}>
                      Per Good Faith Exam
                    </Text>
                    <Text size="xs" c="dimmed">
                      Shown on the monthly statement
                    </Text>
                  </div>
                  <NumberInput
                    aria-label="Exam fee in dollars"
                    prefix="$"
                    min={0}
                    decimalScale={2}
                    value={draft.examFee === "" ? "" : Number(draft.examFee)}
                    onChange={(value) => updateField("examFee", String(value))}
                    className="w-full sm:w-48"
                  />
                </Group>
              </SectionCard>

              <SectionCard
                title="Lab partners"
                description="Used when a provider orders labs or a program requires them."
              >
                <Stack gap="sm">
                  {draft.labs.map((lab, index) => (
                    <div key={lab.id}>
                      {index > 0 && <Divider mb="sm" />}
                      <ToggleRow
                        label={lab.name}
                        description={lab.description}
                        checked={lab.enabled}
                        onChange={() => toggleLab(lab.id)}
                      />
                    </div>
                  ))}
                </Stack>
              </SectionCard>
            </>
          )}

          {currentStep === 4 && (
            <>
              <SectionCard title="Bill the clinic">
                <Stack gap="md">
                  <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-12 sm:gap-4">
                    <div className="sm:col-span-3">
                      <Text size="sm" fw={500} pt={6}>
                        Method
                      </Text>
                    </div>
                    <div className="sm:col-span-9">
                      <Stack gap={6}>
                        <SegmentedControl
                          value={draft.billingMethod}
                          onChange={(value) =>
                            updateDraft(
                              "billingMethod",
                              value as "CARD" | "INVOICE",
                            )
                          }
                          data={[
                            { label: "Card on file", value: "CARD" },
                            { label: "Invoice", value: "INVOICE" },
                          ]}
                          className="w-fit"
                        />
                        <Text size="xs" c="dimmed">
                          {draft.billingMethod === "CARD"
                            ? "Program prices and platform fees are charged to this card."
                            : "Program prices and platform fees are added to the clinic invoice."}
                        </Text>
                      </Stack>
                    </div>
                  </div>

                  <Divider />

                  <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-4">
                    <div className="sm:col-span-3">
                      <Text size="sm" fw={500}>
                        Card
                      </Text>
                    </div>
                    <div className="sm:col-span-9">
                      <Text size="sm">
                        {draft.billingMethod === "INVOICE"
                          ? "Not required for invoice billing"
                          : draft.cardOnFile
                            ? `Demo card ending ${draft.cardEnding}`
                            : "No card yet"}
                      </Text>
                    </div>
                  </div>

                  <Divider />

                  <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-12 sm:gap-4">
                    <div className="sm:col-span-3">
                      <Text size="sm" fw={500}>
                        Auto-authorise
                      </Text>
                    </div>
                    <div className="sm:col-span-9">
                      <ToggleRow
                        label={draft.autoAuthorise ? "On" : "Off"}
                        description="After provider approval, the program price is authorised on the clinic card once a provider approves and captured when a pharmacy accepts."
                        checked={draft.autoAuthorise}
                        onChange={(checked) =>
                          updateDraft("autoAuthorise", checked)
                        }
                        disabled={draft.billingMethod !== "CARD"}
                      />
                    </div>
                  </div>

                  <Divider />

                  <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-4">
                    <div className="sm:col-span-3">
                      <Text size="sm" fw={500}>
                        Platform fee
                      </Text>
                    </div>
                    <div className="sm:col-span-9">
                      <Text size="sm">
                        ${Number(draft.examFee || 0).toFixed(2)} per exam
                      </Text>
                    </div>
                  </div>
                </Stack>
              </SectionCard>

              {draft.billingMethod === "CARD" && !draft.cardOnFile && (
                <Alert
                  color="yellow"
                  variant="light"
                  title="No card on file yet"
                >
                  <Group justify="space-between" align="center" wrap="wrap">
                    <Text size="sm">
                      Attach a demo card for this frontend preview, or prepare a
                      simulated secure-link notice.
                    </Text>
                    <Group gap="xs">
                      <Button
                        size="xs"
                        variant="default"
                        onClick={() => {
                          updateDraft("sendCardLinkNotice", true);
                          setNotice(
                            "A secure-link notice was prepared locally. No message was sent.",
                          );
                        }}
                      >
                        Send link
                      </Button>
                      <Button size="xs" onClick={attachDemoCard}>
                        Add card
                      </Button>
                    </Group>
                  </Group>
                </Alert>
              )}

              {draft.sendCardLinkNotice && (
                <Alert color="blue" variant="light">
                  <Text size="sm">
                    Demo secure-link notice prepared. Sending is not connected.
                  </Text>
                </Alert>
              )}

              <SectionCard title="Revenue share">
                {draft.payer === "B2B" ? (
                  <Group justify="space-between" wrap="wrap">
                    <Text size="sm" fw={500}>
                      Revenue share
                    </Text>
                    <Text size="sm" c="dimmed">
                      Not applicable. The clinic pays (B2B).
                    </Text>
                  </Group>
                ) : (
                  <ToggleRow
                    label="Enable revenue share"
                    description="Share a portion of patient payments with the clinic."
                    checked={draft.revenueShare}
                    onChange={(checked) => updateDraft("revenueShare", checked)}
                  />
                )}
              </SectionCard>
            </>
          )}

          {currentStep === 5 && (
            <SectionCard
              title="Review & go live"
              description="Red items block go-live; amber items can finish later."
            >
              <Stack gap={0}>
                <ReviewRow
                  title="Basics"
                  detail={`${draft.clinicName || "Clinic name missing"} · ${draft.organizationName || "Organization name missing"} · ${draft.identifier || "Identifier missing"} · ${draft.city || "City missing"}, ${draft.state || "State missing"}`}
                  complete={clinicBasicsComplete}
                  action="Edit"
                  onAction={() => goToStep(0)}
                />
                <Divider />
                <ReviewRow
                  title="Model"
                  detail={modelSummary}
                  complete={Boolean(
                    draft.serviceModel && draft.payer && draft.reviewer,
                  )}
                  action="Edit"
                  onAction={() => goToStep(1)}
                />
                <Divider />
                <ReviewRow
                  title="Providers"
                  detail={`${draft.attachNetworkProviders ? "InspirelyMD Providers attached" : "InspirelyMD Providers not attached"} · ${draft.invitedProviders.length} own provider${draft.invitedProviders.length === 1 ? "" : "s"}${draft.invitedProviders.length ? " awaiting verification" : ""}`}
                  complete={
                    draft.reviewer !== "INSPIRELYMD_NETWORK" ||
                    draft.attachNetworkProviders
                  }
                  action="Edit"
                  onAction={() => goToStep(2)}
                />
                <Divider />
                <ReviewRow
                  title="Exam fee"
                  detail={`$${Number(draft.examFee || 0).toFixed(2)} per exam${activeLabs.length ? ` · ${activeLabs.length} lab partner${activeLabs.length === 1 ? "" : "s"} on` : ""}${activePharmacies.length ? ` · ${activePharmacies.length} pharmacies on` : ""}`}
                  complete={Number(draft.examFee) > 0}
                  action="Edit"
                  onAction={() => goToStep(3)}
                />
                <Divider />
                <ReviewRow
                  title="Payment method"
                  detail={
                    draft.billingMethod === "INVOICE"
                      ? "Invoice billing selected"
                      : draft.cardOnFile
                        ? `Demo card ending ${draft.cardEnding}`
                        : "No card on file"
                  }
                  complete={paymentComplete}
                  action={paymentComplete ? "Edit" : "Add card"}
                  onAction={() =>
                    paymentComplete ? goToStep(4) : attachDemoCard()
                  }
                />
                <Divider />
                <ReviewRow
                  title="Consent templates assigned"
                  detail={
                    draft.consentTemplates.length
                      ? draft.consentTemplates.join(" · ")
                      : "No consent templates assigned"
                  }
                  complete={draft.consentTemplates.length > 0}
                />
              </Stack>

              <Alert
                color={canGoLive ? "green" : "red"}
                variant="light"
                mt="xs"
              >
                <Group justify="space-between" align="center" wrap="wrap">
                  <Text size="sm" fw={600}>
                    {goLivePreviewComplete
                      ? "Frontend preview marked ready. Nothing was sent to a backend."
                      : canGoLive
                        ? "Ready for go-live preview"
                        : "Fix the red items to go live"}
                  </Text>
                  <Button
                    disabled={!canGoLive}
                    onClick={() => setGoLivePreviewComplete(true)}
                  >
                    Go live
                  </Button>
                </Group>
              </Alert>
            </SectionCard>
          )}
        </Stack>

        <Stack gap="md">
          <Card withBorder radius="md" p="md">
            <Stack gap="xs">
              <Group justify="space-between" align="center">
                <Text size="sm" fw={600}>
                  Step {currentStep + 1} of {steps.length}
                </Text>
                <Badge variant="light" color="blue">
                  {steps[currentStep]}
                </Badge>
              </Group>
              <Group gap="xs" mt="xs">
                {currentStep > 0 && (
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => goToStep(currentStep - 1)}
                  >
                    Back
                  </Button>
                )}
                {currentStep < steps.length - 1 && (
                  <Button
                    type="submit"
                    size="sm"
                    loading={savingStep}
                    className="btn-primary"
                  >
                    Next: {steps[currentStep + 1]}
                  </Button>
                )}
              </Group>
            </Stack>
          </Card>

          <Card withBorder radius="md" p="md">
            <Title order={4} size="h6" mb="xs">
              Why this matters
            </Title>
            <Divider mb="xs" />
            <Text size="xs" c="dimmed" lh={1.6}>
              {currentStep === 0 &&
                "The identifier appears on every order and report, so it should be chosen carefully before the clinic goes live."}
              {currentStep === 1 &&
                "Service, payer and review mode decide who pays, when cards are charged and who signs. They appear as chips throughout the clinic."}
              {currentStep === 2 &&
                "Every provider, ours or the clinic’s, passes the InspirelyMD compliance gate before reviewing."}
              {currentStep === 3 &&
                "Customers always pay the program price. Reroutes to a fallback never re-charge; small cost differences are absorbed."}
              {currentStep === 4 &&
                "Nothing is charged before a provider approves. Captures happen when a pharmacy accepts; no acceptance voids the hold."}
              {currentStep === 5 && "Only red items block go-live."}
            </Text>
          </Card>
        </Stack>
      </form>

      <Text ta="center" size="xs" c="dimmed" mt="lg">
        Steps 1 and 2 save to the backend; steps 3–6 are frontend preview only.
      </Text>
    </div>
  );
}
