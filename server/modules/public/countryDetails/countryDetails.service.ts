import { Injectable, NotFoundException } from "@nestjs/common";
import { Status } from "../../../../prisma/generated/prisma/client";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class CountryDetailsService {
  constructor(private readonly db: PrismaService) {}

  async getAllCountries() {
    const countries = await this.db.country.findMany({
      where: { status: Status.ACTIVE },
      include: {
        timezones: {
          where: { status: Status.ACTIVE },
          orderBy: [{ is_default: "desc" }, { timezone: "asc" }],
        },
        states: {
          where: { status: Status.ACTIVE },
          orderBy: { name: "asc" },
        },
      },
      orderBy: { name: "asc" },
    });

    return countries.map((country) => ({
      country_id: country.uid,
      name: country.name,
      iso2: country.iso2_code ?? country.code,
      iso3: country.iso3_code,
      calling_code: country.phone_code,
      mobile_digit_count: null,
      number_format_placeholder: null,
      timezones: country.timezones.map((timezone) => ({
        timezone_id: timezone.uid,
        iana_name: timezone.timezone,
        display_name:
          timezone.timezone_label ?? getTimezoneDisplayName(timezone.timezone),
        is_default: timezone.is_default,
        standard_utc_offset: getTimezoneUtcOffset(timezone.timezone),
      })),
      states: country.states.map((state) => ({
        state_id: state.uid,
        code: state.code,
        name: state.name,
      })),
    }));
  }

  async getCountryTimezones(countryCodeOrUid: string) {
    const country = await this.db.country.findFirst({
      where: {
        status: Status.ACTIVE,
        OR: [
          { uid: countryCodeOrUid },
          { code: countryCodeOrUid },
          { iso2_code: countryCodeOrUid },
        ],
      },
      include: {
        timezones: {
          where: { status: Status.ACTIVE },
          orderBy: [{ is_default: "desc" }, { timezone: "asc" }],
        },
      },
    });

    if (!country) {
      throw new NotFoundException("Country not found");
    }

    return {
      country: {
        uid: country.uid,
        name: country.name,
        code: country.code,
      },
      timezones: country.timezones.map((timezone) => ({
        uid: timezone.uid,
        timezone: timezone.timezone,
        timezone_label: timezone.timezone_label,
        is_default: timezone.is_default,
      })),
    };
  }
}

function getTimezoneDisplayName(timezone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      timeZoneName: "long",
    }).formatToParts(new Date());
    return (
      parts.find((part) => part.type === "timeZoneName")?.value ?? timezone
    );
  } catch {
    return timezone;
  }
}

function getTimezoneUtcOffset(timezone: string): string | null {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      timeZoneName: "longOffset",
    }).formatToParts(new Date());
    const offset = parts.find((part) => part.type === "timeZoneName")?.value;
    if (!offset) {
      return null;
    }
    if (offset === "GMT") {
      return "+00:00";
    }
    return offset.startsWith("GMT") ? offset.slice(3) : offset;
  } catch {
    return null;
  }
}
