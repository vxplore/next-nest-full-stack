export type ProviderCredential = "MD" | "DO" | "NP" | "PA";

export type ComplianceStatus = "Compliant" | "Restricted" | "Blocked";

export type ComplianceFilter =
  "ALL" | "Compliant" | "Restricted" | "Blocked" | "EXPIRING_60" | "invitation";

export type ProviderRecord = {
  uid: string;
  name: string;
  credential: ProviderCredential;
  npi: string;
  licensedStates: string[];
  group: string | null;
  clinics: string;
  complianceStatus: ComplianceStatus;
  isInvitation?: boolean;
  complianceNote?: string;
  expiringWithin60Days?: boolean;
  reviews30d: number;
};

export type ProviderGroupSummary = {
  name: string;
  providerCount: number;
  compliantCount: number;
  alertCount: number;
};
