"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Group,
  Modal,
  Radio,
  Select,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { createPatient } from "../../../lib/api/clinic/patients";
import { fetchProducts } from "../../../lib/api/clinic/products";
import { getCountries, type CountryDetail } from "../../../lib/api/countries";
import type { PatientLanguage } from "./types";

type AddPatientModalProps = {
  open: boolean;
  onClose: () => void;
  onCreated?: (message: string) => void;
};

const US_STATES = [
  "AL",
  "AK",
  "AZ",
  "AR",
  "CA",
  "CO",
  "CT",
  "DE",
  "FL",
  "GA",
  "HI",
  "ID",
  "IL",
  "IN",
  "IA",
  "KS",
  "KY",
  "LA",
  "ME",
  "MD",
  "MA",
  "MI",
  "MN",
  "MS",
  "MO",
  "MT",
  "NE",
  "NV",
  "NH",
  "NJ",
  "NM",
  "NY",
  "NC",
  "ND",
  "OH",
  "OK",
  "OR",
  "PA",
  "RI",
  "SC",
  "SD",
  "TN",
  "TX",
  "UT",
  "VT",
  "VA",
  "WA",
  "WV",
  "WI",
  "WY",
];

const GENDER_OPTIONS = [
  { value: "", label: "Prefer not to say" },
  { value: "Female", label: "Female" },
  { value: "Male", label: "Male" },
  { value: "Non-binary", label: "Non-binary" },
  { value: "Other", label: "Other" },
];

export default function AddPatientModal({
  open,
  onClose,
  onCreated,
}: AddPatientModalProps) {
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [state, setState] = useState("TX");
  const [countryCode, setCountryCode] = useState("US");
  const [countries, setCountries] = useState<CountryDetail[]>([]);
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [program, setProgram] = useState("");
  const [programOptions, setProgramOptions] = useState<
    Array<{ value: string; label: string }>
  >([]);
  const [language, setLanguage] = useState<PatientLanguage>("en");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    getCountries()
      .then((data) => setCountries(data))
      .catch(() => {});

    fetchProducts(
      {
        page: 1,
        limit: 100,
        tab: "products",
        category: "All",
        storefront: "Any",
        readiness: "Any",
        search: "",
      },
      controller.signal,
    )
      .then((res) => {
        const items = (res.data ?? []).map((item) => ({
          value: item.name,
          label: item.name,
        }));
        setProgramOptions(items);
        if (items.length > 0 && !program) {
          setProgram(items[0].value);
        }
      })
      .catch(() => {});

    return () => {
      controller.abort();
    };
  }, [open]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (
      !name.trim() ||
      !addressLine1.trim() ||
      !city.trim() ||
      !postalCode.trim()
    ) {
      setError("Complete all required fields before adding the patient.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createPatient({
        name: name.trim(),
        dob: dob || undefined,
        state,
        gender: gender || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        program,
        language,
        address: {
          addressLine1: addressLine1.trim(),
          city: city.trim(),
          state,
          postalCode: postalCode.trim(),
          countryCode: countryCode as "US",
        },
      });

      notifications.show({
        title: "Patient added",
        message: `Added ${created.name}.`,
        color: "teal",
      });
      onCreated?.(`Added ${created.name}.`);
      setName("");
      setDob("");
      setGender("");
      setAddressLine1("");
      setCity("");
      setPostalCode("");
      setPhone("");
      setEmail("");
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not add patient.");
    } finally {
      setSubmitting(false);
    }
  }

  const countryOptions =
    countries.length === 0
      ? [{ value: "US", label: "United States (US)" }]
      : countries.map((c) => ({
          value: c.iso2,
          label: `${c.name} (${c.iso2})`,
        }));

  return (
    <Modal
      opened={open}
      onClose={onClose}
      title={
        <Stack gap={2}>
          <Text fw={600} size="md">
            Add patient
          </Text>
          <Text size="xs" c="dimmed">
            Add a patient and their address to your clinic
          </Text>
        </Stack>
      }
      size="lg"
      centered
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="sm">
          {error && (
            <Alert color="red" variant="light">
              {error}
            </Alert>
          )}

          <TextInput
            label="Name"
            required
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
          />

          <Group grow>
            <TextInput
              label="Date of birth"
              type="date"
              value={dob}
              onChange={(e) => setDob(e.currentTarget.value)}
            />
            <Select
              label="State"
              required
              data={US_STATES}
              value={state}
              onChange={(val) => setState(val || "TX")}
              searchable
            />
          </Group>

          <Select
            label="Gender"
            data={GENDER_OPTIONS}
            value={gender}
            onChange={(val) => setGender(val || "")}
          />

          <TextInput
            label="Street address"
            required
            value={addressLine1}
            onChange={(e) => setAddressLine1(e.currentTarget.value)}
          />

          <Group grow>
            <TextInput
              label="City"
              required
              value={city}
              onChange={(e) => setCity(e.currentTarget.value)}
            />
            <TextInput
              label="ZIP code"
              required
              value={postalCode}
              onChange={(e) => setPostalCode(e.currentTarget.value)}
            />
          </Group>

          <Group grow>
            <TextInput
              label="Phone"
              type="tel"
              placeholder="(555) 000-0000"
              value={phone}
              onChange={(e) => setPhone(e.currentTarget.value)}
            />
            <TextInput
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.currentTarget.value)}
            />
          </Group>

          <Select
            label="Country"
            data={countryOptions}
            value={countryCode}
            onChange={(val) => setCountryCode(val || "US")}
            searchable
          />

          <Select
            label="Program"
            placeholder="Select a program"
            data={programOptions}
            value={program || null}
            onChange={(val) => setProgram(val || "")}
            searchable
            nothingFoundMessage="No programs available"
          />

          <Radio.Group
            label="Language"
            value={language}
            onChange={(val) => setLanguage(val as PatientLanguage)}
          >
            <Group mt="xs">
              <Radio value="en" label="English" />
              <Radio value="es" label="Español" />
            </Group>
          </Radio.Group>

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" color="dark" loading={submitting}>
              Add patient
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
