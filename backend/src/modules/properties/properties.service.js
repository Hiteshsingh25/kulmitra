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

  const videos = (doc.videos || [])
    .slice()
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    .map((vid) => ({
      kind: vid.kind,
      url: vid.url,
      title: vid.title || "",
      sortOrder: vid.sortOrder || 0,
    }));

  return {
    id: String(doc._id),
    title: doc.title,
    slug: doc.slug,
    description: doc.description,
    purpose: doc.purpose,
    source: doc.source,
    sourceLabel: doc.source === "kulmitr" ? "KulMitra" : "User Listing",
    listerRole: doc.listerRole || "owner",
    categoryId: doc.categoryId ? String(doc.categoryId) : null,
    propertyTypeLabel: doc.propertyTypeLabel,
    priceMode: doc.priceMode || "fixed",
    salePrice: doc.purpose === "sell" ? doc.salePrice : null,
    salePriceMin:
      doc.purpose === "sell" && doc.priceMode === "range"
        ? doc.salePriceMin ?? doc.salePrice
        : null,
    salePriceMax:
      doc.purpose === "sell" && doc.priceMode === "range"
        ? doc.salePriceMax ?? doc.salePrice
        : null,
    monthlyRent: doc.purpose === "rent" ? doc.monthlyRent : null,
    monthlyRentMin:
      doc.purpose === "rent" && doc.priceMode === "range"
        ? doc.monthlyRentMin ?? doc.monthlyRent
        : null,
    monthlyRentMax:
      doc.purpose === "rent" && doc.priceMode === "range"
        ? doc.monthlyRentMax ?? doc.monthlyRent
        : null,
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
    areaMode: doc.areaMode || "fixed",
    areaValue: doc.areaValue,
    areaValueMin:
      doc.areaMode === "range" ? doc.areaValueMin ?? doc.areaValue : null,
    areaValueMax:
      doc.areaMode === "range" ? doc.areaValueMax ?? doc.areaValue : null,
    areaUnit: doc.areaUnit,
    bedrooms: typeof doc.bedrooms === "number" ? doc.bedrooms : null,
    bathrooms: typeof doc.bathrooms === "number" ? doc.bathrooms : null,
    furnishing: doc.furnishing || null,
    projectName: doc.projectName || null,
    configuration: doc.configuration || null,
    facing: doc.facing || null,
    floorNumber: doc.floorNumber || null,
    totalFloors: typeof doc.totalFloors === "number" ? doc.totalFloors : null,
    parkingSpaces: doc.parkingSpaces || null,
    possessionStatus: doc.possessionStatus || null,
    propertyAge: doc.propertyAge || null,
    reraId: doc.reraId || null,
    brochureUrl: doc.brochureUrl || null,
    highlights: doc.highlights || [],
    amenities: doc.amenities || [],
    primaryImage: images[0] || null,
    images: includeGallery ? images : images.slice(0, 1),
    videos: includeGallery ? videos : [],
    featured: Boolean(doc.featured),
    publishedAt: doc.publishedAt || doc.createdAt,
    createdAt: doc.createdAt,
  };
}

function generateShareToken() {
  return `km-${crypto.randomBytes(6).toString("hex")}`;
}

function normalizePriceAndArea(purpose, payload, existing = null) {
  const priceMode = payload.priceMode || existing?.priceMode || "fixed";
  const areaMode = payload.areaMode || existing?.areaMode || "fixed";

  let salePrice;
  let salePriceMin;
  let salePriceMax;
  let monthlyRent;
  let monthlyRentMin;
  let monthlyRentMax;

  if (purpose === "sell") {
    if (priceMode === "range") {
      salePriceMin = payload.salePriceMin ?? existing?.salePriceMin ?? existing?.salePrice;
      salePriceMax = payload.salePriceMax ?? existing?.salePriceMax ?? salePriceMin;
      salePrice = salePriceMin;
    } else {
      salePrice = payload.salePrice ?? existing?.salePrice ?? existing?.salePriceMin;
      salePriceMin = undefined;
      salePriceMax = undefined;
    }
  } else {
    if (priceMode === "range") {
      monthlyRentMin =
        payload.monthlyRentMin ?? existing?.monthlyRentMin ?? existing?.monthlyRent;
      monthlyRentMax =
        payload.monthlyRentMax ?? existing?.monthlyRentMax ?? monthlyRentMin;
      monthlyRent = monthlyRentMin;
    } else {
      monthlyRent =
        payload.monthlyRent ?? existing?.monthlyRent ?? existing?.monthlyRentMin;
      monthlyRentMin = undefined;
      monthlyRentMax = undefined;
    }
  }

  let areaValue;
  let areaValueMin;
  let areaValueMax;
  if (areaMode === "range") {
    areaValueMin = payload.areaValueMin ?? existing?.areaValueMin ?? existing?.areaValue;
    areaValueMax = payload.areaValueMax ?? existing?.areaValueMax ?? areaValueMin;
    areaValue = areaValueMin;
  } else {
    areaValue = payload.areaValue ?? existing?.areaValue ?? existing?.areaValueMin;
    areaValueMin = undefined;
    areaValueMax = undefined;
  }

  return {
    priceMode,
    salePrice,
    salePriceMin,
    salePriceMax,
    monthlyRent,
    monthlyRentMin,
    monthlyRentMax,
    areaMode,
    areaValue,
    areaValueMin,
    areaValueMax,
  };
}

const EXTENDED_STRING_FIELDS = [
  "projectName",
  "configuration",
  "facing",
  "floorNumber",
  "parkingSpaces",
  "possessionStatus",
  "propertyAge",
  "reraId",
];

function applyExtendedSpecs(target, payload) {
  for (const key of EXTENDED_STRING_FIELDS) {
    if (payload[key] !== undefined) {
      target[key] = payload[key] ? sanitizeText(payload[key]) : undefined;
    }
  }
  if (payload.totalFloors !== undefined) {
    target.totalFloors = payload.totalFloors;
  }
  if (payload.brochureUrl !== undefined) {
    target.brochureUrl = payload.brochureUrl ? payload.brochureUrl.trim() : undefined;
  }
  if (payload.highlights !== undefined) {
    target.highlights = (payload.highlights || []).map(sanitizeText).filter(Boolean);
  }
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

async function resolvePropertyVideos({
  videosInput,
  actorType,
  actorId,
  existingVideos = [],
}) {
  if (!videosInput) return null;
  if (videosInput.length === 0) return [];

  const existingByUploadId = new Map(
    (existingVideos || [])
      .filter((v) => v.uploadId)
      .map((v) => [String(v.uploadId), v])
  );

  const uploadIds = videosInput
    .filter((v) => v.kind === "upload" && v.uploadId)
    .map((v) => v.uploadId);

  for (const id of uploadIds) {
    if (!isValidObjectId(id)) {
      throw new AppError(400, "INVALID_UPLOAD_ID", "Invalid video upload reference.");
    }
  }

  const uploadDocs = uploadIds.length
    ? await Upload.find({ _id: { $in: uploadIds } }).lean()
    : [];
  const uploadMap = new Map(uploadDocs.map((d) => [String(d._id), d]));

  const resolved = [];
  for (let idx = 0; idx < videosInput.length; idx += 1) {
    const item = videosInput[idx];
    const title = sanitizeText(item.title || "");
    const sortOrder = item.sortOrder ?? idx;

    if (item.kind === "link") {
      resolved.push({
        kind: "link",
        url: item.url.trim(),
        title,
        sortOrder,
      });
      continue;
    }

    const doc = uploadMap.get(item.uploadId);
    if (!doc) {
      const existing = existingByUploadId.get(item.uploadId);
      if (existing) {
        resolved.push({
          kind: "upload",
          uploadId: existing.uploadId,
          url: existing.url,
          storageKey: existing.storageKey,
          title: title || existing.title || "",
          sortOrder,
        });
        continue;
      }
      throw new AppError(400, "UPLOAD_NOT_FOUND", "Referenced video upload does not exist.");
    }

    if (actorType === "user") {
      const ownsUpload =
        doc.uploadedByType === "user" && String(doc.uploadedById) === String(actorId);
      if (!ownsUpload) {
        throw new AppError(
          403,
          "UPLOAD_FORBIDDEN",
          "You cannot attach another user's video upload."
        );
      }
    }

    resolved.push({
      kind: "upload",
      uploadId: doc._id,
      url: doc.url,
      storageKey: doc.storageKey,
      title,
      sortOrder,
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

export async function getSharedPropertyByToken(token) {
  if (typeof token !== "string" || !token.trim()) {
    throw new AppError(400, "INVALID_SHARE_TOKEN", "Invalid share link.");
  }

  const doc = await Property.findOne({
    shareToken: token.trim(),
    shareEnabled: true,
    deletedAt: null,
    status: { $nin: ["rejected", "inactive"] },
  }).lean();

  if (!doc) {
    throw new AppError(
      404,
      "SHARED_PROPERTY_NOT_FOUND",
      "This shared property link is inactive or unavailable."
    );
  }

  let owner = null;
  if (doc.source === "user" && doc.ownerUserId) {
    owner = await User.findById(doc.ownerUserId)
      .select("name mobile accountStatus")
      .lean();
    if (owner && owner.accountStatus === "suspended") {
      throw new AppError(
        404,
        "SHARED_PROPERTY_NOT_FOUND",
        "This shared property link is currently unavailable."
      );
    }
  }

  const base = toPublicProperty(doc, { includeGallery: true });
  let listerContact = null;
  if (doc.showListerContactOnShare) {
    listerContact = {
      displayName:
        doc.listerContact?.displayName ||
        owner?.name ||
        (doc.source === "kulmitr" ? "KulMitra Team" : "Property Lister"),
      companyOrProject: doc.listerContact?.companyOrProject || "",
      phone: doc.listerContact?.phone || owner?.mobile || "",
      listerRole: doc.listerRole || "owner",
    };
  }

  return {
    property: {
      ...base,
      status: doc.status,
      listOnMarketplace: doc.listOnMarketplace !== false,
      shareToken: doc.shareToken,
      listerContact,
    },
  };
}

export async function generateOrRegenerateUserShareLink(
  userId,
  propertyId,
  { regenerate = false } = {}
) {
  if (!isValidObjectId(propertyId)) {
    throw new AppError(400, "INVALID_ID", "Invalid property ID.");
  }

  const prop = await Property.findOne({
    _id: propertyId,
    ownerUserId: userId,
    deletedAt: null,
  });

  if (!prop) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property not found.");
  }

  if (!prop.shareToken || regenerate) {
    prop.shareToken = generateShareToken();
  }
  prop.shareEnabled = true;
  await prop.save();

  return {
    shareToken: prop.shareToken,
    shareEnabled: prop.shareEnabled,
    showListerContactOnShare: Boolean(prop.showListerContactOnShare),
    sharePath: `/share/${prop.shareToken}`,
  };
}

export async function updateUserShareSettings(userId, propertyId, payload) {
  if (!isValidObjectId(propertyId)) {
    throw new AppError(400, "INVALID_ID", "Invalid property ID.");
  }

  const prop = await Property.findOne({
    _id: propertyId,
    ownerUserId: userId,
    deletedAt: null,
  });

  if (!prop) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property not found.");
  }

  if (payload.regenerateToken || !prop.shareToken) {
    prop.shareToken = generateShareToken();
  }
  if (payload.shareEnabled !== undefined) {
    prop.shareEnabled = payload.shareEnabled;
  }
  if (payload.showListerContactOnShare !== undefined) {
    prop.showListerContactOnShare = payload.showListerContactOnShare;
  }

  await prop.save();

  return {
    property: prop.toObject(),
    shareToken: prop.shareToken,
    shareEnabled: prop.shareEnabled,
    showListerContactOnShare: Boolean(prop.showListerContactOnShare),
    sharePath: `/share/${prop.shareToken}`,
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
    unlisted: 0,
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
  if (
    query.status &&
    ["pending", "published", "unlisted", "rejected", "inactive", "sold", "rented"].includes(
      query.status
    )
  ) {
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

  const resolvedVideos =
    (await resolvePropertyVideos({
      videosInput: payload.videos || [],
      actorType: "user",
      actorId: userId,
    })) || [];

  const normalizedNums = normalizePriceAndArea(payload.purpose, payload);
  const listOnMarketplace = payload.listOnMarketplace !== false;

  await enforcePropertyFormConfig({
    purpose: payload.purpose,
    categoryId: category._id,
    data: { ...payload, ...normalizedNums },
    imageCount: resolvedImages.length,
  });

  const title = sanitizeText(payload.title);
  const slug = await generateUniqueSlug(title);
  const shareToken = generateShareToken();

  const propertyDocData = {
    title,
    slug,
    description: sanitizeText(payload.description),
    purpose: payload.purpose,
    source: "user",
    ownerUserId: userId,
    listerRole: payload.listerRole || "owner",
    listOnMarketplace,
    shareToken,
    shareEnabled: payload.shareEnabled !== false,
    showListerContactOnShare: Boolean(payload.showListerContactOnShare),
    listerContact: {
      displayName: sanitizeText(payload.listerContact?.displayName || ""),
      companyOrProject: sanitizeText(payload.listerContact?.companyOrProject || ""),
      phone: sanitizeText(payload.listerContact?.phone || ""),
    },
    categoryId: category._id,
    propertyTypeLabel: category.name,
    ...normalizedNums,
    areaUnit: payload.areaUnit,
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
    bedrooms: category.supportsBedrooms ? payload.bedrooms : undefined,
    bathrooms: category.supportsBathrooms ? payload.bathrooms : undefined,
    furnishing: category.supportsFurnishing ? payload.furnishing : undefined,
    amenities: (payload.amenities || []).map(sanitizeText).filter(Boolean),
    images: resolvedImages,
    videos: resolvedVideos,
    status: listOnMarketplace ? "pending" : "unlisted",
    featured: false,
  };
  applyExtendedSpecs(propertyDocData, payload);

  const created = await Property.create(propertyDocData);

  const uploadIds = [
    ...resolvedImages.map((i) => i.uploadId),
    ...resolvedVideos.map((v) => v.uploadId),
  ].filter(Boolean);
  if (uploadIds.length > 0) {
    await Upload.updateMany(
      { _id: { $in: uploadIds } },
      { $set: { attachedToPropertyId: created._id } }
    );
  }

  await recordAuditEvent({
    actorType: "user",
    actorId: userId,
    action: listOnMarketplace ? "PROPERTY_SUBMITTED" : "PROPERTY_SAVED_FOR_SHARE",
    entityType: "property",
    entityId: created._id,
    requestId,
    afterSummary: {
      title: created.title,
      purpose: created.purpose,
      source: "user",
      status: created.status,
      listOnMarketplace,
    },
  });

  return created.toObject();
}

const MATERIAL_FIELDS = [
  "title",
  "description",
  "purpose",
  "categoryId",
  "priceMode",
  "salePrice",
  "salePriceMin",
  "salePriceMax",
  "monthlyRent",
  "monthlyRentMin",
  "monthlyRentMax",
  "cityId",
  "localityId",
  "areaMode",
  "areaValue",
  "areaValueMin",
  "areaValueMax",
  "areaUnit",
  "images",
  "videos",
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
    listOnMarketplace: existing.listOnMarketplace,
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
  if (payload.listerRole !== undefined) existing.listerRole = payload.listerRole;
  if (payload.shareEnabled !== undefined) existing.shareEnabled = payload.shareEnabled;
  if (payload.showListerContactOnShare !== undefined) {
    existing.showListerContactOnShare = payload.showListerContactOnShare;
  }
  if (payload.listerContact !== undefined) {
    existing.listerContact = {
      displayName: sanitizeText(payload.listerContact?.displayName || ""),
      companyOrProject: sanitizeText(payload.listerContact?.companyOrProject || ""),
      phone: sanitizeText(payload.listerContact?.phone || ""),
    };
  }
  if (!existing.shareToken) {
    existing.shareToken = generateShareToken();
  }

  if (payload.title !== undefined) existing.title = sanitizeText(payload.title);
  if (payload.description !== undefined) existing.description = sanitizeText(payload.description);

  const normalizedNums = normalizePriceAndArea(existing.purpose, payload, existing);
  existing.priceMode = normalizedNums.priceMode;
  existing.salePrice = normalizedNums.salePrice;
  existing.salePriceMin = normalizedNums.salePriceMin;
  existing.salePriceMax = normalizedNums.salePriceMax;
  existing.monthlyRent = normalizedNums.monthlyRent;
  existing.monthlyRentMin = normalizedNums.monthlyRentMin;
  existing.monthlyRentMax = normalizedNums.monthlyRentMax;
  existing.areaMode = normalizedNums.areaMode;
  existing.areaValue = normalizedNums.areaValue;
  existing.areaValueMin = normalizedNums.areaValueMin;
  existing.areaValueMax = normalizedNums.areaValueMax;

  if (existing.purpose === "sell") {
    existing.securityDeposit = undefined;
    if (!existing.salePrice) {
      throw new AppError(400, "VALIDATION_ERROR", "salePrice is required for sell listings.");
    }
  } else {
    if (payload.securityDeposit !== undefined) existing.securityDeposit = payload.securityDeposit;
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
  if (payload.areaUnit !== undefined) existing.areaUnit = payload.areaUnit;
  if (payload.bedrooms !== undefined) existing.bedrooms = payload.bedrooms;
  if (payload.bathrooms !== undefined) existing.bathrooms = payload.bathrooms;
  if (payload.furnishing !== undefined) existing.furnishing = payload.furnishing;
  if (payload.amenities !== undefined) {
    existing.amenities = payload.amenities.map(sanitizeText).filter(Boolean);
  }
  applyExtendedSpecs(existing, payload);

  const attachedUploadIds = [];
  if (payload.images !== undefined) {
    const resolvedImages = await resolvePropertyUploads({
      imagesInput: payload.images,
      actorType: "user",
      actorId: userId,
      existingImages: existing.images,
    });
    existing.images = resolvedImages;
    attachedUploadIds.push(...resolvedImages.map((i) => i.uploadId).filter(Boolean));
  }

  if (payload.videos !== undefined) {
    const resolvedVideos = await resolvePropertyVideos({
      videosInput: payload.videos,
      actorType: "user",
      actorId: userId,
      existingVideos: existing.videos,
    });
    existing.videos = resolvedVideos;
    attachedUploadIds.push(...resolvedVideos.map((v) => v.uploadId).filter(Boolean));
  }

  if (attachedUploadIds.length > 0) {
    await Upload.updateMany(
      { _id: { $in: attachedUploadIds } },
      { $set: { attachedToPropertyId: existing._id } }
    );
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

  if (payload.listOnMarketplace !== undefined) {
    existing.listOnMarketplace = payload.listOnMarketplace;
    if (!payload.listOnMarketplace) {
      existing.status = "unlisted";
      existing.publishedAt = null;
      existing.featured = false;
      existing.rejectionReason = undefined;
    } else if (existing.status === "unlisted") {
      existing.status = "pending";
    }
  }

  // Configurable moderation rule: material edits to a published or rejected user listing send it back to pending review.
  if (
    existing.listOnMarketplace !== false &&
    ((existing.status === "published" && materialChanged) ||
      existing.status === "rejected")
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
    ["pending", "published", "unlisted", "rejected", "inactive", "sold", "rented"].includes(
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

  const resolvedVideos =
    (await resolvePropertyVideos({
      videosInput: payload.videos || [],
      actorType: "admin",
      actorId: adminId,
    })) || [];

  const normalizedNums = normalizePriceAndArea(payload.purpose, payload);

  await enforcePropertyFormConfig({
    purpose: payload.purpose,
    categoryId: category._id,
    data: { ...payload, ...normalizedNums },
    imageCount: resolvedImages.length,
  });

  const title = sanitizeText(payload.title);
  const slug = await generateUniqueSlug(title);
  const initialStatus = payload.status || "published";

  const adminPropData = {
    title,
    slug,
    description: sanitizeText(payload.description),
    purpose: payload.purpose,
    source: "kulmitr",
    listerRole: payload.listerRole || "broker",
    listOnMarketplace: true,
    shareToken: generateShareToken(),
    shareEnabled: payload.shareEnabled !== false,
    categoryId: category._id,
    propertyTypeLabel: category.name,
    ...normalizedNums,
    areaUnit: payload.areaUnit,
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
    bedrooms: category.supportsBedrooms ? payload.bedrooms : undefined,
    bathrooms: category.supportsBathrooms ? payload.bathrooms : undefined,
    furnishing: category.supportsFurnishing ? payload.furnishing : undefined,
    amenities: (payload.amenities || []).map(sanitizeText).filter(Boolean),
    images: resolvedImages,
    videos: resolvedVideos,
    status: initialStatus,
    publishedAt: initialStatus === "published" ? new Date() : null,
    featured: initialStatus === "published" ? Boolean(payload.featured) : false,
    featuredOrder: payload.featuredOrder ?? 0,
  };
  applyExtendedSpecs(adminPropData, payload);

  const created = await Property.create(adminPropData);

  const adminUploadIds = [
    ...resolvedImages.map((i) => i.uploadId),
    ...resolvedVideos.map((v) => v.uploadId),
  ].filter(Boolean);
  if (adminUploadIds.length > 0) {
    await Upload.updateMany(
      { _id: { $in: adminUploadIds } },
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
  if (payload.listerRole !== undefined) existing.listerRole = payload.listerRole;
  if (payload.title !== undefined) existing.title = sanitizeText(payload.title);
  if (payload.description !== undefined) existing.description = sanitizeText(payload.description);

  const normalizedNums = normalizePriceAndArea(existing.purpose, payload, existing);
  existing.priceMode = normalizedNums.priceMode;
  existing.salePrice = normalizedNums.salePrice;
  existing.salePriceMin = normalizedNums.salePriceMin;
  existing.salePriceMax = normalizedNums.salePriceMax;
  existing.monthlyRent = normalizedNums.monthlyRent;
  existing.monthlyRentMin = normalizedNums.monthlyRentMin;
  existing.monthlyRentMax = normalizedNums.monthlyRentMax;
  existing.areaMode = normalizedNums.areaMode;
  existing.areaValue = normalizedNums.areaValue;
  existing.areaValueMin = normalizedNums.areaValueMin;
  existing.areaValueMax = normalizedNums.areaValueMax;

  if (existing.purpose === "rent" && payload.securityDeposit !== undefined) {
    existing.securityDeposit = payload.securityDeposit;
  }

  if (payload.availableFrom !== undefined) existing.availableFrom = sanitizeText(payload.availableFrom);
  if (payload.addressLine !== undefined) existing.addressLine = sanitizeText(payload.addressLine);
  if (payload.showAddressPublicly !== undefined) existing.showAddressPublicly = payload.showAddressPublicly;
  if (payload.areaUnit !== undefined) existing.areaUnit = payload.areaUnit;
  if (payload.bedrooms !== undefined) existing.bedrooms = payload.bedrooms;
  if (payload.bathrooms !== undefined) existing.bathrooms = payload.bathrooms;
  if (payload.furnishing !== undefined) existing.furnishing = payload.furnishing;
  if (payload.amenities !== undefined) {
    existing.amenities = payload.amenities.map(sanitizeText).filter(Boolean);
  }
  applyExtendedSpecs(existing, payload);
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

  if (payload.videos !== undefined) {
    const resolvedVideos = await resolvePropertyVideos({
      videosInput: payload.videos,
      actorType: "admin",
      actorId: adminId,
      existingVideos: existing.videos,
    });
    existing.videos = resolvedVideos;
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
