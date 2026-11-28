import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../../shared/api/api-client";
import { useAuth } from "../../app/providers/AuthProvider";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { status, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (status === "loading") return <p className="state-message">Restoring your session…</p>;
  if (status === "authenticated") return <Navigate to="/account" replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isRegister) await register(email, password, displayName.trim() || undefined);
      else await login(email, password);
      const destination = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      navigate(destination || "/account", { replace: true });
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to complete sign in. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-page">
      <p className="eyebrow">YOUR EVENTS ACCOUNT</p>
      <h1>{isRegister ? "Create your account." : "Welcome back."}</h1>
      <p className="auth-intro">{isRegister ? "One account for events, organizers, and experiences." : "Sign in to continue to your account."}</p>
      <form className="auth-form" onSubmit={submit}>
        {isRegister && <label>Display name<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="name" maxLength={120} /></label>}
        <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required maxLength={320} /></label>
        <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isRegister ? "new-password" : "current-password"} required minLength={isRegister ? 12 : 1} maxLength={128} />
          {isRegister && <span className="field-hint">Use at least 12 characters.</span>}
        </label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>{submitting ? "Please wait…" : isRegister ? "Create account" : "Sign in"}</button>
      </form>
      <p className="auth-switch">{isRegister ? "Already have an account?" : "New to Events?"}{" "}
        <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link>
      </p>
      <p className="auth-footnote">Your refresh session is held in an HttpOnly browser cookie. Your access token stays in memory.</p>
    </section>
  );
}

export function AccountPage() {
  const { status, user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  if (status === "loading") return <p className="state-message">Restoring your session…</p>;
  if (status !== "authenticated" || !user) return <Navigate to="/login" replace />;

  async function signOut() {
    setLoggingOut(true);
    setLogoutError("");
    try {
      await logout();
      navigate("/", { replace: true });
    } catch {
      setLogoutError("Could not securely end this session. Check your connection and try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <section className="account-page">
      <p className="eyebrow">ACCOUNT</p>
      <h1>{user.profile?.displayName || "Your account"}</h1>
      <p className="account-email">{user.email}</p>
      <div className="account-status">
        <span>Account status</span><strong>{user.status}</strong>
        <span>Email verification</span><strong>{user.emailVerifiedAt ? "Verified" : "Not verified"}</strong>
      </div>
      {!user.emailVerifiedAt && <p className="account-notice">Some account actions require a verified email. Email verification and password recovery are not yet available in this release.</p>}
      {logoutError && <p className="auth-error" role="alert">{logoutError}</p>}
      <button className="sign-out-button" type="button" onClick={() => void signOut()} disabled={loggingOut}>{loggingOut ? "Signing out…" : "Sign out"}</button>
    </section>
  );
}
