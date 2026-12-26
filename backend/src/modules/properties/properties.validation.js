import { z } from "zod";

const imageInputSchema = z.union([
  z.string().trim().min(1),
  z.object({
    uploadId: z.string().trim().min(1),
    alt: z.string().trim().max(200).optional(),
    sortOrder: z.number().int().min(0).max(50).optional(),
  }),
]);

function isSafeHttpUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const videoInputSchema = z.union([
  z.object({
    kind: z.literal("upload"),
    uploadId: z.string().trim().min(1, "Video upload ID is required."),
    title: z.string().trim().max(160).optional(),
    sortOrder: z.number().int().min(0).max(20).optional(),
  }),
  z.object({
    kind: z.literal("link"),
    url: z
      .string()
      .trim()
      .max(600)
      .refine(isSafeHttpUrl, "Video URL must start with http:// or https://."),
    title: z.string().trim().max(160).optional(),
    sortOrder: z.number().int().min(0).max(20).optional(),
  }),
]);

const listerContactSchema = z.object({
  displayName: z.string().trim().max(120).optional(),
  companyOrProject: z.string().trim().max(140).optional(),
  phone: z.string().trim().max(24).optional(),
});

export const publicPropertyQuerySchema = z.object({
  purpose: z.enum(["sell", "rent"]).optional(),
  cityId: z.string().trim().optional(),
  localityId: z.string().trim().optional(),
  categoryId: z.string().trim().optional(),
  source: z.enum(["kulmitr", "user"]).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  minArea: z.coerce.number().min(0).optional(),
  maxArea: z.coerce.number().min(0).optional(),
  bedrooms: z.coerce.number().int().min(0).max(20).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc"]).optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

const basePropertyFields = {
  purpose: z.enum(["sell", "rent"]),
  categoryId: z.string().trim().min(1, "Category is required."),
  listerRole: z.enum(["owner", "broker", "builder"]).optional().default("owner"),
  listOnMarketplace: z.boolean().optional().default(true),
  shareEnabled: z.boolean().optional().default(true),
  showListerContactOnShare: z.boolean().optional().default(false),
  listerContact: listerContactSchema.optional(),
  title: z
    .string()
    .trim()
    .min(5, "Title must be at least 5 characters.")
    .max(160, "Title cannot exceed 160 characters."),
  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters.")
    .max(4000),
  priceMode: z.enum(["fixed", "range"]).optional().default("fixed"),
  salePrice: z.coerce.number().positive("Sale price must be positive.").max(10000000000).optional(),
  salePriceMin: z.coerce.number().positive("Minimum sale price must be positive.").max(10000000000).optional(),
  salePriceMax: z.coerce.number().positive("Maximum sale price must be positive.").max(10000000000).optional(),
  monthlyRent: z.coerce.number().positive("Monthly rent must be positive.").max(50000000).optional(),
  monthlyRentMin: z.coerce.number().positive("Minimum monthly rent must be positive.").max(50000000).optional(),
  monthlyRentMax: z.coerce.number().positive("Maximum monthly rent must be positive.").max(50000000).optional(),
  securityDeposit: z.coerce.number().min(0).max(500000000).optional(),
  availableFrom: z.string().trim().max(40).optional(),
  cityId: z.string().trim().min(1, "City is required."),
  localityId: z.string().trim().min(1, "Locality is required."),
  addressLine: z.string().trim().max(300).optional(),
  showAddressPublicly: z.boolean().optional(),
  areaMode: z.enum(["fixed", "range"]).optional().default("fixed"),
  areaValue: z.coerce.number().positive("Area must be greater than 0.").max(10000000).optional(),
  areaValueMin: z.coerce.number().positive("Minimum area must be greater than 0.").max(10000000).optional(),
  areaValueMax: z.coerce.number().positive("Maximum area must be greater than 0.").max(10000000).optional(),
  areaUnit: z.enum(["sqft", "sqyd", "acre"]),
  bedrooms: z.coerce.number().int().min(0).max(50).optional(),
  bathrooms: z.coerce.number().int().min(0).max(50).optional(),
  furnishing: z.enum(["furnished", "semi-furnished", "unfurnished"]).optional(),
  projectName: z.string().trim().max(140).optional(),
  configuration: z.string().trim().max(120).optional(),
  facing: z.string().trim().max(40).optional(),
  floorNumber: z.string().trim().max(30).optional(),
  totalFloors: z.coerce.number().int().min(0).max(200).optional(),
  parkingSpaces: z.string().trim().max(60).optional(),
  possessionStatus: z.string().trim().max(60).optional(),
  propertyAge: z.string().trim().max(60).optional(),
  reraId: z.string().trim().max(80).optional(),
  brochureUrl: z
    .union([
      z.literal(""),
      z.string().trim().max(600).refine(isSafeHttpUrl, "Brochure URL must start with http:// or https://."),
    ])
    .optional(),
  highlights: z.array(z.string().trim().min(1).max(160)).max(15).optional(),
  amenities: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  images: z.array(imageInputSchema).max(10).optional(),
  videos: z.array(videoInputSchema).max(5).optional(),
};

function refinePriceAndArea(data, ctx) {
  const priceMode = data.priceMode || "fixed";
  if (data.purpose === "sell") {
    if (priceMode === "range") {
      if (!data.salePriceMin || data.salePriceMin <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["salePriceMin"],
          message: "Minimum sale price is required for price range.",
        });
      }
      if (!data.salePriceMax || data.salePriceMax <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["salePriceMax"],
          message: "Maximum sale price is required for price range.",
        });
      }
      if (data.salePriceMin && data.salePriceMax && data.salePriceMax < data.salePriceMin) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["salePriceMax"],
          message: "Maximum sale price must be greater than or equal to minimum.",
        });
      }
    } else if (!data.salePrice || data.salePrice <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["salePrice"],
        message: "Sale price is required when purpose is sell.",
      });
    }
  }

  if (data.purpose === "rent") {
    if (priceMode === "range") {
      if (!data.monthlyRentMin || data.monthlyRentMin <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["monthlyRentMin"],
          message: "Minimum monthly rent is required for price range.",
        });
      }
      if (!data.monthlyRentMax || data.monthlyRentMax <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["monthlyRentMax"],
          message: "Maximum monthly rent is required for price range.",
        });
      }
      if (data.monthlyRentMin && data.monthlyRentMax && data.monthlyRentMax < data.monthlyRentMin) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["monthlyRentMax"],
          message: "Maximum monthly rent must be greater than or equal to minimum.",
        });
      }
    } else if (!data.monthlyRent || data.monthlyRent <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["monthlyRent"],
        message: "Monthly rent is required when purpose is rent.",
      });
    }
  }

  const areaMode = data.areaMode || "fixed";
  if (areaMode === "range") {
    if (!data.areaValueMin || data.areaValueMin <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["areaValueMin"],
        message: "Minimum area is required for size range.",
      });
    }
    if (!data.areaValueMax || data.areaValueMax <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["areaValueMax"],
        message: "Maximum area is required for size range.",
      });
    }
    if (data.areaValueMin && data.areaValueMax && data.areaValueMax < data.areaValueMin) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["areaValueMax"],
        message: "Maximum area must be greater than or equal to minimum.",
      });
    }
  } else if (!data.areaValue || data.areaValue <= 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["areaValue"],
      message: "Area must be greater than 0.",
    });
  }
}

export const userCreatePropertySchema = z
  .object(basePropertyFields)
  .superRefine(refinePriceAndArea);

export const userUpdatePropertySchema = z.object({
  purpose: basePropertyFields.purpose.optional(),
  categoryId: basePropertyFields.categoryId.optional(),
  listerRole: z.enum(["owner", "broker", "builder"]).optional(),
  listOnMarketplace: z.boolean().optional(),
  shareEnabled: z.boolean().optional(),
  showListerContactOnShare: z.boolean().optional(),
  listerContact: listerContactSchema.optional(),
  title: basePropertyFields.title.optional(),
  description: basePropertyFields.description.optional(),
  priceMode: z.enum(["fixed", "range"]).optional(),
  salePrice: basePropertyFields.salePrice,
  salePriceMin: basePropertyFields.salePriceMin,
  salePriceMax: basePropertyFields.salePriceMax,
  monthlyRent: basePropertyFields.monthlyRent,
  monthlyRentMin: basePropertyFields.monthlyRentMin,
  monthlyRentMax: basePropertyFields.monthlyRentMax,
  securityDeposit: basePropertyFields.securityDeposit,
  availableFrom: basePropertyFields.availableFrom,
  cityId: basePropertyFields.cityId.optional(),
  localityId: basePropertyFields.localityId.optional(),
  addressLine: basePropertyFields.addressLine,
  showAddressPublicly: basePropertyFields.showAddressPublicly,
  areaMode: z.enum(["fixed", "range"]).optional(),
  areaValue: basePropertyFields.areaValue,
  areaValueMin: basePropertyFields.areaValueMin,
  areaValueMax: basePropertyFields.areaValueMax,
  areaUnit: basePropertyFields.areaUnit.optional(),
  bedrooms: basePropertyFields.bedrooms,
  bathrooms: basePropertyFields.bathrooms,
  furnishing: basePropertyFields.furnishing,
  projectName: basePropertyFields.projectName,
  configuration: basePropertyFields.configuration,
  facing: basePropertyFields.facing,
  floorNumber: basePropertyFields.floorNumber,
  totalFloors: basePropertyFields.totalFloors,
  parkingSpaces: basePropertyFields.parkingSpaces,
  possessionStatus: basePropertyFields.possessionStatus,
  propertyAge: basePropertyFields.propertyAge,
  reraId: basePropertyFields.reraId,
  brochureUrl: basePropertyFields.brochureUrl,
  highlights: basePropertyFields.highlights,
  amenities: basePropertyFields.amenities,
  images: basePropertyFields.images,
  videos: basePropertyFields.videos,
});

export const shareSettingsSchema = z.object({
  shareEnabled: z.boolean().optional(),
  showListerContactOnShare: z.boolean().optional(),
  regenerateToken: z.boolean().optional(),
});

export const adminCreatePropertySchema = z
  .object({
    ...basePropertyFields,
    status: z.enum(["pending", "published", "inactive"]).optional(),
    featured: z.boolean().optional(),
    featuredOrder: z.coerce.number().int().min(0).max(1000).optional(),
  })
  .superRefine(refinePriceAndArea);

export const adminUpdatePropertySchema = userUpdatePropertySchema.extend({
  featured: z.boolean().optional(),
  featuredOrder: z.coerce.number().int().min(0).max(1000).optional(),
});

export const adminRejectSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Please provide a rejection reason (at least 5 characters).")
    .max(600),
});

export const adminFeatureSchema = z.object({
  featured: z.boolean(),
  featuredOrder: z.coerce.number().int().min(0).max(1000).optional(),
});
