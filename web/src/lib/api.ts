import type {
  EventItem,
  EventPayload,
  Guest,
  GuestImportRow,
  GuestPayload,
  Product,
  ProductPayload,
  UserProfile,
} from "@/types";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api/v1";

type TokenProvider = () => Promise<string | null>;

let tokenProvider: TokenProvider = async () => null;

/** The auth layer plugs its token source here (Firebase or local login). */
export function setTokenProvider(provider: TokenProvider): void {
  tokenProvider = provider;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await tokenProvider();
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new ApiError("Impossible de joindre le serveur. Vérifiez qu'il est démarré.", 0);
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const data = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    const detail =
      data && typeof data === "object" && "detail" in data
        ? String((data as { detail: unknown }).detail)
        : "Une erreur est survenue.";
    throw new ApiError(detail, response.status);
  }

  return data as T;
}

function query(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const result = search.toString();
  return result ? `?${result}` : "";
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ access_token: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    me: () => request<UserProfile>("/auth/me"),
  },
  events: {
    list: () => request<EventItem[]>("/events"),
    get: (id: string) => request<EventItem>(`/events/${id}`),
    create: (payload: EventPayload) =>
      request<EventItem>("/events", { method: "POST", body: JSON.stringify(payload) }),
    update: (id: string, payload: Partial<EventPayload>) =>
      request<EventItem>(`/events/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
    remove: (id: string) => request<void>(`/events/${id}`, { method: "DELETE" }),
  },
  guests: {
    list: (eventId: string, search?: string) =>
      request<Guest[]>(`/events/${eventId}/guests${query({ q: search })}`),
    create: (eventId: string, payload: GuestPayload) =>
      request<Guest>(`/events/${eventId}/guests`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    import: (eventId: string, rows: GuestImportRow[]) =>
      request<{ imported_count: number }>(`/events/${eventId}/guests/import`, {
        method: "POST",
        body: JSON.stringify({ rows }),
      }),
    update: (id: string, payload: GuestPayload) =>
      request<Guest>(`/guests/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
    remove: (id: string) => request<void>(`/guests/${id}`, { method: "DELETE" }),
  },
  products: {
    list: (eventId: string, search?: string) =>
      request<Product[]>(`/events/${eventId}/products${query({ q: search })}`),
    create: (eventId: string, payload: ProductPayload) =>
      request<Product>(`/events/${eventId}/products`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (id: string, payload: Partial<ProductPayload>) =>
      request<Product>(`/products/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
    remove: (id: string) => request<void>(`/products/${id}`, { method: "DELETE" }),
  },
};
