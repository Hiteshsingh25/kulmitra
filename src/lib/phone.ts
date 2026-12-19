export interface CountryCodeOption {
  code: string;
  label: string;
  country: string;
  digits: number;
}

export const SUPPORTED_COUNTRY_CODES: CountryCodeOption[] = [
  { code: "+91", label: "India (+91)", country: "IN", digits: 10 },
  { code: "+971", label: "UAE (+971)", country: "AE", digits: 9 },
  { code: "+65", label: "Singapore (+65)", country: "SG", digits: 8 },
  { code: "+44", label: "UK (+44)", country: "GB", digits: 10 },
  { code: "+1", label: "US / Canada (+1)", country: "US", digits: 10 },
];

export function validateMobileNumber(
  mobileNumber: string,
  countryCode: string
): string | null {
  const digits = mobileNumber.replace(/\D/g, "");
  if (!digits) {
    return "Mobile number is required.";
  }
  const country = SUPPORTED_COUNTRY_CODES.find((c) => c.code === countryCode);
  if (country && digits.length !== country.digits) {
    return `Please enter a valid ${country.digits}-digit mobile number for ${country.country}.`;
  }
  if (digits.length < 7 || digits.length > 15) {
    return "Please enter a valid mobile number.";
  }
  if (countryCode === "+91" && !/^[6-9]\d{9}$/.test(digits)) {
    return "Indian mobile numbers should start with 6, 7, 8, or 9 and contain 10 digits.";
  }
  return null;
}

