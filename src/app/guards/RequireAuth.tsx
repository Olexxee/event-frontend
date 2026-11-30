import type { PropsWithChildren } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

export function RequireAuth({ children }: PropsWithChildren) {
  const { status, retrySession } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return <p className="state-message">Restoring your session…</p>;
  }

  if (status === "unavailable") {
    return (
      <section className="state-panel">
        <h1>Account service unavailable</h1>
        <p>Your session has not been cleared. Retry before continuing to the organizer workspace.</p>
        <button type="button" onClick={() => void retrySession()}>Retry session</button>
      </section>
    );
  }

  if (status === "anonymous") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
