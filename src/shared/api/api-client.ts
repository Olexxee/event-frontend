const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1").replace(/\/$/, "");

function readApiErrorCode(details: unknown): string | undefined {
  if (typeof details !== "object" || details === null) return undefined;
  const nested = "error" in details ? details.error : details;
  if (typeof nested !== "object" || nested === null || !("code" in nested)) return undefined;
  return typeof nested.code === "string" ? nested.code : undefined;
}

export class ApiError extends Error {
  public readonly code?: string;

  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
    this.code = readApiErrorCode(details);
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
    throw new ApiError(message, response.status, details, response.headers.get("x-request-id") ?? undefined);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}


export type UploadRequestOptions = {
  accessToken?: string;
  signal?: AbortSignal;
  onProgress?: (progress: number) => void;
};

export function apiUpload<T>(
  path: string,
  body: FormData,
  options: UploadRequestOptions = {},
): Promise<T> {
  return new Promise((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(new DOMException("Upload aborted", "AbortError"));
      return;
    }

    const xhr = new XMLHttpRequest();
    const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
    const cleanup = () => {
      options.signal?.removeEventListener("abort", abort);
    };
    const abort = () => xhr.abort();

    xhr.open("POST", url);
    xhr.withCredentials = true;
    xhr.setRequestHeader("Accept", "application/json");
    if (options.accessToken) {
      xhr.setRequestHeader("Authorization", `Bearer ${options.accessToken}`);
    }

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        options.onProgress?.(
          Math.round((event.loaded / event.total) * 100),
        );
      }
    });

    xhr.addEventListener("load", () => {
      cleanup();
      let payload: unknown;
      try {
        payload = xhr.responseText ? JSON.parse(xhr.responseText) : undefined;
      } catch {
        reject(new ApiError("The server returned an invalid upload response", xhr.status));
        return;
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        const nested =
          typeof payload === "object" && payload !== null && "error" in payload
            ? payload.error
            : payload;
        const message =
          typeof nested === "object" &&
          nested !== null &&
          "message" in nested &&
          typeof nested.message === "string"
            ? nested.message
            : `Upload failed with status ${xhr.status}`;
        reject(new ApiError(message, xhr.status, payload, xhr.getResponseHeader("x-request-id") ?? undefined));
        return;
      }

      resolve(payload as T);
    });

    xhr.addEventListener("error", () => {
      cleanup();
      reject(new ApiError("Unable to reach the server during upload", 0));
    });

    xhr.addEventListener("abort", () => {
      cleanup();
      reject(new DOMException("Upload aborted", "AbortError"));
    });

    options.signal?.addEventListener("abort", abort, { once: true });
    xhr.send(body);
  });
}
