import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ApiError, apiRequest } from "../../shared/api/api-client";
import { useAuth } from "../../app/providers/AuthProvider";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { status, login, register, retrySession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (status === "loading") return <p className="state-message">Restoring your session…</p>;
  if (status === "unavailable") return <section className="auth-page"><p className="eyebrow">SESSION STATUS</p><h1>We can’t reach the account service.</h1><p className="auth-intro">Your session has not been cleared. Check your connection and retry. You can sign in after the service is available.</p><button type="button" onClick={() => void retrySession()}>Retry session</button></section>;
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
        <label>Password<div className="password-input-wrap"><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isRegister ? "new-password" : "current-password"} required minLength={isRegister ? 12 : 1} maxLength={128} /><button className="password-visibility" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? "Hide" : "Show"}</button></div>
          {isRegister && <span className="field-hint">Use at least 12 characters.</span>}
        </label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>{submitting ? "Please wait…" : isRegister ? "Create account" : "Sign in"}</button>
      </form>
      {!isRegister && <p className="auth-switch"><Link to="/forgot-password">Forgot your password?</Link></p>}
      <p className="auth-switch">{isRegister ? "Already have an account?" : "New to Events?"}{" "}
        <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link>
      </p>
      <p className="auth-footnote">Your refresh session is held in an HttpOnly browser cookie. Your access token stays in memory.</p>
    </section>
  );
}

export function AccountPage() {
  const { status, user, logout, retrySession } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [verificationMessage, setVerificationMessage] = useState("");
  const [sendingVerification, setSendingVerification] = useState(false);
  if (status === "loading") return <p className="state-message">Restoring your session…</p>;
  if (status === "unavailable") return <section className="auth-page"><p className="eyebrow">SESSION STATUS</p><h1>Account service temporarily unavailable.</h1><p className="auth-intro">You have not been signed out. Retry when your connection or the service is restored.</p><button type="button" onClick={() => void retrySession()}>Retry session</button></section>;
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
      <nav className="account-settings-nav" aria-label="Account sections">
        <a href="#account-profile">Profile</a>
        <a href="#account-security">Security</a>
        <a href="#account-activity">Orders & tickets</a>
      </nav>
      <section className="account-settings-section" id="account-profile">
        <p className="eyebrow">PROFILE</p>
        <h2>Account information</h2>
        <dl className="account-settings-details">
          <div><dt>Display name</dt><dd>{user.profile?.displayName || "Not set"}</dd></div>
          <div><dt>Email address</dt><dd>{user.email}</dd></div>
          <div><dt>Account status</dt><dd>{user.status}</dd></div>
          <div><dt>Email verification</dt><dd>{user.emailVerifiedAt ? "Verified" : "Not verified"}</dd></div>
        </dl>
        <p className="account-settings-note">Profile editing is not available yet. These details are read-only; no unsaved or simulated profile controls are shown.</p>
      </section>
      <section className="account-settings-section" id="account-security">
        <p className="eyebrow">SECURITY</p>
        <h2>Password and sign-in</h2>
        <p>Request a password-reset email to set a new password. The reset link is single-use and existing sessions are ended after a successful reset.</p>
        <Link className="account-settings-action" to="/forgot-password">Request password reset</Link>
      </section>
      <section className="account-settings-section" id="account-activity">
        <p className="eyebrow">ORDERS & TICKETS</p>
        <h2>Your purchases</h2>
        <nav className="account-commerce-nav" aria-label="Your purchases">
          <Link to="/account/orders">View orders</Link>
          <Link to="/account/tickets">Ticket wallet</Link>
        </nav>
      </section>
      {!user.emailVerifiedAt && <div className="account-notice"><p>Some account actions require a verified email.</p><button type="button" disabled={sendingVerification} onClick={async () => { setSendingVerification(true); setVerificationMessage(""); try { await apiRequest("/auth/verify-email/request", { method: "POST", body: { email: user.email } }); setVerificationMessage("If this account is eligible, a verification email will arrive shortly."); } catch { setVerificationMessage("Unable to request a verification email. Try again later."); } finally { setSendingVerification(false); } }}>{sendingVerification ? "Sending…" : "Resend verification email"}</button>{verificationMessage && <p role="status">{verificationMessage}</p>}</div>}
      {logoutError && <p className="auth-error" role="alert">{logoutError}</p>}
      <button className="sign-out-button" type="button" onClick={() => void signOut()} disabled={loggingOut}>{loggingOut ? "Signing out…" : "Sign out"}</button>
    </section>
  );
}

type ActionEnvelope = { success: true; data: { accepted?: boolean; verified?: boolean; passwordReset?: boolean; message?: string } };

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const { status: authStatus, refreshCurrentUser } = useAuth();
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  async function verify() {
    setStatus("loading");
    try {
      await apiRequest<ActionEnvelope>("/auth/verify-email", { method: "POST", body: { token } });
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof ApiError ? error.message : "This link is invalid or has expired.");
      return;
    }

    setStatus("success");
    if (authStatus === "authenticated") {
      try {
        await refreshCurrentUser();
        setMessage("Your email address is verified. Your account status has been updated.");
      } catch {
        setMessage("Your email address is verified, but we couldn’t refresh your account details. Reload the page to see the updated status.");
      }
    } else {
      setMessage("Your email address is verified. You can now sign in to your account.");
    }
  }
  return <section className="auth-page"><p className="eyebrow">EMAIL VERIFICATION</p><h1>Verify your email.</h1><p className="auth-intro">{message || "Confirm the email address associated with your Events account."}</p>{!token ? <p className="auth-error" role="alert">This verification link is missing its token.</p> : status !== "success" && <button type="button" onClick={() => void verify()} disabled={status === "loading"}>{status === "loading" ? "Verifying…" : status === "error" ? "Try again" : "Verify email address"}</button>}{status === "success" && <Link to="/account">Continue to account</Link>}</section>;
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await apiRequest<ActionEnvelope>("/auth/password/forgot", { method: "POST", body: { email } });
      setSubmitted(true);
    } catch { setError("Unable to process the request. Try again later."); }
    finally { setBusy(false); }
  }
  return <section className="auth-page"><p className="eyebrow">ACCOUNT RECOVERY</p><h1>Reset your password.</h1>{submitted ? <p className="auth-intro" role="status">If an eligible account exists for that address, a reset link will arrive shortly. Check your inbox and spam folder.</p> : <><p className="auth-intro">Enter the email address associated with your account.</p><form className="auth-form" onSubmit={submit}><label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength={320} autoComplete="email" /></label>{error && <p className="auth-error" role="alert">{error}</p>}<button type="submit" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button></form></>}<p className="auth-switch"><Link to="/login">Back to sign in</Link></p></section>;
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage("");
    if (!token) { setMessage("This reset link is missing its token."); return; }
    if (password !== confirm) { setMessage("The passwords do not match."); return; }
    setBusy(true);
    try {
      await apiRequest<ActionEnvelope>("/auth/password/reset", { method: "POST", body: { token, password } });
      setSuccess(true);
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "This reset link is invalid or has expired.");
    } finally { setBusy(false); }
  }
  return <section className="auth-page"><p className="eyebrow">ACCOUNT RECOVERY</p><h1>Choose a new password.</h1>{success ? <><p className="auth-intro" role="status">Your password has been changed. All existing sessions have been signed out.</p><Link to="/login">Sign in with your new password</Link></> : <form className="auth-form" onSubmit={submit}><label>New password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={12} maxLength={128} autoComplete="new-password" /></label><label>Confirm new password<input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required minLength={12} maxLength={128} autoComplete="new-password" /></label>{message && <p className="auth-error" role="alert">{message}</p>}<button type="submit" disabled={busy}>{busy ? "Updating…" : "Update password"}</button></form>}</section>;
}
