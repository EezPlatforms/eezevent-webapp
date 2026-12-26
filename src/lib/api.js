import { analyticsId } from "./analyticsQueue.js";
import { isSocialOnlyAuth } from "./authMode.js";
const rawBaseUrl = String(
  process.env.NEXT_PUBLIC_API_BASE_URL ||
    (process.env.NODE_ENV === "development" ? "http://localhost:8000" : ""),
)
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const apiBaseUrl = rawBaseUrl;
const AUTH_STORAGE_KEY = "eezevent.web.auth";

const withBaseUrl = (path) => `${apiBaseUrl}${path}`;

const toJson = async (response) => {
  if (!response.ok) {
    let detail;
    try {
      const payload = await response.json();
      detail = payload?.detail;
    } catch {
      // A non-JSON response still gets a useful status-based fallback.
    }
    const structured = detail && typeof detail === "object" && !Array.isArray(detail) ? detail : null;
    const message = typeof detail === "string" ? detail : structured?.message;
    const fallback = response.status === 402
      ? "Your business subscription is inactive. Renew your plan in the EezEvent mobile app to continue."
      : `Request failed with status ${response.status}`;
    const error = new Error(typeof message === "string" && message.trim() ? message : fallback);
    error.status = response.status;
    error.code = structured?.code;
    error.upgradeRequired = Boolean(structured?.upgrade_required);
    error.ownerActionRequired = Boolean(structured?.owner_action_required);
    error.details = structured?.details;
    throw error;
  }
  return response.json();
};

export const getStoredAuth = () => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const setStoredAuth = (auth) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
};

export const clearStoredAuth = () => {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
};

const buildHeaders = (headers = {}) => {
  const nextHeaders = new Headers(headers);
  const token = getStoredAuth()?.token;
  if (token && !nextHeaders.has("Authorization")) {
    nextHeaders.set("Authorization", `Bearer ${token}`);
  }
  return nextHeaders;
};

const requestJson = async (path, options = {}) =>
  toJson(
    await fetch(withBaseUrl(path), {
      credentials: "include",
      ...options,
      headers: buildHeaders(options.headers),
    }),
  );

const requestEmailAuth = async (path, options) => {
  if (isSocialOnlyAuth) throw new Error("Email/password and email-code authentication is disabled. Please use social sign-in.");
  return requestJson(path, options);
};

export const normalizeAssetUrl = (url) => {
  if (!url) return "";

  let trimmed = String(url).trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }

  if (!trimmed) return "";
  if (trimmed.startsWith("/")) return withBaseUrl(trimmed);

  try {
    const parsed = new URL(trimmed);
    const isPresigned =
      parsed.searchParams.has("X-Amz-Algorithm") ||
      parsed.searchParams.has("X-Amz-Signature") ||
      parsed.searchParams.has("AWSAccessKeyId") ||
      parsed.searchParams.has("Signature");

    if (isPresigned || !apiBaseUrl) {
      return parsed.toString();
    }

    if (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost") {
      const base = new URL(apiBaseUrl);
      parsed.hostname = base.hostname;
      parsed.protocol = base.protocol;
      if (base.port) {
        parsed.port = base.port;
      }
    }

    return parsed.toString();
  } catch {
    return trimmed;
  }
};

export const loginClient = async (email, password) =>
  requestEmailAuth("/clients/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

export const loginVendor = async (email, password) =>
  requestEmailAuth("/business/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

export const validateClientEmail = async (email, code) =>
  requestEmailAuth("/clients/validate_email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, code }),
  });

export const validateBusinessEmail = async (email, code) =>
  requestEmailAuth("/business/validate_email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, code }),
  });

export const resendClientEmailCode = async (email) =>
  requestEmailAuth("/clients/resend_email_code", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });

export const resendBusinessEmailCode = async (email) =>
  requestEmailAuth("/business/resend_email_code", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });

export const logoutClient = async () =>
  requestJson("/clients/logout", {
    method: "POST",
  });

export const logoutVendor = async () =>
  requestJson("/business/logout", {
    method: "POST",
  });

export const loginWithGoogle = async ({ idToken, userType, clientPlatform = "web" }) =>
  requestJson("/auth/google/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id_token: idToken,
      provider: "google",
      user_type: userType,
      client_platform: clientPlatform,
    }),
  });

export const fetchServiceTypes = async () => requestJson("/business/service-types");

export const fetchServicesByZipcode = async (zipcode) => {
  if (!zipcode) return [];

  return requestJson(`/business/services_by_zipcode/${encodeURIComponent(zipcode)}`);
};

// Match mobile discovery: pages contain matching services with business context.
export const fetchVendorSearch = async (zipcode, { page = 1, pageSize = 20, category, search } = {}) => {
  const params = new URLSearchParams({ zip_code: zipcode, page: String(page), page_size: String(pageSize), sort: "distance" });
  if (category && category !== "all") params.set("category_id", category);
  if (search) params.set("search", search);
  const data = await requestJson(`/api/v1/vendors/search?${params}`);
  const items = (data.results || []).flatMap(vendor => (vendor.services || []).map(service => ({
    ...vendor,
    service: { ...service, main_image_url: normalizeAssetUrl(service.main_image_url) },
    business: { business_id: vendor.business_id, business_name: vendor.business_name, city: vendor.city, state: vendor.state },
    distance_miles: service.distance_miles ?? vendor.distance_miles,
  })));
  return { items, page: data.page ?? page, hasMore: Boolean(data.has_more), total: data.total ?? items.length };
};

export const fetchPublicServiceProfile = async (serviceId) => {
  if (!serviceId) return null;

  return requestJson(`/business/public/service/${serviceId}`);
};

export const fetchServiceImages = async (serviceId) => {
  if (!serviceId) return [];

  const items = await requestJson(`/business/service/${serviceId}/images`, { cache: "no-store" });

  return Array.isArray(items)
    ? items.map((item) => ({
        ...item,
        url: normalizeAssetUrl(item?.url),
      }))
    : [];
};

export const fetchServiceCatalogItems = async (serviceId) => {
  if (!serviceId) return [];

  const items = await requestJson(`/business/service/${serviceId}/catalog-items`, { cache: "no-store" });

  return Array.isArray(items)
    ? items.map((item) => ({
        ...item,
        url: normalizeAssetUrl(item?.url),
      }))
    : [];
};

export const fetchClientEvents = async (options = {}) => {
  const params = new URLSearchParams();

  if (options.includeInactive) {
    params.set("include_inactive", "true");
  }

  if (options.includeTeam !== false) {
    params.set("include_team", "true");
  }

  const query = params.toString();
  const items = await requestJson(`/events/list_events${query ? `?${query}` : ""}`, {
    headers: {
      "Cache-Control": "no-cache",
    },
  });

  return Array.isArray(items) ? items : [];
};

export const fetchEventTypes = async () => {
  const payload = await requestJson("/events/types");
  return Array.isArray(payload?.event_types) ? payload.event_types : [];
};

export const fetchClientByEmail = async (email) => {
  if (!email) {
    throw new Error("Missing email.");
  }

  return requestJson(`/clients/get_client_by_email/${encodeURIComponent(email)}`);
};

export const createClientEvent = async (payload) =>
  requestJson("/events/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

export const createPlannerEventForClient = async (payload) =>
  requestJson("/events/planner/create_for_client", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });


// Existing reviews endpoint used by eezevent-mobileapp/src/api/reviews.js.
export const fetchVendorReviews = async (serviceId, { limit = 5, offset = 0 } = {}) => {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  const data = await requestJson(`/reviews/services/${encodeURIComponent(serviceId)}?${params}`);
  return {
    reviews: (data?.reviews || []).map(review => ({
      id: review.review_id,
      rating: review.rating,
      comment: review.comment,
      authorName: review.author_name,
      createdAt: review.created_at,
      vendorResponse: review.vendor_response,
      vendorResponseUpdatedAt: review.vendor_response_updated_at,
    })),
    reviewCount: data?.review_count || 0,
    averageRating: data?.average_rating ?? null,
  };
};

export const fetchLegalDocument = key => requestJson(`/legal/documents/${encodeURIComponent(key)}`);

export const registerAccount = (accountType, payload) => requestEmailAuth(
  accountType === "vendor" ? "/business/register_business_owner" : "/clients/save_client",
  { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
);

export const registerWithGoogle = payload => requestJson("/auth/google/register", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ ...payload, provider: "google", client_platform: "web" }),
});

export const sendVendorInquiry = async ({ serviceId, eventId, message, bookingOptionId, guestCount }) => {
  if (!/^\d+$/.test(String(serviceId)) || !/^\d+$/.test(String(eventId))) throw new Error("Select a vendor and event before sending an inquiry.");
  const selection = {};
  if (bookingOptionId != null && bookingOptionId !== '') {
    if (!/^\d+$/.test(String(bookingOptionId)) || Number(bookingOptionId) < 1) throw new Error("Choose a valid booking option.");
    if (!/^\d+$/.test(String(guestCount)) || !Number.isSafeInteger(Number(guestCount)) || Number(guestCount) < 1 || Number(guestCount) > 2147483647) throw new Error("Enter a valid guest count.");
    selection.booking_option_id = Number(bookingOptionId);
    selection.guest_count = Number(guestCount);
  }
  return requestJson("/inquiries/v2/inquiries", {
    method: "POST", headers: { "Content-Type": "application/json", "X-Analytics-Visitor-Id": getAnalyticsVisitorId() },
    body: JSON.stringify({ vendor_id: Number(serviceId), event_id: Number(eventId), message: String(message || "").trim(), ...selection }),
  });
};

export const loginWithApple = ({ idToken, userType }) => requestJson("/auth/apple/login", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ id_token: idToken, provider: "apple", user_type: userType, client_platform: "web" }),
});

export const registerWithApple = payload => requestJson("/auth/apple/register", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ ...payload, provider: "apple", client_platform: "web" }),
});

export const getHostInvitation = (eventId) => requestJson(`/invitations/events/${eventId}`);
export const uploadInvitationImage = (eventId, file) => {
  const body = new FormData(); body.append('file', file);
  return requestJson(`/invitations/events/${eventId}/image`, { method: 'POST', body });
};
export const getPublicInvitation = (token) => requestJson(`/invitations/${encodeURIComponent(token)}`);
export const getMyInvitationResponse = (token) => requestJson(`/invitations/${encodeURIComponent(token)}/response`, { cache: 'no-store' });
export const updateMyInvitationResponse = (token, payload) => requestJson(`/invitations/${encodeURIComponent(token)}/response`, {
  method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
});
export const submitInvitationRSVP = (token, payload) => requestJson(`/invitations/${encodeURIComponent(token)}/rsvp`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
});

export const updateInvitation = (eventId, hostMessage) => requestJson(`/invitations/events/${eventId}`, {
  method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({host_message: hostMessage}),
});

export const updateGuestResponse = (eventId, responseId, payload) => requestJson(`/invitations/events/${eventId}/responses/${responseId}`, {
  method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload),
});

export const updateEventLocation = (eventId, payload) => requestJson(`/events/${eventId}/location`, {
  method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload),
});

// Reuse the mobile vendor endpoints and the shared authenticated request client.
export const fetchOwnerProfile = () => requestJson("/business/owner/me", { cache: "no-store" });
export const fetchVendorServices = () => requestJson("/business/vendor/services", { cache: "no-store" });
export const fetchVendorDashboardSummary = (serviceId, options = {}) => {
  const query = serviceId ? `?${new URLSearchParams({ service_id: serviceId })}` : "";
  return requestJson(`/inquiries/v2/inquiries/vendor/dashboard/summary${query}`, { cache: "no-store", ...options });
};
export const fetchVendorAttention = (section, options = {}) => {
  if (!["unsigned-contracts", "unscheduled-upcoming", "past-not-completed"].includes(section)) throw new Error("Unknown attention section");
  return requestJson(`/inquiries/v2/inquiries/notifications/${section}`, { cache: "no-store", ...options });
};

export const fetchVendorInquiries = async (bucket = "open", options = {}) => {
  if (!["open", "pending", "confirmed", "declined"].includes(bucket)) throw new Error("Unknown inquiry group");
  const data = await requestJson(`/inquiries/v2/inquiries/business/inquiries?${new URLSearchParams({ status: bucket })}`, { cache: "no-store", ...options });
  return Array.isArray(data?.inquiries) ? data.inquiries.map(item => ({ ...item, bucket, profile_image_url: normalizeAssetUrl(item.profile_image_url) })) : [];
};

export const fetchCurrentSubscription = () => requestJson("/subscriptions/current");

export const lookupBusinessTransferOwner = email => requestJson(`/business/ownership-transfers/lookup?email=${encodeURIComponent(email)}`);
export const requestBusinessTransfer = (businessId, email) => requestJson(`/business/ownership-transfers/${businessId}`, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }),
});
export const fetchBusinessTransfers = () => requestJson("/business/ownership-transfers", { cache: "no-store" });
export const decideBusinessTransfer = (transferId, accept) => requestJson(`/business/ownership-transfers/${transferId}/decision?accept=${accept}`, { method: "POST" });
export const cancelBusinessTransfer = transferId => requestJson(`/business/ownership-transfers/${transferId}/cancel`, { method: "POST" });

export const fetchOwnedBusinesses = () => requestJson('/business/my_businesses', { cache: 'no-store' });

const businessWrite = (path, method, payload) => requestJson(path, {
  method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
});
export const fetchAdminBusinesses = () => requestJson('/business/my_businesses?include_inactive=true', { cache: 'no-store' });
export const saveAdminBusiness = (id, payload) => businessWrite(id ? `/business/business/${id}` : '/business/add_business', id ? 'PUT' : 'POST', payload);
export const fetchAdminService = id => requestJson(`/business/service/${id}`, { cache: 'no-store' });
export const fetchAdminServices = id => requestJson(`/business/business/${id}/services/history`, { cache: 'no-store' });
export const saveAdminService = (businessId, id, payload) => businessWrite(id ? `/business/service/${id}` : `/business/add_services/${businessId}`, id ? 'PUT' : 'POST', payload);
export const setAdminBusinessActive = (id, active) => requestJson(`/business/business/${id}${active ? '/activate' : ''}`, { method: active ? 'PUT' : 'DELETE' });
export const sendBusinessContactCode = (id, email) => businessWrite(`/business/business/${id}/email/send-code`, 'POST', { email });
export const verifyBusinessContactCode = (id, email, code) => businessWrite(`/business/business/${id}/email/verify`, 'POST', { email, code });
export const fetchServiceSpecialties = () => requestJson('/business/service-specialties');

export const uploadAdminServiceImage = (serviceId, file, { main = false, caption = '' } = {}) => {
  const body = new FormData();
  body.append('file', file);
  const query = caption ? `?${new URLSearchParams({ caption })}` : '';
  return requestJson(`/business/service/${serviceId}/${main ? 'main-image' : 'images'}${query}`, { method: 'POST', body });
};
export const setAdminServiceMainImage = (serviceId, imageId) => requestJson(`/business/service/${serviceId}/images/${imageId}/main`, { method: 'PUT' });
export const deleteAdminServiceImage = (serviceId, imageId) => requestJson(`/business/service/${serviceId}/images/${imageId}`, { method: 'DELETE' });
export const saveAdminCatalogItem = (serviceId, itemId, { file, title = '', price = '', notes = '' }) => {
  const body = new FormData();
  if (itemId != null) {
    body.append('title', title); body.append('price', price); body.append('notes', notes);
    if (file) body.append('file', file);
  } else {
    body.append('files', file);
    body.append('metadata', JSON.stringify([{ title, price, notes }]));
  }
  return requestJson(`/business/service/${serviceId}/catalog-items${itemId != null ? `/${itemId}` : ''}`, { method: itemId != null ? 'PUT' : 'POST', body });
};
export const deleteAdminCatalogItem = (serviceId, itemId) => requestJson(`/business/service/${serviceId}/catalog-items/${itemId}`, { method: 'DELETE' });
export const orderAdminCatalogItems = (serviceId, itemIds) => businessWrite(`/business/service/${serviceId}/catalog-items/order`, 'PUT', { item_ids: itemIds });

export const fetchAdminBusiness = id => requestJson(`/business/business/${id}`, { cache: 'no-store' });
export const fetchServiceAreas = id => requestJson(`/business/service/${id}/service-areas`, { cache: 'no-store' });
export const lookupServiceAreaZip = (zip, options = {}) => requestJson(`/api/v1/locations/zip/${encodeURIComponent(zip)}`, options);

export const fetchEntityLogo = (kind, id) => requestJson(`/business/${kind}/${id}/logo`, { cache: 'no-store' });
export const uploadEntityLogo = (kind, id, file) => {
  const body = new FormData();
  body.append('file', file);
  return requestJson(`/business/${kind}/${id}/logo`, { method: 'POST', body });
};
export const deleteEntityLogo = (kind, id) => requestJson(`/business/${kind}/${id}/logo`, { method: 'DELETE' });

const normalizeVenueSpace = space => ({ ...space, image_url: normalizeAssetUrl(space.image_url) || null });
export const fetchVenueSpaces = async serviceId => (await requestJson(`/business/service/${serviceId}/spaces`, { cache: 'no-store' })).map(normalizeVenueSpace);
export const saveVenueSpace = (serviceId, spaceId, payload) => businessWrite(
  `/business/service/${serviceId}/spaces${spaceId != null ? `/${spaceId}` : ''}`,
  spaceId != null ? 'PUT' : 'POST', payload,
).then(normalizeVenueSpace);
export const fetchVenueBookingOptions = serviceId => requestJson(`/business/service/${serviceId}/booking-options`, { cache: 'no-store' });
export const saveVenueBookingOption = (serviceId, optionId, payload) => businessWrite(
  `/business/service/${serviceId}/booking-options${optionId != null ? `/${optionId}` : ''}`,
  optionId != null ? 'PUT' : 'POST', payload,
);

export const uploadVenueSpaceImage = (serviceId, spaceId, file) => {
  const body = new FormData();
  body.append('file', file);
  return requestJson(`/business/service/${serviceId}/spaces/${spaceId}/image`, { method: 'POST', body }).then(normalizeVenueSpace);
};
export const deleteVenueSpaceImage = (serviceId, spaceId) => requestJson(
  `/business/service/${serviceId}/spaces/${spaceId}/image`, { method: 'DELETE' },
).then(normalizeVenueSpace);

export const fetchVenueOptionAvailability = (serviceId, eventId) => requestJson(`/inquiries/v2/inquiries/${serviceId}/venue-availability?${new URLSearchParams({ event_id: eventId })}`, { cache: 'no-store' });

export const fetchPublicAvailabilityCalendar = (serviceId, month, optionId = '') => requestJson(`/business/public/service/${encodeURIComponent(serviceId)}/availability-calendar?${new URLSearchParams({ month, ...(optionId ? { booking_option_id: optionId } : {}) })}`, { cache: 'no-store' });


let analyticsVisitor;
export const getAnalyticsVisitorId = () => {
  if (analyticsVisitor) return analyticsVisitor;
  analyticsVisitor = analyticsId();
  if (typeof window !== 'undefined') {
    try {
      const key = 'eezevent.analytics.visitor';
      const saved = window.localStorage.getItem(key);
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(saved || '')) analyticsVisitor = saved;
      window.localStorage.setItem(key, analyticsVisitor);
    } catch { /* Storage is optional. */ }
  }
  return analyticsVisitor;
};

export const sendAnalyticsEvents = async payload => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    return await requestJson('/analytics/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true, signal: controller.signal });
  } finally { clearTimeout(timer); }
};
export const fetchVendorAnalytics = (days = 30, serviceId = '') => requestJson(`/analytics/vendor?days=${days}${serviceId ? `&service_id=${encodeURIComponent(serviceId)}` : ''}`, { cache: 'no-store' });
