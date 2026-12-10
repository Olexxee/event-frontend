import "./api-request-diagnostics.css";
import { ApiError } from "./api-client";

export function ApiRequestDiagnostics({ error }: { error: unknown }) {
  if (!(error instanceof ApiError)) return null;

  return (
    <dl className="api-request-diagnostics" aria-label="Request diagnostics">
      <div>
        <dt>HTTP status</dt>
        <dd>{error.status === 0 ? "Network error" : error.status}</dd>
      </div>
      {error.code && (
        <div>
          <dt>API error code</dt>
          <dd>{error.code}</dd>
        </div>
      )}
      {error.requestId && (
        <div>
          <dt>Request ID</dt>
          <dd>{error.requestId}</dd>
        </div>
      )}
    </dl>
  );
}
