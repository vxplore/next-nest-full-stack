import type {
  ComplianceStatus,
  ProviderCredential,
  ProviderRecord,
} from "./types";

export const DEFAULT_PAGE_SIZE = 10;
export const OPEN_ADD_PROVIDER_EVENT = "super-admin:open-add-provider";

export const CREDENTIAL_OPTIONS: {
  value: ProviderCredential;
  label: string;
}[] = [
  { value: "MD", label: "MD" },
  { value: "DO", label: "DO" },
  { value: "NP", label: "NP" },
  { value: "PA", label: "PA" },
];

export const COMPLIANCE_STATUS_OPTIONS: {
  value: ComplianceStatus;
  label: string;
}[] = [
  { value: "Compliant", label: "Compliant" },
  { value: "Restricted", label: "Restricted" },
  { value: "Blocked", label: "Blocked" },
];

export const COMPLIANCE_BADGE_COLORS: Record<ComplianceStatus, string> = {
  Compliant: "green",
  Restricted: "yellow",
  Blocked: "red",
};

export const US_STATE_CODES = [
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

export const INITIAL_PROVIDERS: ProviderRecord[] = [
  {
    uid: "prv_01",
    name: "Dr. Brady Veal",
    credential: "MD",
    npi: "1386924417",
    licensedStates: ["TX", "OK", "LA"],
    group: null,
    clinics: "Wellness Spot",
    complianceStatus: "Compliant",
    reviews30d: 588,
  },
  {
    uid: "prv_02",
    name: "Lauren Pike, NP",
    credential: "NP",
    npi: "1902857731",
    licensedStates: ["TX", "NM"],
    group: null,
    clinics: "Wellness Spot",
    complianceStatus: "Restricted",
    complianceNote: "TX licence expires 12/14 · 24 days",
    expiringWithin60Days: true,
    reviews30d: 612,
  },
  {
    uid: "prv_03",
    name: "Dr. Omar Siddiqui",
    credential: "MD",
    npi: "1477021936",
    licensedStates: ["TX", "NM"],
    group: null,
    clinics: "Wellness Spot",
    complianceStatus: "Restricted",
    complianceNote: "Malpractice certificate missing",
    reviews30d: 344,
  },
  {
    uid: "prv_04",
    name: "Dr. Hannah Cole",
    credential: "DO",
    npi: "1629384756",
    licensedStates: ["TX", "OK", "FL", "GA", "AZ", "CO", "NV", "UT", "NM"],
    group: "Lone Star Clinical",
    clinics: "12 clinics",
    complianceStatus: "Compliant",
    complianceNote: "OK licence expires 01/02/2027",
    expiringWithin60Days: true,
    reviews30d: 1204,
  },
  {
    uid: "prv_05",
    name: "Marcus Reed, PA",
    credential: "PA",
    npi: "1548203917",
    licensedStates: ["TX", "NM", "CO", "AZ", "KS", "OK"],
    group: "Lone Star Clinical",
    clinics: "12 clinics",
    complianceStatus: "Compliant",
    reviews30d: 1031,
  },
  {
    uid: "prv_06",
    name: "Dr. Priya Nair",
    credential: "MD",
    npi: "1730495821",
    licensedStates: [
      "CA",
      "WA",
      "OR",
      "NV",
      "UT",
      "AZ",
      "CO",
      "ID",
      "NM",
      "TX",
      "HI",
    ],
    group: "Pacific Care Group",
    clinics: "8 clinics",
    complianceStatus: "Restricted",
    complianceNote: "Not registered with Striker",
    reviews30d: 876,
  },
  {
    uid: "prv_07",
    name: "Dr. Leo Martinez",
    credential: "MD",
    npi: "1265039482",
    licensedStates: ["FL", "GA", "AL", "SC"],
    group: "Gulf Coast Telehealth",
    clinics: "5 clinics",
    complianceStatus: "Compliant",
    reviews30d: 702,
  },
  {
    uid: "prv_08",
    name: "Dr. Ruth Okafor",
    credential: "MD",
    npi: "1093847562",
    licensedStates: ["ID", "MT"],
    group: null,
    clinics: "Summit Hormone",
    complianceStatus: "Blocked",
    complianceNote: "DEA expired 11/01/2026",
    expiringWithin60Days: true,
    reviews30d: 0,
  },
];

export function getProviderInitials(name: string): string {
  const cleaned = name
    .replace(/^Dr\.\s+/i, "")
    .replace(/,\s*(MD|DO|NP|PA)$/i, "")
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
