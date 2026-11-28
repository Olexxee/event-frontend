const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly details?: unknown) {
    super(message);
    this.name = "ApiError";
  }
}

type RequestOptions = Omit<RequestInit, "body"> & { body?: unknown; accessToken?: string };

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { accessToken, ...requestOptions } = options;
  const headers = new Headers(requestOptions.headers);
  headers.set("Accept", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  let body: BodyInit | undefined;
  if (requestOptions.body !== undefined) {
    if (requestOptions.body instanceof FormData) body = requestOptions.body;
    else {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(requestOptions.body);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`, {
      ...requestOptions,
      credentials: requestOptions.credentials ?? "include",
      headers,
      body,
    });
  } catch (error) {
    throw new ApiError(error instanceof Error ? error.message : "Unable to reach the server", 0);
  }

  if (!response.ok) {
    const details = (await response.json().catch(() => undefined)) as unknown;
    const nested = typeof details === "object" && details !== null && "error" in details ? details.error : details;
    const message = typeof nested === "object" && nested !== null && "message" in nested && typeof nested.message === "string"
      ? nested.message
      : `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, details);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
