export type PropertyPurpose = "sell" | "rent";
export type PropertySource = "kulmitr" | "user";
export type PropertyStatus =
  | "pending"
  | "published"
  | "unlisted"
  | "rejected"
  | "inactive"
  | "sold"
  | "rented";
export type ListerRole = "owner" | "broker" | "builder";
export type PriceOrAreaMode = "fixed" | "range";
export type AreaUnit = "sqft" | "sqyd" | "acre";
export type FurnishingStatus = "furnished" | "semi-furnished" | "unfurnished";
export type EnquiryStatus = "new" | "contacted" | "follow_up" | "closed" | "spam";
export type CallbackTimeSlot = "anytime" | "morning" | "afternoon" | "evening";
export type CallbackStatus =
  | "requested"
  | "scheduled"
  | "completed"
  | "missed"
  | "cancelled";
export type ChatThreadStatus = "active" | "closed";

export interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  icon?: string;
  isActive: boolean;
  sortOrder: number;
  supportsBedrooms: boolean;
  supportsBathrooms: boolean;
  supportsFurnishing: boolean;
  propertyCount?: number;
}

export interface ServiceItem {
  _id: string;
  title: string;
  slug: string;
  description: string;
  imageUrl: string;
  icon: string;
  ctaLabel: string;
  ctaHref: string;
  isActive: boolean;
  sortOrder: number;
}

export interface MediaAssetItem {
  _id: string;
  url: string;
  storageKey: string;
  originalFilename: string;
  mimeType: string;
  fileType: "image" | "video";
  fileSize: number;
  width?: number;
  height?: number;
  duration?: number;
  altText?: string;
  createdAt: string;
}

export type HeroLayoutVariant =
  | "split"
  | "full-bg-image"
  | "full-bg-video"
  | "bg-image-side-form"
  | "text-image-form"
  | "minimal";

export interface HeroLeadFieldConfig {
  key:
    | "name"
    | "mobile"
    | "email"
    | "propertyRequirement"
    | "preferredLocation"
    | "message";
  label: string;
  placeholder: string;
  enabled: boolean;
  required: boolean;
  order: number;
}

export interface HeroLeadFormConfig {
  enabled: boolean;
  position: "left" | "right" | "bottom";
  width: "sm" | "md" | "lg";
  title: string;
  description: string;
  submitButtonText: string;
  successMessage: string;
  fields: HeroLeadFieldConfig[];
}

export type WebsiteSectionType =
  | "hero"
  | "property-search"
  | "discovery-shortcuts"
  | "property-categories"
  | "featured-properties"
  | "latest-properties"
  | "why-kulmitr"
  | "how-it-works"
  | "services-showcase"
  | "promo-banner"
  | "statistics"
  | "contact-cta"
  | "page-header"
  | "catalog-grid"
  | "about-story"
  | "about-principles"
  | "contact-section";

export interface WebsiteSectionStyle {
  backgroundColor?: string;
  textColor?: string;
  backgroundImageUrl?: string;
  overlayOpacity?: number;
  borderRadius?: "none" | "sm" | "md" | "lg";
  heroHeight?: "compact" | "standard" | "tall";
  contentWidth?: "narrow" | "standard" | "wide";
  imagePosition?: "left" | "right";
  headingSize?: "md" | "lg" | "xl";
  bodySize?: "sm" | "md" | "lg";
}

export interface WebsiteSection {
  id: string;
  type: WebsiteSectionType;
  label: string;
  enabled: boolean;
  order: number;
  variant: string;
  spacing: "compact" | "normal" | "spacious";
  alignment: "left" | "center" | "right";
  style: WebsiteSectionStyle;
  content: Record<string, unknown>;
}

export interface WebsitePageSeo {
  title: string;
  description: string;
  ogImageUrl: string;
  canonicalUrl: string;
}

export interface WebsitePageConfigPayload {
  sections: WebsiteSection[];
  seo: WebsitePageSeo;
}

export interface WebsitePageDoc {
  _id: string;
  slug: "home" | "buy" | "rent" | "services" | "about" | "contact";
  name: string;
  draftConfig: WebsitePageConfigPayload;
  publishedConfig: WebsitePageConfigPayload;
  revisions: {
    version: number;
    config: WebsitePageConfigPayload;
    publishedAt: string;
  }[];
  version: number;
  publishedAt: string;
  updatedAt: string;
}

export interface NavLinkItem {
  id: string;
  label: string;
  href: string;
  order: number;
  enabled: boolean;
}

export interface WebsiteSettingsDoc {
  branding: {
    websiteName: string;
    tagline: string;
    logoUrl: string;
    faviconUrl: string;
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    headingFont: "cormorant" | "jakarta" | "serif" | "sans";
    bodyFont: "jakarta" | "cormorant" | "sans";
  };
  header: {
    showLogo: boolean;
    sticky: boolean;
    backgroundColor: string;
    textColor: string;
    showCta: boolean;
    ctaLabel: string;
    ctaHref: string;
    navItems: NavLinkItem[];
  };
  footer: {
    showLogo: boolean;
    description: string;
    copyrightText: string;
    backgroundColor: string;
    textColor: string;
    quickLinks: NavLinkItem[];
    exploreLinks: NavLinkItem[];
  };
  contact: {
    businessName: string;
    primaryPhone: string;
    alternatePhone: string;
    whatsappNumber: string;
    email: string;
    officeAddress: string;
    city: string;
    state: string;
    googleMapsUrl: string;
    businessHours: string;
    socialLinks: {
      facebook: string;
      instagram: string;
      linkedin: string;
      youtube: string;
      x: string;
    };
  };
  seoDefaults: {
    defaultTitle: string;
    defaultDescription: string;
    ogImageUrl: string;
    canonicalBaseUrl: string;
  };
  mediaLimits: {
    imageMaxSizeMb: number;
    imageMinWidthPx: number;
    imageAllowedFormats: string[];
    videoMaxSizeMb: number;
    videoMaxDurationSec: number;
    videoAllowedFormats: string[];
  };
}

export interface PropertyFormFieldRule {
  key:
    | "title"
    | "description"
    | "salePrice"
    | "monthlyRent"
    | "securityDeposit"
    | "availableFrom"
    | "areaValue"
    | "areaUnit"
    | "bedrooms"
    | "bathrooms"
    | "furnishing"
    | "amenities"
    | "addressLine"
    | "showAddressPublicly";
  label: string;
  placeholder: string;
  enabled: boolean;
  required: boolean;
  order: number;
  minValue?: number;
  maxValue?: number;
  options?: string[];
}

export interface PropertyFormConfigDoc {
  _id: string;
  purpose: PropertyPurpose;
  categoryId: string | { _id: string; name: string; slug: string } | null;
  label: string;
  fields: PropertyFormFieldRule[];
  imageRules: {
    minImages: number;
    maxImages: number;
    allowedFormats: ("image/jpeg" | "image/png" | "image/webp")[];
    maxFileSizeMb: number;
    recommendedDimensions: string;
  };
}

export interface StateItem {
  _id: string;
  country: string;
  name: string;
  slug: string;
  isActive: boolean;
}

export interface CityItem {
  _id: string;
  stateId: string | { _id: string; name: string; slug: string };
  name: string;
  slug: string;
  isActive: boolean;
}

export interface LocalityItem {
  _id: string;
  stateId: string | { _id: string; name: string; slug: string };
  cityId: string | { _id: string; name: string; slug: string };
  name: string;
  slug: string;
  isActive: boolean;
}

export interface PublicPropertyImage {
  url: string;
  alt: string;
  sortOrder: number;
}

export interface PropertyVideoItem {
  kind: "upload" | "link";
  uploadId?: string;
  url: string;
  storageKey?: string;
  title?: string;
  sortOrder?: number;
}

export interface SharedListerContact {
  displayName: string;
  companyOrProject: string;
  phone: string;
  listerRole: ListerRole;
}

export interface PublicProperty {
  id: string;
  title: string;
  slug: string;
  description: string;
  purpose: PropertyPurpose;
  source: PropertySource;
  sourceLabel: "KulMitra" | "User Listing";
  listerRole?: ListerRole;
  categoryId: string | null;
  propertyTypeLabel: string;
  priceMode?: PriceOrAreaMode;
  salePrice: number | null;
  salePriceMin?: number | null;
  salePriceMax?: number | null;
  monthlyRent: number | null;
  monthlyRentMin?: number | null;
  monthlyRentMax?: number | null;
  securityDeposit: number | null;
  availableFrom: string | null;
  cityId: string | null;
  localityId: string | null;
  stateId: string | null;
  location: {
    city: string;
    locality: string;
    state: string;
    addressLine: string | null;
  };
  areaMode?: PriceOrAreaMode;
  areaValue: number;
  areaValueMin?: number | null;
  areaValueMax?: number | null;
  areaUnit: AreaUnit;
  bedrooms: number | null;
  bathrooms: number | null;
  furnishing: FurnishingStatus | null;
  projectName?: string | null;
  configuration?: string | null;
  facing?: string | null;
  floorNumber?: string | null;
  totalFloors?: number | null;
  parkingSpaces?: string | null;
  possessionStatus?: string | null;
  propertyAge?: string | null;
  reraId?: string | null;
  brochureUrl?: string | null;
  highlights?: string[];
  amenities: string[];
  primaryImage: PublicPropertyImage | null;
  images: PublicPropertyImage[];
  videos?: PropertyVideoItem[];
  featured: boolean;
  publishedAt: string;
  createdAt: string;
}

export interface SharedProperty extends PublicProperty {
  status: PropertyStatus;
  listOnMarketplace: boolean;
  shareToken: string;
  listerContact: SharedListerContact | null;
}

export interface OwnedProperty {
  _id: string;
  title: string;
  slug: string;
  description: string;
  purpose: PropertyPurpose;
  source: PropertySource;
  ownerUserId?: string;
  listerRole?: ListerRole;
  listOnMarketplace?: boolean;
  shareToken?: string;
  shareEnabled?: boolean;
  showListerContactOnShare?: boolean;
  listerContact?: {
    displayName?: string;
    companyOrProject?: string;
    phone?: string;
  };
  categoryId: string;
  propertyTypeLabel: string;
  priceMode?: PriceOrAreaMode;
  salePrice?: number;
  salePriceMin?: number;
  salePriceMax?: number;
  monthlyRent?: number;
  monthlyRentMin?: number;
  monthlyRentMax?: number;
  securityDeposit?: number;
  availableFrom?: string;
  stateId: string;
  cityId: string;
  localityId: string;
  addressLine?: string;
  showAddressPublicly?: boolean;
  locationSnapshot: {
    city: string;
    locality: string;
    state: string;
  };
  areaMode?: PriceOrAreaMode;
  areaValue: number;
  areaValueMin?: number;
  areaValueMax?: number;
  areaUnit: AreaUnit;
  bedrooms?: number;
  bathrooms?: number;
  furnishing?: FurnishingStatus;
  projectName?: string;
  configuration?: string;
  facing?: string;
  floorNumber?: string;
  totalFloors?: number;
  parkingSpaces?: string;
  possessionStatus?: string;
  propertyAge?: string;
  reraId?: string;
  brochureUrl?: string;
  highlights?: string[];
  amenities?: string[];
  images: {
    uploadId?: string;
    url: string;
    storageKey: string;
    alt?: string;
    sortOrder?: number;
  }[];
  videos?: PropertyVideoItem[];
  status: PropertyStatus;
  rejectionReason?: string;
  featured: boolean;
  featuredOrder: number;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface UserProfile {
  id: string;
  name: string;
  mobile: string;
  email: string | null;
  cityId: string | null;
  accountStatus: "active" | "suspended";
  createdAt: string;
}

export interface UserDashboardCounts {
  total: number;
  pending: number;
  published: number;
  unlisted: number;
  rejected: number;
  inactive: number;
  sold: number;
  rented: number;
}

export interface UploadedImage {
  uploadId: string;
  url: string;
  storageKey: string;
  fileType?: "image" | "video";
  mimeType: string;
  sizeBytes: number;
  duration?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CallbackEnquiryItem {
  _id?: string;
  enquiryCode: string;
  enquiryType: "property" | "contact";
  contactIntent: string;
  status: EnquiryStatus;
  callbackStatus: CallbackStatus;
  preferredTimeSlot: CallbackTimeSlot;
  preferredDate?: string | null;
  scheduledCallbackAt?: string | null;
  callbackStatusNote?: string;
  message?: string;
  propertyId?: string | null;
  propertySnapshot?: {
    title?: string;
    slug?: string;
    purpose?: string;
    source?: string;
    city?: string;
    locality?: string;
  } | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ChatThreadItem {
  id: string;
  propertyId: string;
  propertySnapshot: {
    title: string;
    slug: string;
    purpose: PropertyPurpose;
    source: PropertySource;
    city: string;
    locality: string;
  };
  ownerType: "user" | "kulmitr";
  status: ChatThreadStatus;
  viewerRole: "initiator" | "owner" | "admin";
  counterpartLabel: string;
  initiatorLabel: string;
  ownerLabel: string;
  lastMessageText: string;
  lastMessageAt: string;
  lastMessageBy: "initiator" | "owner" | "admin" | null;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessageItem {
  id: string;
  threadId: string;
  senderRole: "initiator" | "owner" | "admin";
  senderName: string;
  isMine: boolean;
  body: string;
  isMasked: boolean;
  createdAt: string;
}
