export type ProviderGroupStatus = "ACTIVE" | "INACTIVE";

export type ProviderGroupRow = {
  uid: string;
  name: string;
  status: ProviderGroupStatus;
  createdAt: string;
  updatedAt: string;
};

export type ProviderGroupCounts = {
  all: number;
  active: number;
  inactive: number;
};

export type ProviderGroupListResponse = {
  data: ProviderGroupRow[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  counts: ProviderGroupCounts;
};

export type ProviderGroupQueryParams = {
  page: number;
  limit: number;
  search: string;
  status: "ALL" | "ACTIVE" | "INACTIVE";
};

export type CreateProviderGroupPayload = {
  name: string;
  status?: ProviderGroupStatus;
};

export type UpdateProviderGroupPayload = Partial<CreateProviderGroupPayload>;
