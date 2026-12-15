import type { Locale } from "./i18n/dictionaries";

export interface CountryOption {
  code: string;
  nameEs: string;
  nameEn: string;
  euVat: boolean;
}

export const EU_VAT_RATE_PERCENT = 21;

export const COUNTRIES: CountryOption[] = [
  // 27 EU countries (21% VAT)
  { code: "DE", nameEs: "Alemania", nameEn: "Germany", euVat: true },
  { code: "AT", nameEs: "Austria", nameEn: "Austria", euVat: true },
  { code: "BE", nameEs: "Bélgica", nameEn: "Belgium", euVat: true },
  { code: "BG", nameEs: "Bulgaria", nameEn: "Bulgaria", euVat: true },
  { code: "CZ", nameEs: "Chequia", nameEn: "Czechia", euVat: true },
  { code: "CY", nameEs: "Chipre", nameEn: "Cyprus", euVat: true },
  { code: "HR", nameEs: "Croacia", nameEn: "Croatia", euVat: true },
  { code: "DK", nameEs: "Dinamarca", nameEn: "Denmark", euVat: true },
  { code: "SK", nameEs: "Eslovaquia", nameEn: "Slovakia", euVat: true },
  { code: "SI", nameEs: "Eslovenia", nameEn: "Slovenia", euVat: true },
  { code: "ES", nameEs: "España", nameEn: "Spain", euVat: true },
  { code: "EE", nameEs: "Estonia", nameEn: "Estonia", euVat: true },
  { code: "FI", nameEs: "Finlandia", nameEn: "Finland", euVat: true },
  { code: "FR", nameEs: "Francia", nameEn: "France", euVat: true },
  { code: "GR", nameEs: "Grecia", nameEn: "Greece", euVat: true },
  { code: "HU", nameEs: "Hungría", nameEn: "Hungary", euVat: true },
  { code: "IE", nameEs: "Irlanda", nameEn: "Ireland", euVat: true },
  { code: "IT", nameEs: "Italia", nameEn: "Italy", euVat: true },
  { code: "LV", nameEs: "Letonia", nameEn: "Latvia", euVat: true },
  { code: "LT", nameEs: "Lituania", nameEn: "Lithuania", euVat: true },
  { code: "LU", nameEs: "Luxemburgo", nameEn: "Luxembourg", euVat: true },
  { code: "MT", nameEs: "Malta", nameEn: "Malta", euVat: true },
  { code: "NL", nameEs: "Países Bajos", nameEn: "Netherlands", euVat: true },
  { code: "PL", nameEs: "Polonia", nameEn: "Poland", euVat: true },
  { code: "PT", nameEs: "Portugal", nameEn: "Portugal", euVat: true },
  { code: "RO", nameEs: "Rumanía", nameEn: "Romania", euVat: true },
  { code: "SE", nameEs: "Suecia", nameEn: "Sweden", euVat: true },

  // Common non-EU countries (0% EU VAT)
  { code: "AR", nameEs: "Argentina", nameEn: "Argentina", euVat: false },
  { code: "AU", nameEs: "Australia", nameEn: "Australia", euVat: false },
  { code: "BR", nameEs: "Brasil", nameEn: "Brazil", euVat: false },
  { code: "CA", nameEs: "Canadá", nameEn: "Canada", euVat: false },
  { code: "CL", nameEs: "Chile", nameEn: "Chile", euVat: false },
  { code: "CO", nameEs: "Colombia", nameEn: "Colombia", euVat: false },
  { code: "EC", nameEs: "Ecuador", nameEn: "Ecuador", euVat: false },
  { code: "US", nameEs: "Estados Unidos", nameEn: "United States", euVat: false },
  { code: "JP", nameEs: "Japón", nameEn: "Japan", euVat: false },
  { code: "MX", nameEs: "México", nameEn: "Mexico", euVat: false },
  { code: "NO", nameEs: "Noruega", nameEn: "Norway", euVat: false },
  { code: "NZ", nameEs: "Nueva Zelanda", nameEn: "New Zealand", euVat: false },
  { code: "PE", nameEs: "Perú", nameEn: "Peru", euVat: false },
  { code: "GB", nameEs: "Reino Unido", nameEn: "United Kingdom", euVat: false },
  { code: "CH", nameEs: "Suiza", nameEn: "Switzerland", euVat: false },
  { code: "UY", nameEs: "Uruguay", nameEn: "Uruguay", euVat: false },
  { code: "OTHER", nameEs: "Otro país (fuera de la UE)", nameEn: "Other country (outside EU)", euVat: false },
];

const EU_VAT_CODES = new Set(
  COUNTRIES.filter((c) => c.euVat).map((c) => c.code)
);

const COUNTRY_BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

export function isValidCountryCode(code?: string | null): boolean {
  if (!code) return false;
  return COUNTRY_BY_CODE.has(code.trim().toUpperCase());
}

export function isEuVatCountry(code?: string | null): boolean {
  if (!code) return false;
  return EU_VAT_CODES.has(code.trim().toUpperCase());
}

export function getCountryLabel(
  code?: string | null,
  locale: Locale = "es"
): string | null {
  if (!code) return null;
  const normalized = code.trim().toUpperCase();
  const found = COUNTRY_BY_CODE.get(normalized);
  if (!found) return normalized;
  return locale === "en" ? found.nameEn : found.nameEs;
}

export function getSortedCountries(locale: Locale): {
  code: string;
  label: string;
  euVat: boolean;
}[] {
  return [...COUNTRIES]
    .sort((a, b) => {
      if (a.code === "OTHER") return 1;
      if (b.code === "OTHER") return -1;
      const nameA = locale === "en" ? a.nameEn : a.nameEs;
      const nameB = locale === "en" ? b.nameEn : b.nameEs;
      return nameA.localeCompare(nameB, locale === "en" ? "en" : "es");
    })
    .map((c) => ({
      code: c.code,
      label: locale === "en" ? c.nameEn : c.nameEs,
      euVat: c.euVat,
    }));
}

export function calculateOrderTax(
  subtotalCents: number,
  countryCode?: string | null
): {
  subtotalCents: number;
  taxRatePercent: number;
  taxCents: number;
  totalCents: number;
} {
  if (subtotalCents <= 0 || !isEuVatCountry(countryCode)) {
    return {
      subtotalCents,
      taxRatePercent: 0,
      taxCents: 0,
      totalCents: subtotalCents,
    };
  }

  const taxCents = Math.round((subtotalCents * EU_VAT_RATE_PERCENT) / 100);
  return {
    subtotalCents,
    taxRatePercent: EU_VAT_RATE_PERCENT,
    taxCents,
    totalCents: subtotalCents + taxCents,
  };
}
