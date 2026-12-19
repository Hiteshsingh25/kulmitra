import { z } from "zod";

const imageInputSchema = z.union([
  z.string().trim().min(1),
  z.object({
    uploadId: z.string().trim().min(1),
    alt: z.string().trim().max(200).optional(),
    sortOrder: z.number().int().min(0).max(50).optional(),
  }),
]);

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
  salePrice: z.coerce.number().positive("Sale price must be positive.").max(10000000000).optional(),
  monthlyRent: z.coerce.number().positive("Monthly rent must be positive.").max(50000000).optional(),
  securityDeposit: z.coerce.number().min(0).max(500000000).optional(),
  availableFrom: z.string().trim().max(40).optional(),
  cityId: z.string().trim().min(1, "City is required."),
  localityId: z.string().trim().min(1, "Locality is required."),
  addressLine: z.string().trim().max(300).optional(),
  showAddressPublicly: z.boolean().optional(),
  areaValue: z.coerce.number().positive("Area must be greater than 0.").max(10000000),
  areaUnit: z.enum(["sqft", "sqyd", "acre"]),
  bedrooms: z.coerce.number().int().min(0).max(50).optional(),
  bathrooms: z.coerce.number().int().min(0).max(50).optional(),
  furnishing: z.enum(["furnished", "semi-furnished", "unfurnished"]).optional(),
  amenities: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  images: z.array(imageInputSchema).max(10).optional(),
};

function refinePriceByPurpose(data, ctx) {
  if (data.purpose === "sell" && (!data.salePrice || data.salePrice <= 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["salePrice"],
      message: "Sale price is required when purpose is sell.",
    });
  }
  if (data.purpose === "rent" && (!data.monthlyRent || data.monthlyRent <= 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["monthlyRent"],
      message: "Monthly rent is required when purpose is rent.",
    });
  }
}

export const userCreatePropertySchema = z
  .object(basePropertyFields)
  .superRefine(refinePriceByPurpose);

export const userUpdatePropertySchema = z.object({
  purpose: basePropertyFields.purpose.optional(),
  categoryId: basePropertyFields.categoryId.optional(),
  title: basePropertyFields.title.optional(),
  description: basePropertyFields.description.optional(),
  salePrice: basePropertyFields.salePrice,
  monthlyRent: basePropertyFields.monthlyRent,
  securityDeposit: basePropertyFields.securityDeposit,
  availableFrom: basePropertyFields.availableFrom,
  cityId: basePropertyFields.cityId.optional(),
  localityId: basePropertyFields.localityId.optional(),
  addressLine: basePropertyFields.addressLine,
  showAddressPublicly: basePropertyFields.showAddressPublicly,
  areaValue: basePropertyFields.areaValue.optional(),
  areaUnit: basePropertyFields.areaUnit.optional(),
  bedrooms: basePropertyFields.bedrooms,
  bathrooms: basePropertyFields.bathrooms,
  furnishing: basePropertyFields.furnishing,
  amenities: basePropertyFields.amenities,
  images: basePropertyFields.images,
});

export const adminCreatePropertySchema = z
  .object({
    ...basePropertyFields,
    status: z.enum(["pending", "published", "inactive"]).optional(),
    featured: z.boolean().optional(),
    featuredOrder: z.coerce.number().int().min(0).max(1000).optional(),
  })
  .superRefine(refinePriceByPurpose);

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
