"use client";

import { useEffect, useState } from "react";
import {
  Anchor,
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Group,
  Paper,
  PinInput,
  Progress,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconArrowLeft,
  IconCheck,
  IconDeviceFloppy,
  IconLock,
  IconPhone,
} from "@tabler/icons-react";
import {
  fetchPatientContext,
  fetchPatientDetails,
  sendPatientOtp,
  updatePatientDetails,
  verifyPatientOtp,
  type PatientContextResponse,
  type PatientDetails,
  type PatientRepresentative,
} from "@/lib/api/patient";
import HealthFormStep from "./health-form-step";

type StepView = "identifier" | "otp" | "details" | "questions" | "review";

const CONTACT_METHOD_OPTIONS = [
  "SMS",
  "Email",
  "Phone",
  "Voicemail",
  "Patient portal",
];

const DISCUSSION_PERMISSION_OPTIONS = [
  "Appointments",
  "Orders & shipping",
  "Treatment & results",
  "Billing",
];

const RELATIONSHIP_OPTIONS = [
  "Spouse",
  "Parent",
  "Child",
  "Sibling",
  "Caregiver",
  "Other",
];

const US_STATE_OPTIONS = [
  "Alabama",
  "Alaska",
  "Arizona",
  "Arkansas",
  "California",
  "Colorado",
  "Connecticut",
  "Delaware",
  "Florida",
  "Georgia",
  "Hawaii",
  "Idaho",
  "Illinois",
  "Indiana",
  "Iowa",
  "Kansas",
  "Kentucky",
  "Louisiana",
  "Maine",
  "Maryland",
  "Massachusetts",
  "Michigan",
  "Minnesota",
  "Mississippi",
  "Missouri",
  "Montana",
  "Nebraska",
  "Nevada",
  "New Hampshire",
  "New Jersey",
  "New Mexico",
  "New York",
  "North Carolina",
  "North Dakota",
  "Ohio",
  "Oklahoma",
  "Oregon",
  "Pennsylvania",
  "Rhode Island",
  "South Carolina",
  "South Dakota",
  "Tennessee",
  "Texas",
  "Utah",
  "Vermont",
  "Virginia",
  "Washington",
  "West Virginia",
  "Wisconsin",
  "Wyoming",
];

type ConfirmDetailsFlowProps = {
  initialStep?: StepView;
  centerUid?: string;
};

export default function ConfirmDetailsFlow({
  initialStep = "identifier",
  centerUid,
}: ConfirmDetailsFlowProps) {
  const [step, setStep] = useState<StepView>(initialStep);
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [maskedDestination, setMaskedDestination] = useState("");
  const [channel, setChannel] = useState<"sms" | "email">("sms");
  const [resendTimer, setResendTimer] = useState(0);

  const [loading, setLoading] = useState(false);
  const [savedIndicator, setSavedIndicator] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showRepresentative, setShowRepresentative] = useState(false);

  const [details, setDetails] = useState<PatientDetails | null>(null);
  const [clinicContext, setClinicContext] =
    useState<PatientContextResponse | null>(null);
  const [resolvedCenterUid, setResolvedCenterUid] = useState<
    string | undefined
  >(centerUid);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const urlCenterUid = centerUid || params.get("centerUid") || undefined;
    const urlPatientUid = params.get("patientUid") || undefined;
    setResolvedCenterUid(urlCenterUid);

    if (urlCenterUid) {
      fetchPatientContext(urlCenterUid, urlPatientUid)
        .then((ctx) => setClinicContext(ctx))
        .catch(() => {});
    }
  }, [centerUid]);

  // Editable fields
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [cityStateZip, setCityStateZip] = useState("");

  // Confirm details extra inputs
  const [currentState, setCurrentState] = useState("Texas");
  const [contactMethods, setContactMethods] = useState<string[]>([
    "SMS",
    "Email",
    "Phone",
    "Voicemail",
    "Patient portal",
  ]);
  const [representative, setRepresentative] = useState<PatientRepresentative>({
    fullName: "",
    relationship: "Spouse",
    contact: "",
    permissions: ["Appointments", "Orders & shipping"],
  });

  useEffect(() => {
    if (initialStep === "details") {
      setLoading(true);
      fetchPatientDetails()
        .then((data) => hydrateDetails(data))
        .catch(() => setStep("identifier"))
        .finally(() => setLoading(false));
    }
  }, [initialStep]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendTimer]);

  function hydrateDetails(data: PatientDetails) {
    setDetails(data);
    setFirstName(data.firstName);
    setLastName(data.lastName);
    setDob(data.dob ?? "");
    setPhone(data.phone ?? "");
    setEmail(data.email ?? "");
    setAddressLine1(data.addressLine1);
    setCityStateZip(
      [data.city, data.state, data.postalCode].filter(Boolean).join(", "),
    );
    setCurrentState(data.currentState || "Texas");
    setContactMethods(
      data.contactMethods?.length ? data.contactMethods : CONTACT_METHOD_OPTIONS,
    );
    if (data.representative) {
      setRepresentative(data.representative);
      setShowRepresentative(true);
    }
  }

  async function handleSendOtp() {
    if (!identifier.trim()) {
      notifications.show({
        title: "Required",
        message: "Please enter your email or mobile phone.",
        color: "red",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await sendPatientOtp({
        identifier: identifier.trim(),
        centerUid: resolvedCenterUid,
      });
      setMaskedDestination(res.maskedDestination);
      setChannel(res.channel);
      setResendTimer(24);
      setStep("otp");
      notifications.show({
        title: "Code sent",
        message: `A 5-digit verification code was sent to ${res.maskedDestination}.`,
        color: "teal",
      });
    } catch (err: unknown) {
      notifications.show({
        title: "Could not send code",
        message: err instanceof Error ? err.message : "Please try again.",
        color: "red",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    if (otp.length !== 5) return;
    setLoading(true);
    try {
      const data = await verifyPatientOtp({
        identifier: identifier.trim(),
        otp,
        centerUid: resolvedCenterUid,
      });
      hydrateDetails(data);
      setSavedIndicator(true);
      setStep("details");
    } catch (err: unknown) {
      notifications.show({
        title: "Verification failed",
        message:
          err instanceof Error ? err.message : "Invalid verification code.",
        color: "red",
      });
    } finally {
      setLoading(false);
    }
  }

  function toggleContactMethod(method: string) {
    setContactMethods((prev) =>
      prev.includes(method)
        ? prev.filter((m) => m !== method)
        : [...prev, method],
    );
  }

  function togglePermission(perm: string) {
    setRepresentative((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(perm)
        ? prev.permissions.filter((p) => p !== perm)
        : [...prev.permissions, perm],
    }));
  }

  function parseCityStateZip(value: string) {
    const parts = value.split(",").map((p) => p.trim());
    const city = parts[0] || "";
    const stateZip = (parts[1] || "").split(/\s+/).filter(Boolean);
    const state = stateZip[0] || details?.state || "";
    const postalCode = stateZip[1] || details?.postalCode || "";
    return { city, state, postalCode };
  }

  async function handleSaveChanges(closeEditAfter = true) {
    setLoading(true);
    try {
      const { city, state, postalCode } = parseCityStateZip(cityStateZip);
      const updated = await updatePatientDetails({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        dob: dob.trim() || undefined,
        phone: phone.trim(),
        email: email.trim(),
        addressLine1: addressLine1.trim(),
        city,
        state,
        postalCode,
        currentState,
        contactMethods,
        representative: showRepresentative ? representative : null,
      });
      hydrateDetails(updated);
      setSavedIndicator(true);
      if (closeEditAfter) setIsEditing(false);
      notifications.show({
        title: "Saved",
        message: "Your details have been updated.",
        color: "teal",
      });
    } catch (err: unknown) {
      notifications.show({
        title: "Save failed",
        message: err instanceof Error ? err.message : "Could not save changes.",
        color: "red",
      });
    } finally {
      setLoading(false);
    }
  }

  const clinicName = details?.clinicName || clinicContext?.clinicName || "";
  const clinicSubtitle =
    details?.clinicSubtitle || clinicContext?.clinicSubtitle || "";
  const clinicPhone = details?.clinicPhone || clinicContext?.clinicPhone || "";
  const greetingName = details?.firstName
    ? ` ${details.firstName}`
    : clinicContext?.patientFirstName
      ? ` ${clinicContext.patientFirstName}`
      : "";

  return (
    <Box bg="#f5f6f8" mih="100vh" pb={104}>
      {/* Top Header */}
      <Paper
        withBorder={false}
        radius={0}
        bg="white"
        py="sm"
        px="md"
        style={{ borderBottom: "1px solid #e2e8f0" }}
      >
        <Container size={1040}>
          <Group justify="space-between" align="center">
            <Group gap="sm">
              <Box
                w={36}
                h={36}
                bg="#0f766e"
                style={{
                  borderRadius: 8,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "white",
                  fontWeight: 700,
                  fontSize: 13,
                }}
              >
                {clinicName
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </Box>
              <Stack gap={0}>
                <Text fw={600} size="sm" c="#0f172a">
                  {clinicName}
                </Text>
                <Text size="xs" c="#64748b">
                  {clinicSubtitle}
                </Text>
              </Stack>
            </Group>

            {savedIndicator && (
              <Group gap={4} c="teal.7">
                <IconCheck size={14} stroke={2} />
                <Text size="xs" fw={500}>
                  Saved
                </Text>
              </Group>
            )}
          </Group>
        </Container>
      </Paper>

      {(step === "details" || step === "questions" || step === "review") && (
        <Box bg="white" py={8} style={{ borderBottom: "1px solid #e2e8f0" }}>
          <Container size={1040}>
            <Progress
              value={step === "details" ? 25 : step === "questions" ? 75 : 100}
              color="#0f172a"
              size={4}
              mb={6}
            />
            <Text fz={12} c="#64748b">
              {step === "details"
                ? "Step 1 of 4 · Confirm details"
                : step === "questions"
                  ? "Step 3 of 4 · Health questions"
                  : "Step 4 of 4 · Review"}
            </Text>
          </Container>
        </Box>
      )}

      {/* Main Content */}
      <Container size={1040} pt={44}>
        <Box
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) 264px",
            gap: 44,
            alignItems: "start",
          }}
          className="max-md:!grid-cols-1 max-md:!gap-6"
        >
          <Box miw={0}>
            {step === "identifier" && (
              <Stack gap={24}>
                <Stack gap={10}>
                  <Title
                    order={1}
                    fz={38}
                    fw={600}
                    lh={1.15}
                    c="#111827"
                    style={{ letterSpacing: "-0.025em" }}
                  >
                    Hi{greetingName}, {clinicName} needs a few details before
                    your provider review
                  </Title>
                  <Text fz={14} c="#64748b" lh={1.45}>
                    About 6 minutes · 4 short steps · saves automatically
                  </Text>
                </Stack>

                <Paper
                  radius={8}
                  bg="white"
                  style={{ border: "1px solid #e2e8f0", overflow: "hidden" }}
                >
                  {[
                    { num: 1, title: "Confirm details", meta: "30 sec" },
                    { num: 2, title: "Agreements", meta: "1 signature" },
                    { num: 3, title: "Health questions", meta: "4 min" },
                    { num: 4, title: "Review", meta: "1 min" },
                  ].map((item, idx) => (
                    <Box key={item.num}>
                      {idx > 0 && <Divider color="#eef2f6" />}
                      <Group justify="space-between" px={18} py={14}>
                        <Group gap={12}>
                          <Badge
                            circle
                            size="md"
                            variant="filled"
                            color="#eef2f6"
                            c="#334155"
                            styles={{
                              root: { fontWeight: 600, fontSize: 12 },
                            }}
                          >
                            {item.num}
                          </Badge>
                          <Text fz={14} fw={500} c="#111827">
                            {item.title}
                          </Text>
                        </Group>
                        <Text fz={12} c="#64748b">
                          {item.meta}
                        </Text>
                      </Group>
                    </Box>
                  ))}
                </Paper>

                <Stack gap={6}>
                  <TextInput
                    label="Email or mobile phone"
                    placeholder="(555) 318-4427"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.currentTarget.value)}
                    styles={{
                      label: {
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#111827",
                        marginBottom: 8,
                      },
                      input: {
                        height: 44,
                        maxWidth: 380,
                        fontSize: 14,
                        color: "#111827",
                        backgroundColor: "#ffffff",
                        borderColor: "#cbd5e1",
                        borderRadius: 6,
                      },
                    }}
                  />
                  <Text fz={12} c="#64748b">
                    Use the one {clinicName} has on file. We&apos;ll send a
                    5-digit code.
                  </Text>
                </Stack>

                <Group gap={8} align="flex-start" wrap="nowrap">
                  <IconLock
                    size={15}
                    stroke={1.75}
                    color="#475569"
                    style={{ flexShrink: 0, marginTop: 2 }}
                  />
                  <Text fz={12} c="#475569" lh={1.5}>
                    Private and secure. Only your care team sees your answers.
                    There&apos;s nothing to pay — your clinic covers this.
                  </Text>
                </Group>
              </Stack>
            )}

            {step === "otp" && (
              <Stack gap={20}>
                <Anchor
                  component="button"
                  type="button"
                  fz={13}
                  c="#111827"
                  onClick={() => setStep("identifier")}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <IconArrowLeft size={14} stroke={1.75} /> Back
                </Anchor>

                <Stack gap={4}>
                  <Title order={2} fz={28} fw={600} c="#111827">
                    {channel === "email"
                      ? "Check your email"
                      : "Check your texts"}
                  </Title>
                  <Text fz={14} c="#64748b">
                    We sent a 5-digit code to{" "}
                    <Text span fw={600} c="#111827">
                      {maskedDestination}
                    </Text>
                    .
                  </Text>
                </Stack>

                <PinInput
                  length={5}
                  size="lg"
                  type="number"
                  value={otp}
                  onChange={setOtp}
                  autoFocus
                />

                {resendTimer > 0 ? (
                  <Text fz={12} c="#64748b">
                    Didn&apos;t get it? Resend in{" "}
                    <Text span fw={600} c="#111827">
                      0:{String(resendTimer).padStart(2, "0")}
                    </Text>
                  </Text>
                ) : (
                  <Anchor
                    component="button"
                    type="button"
                    fz={12}
                    onClick={handleSendOtp}
                  >
                    Resend code
                  </Anchor>
                )}
              </Stack>
            )}

            {step === "details" && details && (
              <Stack gap={20}>
                <Stack gap={4}>
                  <Title order={2} fz={28} fw={600} c="#111827">
                    Is this still right?
                  </Title>
                  <Text fz={14} c="#64748b">
                    From {clinicName}&apos;s records. Confirm it, or tap Edit to
                    change anything.
                  </Text>
                </Stack>

                {!isEditing ? (
                  <Paper
                    radius={8}
                    bg="white"
                    style={{ border: "1px solid #e2e8f0", overflow: "hidden" }}
                  >
                    {[
                      { label: "Legal name", value: details.legalName },
                      { label: "Date of birth", value: details.dob || "—" },
                      {
                        label: "Sex at birth",
                        value: details.sexAtBirth || "—",
                      },
                      { label: "Phone", value: details.phone || "—" },
                      { label: "Email", value: details.email || "—" },
                      {
                        label: "Home & shipping",
                        value:
                          [
                            details.addressLine1,
                            details.city,
                            details.state,
                            details.postalCode,
                          ]
                            .filter(Boolean)
                            .join(", ") || "—",
                      },
                    ].map((row, idx) => (
                      <Box key={row.label}>
                        {idx > 0 && <Divider color="#eef2f6" />}
                        <Group px={18} py={12} wrap="nowrap">
                          <Text fz={12} c="#64748b" w={140}>
                            {row.label}
                          </Text>
                          <Text fz={13} fw={500} c="#111827">
                            {row.value}
                          </Text>
                        </Group>
                      </Box>
                    ))}
                  </Paper>
                ) : (
                  <Paper
                    radius={8}
                    p={16}
                    bg="white"
                    style={{ border: "1px solid #e2e8f0" }}
                  >
                    <Stack gap={12}>
                      <Group grow>
                        <TextInput
                          label="Legal first name"
                          value={firstName}
                          onChange={(e) => setFirstName(e.currentTarget.value)}
                        />
                        <TextInput
                          label="Legal last name"
                          value={lastName}
                          onChange={(e) => setLastName(e.currentTarget.value)}
                        />
                        <TextInput
                          label="Date of birth (YYYY-MM-DD)"
                          value={dob}
                          onChange={(e) => setDob(e.currentTarget.value)}
                        />
                      </Group>
                      <Group grow>
                        <TextInput
                          label="Mobile phone"
                          value={phone}
                          onChange={(e) => setPhone(e.currentTarget.value)}
                        />
                        <TextInput
                          label="Email"
                          value={email}
                          onChange={(e) => setEmail(e.currentTarget.value)}
                        />
                      </Group>
                      <TextInput
                        label="Street address"
                        value={addressLine1}
                        onChange={(e) => setAddressLine1(e.currentTarget.value)}
                      />
                      <TextInput
                        label="City, state, ZIP"
                        value={cityStateZip}
                        onChange={(e) => setCityStateZip(e.currentTarget.value)}
                      />
                    </Stack>
                  </Paper>
                )}

                <Group align="flex-start" grow>
                  <Stack gap={4}>
                    <Select
                      label="Which state are you in right now?"
                      data={US_STATE_OPTIONS}
                      value={currentState}
                      onChange={(val) => setCurrentState(val || "Texas")}
                      searchable
                    />
                    <Text fz={12} c="#64748b">
                      Your provider must be licensed where you are today.
                    </Text>
                  </Stack>

                  <Stack gap={6}>
                    <Text fz={13} fw={500} c="#111827">
                      How can we contact you?
                    </Text>
                    <Group gap={6}>
                      {CONTACT_METHOD_OPTIONS.map((method) => {
                        const active = contactMethods.includes(method);
                        return (
                          <Button
                            key={method}
                            size="xs"
                            radius="xl"
                            variant={active ? "light" : "default"}
                            color={active ? "indigo" : "gray"}
                            leftSection={
                              active ? (
                                <IconCheck size={12} stroke={2} />
                              ) : undefined
                            }
                            onClick={() => toggleContactMethod(method)}
                          >
                            {method}
                          </Button>
                        );
                      })}
                    </Group>
                  </Stack>
                </Group>

                {!showRepresentative ? (
                  <Anchor
                    component="button"
                    type="button"
                    fz={13}
                    onClick={() => setShowRepresentative(true)}
                  >
                    + Add someone who can speak for you
                  </Anchor>
                ) : (
                  <Paper
                    radius={8}
                    p={16}
                    bg="white"
                    style={{ border: "1px solid #e2e8f0" }}
                  >
                    <Stack gap={12}>
                      <Group justify="space-between">
                        <Text fw={600} fz={13} c="#111827">
                          Someone who can speak for you
                        </Text>
                        <Anchor
                          component="button"
                          type="button"
                          fz={12}
                          c="#64748b"
                          onClick={() => setShowRepresentative(false)}
                        >
                          Remove
                        </Anchor>
                      </Group>
                      <Group grow>
                        <TextInput
                          label="Full name"
                          value={representative.fullName}
                          onChange={(e) =>
                            setRepresentative((prev) => ({
                              ...prev,
                              fullName: e.currentTarget.value,
                            }))
                          }
                        />
                        <Select
                          label="Relationship"
                          data={RELATIONSHIP_OPTIONS}
                          value={representative.relationship}
                          onChange={(val) =>
                            setRepresentative((prev) => ({
                              ...prev,
                              relationship: val || "Spouse",
                            }))
                          }
                        />
                        <TextInput
                          label="Phone or email"
                          placeholder="(555) 000-0000"
                          value={representative.contact}
                          onChange={(e) =>
                            setRepresentative((prev) => ({
                              ...prev,
                              contact: e.currentTarget.value,
                            }))
                          }
                        />
                      </Group>
                      <Stack gap={6}>
                        <Text fz={12} fw={500} c="#111827">
                          What can they discuss?
                        </Text>
                        <Group gap={6}>
                          {DISCUSSION_PERMISSION_OPTIONS.map((perm) => {
                            const active =
                              representative.permissions.includes(perm);
                            return (
                              <Button
                                key={perm}
                                size="xs"
                                radius="xl"
                                variant={active ? "light" : "default"}
                                color={active ? "indigo" : "gray"}
                                leftSection={
                                  active ? (
                                    <IconCheck size={12} stroke={2} />
                                  ) : undefined
                                }
                                onClick={() => togglePermission(perm)}
                              >
                                {perm}
                              </Button>
                            );
                          })}
                        </Group>
                      </Stack>
                    </Stack>
                  </Paper>
                )}
              </Stack>
            )}

            {(step === "questions" || step === "review") && details && (
              <HealthFormStep
                mode={step === "questions" ? "questions" : "review"}
                patientDetails={details}
                onModeChange={(next) => setStep(next)}
                onBackToDetails={() => setStep("details")}
                onSavedChange={(saved) => setSavedIndicator(saved)}
              />
            )}
          </Box>

          {/* Right Sidebar */}
          <Paper
            radius={8}
            p={16}
            bg="white"
            visibleFrom="md"
            style={{ border: "1px solid #e2e8f0" }}
          >
            <Stack gap={14}>
              <Group align="flex-start" gap={10} wrap="nowrap">
                <IconDeviceFloppy
                  size={16}
                  stroke={1.75}
                  color="#475569"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <Text fz={12} c="#475569" lh={1.45}>
                  Every answer saves as you go. You can leave and come back to
                  the same link.
                </Text>
              </Group>
              <Group align="flex-start" gap={10} wrap="nowrap">
                <IconPhone
                  size={15}
                  stroke={1.75}
                  color="#475569"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <Text fz={12} c="#475569" lh={1.45}>
                  Questions? Call {clinicName} at{" "}
                  <Anchor href={`tel:${clinicPhone}`} fz={12} c="#1d4ed8">
                    {clinicPhone}
                  </Anchor>
                  .
                </Text>
              </Group>
            </Stack>
          </Paper>
        </Box>
      </Container>

      {/* Sticky Footer */}
      {step !== "questions" && step !== "review" && (
      <Paper
        withBorder={false}
        radius={0}
        bg="white"
        py={14}
        px="md"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          borderTop: "1px solid #e2e8f0",
          zIndex: 40,
        }}
      >
        <Container size={1040}>
          <Group justify="flex-end" gap="sm">
            {step === "identifier" && (
              <Button
                color="#c8102e"
                loading={loading}
                onClick={handleSendOtp}
                h={44}
                miw={240}
                radius={6}
                styles={{ label: { fontSize: 14, fontWeight: 600 } }}
              >
                Send my code
              </Button>
            )}

            {step === "otp" && (
              <Button
                color="#c8102e"
                loading={loading}
                disabled={otp.length !== 5}
                onClick={handleVerifyOtp}
                h={44}
                miw={220}
                radius={6}
                styles={{ label: { fontSize: 14, fontWeight: 600 } }}
              >
                Verify
              </Button>
            )}

            {step === "details" && !isEditing && (
              <>
                <Button
                  variant="default"
                  onClick={() => setIsEditing(true)}
                  h={44}
                  miw={140}
                  radius={6}
                >
                  Edit
                </Button>
                <Button
                  color="#c8102e"
                  loading={loading}
                  onClick={async () => {
                    await handleSaveChanges(false);
                    setStep("questions");
                  }}
                  h={44}
                  miw={200}
                  radius={6}
                  styles={{ label: { fontSize: 14, fontWeight: 600 } }}
                >
                  Looks right
                </Button>
              </>
            )}

            {step === "details" && isEditing && (
              <>
                <Button
                  variant="default"
                  onClick={() => {
                    if (details) hydrateDetails(details);
                    setIsEditing(false);
                  }}
                  h={44}
                  miw={140}
                  radius={6}
                >
                  Cancel
                </Button>
                <Button
                  color="#c8102e"
                  loading={loading}
                  onClick={() => handleSaveChanges(true)}
                  h={44}
                  miw={200}
                  radius={6}
                  styles={{ label: { fontSize: 14, fontWeight: 600 } }}
                >
                  Save changes
                </Button>
              </>
            )}
          </Group>
        </Container>
      </Paper>
      )}
    </Box>
  );
}
