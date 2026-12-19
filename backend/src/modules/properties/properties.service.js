import crypto from "node:crypto";
import { Category } from "../../models/Category.js";
import { City, Locality, State } from "../../models/Location.js";
import { Property } from "../../models/Property.js";
import { Upload } from "../../models/Upload.js";
import { User } from "../../models/User.js";
import { resolveEffectiveFormConfig } from "../property-form-config/property-form-config.routes.js";
import { recordAuditEvent } from "../../utils/audit.js";
import { AppError } from "../../utils/errors.js";
import {
  escapeRegex,
  isValidObjectId,
  parsePagination,
  sanitizeText,
  slugify,
} from "../../utils/validators.js";

function toPublicProperty(doc, { includeGallery = true } = {}) {
  const images = (doc.images || [])
    .slice()
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    .map((img) => ({
      url: img.url,
      alt: img.alt || doc.title,
      sortOrder: img.sortOrder || 0,
    }));

  return {
    id: String(doc._id),
    title: doc.title,
    slug: doc.slug,
    description: doc.description,
    purpose: doc.purpose,
    source: doc.source,
    sourceLabel: doc.source === "kulmitr" ? "KulMitra" : "User Listing",
    categoryId: doc.categoryId ? String(doc.categoryId) : null,
    propertyTypeLabel: doc.propertyTypeLabel,
    salePrice: doc.purpose === "sell" ? doc.salePrice : null,
    monthlyRent: doc.purpose === "rent" ? doc.monthlyRent : null,
    securityDeposit:
      doc.purpose === "rent" && typeof doc.securityDeposit === "number"
        ? doc.securityDeposit
        : null,
    availableFrom: doc.availableFrom || null,
    cityId: doc.cityId ? String(doc.cityId) : null,
    localityId: doc.localityId ? String(doc.localityId) : null,
    stateId: doc.stateId ? String(doc.stateId) : null,
    location: {
      city: doc.locationSnapshot?.city || "",
      locality: doc.locationSnapshot?.locality || "",
      state: doc.locationSnapshot?.state || "",
      addressLine: doc.showAddressPublicly ? doc.addressLine || null : null,
    },
    areaValue: doc.areaValue,
    areaUnit: doc.areaUnit,
    bedrooms: typeof doc.bedrooms === "number" ? doc.bedrooms : null,
    bathrooms: typeof doc.bathrooms === "number" ? doc.bathrooms : null,
    furnishing: doc.furnishing || null,
    amenities: doc.amenities || [],
    primaryImage: images[0] || null,
    images: includeGallery ? images : images.slice(0, 1),
    featured: Boolean(doc.featured),
    publishedAt: doc.publishedAt || doc.createdAt,
    createdAt: doc.createdAt,
  };
}

async function generateUniqueSlug(title) {
  const base = slugify(title) || "property";
  const suffix = crypto.randomBytes(3).toString("hex");
  const candidate = `${base}-${suffix}`;
  const exists = await Property.exists({ slug: candidate });
  if (exists) {
    return `${base}-${crypto.randomBytes(4).toString("hex")}`;
  }
  return candidate;
}

async function resolveCategoryAndLocation({ categoryId, cityId, localityId }) {
  if (!isValidObjectId(categoryId)) {
    throw new AppError(400, "INVALID_CATEGORY", "Invalid categoryId.");
  }
  if (!isValidObjectId(cityId)) {
    throw new AppError(400, "INVALID_CITY", "Invalid cityId.");
  }
  if (!isValidObjectId(localityId)) {
    throw new AppError(400, "INVALID_LOCALITY", "Invalid localityId.");
  }

  const [category, city, locality] = await Promise.all([
    Category.findOne({ _id: categoryId, isActive: true }).lean(),
    City.findOne({ _id: cityId, isActive: true }).lean(),
    Locality.findOne({ _id: localityId, isActive: true }).lean(),
  ]);

  if (!category) {
    throw new AppError(400, "CATEGORY_UNAVAILABLE", "Selected category is not active.");
  }
  if (!city) {
    throw new AppError(400, "CITY_UNAVAILABLE", "Selected city is not active.");
  }
  if (!locality || String(locality.cityId) !== String(city._id)) {
    throw new AppError(
      400,
      "LOCALITY_MISMATCH",
      "Selected locality does not belong to the chosen city."
    );
  }

  const state = await State.findOne({ _id: city.stateId, isActive: true }).lean();
  if (!state) {
    throw new AppError(400, "STATE_UNAVAILABLE", "Parent state is not active.");
  }

  return { category, state, city, locality };
}

async function resolvePropertyUploads({
  imagesInput,
  actorType,
  actorId,
  existingImages = [],
}) {
  if (!imagesInput) return null;
  if (imagesInput.length === 0) return [];

  const normalizedItems = imagesInput.map((item, idx) =>
    typeof item === "string"
      ? { uploadId: item, alt: "", sortOrder: idx }
      : {
          uploadId: item.uploadId,
          alt: sanitizeText(item.alt || ""),
          sortOrder: item.sortOrder ?? idx,
        }
  );

  const existingByUploadId = new Map(
    (existingImages || [])
      .filter((img) => img.uploadId)
      .map((img) => [String(img.uploadId), img])
  );

  const uploadIds = normalizedItems.map((i) => i.uploadId);
  for (const id of uploadIds) {
    if (!isValidObjectId(id)) {
      throw new AppError(400, "INVALID_UPLOAD_ID", "Invalid image upload reference.");
    }
  }

  const uploadDocs = await Upload.find({ _id: { $in: uploadIds } }).lean();
  const uploadMap = new Map(uploadDocs.map((d) => [String(d._id), d]));

  const resolved = [];
  for (const item of normalizedItems) {
    const doc = uploadMap.get(item.uploadId);
    if (!doc) {
      const existing = existingByUploadId.get(item.uploadId);
      if (existing) {
        resolved.push({
          uploadId: existing.uploadId,
          url: existing.url,
          storageKey: existing.storageKey,
          alt: item.alt || existing.alt || "",
          sortOrder: item.sortOrder,
        });
        continue;
      }
      throw new AppError(400, "UPLOAD_NOT_FOUND", "Referenced image upload does not exist.");
    }

    if (actorType === "user") {
      const ownsUpload =
        doc.uploadedByType === "user" && String(doc.uploadedById) === String(actorId);
      if (!ownsUpload) {
        throw new AppError(
          403,
          "UPLOAD_FORBIDDEN",
          "You cannot attach another user's image upload."
        );
      }
    }

    resolved.push({
      uploadId: doc._id,
      url: doc.url,
      storageKey: doc.storageKey,
      alt: item.alt || "",
      sortOrder: item.sortOrder,
    });
  }

  return resolved;
}

export async function listPublicProperties(query) {
  const { page, limit, skip } = parsePagination(query, 20, 100);

  const filter = {
    status: "published",
    deletedAt: null,
  };

  if (query.purpose) filter.purpose = query.purpose;
  if (query.source) filter.source = query.source;

  if (query.categoryId) {
    if (!isValidObjectId(query.categoryId)) {
      throw new AppError(400, "INVALID_ID", "Invalid categoryId.");
    }
    filter.categoryId = query.categoryId;
  }
  if (query.cityId) {
    if (!isValidObjectId(query.cityId)) {
      throw new AppError(400, "INVALID_ID", "Invalid cityId.");
    }
    filter.cityId = query.cityId;
  }
  if (query.localityId) {
    if (!isValidObjectId(query.localityId)) {
      throw new AppError(400, "INVALID_ID", "Invalid localityId.");
    }
    filter.localityId = query.localityId;
  }

  const priceField = query.purpose === "rent" ? "monthlyRent" : "salePrice";
  if (typeof query.minPrice === "number" || typeof query.maxPrice === "number") {
    const priceRange = {};
    if (typeof query.minPrice === "number") priceRange.$gte = query.minPrice;
    if (typeof query.maxPrice === "number") priceRange.$lte = query.maxPrice;
    filter[priceField] = priceRange;
  }

  if (typeof query.minArea === "number" || typeof query.maxArea === "number") {
    const areaRange = {};
    if (typeof query.minArea === "number") areaRange.$gte = query.minArea;
    if (typeof query.maxArea === "number") areaRange.$lte = query.maxArea;
    filter.areaValue = areaRange;
  }

  if (typeof query.bedrooms === "number") {
    filter.bedrooms = query.bedrooms >= 4 ? { $gte: 4 } : query.bedrooms;
  }

  if (query.q && query.q.trim()) {
    const regex = new RegExp(escapeRegex(query.q.trim()), "i");
    filter.$or = [
      { title: regex },
      { description: regex },
      { propertyTypeLabel: regex },
      { "locationSnapshot.city": regex },
      { "locationSnapshot.locality": regex },
    ];
  }

  let sortSpec = { publishedAt: -1, createdAt: -1, _id: -1 };
  if (query.sort === "price_asc") {
    sortSpec = { [priceField]: 1, _id: -1 };
  } else if (query.sort === "price_desc") {
    sortSpec = { [priceField]: -1, _id: -1 };
  }

  const [items, total] = await Promise.all([
    Property.find(filter).sort(sortSpec).skip(skip).limit(limit).lean(),
    Property.countDocuments(filter),
  ]);

  return {
    items: items.map((doc) => toPublicProperty(doc, { includeGallery: false })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function listFeaturedPublicProperties(limit = 6) {
  const safeLimit = Math.min(Math.max(1, Number(limit) || 6), 24);
  const items = await Property.find({
    status: "published",
    deletedAt: null,
    featured: true,
  })
    .sort({ featuredOrder: 1, publishedAt: -1, _id: -1 })
    .limit(safeLimit)
    .lean();

  return items.map((doc) => toPublicProperty(doc, { includeGallery: false }));
}

export async function getPublicPropertyByIdOrSlug({ id, slug }) {
  const query = {
    status: "published",
    deletedAt: null,
  };
  if (id) {
    if (!isValidObjectId(id)) {
      throw new AppError(400, "INVALID_ID", "Invalid property ID.");
    }
    query._id = id;
  } else if (slug) {
    query.slug = slug.trim().toLowerCase();
  }

  const doc = await Property.findOne(query).lean();
  if (!doc) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property not found.");
  }

  const similarDocs = await Property.find({
    _id: { $ne: doc._id },
    status: "published",
    deletedAt: null,
    purpose: doc.purpose,
    $or: [{ cityId: doc.cityId }, { categoryId: doc.categoryId }],
  })
    .sort({ publishedAt: -1, _id: -1 })
    .limit(3)
    .lean();

  return {
    property: toPublicProperty(doc, { includeGallery: true }),
    similar: similarDocs.map((s) => toPublicProperty(s, { includeGallery: false })),
  };
}

export async function getUserPropertyDashboard(userId) {
  const rows = await Property.aggregate([
    { $match: { ownerUserId: userId, deletedAt: null } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const counts = {
    total: 0,
    pending: 0,
    published: 0,
    rejected: 0,
    inactive: 0,
    sold: 0,
    rented: 0,
  };

  for (const row of rows) {
    if (row._id in counts) {
      counts[row._id] = row.count;
    }
    counts.total += row.count;
  }
  return counts;
}

export async function listUserProperties(userId, query) {
  const { page, limit, skip } = parsePagination(query, 20, 100);
  const filter = { ownerUserId: userId, deletedAt: null };
  if (query.status && ["pending", "published", "rejected", "inactive", "sold", "rented"].includes(query.status)) {
    filter.status = query.status;
  }

  const [items, total] = await Promise.all([
    Property.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
    Property.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getUserPropertyById(userId, propertyId) {
  if (!isValidObjectId(propertyId)) {
    throw new AppError(400, "INVALID_ID", "Invalid property ID.");
  }
  const prop = await Property.findOne({
    _id: propertyId,
    ownerUserId: userId,
    deletedAt: null,
  }).lean();
  if (!prop) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property not found.");
  }
  return prop;
}

async function enforcePropertyFormConfig({
  purpose,
  categoryId,
  data,
  imageCount,
}) {
  const config = await resolveEffectiveFormConfig(purpose, categoryId);
  if (!config) return;

  const fieldMap = new Map((config.fields || []).map((f) => [f.key, f]));

  const checkRule = (key, value) => {
    const rule = fieldMap.get(key);
    if (!rule) return;
    if (!rule.enabled) return;

    const isMissing =
      value === undefined ||
      value === null ||
      (typeof value === "string" && value.trim() === "") ||
      (Array.isArray(value) && value.length === 0);

    if (rule.required && isMissing) {
      throw new AppError(
        400,
        "FORM_CONFIG_VALIDATION",
        `${rule.label} is required.`
      );
    }

    if (!isMissing && typeof value === "number") {
      if (typeof rule.minValue === "number" && value < rule.minValue) {
        throw new AppError(
          400,
          "FORM_CONFIG_VALIDATION",
          `${rule.label} must be at least ${rule.minValue}.`
        );
      }
      if (typeof rule.maxValue === "number" && value > rule.maxValue) {
        throw new AppError(
          400,
          "FORM_CONFIG_VALIDATION",
          `${rule.label} must not exceed ${rule.maxValue}.`
        );
      }
    }

    if (!isMissing && typeof value === "string") {
      if (
        (key === "title" || key === "description") &&
        typeof rule.minValue === "number" &&
        value.trim().length < rule.minValue
      ) {
        throw new AppError(
          400,
          "FORM_CONFIG_VALIDATION",
          `${rule.label} must be at least ${rule.minValue} characters.`
        );
      }
      if (
        (key === "title" || key === "description") &&
        typeof rule.maxValue === "number" &&
        value.trim().length > rule.maxValue
      ) {
        throw new AppError(
          400,
          "FORM_CONFIG_VALIDATION",
          `${rule.label} must not exceed ${rule.maxValue} characters.`
        );
      }
    }
  };

  checkRule("title", data.title);
  checkRule("description", data.description);
  checkRule("salePrice", purpose === "sell" ? data.salePrice : undefined);
  checkRule("monthlyRent", purpose === "rent" ? data.monthlyRent : undefined);
  checkRule(
    "securityDeposit",
    purpose === "rent" ? data.securityDeposit : undefined
  );
  checkRule("availableFrom", data.availableFrom);
  checkRule("areaValue", data.areaValue);
  checkRule("areaUnit", data.areaUnit);
  checkRule("bedrooms", data.bedrooms);
  checkRule("bathrooms", data.bathrooms);
  checkRule("furnishing", data.furnishing);
  checkRule("amenities", data.amenities);
  checkRule("addressLine", data.addressLine);

  const imgRules = config.imageRules;
  if (imgRules && typeof imageCount === "number") {
    if (imageCount < (imgRules.minImages || 0)) {
      throw new AppError(
        400,
        "MIN_IMAGES_REQUIRED",
        `At least ${imgRules.minImages} property image(s) are required.`
      );
    }
    if (imageCount > (imgRules.maxImages || 10)) {
      throw new AppError(
        400,
        "MAX_IMAGES_EXCEEDED",
        `No more than ${imgRules.maxImages} property image(s) are allowed.`
      );
    }
  }
}

export async function createUserProperty(userId, payload, requestId) {
  const { category, state, city, locality } = await resolveCategoryAndLocation({
    categoryId: payload.categoryId,
    cityId: payload.cityId,
    localityId: payload.localityId,
  });

  const resolvedImages =
    (await resolvePropertyUploads({
      imagesInput: payload.images || [],
      actorType: "user",
      actorId: userId,
    })) || [];

  await enforcePropertyFormConfig({
    purpose: payload.purpose,
    categoryId: category._id,
    data: payload,
    imageCount: resolvedImages.length,
  });

  const title = sanitizeText(payload.title);
  const slug = await generateUniqueSlug(title);

  const created = await Property.create({
    title,
    slug,
    description: sanitizeText(payload.description),
    purpose: payload.purpose,
    source: "user",
    ownerUserId: userId,
    categoryId: category._id,
    propertyTypeLabel: category.name,
    salePrice: payload.purpose === "sell" ? payload.salePrice : undefined,
    monthlyRent: payload.purpose === "rent" ? payload.monthlyRent : undefined,
    securityDeposit: payload.purpose === "rent" ? payload.securityDeposit : undefined,
    availableFrom: payload.availableFrom ? sanitizeText(payload.availableFrom) : undefined,
    country: state.country || "India",
    stateId: state._id,
    cityId: city._id,
    localityId: locality._id,
    addressLine: payload.addressLine ? sanitizeText(payload.addressLine) : "",
    showAddressPublicly: Boolean(payload.showAddressPublicly),
    locationSnapshot: {
      city: city.name,
      locality: locality.name,
      state: state.name,
    },
    areaValue: payload.areaValue,
    areaUnit: payload.areaUnit,
    bedrooms: category.supportsBedrooms ? payload.bedrooms : undefined,
    bathrooms: category.supportsBathrooms ? payload.bathrooms : undefined,
    furnishing: category.supportsFurnishing ? payload.furnishing : undefined,
    amenities: (payload.amenities || []).map(sanitizeText).filter(Boolean),
    images: resolvedImages,
    status: "pending",
    featured: false,
  });

  if (resolvedImages.length > 0) {
    const uploadIds = resolvedImages.map((i) => i.uploadId).filter(Boolean);
    await Upload.updateMany(
      { _id: { $in: uploadIds } },
      { $set: { attachedToPropertyId: created._id } }
    );
  }

  await recordAuditEvent({
    actorType: "user",
    actorId: userId,
    action: "PROPERTY_SUBMITTED",
    entityType: "property",
    entityId: created._id,
    requestId,
    afterSummary: {
      title: created.title,
      purpose: created.purpose,
      source: "user",
      status: created.status,
    },
  });

  return created.toObject();
}

const MATERIAL_FIELDS = [
  "title",
  "description",
  "purpose",
  "categoryId",
  "salePrice",
  "monthlyRent",
  "cityId",
  "localityId",
  "areaValue",
  "areaUnit",
  "images",
];

export async function updateUserProperty(userId, propertyId, payload, requestId) {
  if (!isValidObjectId(propertyId)) {
    throw new AppError(400, "INVALID_ID", "Invalid property ID.");
  }

  const existing = await Property.findOne({
    _id: propertyId,
    ownerUserId: userId,
    deletedAt: null,
  });

  if (!existing) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property not found.");
  }

  if (existing.status === "sold" || existing.status === "rented") {
    throw new AppError(
      400,
      "IMMUTABLE_FINAL_STATUS",
      `Properties marked as ${existing.status} cannot be edited.`
    );
  }

  const beforeSummary = {
    title: existing.title,
    status: existing.status,
    purpose: existing.purpose,
  };

  let materialChanged = false;
  for (const field of MATERIAL_FIELDS) {
    if (payload[field] !== undefined) {
      materialChanged = true;
      break;
    }
  }

  const nextCategoryId = payload.categoryId || String(existing.categoryId);
  const nextCityId = payload.cityId || String(existing.cityId);
  const nextLocalityId = payload.localityId || String(existing.localityId);

  if (payload.categoryId || payload.cityId || payload.localityId) {
    const { category, state, city, locality } = await resolveCategoryAndLocation({
      categoryId: nextCategoryId,
      cityId: nextCityId,
      localityId: nextLocalityId,
    });
    existing.categoryId = category._id;
    existing.propertyTypeLabel = category.name;
    existing.stateId = state._id;
    existing.cityId = city._id;
    existing.localityId = locality._id;
    existing.locationSnapshot = {
      city: city.name,
      locality: locality.name,
      state: state.name,
    };
  }

  if (payload.purpose !== undefined) existing.purpose = payload.purpose;
  if (payload.title !== undefined) existing.title = sanitizeText(payload.title);
  if (payload.description !== undefined) existing.description = sanitizeText(payload.description);

  if (existing.purpose === "sell") {
    if (payload.salePrice !== undefined) existing.salePrice = payload.salePrice;
    existing.monthlyRent = undefined;
    existing.securityDeposit = undefined;
    if (!existing.salePrice) {
      throw new AppError(400, "VALIDATION_ERROR", "salePrice is required for sell listings.");
    }
  } else {
    if (payload.monthlyRent !== undefined) existing.monthlyRent = payload.monthlyRent;
    if (payload.securityDeposit !== undefined) existing.securityDeposit = payload.securityDeposit;
    existing.salePrice = undefined;
    if (!existing.monthlyRent) {
      throw new AppError(400, "VALIDATION_ERROR", "monthlyRent is required for rent listings.");
    }
  }

  if (payload.availableFrom !== undefined) {
    existing.availableFrom = sanitizeText(payload.availableFrom);
  }
  if (payload.addressLine !== undefined) {
    existing.addressLine = sanitizeText(payload.addressLine);
  }
  if (payload.showAddressPublicly !== undefined) {
    existing.showAddressPublicly = payload.showAddressPublicly;
  }
  if (payload.areaValue !== undefined) existing.areaValue = payload.areaValue;
  if (payload.areaUnit !== undefined) existing.areaUnit = payload.areaUnit;
  if (payload.bedrooms !== undefined) existing.bedrooms = payload.bedrooms;
  if (payload.bathrooms !== undefined) existing.bathrooms = payload.bathrooms;
  if (payload.furnishing !== undefined) existing.furnishing = payload.furnishing;
  if (payload.amenities !== undefined) {
    existing.amenities = payload.amenities.map(sanitizeText).filter(Boolean);
  }

  if (payload.images !== undefined) {
    const resolvedImages = await resolvePropertyUploads({
      imagesInput: payload.images,
      actorType: "user",
      actorId: userId,
      existingImages: existing.images,
    });
    existing.images = resolvedImages;
    const uploadIds = resolvedImages.map((i) => i.uploadId).filter(Boolean);
    if (uploadIds.length > 0) {
      await Upload.updateMany(
        { _id: { $in: uploadIds } },
        { $set: { attachedToPropertyId: existing._id } }
      );
    }
  }

  await enforcePropertyFormConfig({
    purpose: existing.purpose,
    categoryId: existing.categoryId,
    data: {
      title: existing.title,
      description: existing.description,
      salePrice: existing.salePrice,
      monthlyRent: existing.monthlyRent,
      securityDeposit: existing.securityDeposit,
      availableFrom: existing.availableFrom,
      areaValue: existing.areaValue,
      areaUnit: existing.areaUnit,
      bedrooms: existing.bedrooms,
      bathrooms: existing.bathrooms,
      furnishing: existing.furnishing,
      amenities: existing.amenities,
      addressLine: existing.addressLine,
    },
    imageCount: existing.images?.length ?? 0,
  });

  // Configurable moderation rule: material edits to a published or rejected user listing send it back to pending review.
  if (
    (existing.status === "published" && materialChanged) ||
    existing.status === "rejected"
  ) {
    existing.status = "pending";
    existing.publishedAt = null;
    existing.featured = false;
    existing.rejectionReason = undefined;
  }

  await existing.save();

  await recordAuditEvent({
    actorType: "user",
    actorId: userId,
    action: "PROPERTY_UPDATED_BY_USER",
    entityType: "property",
    entityId: existing._id,
    requestId,
    beforeSummary,
    afterSummary: { title: existing.title, status: existing.status },
  });

  return existing.toObject();
}

export async function softDeleteUserProperty(userId, propertyId, requestId) {
  if (!isValidObjectId(propertyId)) {
    throw new AppError(400, "INVALID_ID", "Invalid property ID.");
  }

  const deleted = await Property.findOneAndUpdate(
    { _id: propertyId, ownerUserId: userId, deletedAt: null },
    { $set: { deletedAt: new Date(), featured: false } },
    { new: true }
  ).lean();

  if (!deleted) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property not found.");
  }

  await recordAuditEvent({
    actorType: "user",
    actorId: userId,
    action: "PROPERTY_DELETED_BY_USER",
    entityType: "property",
    entityId: deleted._id,
    requestId,
    beforeSummary: { title: deleted.title, status: deleted.status },
  });

  return { deleted: true };
}

// ==================== SUPER ADMIN PROPERTY OPERATIONS ====================

export async function listAdminProperties(query) {
  const { page, limit, skip } = parsePagination(query, 20, 100);
  const filter = {};
  if (query.includeDeleted !== "true") {
    filter.deletedAt = null;
  }
  if (query.source && ["kulmitr", "user"].includes(query.source)) {
    filter.source = query.source;
  }
  if (query.purpose && ["sell", "rent"].includes(query.purpose)) {
    filter.purpose = query.purpose;
  }
  if (
    query.status &&
    ["pending", "published", "rejected", "inactive", "sold", "rented"].includes(
      query.status
    )
  ) {
    filter.status = query.status;
  }
  if (query.categoryId && isValidObjectId(query.categoryId)) {
    filter.categoryId = query.categoryId;
  }
  if (query.cityId && isValidObjectId(query.cityId)) {
    filter.cityId = query.cityId;
  }
  if (query.localityId && isValidObjectId(query.localityId)) {
    filter.localityId = query.localityId;
  }
  if (query.ownerUserId && isValidObjectId(query.ownerUserId)) {
    filter.ownerUserId = query.ownerUserId;
  }
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(String(query.from));
    if (query.to) filter.createdAt.$lte = new Date(String(query.to));
  }
  if (query.q && String(query.q).trim()) {
    const regex = new RegExp(escapeRegex(String(query.q).trim()), "i");
    filter.$or = [
      { title: regex },
      { "locationSnapshot.city": regex },
      { "locationSnapshot.locality": regex },
      { propertyTypeLabel: regex },
    ];
  }

  const [items, total] = await Promise.all([
    Property.find(filter)
      .populate("ownerUserId", "name mobile email accountStatus")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Property.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getAdminPropertyById(propertyId) {
  if (!isValidObjectId(propertyId)) {
    throw new AppError(400, "INVALID_ID", "Invalid property ID.");
  }
  const prop = await Property.findById(propertyId)
    .populate("ownerUserId", "name mobile email accountStatus")
    .lean();
  if (!prop) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property not found.");
  }
  return prop;
}

export async function createAdminKulmitrProperty(adminId, payload, requestId) {
  const { category, state, city, locality } = await resolveCategoryAndLocation({
    categoryId: payload.categoryId,
    cityId: payload.cityId,
    localityId: payload.localityId,
  });

  const resolvedImages =
    (await resolvePropertyUploads({
      imagesInput: payload.images || [],
      actorType: "admin",
      actorId: adminId,
    })) || [];

  await enforcePropertyFormConfig({
    purpose: payload.purpose,
    categoryId: category._id,
    data: payload,
    imageCount: resolvedImages.length,
  });

  const title = sanitizeText(payload.title);
  const slug = await generateUniqueSlug(title);
  const initialStatus = payload.status || "published";

  const created = await Property.create({
    title,
    slug,
    description: sanitizeText(payload.description),
    purpose: payload.purpose,
    source: "kulmitr",
    categoryId: category._id,
    propertyTypeLabel: category.name,
    salePrice: payload.purpose === "sell" ? payload.salePrice : undefined,
    monthlyRent: payload.purpose === "rent" ? payload.monthlyRent : undefined,
    securityDeposit: payload.purpose === "rent" ? payload.securityDeposit : undefined,
    availableFrom: payload.availableFrom ? sanitizeText(payload.availableFrom) : undefined,
    country: state.country || "India",
    stateId: state._id,
    cityId: city._id,
    localityId: locality._id,
    addressLine: payload.addressLine ? sanitizeText(payload.addressLine) : "",
    showAddressPublicly: Boolean(payload.showAddressPublicly),
    locationSnapshot: {
      city: city.name,
      locality: locality.name,
      state: state.name,
    },
    areaValue: payload.areaValue,
    areaUnit: payload.areaUnit,
    bedrooms: category.supportsBedrooms ? payload.bedrooms : undefined,
    bathrooms: category.supportsBathrooms ? payload.bathrooms : undefined,
    furnishing: category.supportsFurnishing ? payload.furnishing : undefined,
    amenities: (payload.amenities || []).map(sanitizeText).filter(Boolean),
    images: resolvedImages,
    status: initialStatus,
    publishedAt: initialStatus === "published" ? new Date() : null,
    featured: initialStatus === "published" ? Boolean(payload.featured) : false,
    featuredOrder: payload.featuredOrder ?? 0,
  });

  if (resolvedImages.length > 0) {
    const uploadIds = resolvedImages.map((i) => i.uploadId).filter(Boolean);
    await Upload.updateMany(
      { _id: { $in: uploadIds } },
      { $set: { attachedToPropertyId: created._id } }
    );
  }

  await recordAuditEvent({
    actorType: "admin",
    actorId: adminId,
    action: "KULMITR_PROPERTY_CREATED",
    entityType: "property",
    entityId: created._id,
    requestId,
    afterSummary: {
      title: created.title,
      purpose: created.purpose,
      source: "kulmitr",
      status: created.status,
    },
  });

  return created.toObject();
}

export async function updateAdminProperty(adminId, propertyId, payload, requestId) {
  if (!isValidObjectId(propertyId)) {
    throw new AppError(400, "INVALID_ID", "Invalid property ID.");
  }

  const existing = await Property.findOne({ _id: propertyId, deletedAt: null });
  if (!existing) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property not found.");
  }

  const beforeSummary = {
    title: existing.title,
    purpose: existing.purpose,
    status: existing.status,
    featured: existing.featured,
  };

  if (payload.categoryId || payload.cityId || payload.localityId) {
    const { category, state, city, locality } = await resolveCategoryAndLocation({
      categoryId: payload.categoryId || String(existing.categoryId),
      cityId: payload.cityId || String(existing.cityId),
      localityId: payload.localityId || String(existing.localityId),
    });
    existing.categoryId = category._id;
    existing.propertyTypeLabel = category.name;
    existing.stateId = state._id;
    existing.cityId = city._id;
    existing.localityId = locality._id;
    existing.locationSnapshot = {
      city: city.name,
      locality: locality.name,
      state: state.name,
    };
  }

  if (payload.purpose !== undefined) existing.purpose = payload.purpose;
  if (payload.title !== undefined) existing.title = sanitizeText(payload.title);
  if (payload.description !== undefined) existing.description = sanitizeText(payload.description);

  if (existing.purpose === "sell") {
    if (payload.salePrice !== undefined) existing.salePrice = payload.salePrice;
    existing.monthlyRent = undefined;
  } else {
    if (payload.monthlyRent !== undefined) existing.monthlyRent = payload.monthlyRent;
    if (payload.securityDeposit !== undefined) existing.securityDeposit = payload.securityDeposit;
    existing.salePrice = undefined;
  }

  if (payload.availableFrom !== undefined) existing.availableFrom = sanitizeText(payload.availableFrom);
  if (payload.addressLine !== undefined) existing.addressLine = sanitizeText(payload.addressLine);
  if (payload.showAddressPublicly !== undefined) existing.showAddressPublicly = payload.showAddressPublicly;
  if (payload.areaValue !== undefined) existing.areaValue = payload.areaValue;
  if (payload.areaUnit !== undefined) existing.areaUnit = payload.areaUnit;
  if (payload.bedrooms !== undefined) existing.bedrooms = payload.bedrooms;
  if (payload.bathrooms !== undefined) existing.bathrooms = payload.bathrooms;
  if (payload.furnishing !== undefined) existing.furnishing = payload.furnishing;
  if (payload.amenities !== undefined) {
    existing.amenities = payload.amenities.map(sanitizeText).filter(Boolean);
  }
  if (payload.featured !== undefined) {
    existing.featured = existing.status === "published" ? payload.featured : false;
  }
  if (payload.featuredOrder !== undefined) existing.featuredOrder = payload.featuredOrder;

  if (payload.images !== undefined) {
    const resolvedImages = await resolvePropertyUploads({
      imagesInput: payload.images,
      actorType: "admin",
      actorId: adminId,
      existingImages: existing.images,
    });
    existing.images = resolvedImages;
  }

  await existing.save();

  await recordAuditEvent({
    actorType: "admin",
    actorId: adminId,
    action: "ADMIN_PROPERTY_UPDATED",
    entityType: "property",
    entityId: existing._id,
    requestId,
    beforeSummary,
    afterSummary: {
      title: existing.title,
      purpose: existing.purpose,
      status: existing.status,
      featured: existing.featured,
    },
  });

  return existing.toObject();
}

export async function transitionAdminPropertyStatus({
  adminId,
  propertyId,
  action,
  reason = "",
  requestId,
}) {
  if (!isValidObjectId(propertyId)) {
    throw new AppError(400, "INVALID_ID", "Invalid property ID.");
  }

  const prop = await Property.findById(propertyId);
  if (!prop) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property not found.");
  }

  if (prop.deletedAt && action !== "restore") {
    throw new AppError(400, "PROPERTY_DELETED", "Deleted property must be restored first.");
  }

  const beforeStatus = prop.status;

  switch (action) {
    case "approve":
    case "publish": {
      if (prop.source === "user" && prop.ownerUserId) {
        const owner = await User.findById(prop.ownerUserId).lean();
        if (owner && owner.accountStatus === "suspended") {
          throw new AppError(
            400,
            "OWNER_SUSPENDED",
            "Cannot publish a listing belonging to a suspended user."
          );
        }
      }
      prop.status = "published";
      prop.publishedAt = prop.publishedAt || new Date();
      prop.rejectionReason = undefined;
      break;
    }
    case "reject": {
      prop.status = "rejected";
      prop.rejectionReason = sanitizeText(reason);
      prop.featured = false;
      prop.publishedAt = null;
      break;
    }
    case "unpublish": {
      prop.status = "inactive";
      prop.featured = false;
      break;
    }
    case "mark-sold": {
      if (prop.purpose !== "sell") {
        throw new AppError(
          400,
          "INVALID_TRANSITION",
          "Only properties listed for sale can be marked as sold."
        );
      }
      prop.status = "sold";
      prop.featured = false;
      break;
    }
    case "mark-rented": {
      if (prop.purpose !== "rent") {
        throw new AppError(
          400,
          "INVALID_TRANSITION",
          "Only properties listed for rent can be marked as rented."
        );
      }
      prop.status = "rented";
      prop.featured = false;
      break;
    }
    case "delete": {
      prop.deletedAt = new Date();
      prop.featured = false;
      break;
    }
    case "restore": {
      if (!prop.deletedAt) {
        throw new AppError(400, "NOT_DELETED", "Property is not deleted.");
      }
      prop.deletedAt = null;
      prop.status = "inactive";
      break;
    }
    default:
      throw new AppError(400, "UNKNOWN_ACTION", "Unsupported property action.");
  }

  await prop.save();

  await recordAuditEvent({
    actorType: "admin",
    actorId: adminId,
    action: `PROPERTY_${action.toUpperCase().replace("-", "_")}`,
    entityType: "property",
    entityId: prop._id,
    requestId,
    beforeSummary: { status: beforeStatus },
    afterSummary: { status: prop.status, deletedAt: prop.deletedAt },
    reason,
  });

  return prop.toObject();
}

export async function featureAdminProperty({
  adminId,
  propertyId,
  featured,
  featuredOrder,
  requestId,
}) {
  if (!isValidObjectId(propertyId)) {
    throw new AppError(400, "INVALID_ID", "Invalid property ID.");
  }
  const prop = await Property.findOne({ _id: propertyId, deletedAt: null });
  if (!prop) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property not found.");
  }
  if (featured && prop.status !== "published") {
    throw new AppError(
      400,
      "MUST_BE_PUBLISHED",
      "Only published properties can be marked as featured."
    );
  }
  const before = { featured: prop.featured, featuredOrder: prop.featuredOrder };
  prop.featured = featured;
  if (typeof featuredOrder === "number") {
    prop.featuredOrder = featuredOrder;
  }
  await prop.save();

  await recordAuditEvent({
    actorType: "admin",
    actorId: adminId,
    action: featured ? "PROPERTY_FEATURED" : "PROPERTY_UNFEATURED",
    entityType: "property",
    entityId: prop._id,
    requestId,
    beforeSummary: before,
    afterSummary: { featured: prop.featured, featuredOrder: prop.featuredOrder },
  });

  return prop.toObject();
}
