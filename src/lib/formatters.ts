import {
  AreaUnit,
  CallbackStatus,
  CallbackTimeSlot,
  FurnishingStatus,
  ListerRole,
  OwnedProperty,
  PropertyPurpose,
  PropertyStatus,
  PublicProperty,
} from "@/types/marketplace";

export function formatIndianCurrency(amount: number): string {
  if (amount >= 10000000) {
    const crores = amount / 10000000;
    const formatted = crores % 1 === 0 ? crores.toFixed(0) : crores.toFixed(2);
    return `₹${formatted.replace(/\.00$/, "")} Cr`;
  }
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    const formatted = lakhs % 1 === 0 ? lakhs.toFixed(0) : lakhs.toFixed(1);
    return `₹${formatted.replace(/\.0$/, "")} Lakh`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatPublicPropertyPrice(
  property: Pick<
    PublicProperty,
    | "purpose"
    | "priceMode"
    | "salePrice"
    | "salePriceMin"
    | "salePriceMax"
    | "monthlyRent"
    | "monthlyRentMin"
    | "monthlyRentMax"
  >
): string {
  if (property.purpose === "sell") {
    if (
      property.priceMode === "range" &&
      typeof property.salePriceMin === "number" &&
      typeof property.salePriceMax === "number" &&
      property.salePriceMax > property.salePriceMin
    ) {
      return `${formatIndianCurrency(property.salePriceMin)} – ${formatIndianCurrency(
        property.salePriceMax
      )}`;
    }
    if (typeof property.salePrice === "number") {
      return formatIndianCurrency(property.salePrice);
    }
  }
  if (property.purpose === "rent") {
    if (
      property.priceMode === "range" &&
      typeof property.monthlyRentMin === "number" &&
      typeof property.monthlyRentMax === "number" &&
      property.monthlyRentMax > property.monthlyRentMin
    ) {
      return `${formatIndianCurrency(
        property.monthlyRentMin
      )} – ${formatIndianCurrency(property.monthlyRentMax)} / month`;
    }
    if (typeof property.monthlyRent === "number") {
      return `${formatIndianCurrency(property.monthlyRent)} / month`;
    }
  }
  return "Price on Request";
}

export function formatOwnedPropertyPrice(
  property: Pick<
    OwnedProperty,
    | "purpose"
    | "priceMode"
    | "salePrice"
    | "salePriceMin"
    | "salePriceMax"
    | "monthlyRent"
    | "monthlyRentMin"
    | "monthlyRentMax"
  >
): string {
  if (property.purpose === "sell") {
    if (
      property.priceMode === "range" &&
      typeof property.salePriceMin === "number" &&
      typeof property.salePriceMax === "number" &&
      property.salePriceMax > property.salePriceMin
    ) {
      return `${formatIndianCurrency(property.salePriceMin)} – ${formatIndianCurrency(
        property.salePriceMax
      )}`;
    }
    if (typeof property.salePrice === "number") {
      return formatIndianCurrency(property.salePrice);
    }
  }
  if (property.purpose === "rent") {
    if (
      property.priceMode === "range" &&
      typeof property.monthlyRentMin === "number" &&
      typeof property.monthlyRentMax === "number" &&
      property.monthlyRentMax > property.monthlyRentMin
    ) {
      return `${formatIndianCurrency(
        property.monthlyRentMin
      )} – ${formatIndianCurrency(property.monthlyRentMax)} / month`;
    }
    if (typeof property.monthlyRent === "number") {
      return `${formatIndianCurrency(property.monthlyRent)} / month`;
    }
  }
  return "—";
}

export function formatArea(
  value?: number | null,
  unit?: AreaUnit | null,
  range?: {
    areaMode?: "fixed" | "range";
    areaValueMin?: number | null;
    areaValueMax?: number | null;
  }
): string | null {
  if (!unit) return null;
  const unitLabels: Record<AreaUnit, string> = {
    sqft: "sq. ft.",
    sqyd: "sq. yd.",
    acre: "acres",
  };
  if (
    range?.areaMode === "range" &&
    typeof range.areaValueMin === "number" &&
    typeof range.areaValueMax === "number" &&
    range.areaValueMax > range.areaValueMin
  ) {
    return `${range.areaValueMin.toLocaleString(
      "en-IN"
    )} – ${range.areaValueMax.toLocaleString("en-IN")} ${unitLabels[unit]}`;
  }
  if (typeof value !== "number" || value <= 0) {
    return null;
  }
  const singleLabel =
    unit === "acre" && value === 1 ? "acre" : unitLabels[unit];
  return `${value.toLocaleString("en-IN")} ${singleLabel}`;
}

export const LISTER_ROLE_LABELS: Record<ListerRole, string> = {
  owner: "Owner",
  broker: "Broker / Agent",
  builder: "Builder / Developer",
};

export const PURPOSE_LABELS: Record<PropertyPurpose, string> = {
  sell: "For Buy",
  rent: "For Rent",
};

export const FURNISHING_LABELS: Record<FurnishingStatus, string> = {
  furnished: "Furnished",
  "semi-furnished": "Semi-Furnished",
  unfurnished: "Unfurnished",
};

export const PROPERTY_STATUS_META: Record<
  PropertyStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Pending Review",
    className: "border-amber-200 bg-amber-50 text-amber-900",
  },
  published: {
    label: "Published",
    className: "border-forest-200 bg-forest-50 text-forest-800",
  },
  unlisted: {
    label: "Share Link Only",
    className: "border-sky-200 bg-sky-50 text-sky-900",
  },
  rejected: {
    label: "Rejected",
    className: "border-red-200 bg-red-50 text-red-800",
  },
  inactive: {
    label: "Inactive",
    className: "border-stone-300 bg-stone-100 text-stone-700",
  },
  sold: {
    label: "Sold",
    className: "border-stone-300 bg-stone-800 text-stone-50",
  },
  rented: {
    label: "Rented",
    className: "border-stone-300 bg-stone-800 text-stone-50",
  },
};

export const CALLBACK_TIME_SLOT_LABELS: Record<CallbackTimeSlot, string> = {
  anytime: "Anytime (9 AM – 8 PM)",
  morning: "Morning (9 AM – 12 PM)",
  afternoon: "Afternoon (12 PM – 4 PM)",
  evening: "Evening (4 PM – 8 PM)",
};

export const CALLBACK_STATUS_META: Record<
  CallbackStatus,
  { label: string; className: string }
> = {
  requested: {
    label: "Requested",
    className: "border-terracotta-500/40 bg-terracotta-50 text-terracotta-700",
  },
  scheduled: {
    label: "Scheduled",
    className: "border-amber-200 bg-amber-50 text-amber-900",
  },
  completed: {
    label: "Completed",
    className: "border-forest-200 bg-forest-50 text-forest-800",
  },
  missed: {
    label: "Missed",
    className: "border-red-200 bg-red-50 text-red-800",
  },
  cancelled: {
    label: "Cancelled",
    className: "border-stone-300 bg-stone-100 text-stone-700",
  },
};

export function formatDateLabel(dateString?: string | null): string | null {
  if (!dateString) return null;
  if (dateString.toLowerCase() === "immediate") return "Immediate";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) {
    return dateString;
  }
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
