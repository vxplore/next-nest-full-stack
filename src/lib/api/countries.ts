import { api } from "./client";

export type CountryTimezoneOption = {
  timezone_id: string;
  iana_name: string;
  display_name: string;
  is_default: boolean;
  standard_utc_offset: string | null;
};

export type CountryStateOption = {
  state_id: string;
  code: string;
  name: string;
};

export type CountryDetail = {
  country_id: string;
  name: string;
  iso2: string;
  iso3: string | null;
  calling_code: string | null;
  mobile_digit_count: number | null;
  number_format_placeholder: string | null;
  timezones: CountryTimezoneOption[];
  states: CountryStateOption[];
};

export async function getCountries(): Promise<CountryDetail[]> {
  const response = await api.get<CountryDetail[]>("/countries");
  return response.data ?? [];
} 
