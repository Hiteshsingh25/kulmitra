import {
  CallbackEnquiryItem,
  CallbackStatus,
  CallbackTimeSlot,
  CategoryItem,
  ChatMessageItem,
  ChatThreadItem,
  ChatThreadStatus,
  CityItem,
  EnquiryStatus,
  LocalityItem,
  MediaAssetItem,
  OwnedProperty,
  PaginationMeta,
  PropertyFormConfigDoc,
  PropertyPurpose,
  PublicProperty,
  ServiceItem,
  SharedProperty,
  StateItem,
  UploadedImage,
  UserDashboardCounts,
  UserProfile,
  WebsitePageDoc,
  WebsitePageSeo,
  WebsiteSection,
  WebsiteSettingsDoc,
} from "@/types/marketplace";

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly errors?: { field: string; message: string }[];

  constructor(
    status: number,
    code: string,
    message: string,
    errors?: { field: string; message: string }[]
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

function resolveApiUrl(path: string): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (typeof window === "undefined") {
    const internalBase =
      process.env.BACKEND_INTERNAL_URL ||
      (process.env.VERCEL ? "" : "http://127.0.0.1:5000");
    if (!internalBase) {
      throw new ApiError(
        503,
        "BACKEND_UNAVAILABLE",
        "Backend service binding URL is not available during build or in this runtime."
      );
    }
    return new URL(`/api/v1${cleanPath}`, internalBase).toString();
  }
  return `/api/v1${cleanPath}`;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers = new Headers(options.headers || {});
  if (!isFormData && options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(resolveApiUrl(path), {
    ...options,
    headers,
    credentials: "include",
    cache: options.cache ?? "no-store",
  });

  let json: {
    success?: boolean;
    message?: string;
    code?: string;
    errors?: { field: string; message: string }[];
    data?: unknown;
    pagination?: PaginationMeta;
  };

  try {
    json = await res.json();
  } catch {
    if (res.status === 413) {
      throw new ApiError(
        413,
        "PAYLOAD_TOO_LARGE",
        "Uploaded file is too large for a single request (max ~4 MB on serverless). Please use a smaller file or link."
      );
    }
    const isProxyDown = res.status >= 500;
    throw new ApiError(
      res.status,
      isProxyDown ? "BACKEND_UNAVAILABLE" : "INVALID_RESPONSE",
      isProxyDown
        ? "Unable to reach the KulMitra backend API (port 5000). Ensure the backend server is running."
        : `Server returned an invalid response (HTTP ${res.status}).`
    );
  }

  if (!res.ok || json.success === false) {
    throw new ApiError(
      res.status,
      json.code || "REQUEST_FAILED",
      json.message || `Request failed with status ${res.status}.`,
      json.errors
    );
  }

  return json as T;
}

function buildQuery(params: Record<string, string | number | boolean | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== "all") {
      sp.set(k, String(v));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

// ==================== PUBLIC ENDPOINTS ====================

export async function fetchPublicProperties(params: {
  purpose?: "sell" | "rent";
  cityId?: string;
  localityId?: string;
  categoryId?: string;
  source?: "kulmitr" | "user";
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  bedrooms?: number;
  sort?: "newest" | "price_asc" | "price_desc";
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{ data: PublicProperty[]; pagination: PaginationMeta }> {
  return apiRequest(`/properties${buildQuery(params)}`);
}

export async function fetchFeaturedProperties(
  limit = 6
): Promise<PublicProperty[]> {
  const res = await apiRequest<{ data: { properties: PublicProperty[] } }>(
    `/properties/featured?limit=${limit}`
  );
  return res.data.properties;
}

export async function fetchPublicPropertyBySlug(slug: string): Promise<{
  property: PublicProperty;
  similar: PublicProperty[];
}> {
  const res = await apiRequest<{
    data: { property: PublicProperty; similar: PublicProperty[] };
  }>(`/properties/slug/${encodeURIComponent(slug)}`);
  return res.data;
}

export async function fetchSharedPropertyByToken(token: string): Promise<{
  property: SharedProperty;
}> {
  const res = await apiRequest<{
    data: { property: SharedProperty };
  }>(`/properties/share/${encodeURIComponent(token)}`);
  return res.data;
}

export async function fetchCategories(): Promise<CategoryItem[]> {
  const res = await apiRequest<{ data: { categories: CategoryItem[] } }>(
    "/categories"
  );
  return res.data.categories;
}

export async function fetchStates(): Promise<StateItem[]> {
  const res = await apiRequest<{ data: { states: StateItem[] } }>(
    "/locations/states"
  );
  return res.data.states;
}

export async function fetchCities(stateId?: string): Promise<CityItem[]> {
  const res = await apiRequest<{ data: { cities: CityItem[] } }>(
    `/locations/cities${buildQuery({ stateId })}`
  );
  return res.data.cities;
}

export async function fetchLocalities(cityId?: string): Promise<LocalityItem[]> {
  const res = await apiRequest<{ data: { localities: LocalityItem[] } }>(
    `/locations/localities${buildQuery({ cityId })}`
  );
  return res.data.localities;
}

export async function fetchPublicWebsitePage(slug: string): Promise<{
  slug: string;
  name: string;
  version: number;
  publishedAt: string;
  seo: WebsitePageSeo;
  sections: WebsiteSection[];
}> {
  const res = await apiRequest<{
    data: {
      page: {
        slug: string;
        name: string;
        version: number;
        publishedAt: string;
        seo: WebsitePageSeo;
        sections: WebsiteSection[];
      };
    };
  }>(`/website/pages/${encodeURIComponent(slug)}`);
  return res.data.page;
}

export async function fetchWebsiteSettings(): Promise<WebsiteSettingsDoc> {
  const res = await apiRequest<{ data: { settings: WebsiteSettingsDoc } }>(
    "/website/settings"
  );
  return res.data.settings;
}

export async function fetchPublicServices(): Promise<ServiceItem[]> {
  const res = await apiRequest<{ data: { services: ServiceItem[] } }>(
    "/services"
  );
  return res.data.services;
}

export async function fetchPropertyFormConfig(
  purpose: PropertyPurpose,
  categoryId?: string
): Promise<PropertyFormConfigDoc> {
  const res = await apiRequest<{ data: { config: PropertyFormConfigDoc } }>(
    `/property-form-config${buildQuery({ purpose, categoryId })}`
  );
  return res.data.config;
}

export async function submitPropertyEnquiry(payload: {
  propertyId: string;
  customerName: string;
  mobile: string;
  email?: string;
  message?: string;
  contactIntent?: "callback" | "contact";
  preferredTimeSlot?: CallbackTimeSlot;
  preferredDate?: string;
  shareToken?: string;
}) {
  return apiRequest<{
    message: string;
    data: {
      enquiryCode: string;
      status: string;
      callbackStatus: CallbackStatus;
      preferredTimeSlot: CallbackTimeSlot;
      preferredDate: string | null;
      createdAt: string;
    };
  }>("/enquiries", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function trackCallbackRequest(payload: {
  enquiryCode: string;
  mobile: string;
}) {
  return apiRequest<{
    data: { enquiry: CallbackEnquiryItem };
  }>("/enquiries/track", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function submitContactRequest(payload: {
  customerName: string;
  mobile: string;
  email?: string;
  contactIntent: "buying" | "renting" | "selling" | "general";
  propertyRequirement?: string;
  preferredLocation?: string;
  message?: string;
}) {
  return apiRequest<{
    message: string;
    data: { enquiryCode: string; status: string; createdAt: string };
  }>("/contact", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ==================== USER AUTH & DASHBOARD ====================

export async function sendOtp(mobile: string) {
  return apiRequest<{
    message: string;
    data: {
      challengeId: string;
      expiresIn: number;
      resendAfter: number;
      developmentMode?: boolean;
      devNote?: string;
    };
  }>("/auth/send-otp", {
    method: "POST",
    body: JSON.stringify({ mobile }),
  });
}

export async function verifyOtp(payload: {
  challengeId: string;
  mobile: string;
  otp: string;
  name?: string;
}) {
  return apiRequest<{
    message: string;
    data: { user: UserProfile; isNewUser: boolean };
  }>("/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function registerWithPassword(payload: {
  mobile: string;
  password: string;
  name?: string;
  email?: string;
}) {
  return apiRequest<{
    message: string;
    data: { user: UserProfile; isNewUser: boolean };
  }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function loginWithPassword(payload: {
  mobile: string;
  password: string;
}) {
  return apiRequest<{
    message: string;
    data: { user: UserProfile; isNewUser: boolean };
  }>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function setAccountPassword(password: string) {
  return apiRequest<{ message: string }>("/auth/set-password", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
}

export async function logoutUser() {
  return apiRequest<{ message: string }>("/auth/logout", { method: "POST" });
}

export async function fetchCurrentUser(): Promise<UserProfile> {
  const res = await apiRequest<{ data: { user: UserProfile } }>("/auth/me");
  return res.data.user;
}

export async function updateMyProfile(payload: {
  name?: string;
  email?: string;
  cityId?: string | null;
}) {
  const res = await apiRequest<{ data: { user: UserProfile }; message: string }>(
    "/users/me",
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
  return res;
}

export async function fetchUserDashboardCounts(): Promise<UserDashboardCounts> {
  const res = await apiRequest<{ data: { counts: UserDashboardCounts } }>(
    "/users/me/dashboard"
  );
  return res.data.counts;
}

export async function fetchMyProperties(params: {
  status?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{ data: OwnedProperty[]; pagination: PaginationMeta }> {
  return apiRequest(`/users/me/properties${buildQuery(params)}`);
}

export async function fetchMyPropertyById(id: string): Promise<OwnedProperty> {
  const res = await apiRequest<{ data: { property: OwnedProperty } }>(
    `/users/me/properties/${encodeURIComponent(id)}`
  );
  return res.data.property;
}

export async function createMyProperty(payload: Record<string, unknown>) {
  return apiRequest<{ data: { property: OwnedProperty }; message: string }>(
    "/users/me/properties",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function updateMyProperty(
  id: string,
  payload: Record<string, unknown>
) {
  return apiRequest<{ data: { property: OwnedProperty }; message: string }>(
    `/users/me/properties/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function deleteMyProperty(id: string) {
  return apiRequest<{ message: string }>(
    `/users/me/properties/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

export async function generatePropertyShareLink(
  id: string,
  regenerate = false
) {
  return apiRequest<{
    message: string;
    data: {
      shareToken: string;
      shareEnabled: boolean;
      showListerContactOnShare: boolean;
      sharePath: string;
    };
  }>(`/users/me/properties/${encodeURIComponent(id)}/share-link`, {
    method: "POST",
    body: JSON.stringify({ regenerate }),
  });
}

export async function updatePropertyShareSettings(
  id: string,
  payload: {
    shareEnabled?: boolean;
    showListerContactOnShare?: boolean;
    regenerateToken?: boolean;
  }
) {
  return apiRequest<{
    message: string;
    data: {
      property: OwnedProperty;
      shareToken: string;
      shareEnabled: boolean;
      showListerContactOnShare: boolean;
      sharePath: string;
    };
  }>(`/users/me/properties/${encodeURIComponent(id)}/share-settings`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function fetchMyCallbacks(params: {
  callbackStatus?: string;
  page?: number;
  limit?: number;
} = {}) {
  return apiRequest<{
    data: CallbackEnquiryItem[];
    pagination: PaginationMeta;
  }>(`/users/me/callbacks${buildQuery(params)}`);
}

export async function cancelMyCallback(id: string) {
  return apiRequest<{
    data: { callback: CallbackEnquiryItem };
    message: string;
  }>(`/users/me/callbacks/${encodeURIComponent(id)}/cancel`, {
    method: "PATCH",
  });
}

// ==================== USER CHAT ====================

export async function fetchChatUnreadCount(): Promise<number> {
  const res = await apiRequest<{ data: { unreadCount: number } }>(
    "/chat/unread-count"
  );
  return res.data.unreadCount;
}

export async function fetchMyChatThreads(params: {
  propertyId?: string;
  page?: number;
  limit?: number;
} = {}) {
  return apiRequest<{
    data: ChatThreadItem[];
    pagination: PaginationMeta;
  }>(`/chat/threads${buildQuery(params)}`);
}

export async function startOrOpenPropertyChat(payload: {
  propertyId: string;
  initialMessage?: string;
  shareToken?: string;
}) {
  return apiRequest<{
    message: string;
    data: { thread: ChatThreadItem; messages: ChatMessageItem[] };
  }>("/chat/threads", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchChatThreadMessages(threadId: string) {
  return apiRequest<{
    data: { thread: ChatThreadItem; messages: ChatMessageItem[] };
  }>(`/chat/threads/${encodeURIComponent(threadId)}/messages`);
}

export async function sendChatMessage(threadId: string, body: string) {
  return apiRequest<{
    message: string;
    data: { message: ChatMessageItem; thread: ChatThreadItem };
  }>(`/chat/threads/${encodeURIComponent(threadId)}/messages`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });
}

export async function uploadPropertyImages(
  files: File[]
): Promise<UploadedImage[]> {
  const formData = new FormData();
  for (const file of files) {
    formData.append("images", file);
  }
  const res = await apiRequest<{ data: { uploads: UploadedImage[] } }>(
    "/uploads/property-images",
    {
      method: "POST",
      body: formData,
    }
  );
  return res.data.uploads;
}

export async function uploadPropertyVideos(
  files: File[]
): Promise<UploadedImage[]> {
  const formData = new FormData();
  for (const file of files) {
    formData.append("videos", file);
  }
  const res = await apiRequest<{ data: { uploads: UploadedImage[] } }>(
    "/uploads/property-videos",
    {
      method: "POST",
      body: formData,
    }
  );
  return res.data.uploads;
}

export async function deleteUploadedImage(uploadId: string) {
  return apiRequest<{ message: string }>(
    `/uploads/${encodeURIComponent(uploadId)}`,
    { method: "DELETE" }
  );
}

// ==================== SUPER ADMIN ====================

export interface AdminIdentity {
  id: string;
  username: string;
  lastLoginAt: string | null;
  createdAt?: string;
}

export async function adminLogin(payload: {
  username: string;
  password: string;
}) {
  return apiRequest<{ data: { admin: AdminIdentity }; message: string }>(
    "/admin/auth/login",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function adminLogout() {
  return apiRequest<{ message: string }>("/admin/auth/logout", {
    method: "POST",
  });
}

export async function fetchCurrentAdmin(): Promise<AdminIdentity> {
  const res = await apiRequest<{ data: { admin: AdminIdentity } }>(
    "/admin/auth/me"
  );
  return res.data.admin;
}

export async function adminChangePassword(payload: {
  currentPassword: string;
  newPassword: string;
}) {
  return apiRequest<{ message: string }>("/admin/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminOverview(params: {
  from?: string;
  to?: string;
  cityId?: string;
  source?: string;
} = {}) {
  return apiRequest<{
    data: {
      kpis: {
        totalUsers: number;
        newUsersInPeriod: number;
        totalProperties: number;
        kulmitrProperties: number;
        userProperties: number;
        buyCount: number;
        rentCount: number;
        pendingCount: number;
        publishedCount: number;
        soldCount: number;
        rentedCount: number;
        totalEnquiries: number;
        openEnquiries: number;
      };
    };
  }>(`/admin/dashboard/overview${buildQuery(params)}`);
}

export async function fetchAdminTrends(params: {
  from?: string;
  to?: string;
  granularity?: "day" | "month";
} = {}) {
  return apiRequest<{
    data: {
      registrations: { date: string; count: number }[];
      listings: { date: string; count: number }[];
      enquiries: { date: string; count: number }[];
    };
  }>(`/admin/dashboard/trends${buildQuery(params)}`);
}

export async function fetchAdminActivity(limit = 15) {
  return apiRequest<{
    data: {
      activity: {
        _id: string;
        actorType: string;
        actorId: string;
        action: string;
        entityType: string;
        entityId: string;
        reason?: string;
        createdAt: string;
      }[];
    };
  }>(`/admin/dashboard/activity?limit=${limit}`);
}

export async function fetchAdminUsers(params: {
  q?: string;
  accountStatus?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
} = {}) {
  return apiRequest<{
    data: {
      _id: string;
      name: string;
      mobile: string;
      email?: string;
      cityName: string | null;
      accountStatus: "active" | "suspended";
      createdAt: string;
      totalListings: number;
      publishedListings: number;
      pendingListings: number;
    }[];
    pagination: PaginationMeta;
  }>(`/admin/users${buildQuery(params)}`);
}

export async function fetchAdminUserDetail(id: string) {
  return apiRequest<{
    data: {
      user: {
        _id: string;
        name: string;
        mobile: string;
        email?: string;
        cityId?: { _id: string; name: string } | null;
        accountStatus: "active" | "suspended";
        adminNotes?: string;
        createdAt: string;
      };
      properties: OwnedProperty[];
    };
  }>(`/admin/users/${encodeURIComponent(id)}`);
}

export async function updateAdminUserStatus(
  id: string,
  payload: { accountStatus: "active" | "suspended"; adminNotes?: string }
) {
  return apiRequest<{ message: string; data: { unpublishedListingsCount: number } }>(
    `/admin/users/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function fetchAdminProperties(params: {
  source?: string;
  purpose?: string;
  status?: string;
  categoryId?: string;
  cityId?: string;
  q?: string;
  includeDeleted?: boolean;
  page?: number;
  limit?: number;
} = {}) {
  return apiRequest<{
    data: (OwnedProperty & {
      ownerUserId?: { _id: string; name?: string; mobile: string; accountStatus: string };
    })[];
    pagination: PaginationMeta;
  }>(`/admin/properties${buildQuery(params)}`);
}

export async function fetchAdminPropertyById(id: string) {
  return apiRequest<{
    data: {
      property: OwnedProperty & {
        ownerUserId?: { _id: string; name?: string; mobile: string; accountStatus: string };
      };
    };
  }>(`/admin/properties/${encodeURIComponent(id)}`);
}

export async function createAdminProperty(payload: Record<string, unknown>) {
  return apiRequest<{ data: { property: OwnedProperty }; message: string }>(
    "/admin/properties",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function updateAdminProperty(
  id: string,
  payload: Record<string, unknown>
) {
  return apiRequest<{ data: { property: OwnedProperty }; message: string }>(
    `/admin/properties/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function adminPropertyAction(
  id: string,
  action:
    | "approve"
    | "reject"
    | "publish"
    | "unpublish"
    | "mark-sold"
    | "mark-rented"
    | "restore",
  body?: Record<string, unknown>
) {
  return apiRequest<{ data: { property: OwnedProperty }; message: string }>(
    `/admin/properties/${encodeURIComponent(id)}/${action}`,
    {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    }
  );
}

export async function deleteAdminProperty(id: string) {
  return apiRequest<{ message: string }>(
    `/admin/properties/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

export async function featureAdminProperty(
  id: string,
  payload: { featured: boolean; featuredOrder?: number }
) {
  return apiRequest<{ data: { property: OwnedProperty }; message: string }>(
    `/admin/properties/${encodeURIComponent(id)}/feature`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function fetchAdminEnquiries(params: {
  status?: string;
  enquiryType?: string;
  purpose?: string;
  source?: string;
  contactIntent?: string;
  callbackStatus?: string;
  q?: string;
  page?: number;
  limit?: number;
} = {}) {
  return apiRequest<{
    data: {
      _id: string;
      enquiryCode: string;
      enquiryType: "property" | "contact";
      contactIntent: string;
      customerName: string;
      mobile: string;
      email?: string;
      message?: string;
      preferredTimeSlot?: CallbackTimeSlot;
      preferredDate?: string;
      callbackStatus?: CallbackStatus;
      scheduledCallbackAt?: string | null;
      callbackStatusNote?: string;
      status: EnquiryStatus;
      propertyId?: string;
      propertySnapshot?: {
        title?: string;
        slug?: string;
        purpose?: string;
        source?: string;
        city?: string;
        locality?: string;
      };
      internalNotes: {
        _id: string;
        note: string;
        createdAt: string;
      }[];
      createdAt: string;
    }[];
    pagination: PaginationMeta;
  }>(`/admin/enquiries${buildQuery(params)}`);
}

export async function updateAdminEnquiryStatus(
  id: string,
  status: EnquiryStatus
) {
  return apiRequest<{ message: string }>(
    `/admin/enquiries/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
}

export async function updateAdminEnquiryCallback(
  id: string,
  payload: {
    callbackStatus: CallbackStatus;
    scheduledCallbackAt?: string | null;
    callbackStatusNote?: string;
  }
) {
  return apiRequest<{ message: string }>(
    `/admin/enquiries/${encodeURIComponent(id)}/callback`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function addAdminEnquiryNote(id: string, note: string) {
  return apiRequest<{ message: string }>(
    `/admin/enquiries/${encodeURIComponent(id)}/notes`,
    {
      method: "POST",
      body: JSON.stringify({ note }),
    }
  );
}

export async function fetchAdminChatThreads(params: {
  ownerType?: "kulmitr" | "user";
  status?: ChatThreadStatus;
  q?: string;
  page?: number;
  limit?: number;
} = {}) {
  return apiRequest<{
    data: ChatThreadItem[];
    pagination: PaginationMeta;
  }>(`/admin/chat/threads${buildQuery(params)}`);
}

export async function fetchAdminChatMessages(threadId: string) {
  return apiRequest<{
    data: { thread: ChatThreadItem; messages: ChatMessageItem[] };
  }>(`/admin/chat/threads/${encodeURIComponent(threadId)}/messages`);
}

export async function sendAdminChatMessage(threadId: string, body: string) {
  return apiRequest<{
    message: string;
    data: { message: ChatMessageItem; thread: ChatThreadItem };
  }>(`/admin/chat/threads/${encodeURIComponent(threadId)}/messages`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });
}

export async function updateAdminChatThreadStatus(
  threadId: string,
  status: ChatThreadStatus
) {
  return apiRequest<{
    message: string;
    data: { thread: ChatThreadItem };
  }>(`/admin/chat/threads/${encodeURIComponent(threadId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function fetchAdminCategories() {
  return apiRequest<{ data: { categories: CategoryItem[] } }>(
    "/admin/categories"
  );
}

export async function createAdminCategory(payload: Record<string, unknown>) {
  return apiRequest<{ data: { category: CategoryItem }; message: string }>(
    "/admin/categories",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function updateAdminCategory(
  id: string,
  payload: Record<string, unknown>
) {
  return apiRequest<{ data: { category: CategoryItem }; message: string }>(
    `/admin/categories/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function toggleAdminCategoryStatus(id: string, isActive: boolean) {
  return apiRequest<{ message: string }>(
    `/admin/categories/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }
  );
}

export async function fetchAdminLocations(q = "") {
  return apiRequest<{
    data: {
      states: StateItem[];
      cities: CityItem[];
      localities: LocalityItem[];
    };
  }>(`/admin/locations${buildQuery({ q })}`);
}

export async function createAdminLocation(payload: Record<string, unknown>) {
  return apiRequest<{ message: string }>("/admin/locations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function toggleAdminLocationStatus(
  id: string,
  kind: "state" | "city" | "locality",
  isActive: boolean
) {
  return apiRequest<{ message: string }>(
    `/admin/locations/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ kind, isActive }),
    }
  );
}

export async function deleteAdminCategory(id: string) {
  return apiRequest<{ message: string }>(
    `/admin/categories/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

// ==================== CMS: WEBSITE MANAGEMENT ====================

export async function fetchAdminWebsitePages(): Promise<WebsitePageDoc[]> {
  const res = await apiRequest<{ data: { pages: WebsitePageDoc[] } }>(
    "/admin/website/pages"
  );
  return res.data.pages;
}

export async function fetchAdminWebsitePage(
  idOrSlug: string
): Promise<WebsitePageDoc> {
  const res = await apiRequest<{ data: { page: WebsitePageDoc } }>(
    `/admin/website/pages/${encodeURIComponent(idOrSlug)}`
  );
  return res.data.page;
}

export async function saveWebsitePageDraft(
  idOrSlug: string,
  payload: { sections: WebsiteSection[]; seo?: WebsitePageSeo }
) {
  return apiRequest<{ data: { page: WebsitePageDoc }; message: string }>(
    `/admin/website/pages/${encodeURIComponent(idOrSlug)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function previewWebsitePage(idOrSlug: string) {
  return apiRequest<{
    data: {
      preview: {
        slug: string;
        name: string;
        isDraft: boolean;
        seo: WebsitePageSeo;
        sections: WebsiteSection[];
      };
    };
  }>(`/admin/website/pages/${encodeURIComponent(idOrSlug)}/preview`, {
    method: "POST",
  });
}

export async function publishWebsitePage(idOrSlug: string) {
  return apiRequest<{ data: { page: WebsitePageDoc }; message: string }>(
    `/admin/website/pages/${encodeURIComponent(idOrSlug)}/publish`,
    { method: "POST" }
  );
}

export async function restoreWebsitePageRevision(
  idOrSlug: string,
  version: number,
  publishImmediately = false
) {
  return apiRequest<{ data: { page: WebsitePageDoc }; message: string }>(
    `/admin/website/pages/${encodeURIComponent(idOrSlug)}/restore`,
    {
      method: "POST",
      body: JSON.stringify({ version, publishImmediately }),
    }
  );
}

export async function fetchAdminWebsiteSettings(): Promise<WebsiteSettingsDoc> {
  const res = await apiRequest<{ data: { settings: WebsiteSettingsDoc } }>(
    "/admin/website/settings"
  );
  return res.data.settings;
}

export async function updateAdminWebsiteSettings(
  payload: Partial<WebsiteSettingsDoc>
) {
  return apiRequest<{
    data: { settings: WebsiteSettingsDoc };
    message: string;
  }>("/admin/website/settings", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminServices(): Promise<ServiceItem[]> {
  const res = await apiRequest<{ data: { services: ServiceItem[] } }>(
    "/admin/services"
  );
  return res.data.services;
}

export async function createAdminService(payload: Record<string, unknown>) {
  return apiRequest<{ data: { service: ServiceItem }; message: string }>(
    "/admin/services",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function updateAdminService(
  id: string,
  payload: Record<string, unknown>
) {
  return apiRequest<{ data: { service: ServiceItem }; message: string }>(
    `/admin/services/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function deleteAdminService(id: string) {
  return apiRequest<{ message: string }>(
    `/admin/services/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

export async function fetchAdminPropertyFormConfigs(): Promise<
  PropertyFormConfigDoc[]
> {
  const res = await apiRequest<{
    data: { configs: PropertyFormConfigDoc[] };
  }>("/admin/property-form-config");
  return res.data.configs;
}

export async function createAdminPropertyFormConfig(payload: {
  purpose: PropertyPurpose;
  categoryId: string;
}) {
  return apiRequest<{
    data: { config: PropertyFormConfigDoc };
    message: string;
  }>("/admin/property-form-config", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminPropertyFormConfig(
  id: string,
  payload: {
    label?: string;
    fields: PropertyFormConfigDoc["fields"];
    imageRules: PropertyFormConfigDoc["imageRules"];
  }
) {
  return apiRequest<{
    data: { config: PropertyFormConfigDoc };
    message: string;
  }>(`/admin/property-form-config/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminMedia(params: {
  fileType?: "image" | "video" | "all";
  q?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{ data: MediaAssetItem[]; pagination: PaginationMeta }> {
  return apiRequest(`/admin/media${buildQuery(params)}`);
}

export async function uploadAdminMedia(
  files: File[],
  altText = ""
): Promise<MediaAssetItem[]> {
  const formData = new FormData();
  for (const file of files) {
    formData.append("files", file);
  }
  if (altText.trim()) {
    formData.append("altText", altText.trim());
  }
  const res = await apiRequest<{ data: { assets: MediaAssetItem[] } }>(
    "/admin/media/upload",
    {
      method: "POST",
      body: formData,
    }
  );
  return res.data.assets;
}

export async function deleteAdminMedia(id: string) {
  return apiRequest<{ message: string }>(
    `/admin/media/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

export async function fetchAdminAnalytics() {
  const [listings, locations, enquiries] = await Promise.all([
    apiRequest<{
      data: {
        bySource: { label: string; count: number }[];
        byPurpose: { label: string; count: number }[];
        byStatus: { label: string; count: number }[];
        byCategory: { label: string; count: number }[];
      };
    }>("/admin/analytics/listings"),
    apiRequest<{
      data: {
        byPropertyCity: { city: string; count: number }[];
        byPropertyLocality: { city: string; locality: string; count: number }[];
        byUserRegistrationCity: { city: string; count: number }[];
      };
    }>("/admin/analytics/locations"),
    apiRequest<{
      data: {
        byStatus: { label: string; count: number }[];
        bySource: { label: string; count: number }[];
        byPurpose: { label: string; count: number }[];
        byType: { label: string; count: number }[];
      };
    }>("/admin/analytics/enquiries"),
  ]);
  return {
    listings: listings.data,
    locations: locations.data,
    enquiries: enquiries.data,
  };
}

export async function fetchAdminAuditLogs(params: {
  actorType?: string;
  entityType?: string;
  page?: number;
  limit?: number;
} = {}) {
  return apiRequest<{
    data: {
      _id: string;
      actorType: string;
      actorId: string;
      action: string;
      entityType: string;
      entityId: string;
      requestId?: string;
      reason?: string;
      beforeSummary?: Record<string, unknown>;
      afterSummary?: Record<string, unknown>;
      createdAt: string;
    }[];
    pagination: PaginationMeta;
  }>(`/admin/audit-logs${buildQuery(params)}`);
}
