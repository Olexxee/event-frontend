import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { ApiError, apiRequest } from "../../shared/api/api-client";
import { isInvalidSessionError } from "../../shared/auth/session-errors.mjs";

type Envelope<T> = { success: true; data: T };
type Session = { accessToken: string };
export type AuthUser = {
  id: string;
  email: string;
  status: "ACTIVE" | "SUSPENDED" | "DEACTIVATED";
  emailVerifiedAt: string | null;
  profile: { displayName: string | null } | null;
  platformRoles: string[];
  permissions: string[];
};
type AuthState =
  | { status: "loading"; user: null; accessToken: null }
  | { status: "anonymous"; user: null; accessToken: null }
  | { status: "unavailable"; user: null; accessToken: null }
  | { status: "authenticated"; user: AuthUser; accessToken: string };
type AuthContextValue = AuthState & {
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
  retrySession: () => Promise<void>;
  refreshCurrentUser: () => Promise<void>;
};
const AuthContext = createContext<AuthContextValue | null>(null);
let refreshInFlight: Promise<string> | null = null;

function refreshAccessToken(): Promise<string> {
  if (!refreshInFlight) {
    refreshInFlight = apiRequest<Envelope<{ session: Session }>>("/auth/refresh", { method: "POST", body: {} })
      .then((response) => {
        return response.data.session.accessToken;
      })
      .finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

async function loadCurrentUser(accessToken: string): Promise<AuthUser> {
  const response = await apiRequest<Envelope<{ user: AuthUser }>>("/auth/me", { accessToken });
  return response.data.user;
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AuthState>({ status: "loading", user: null, accessToken: null });

  const restoreSession = useCallback(async (isActive: () => boolean = () => true) => {
    setState({ status: "loading", user: null, accessToken: null });
    try {
      const accessToken = await refreshAccessToken();
      const user = await loadCurrentUser(accessToken);
      if (isActive()) {
        setState({ status: "authenticated", user, accessToken });
      }
    } catch (error) {
      if (isActive()) {
        setState(isInvalidSessionError(error)
          ? { status: "anonymous", user: null, accessToken: null }
          : { status: "unavailable", user: null, accessToken: null });
      }
    }
  }, []);

  const retrySession = useCallback(() => restoreSession(), [restoreSession]);

  const refreshCurrentUser = useCallback(async () => {
    if (state.status !== "authenticated") return;
    const accessToken = state.accessToken;
    const user = await loadCurrentUser(accessToken);
    setState((current) =>
      current.status === "authenticated" && current.accessToken === accessToken
        ? { ...current, user }
        : current,
    );
  }, [state]);

  useEffect(() => {
    let active = true;
    void restoreSession(() => active);
    return () => { active = false; };
  }, [restoreSession]);

  const establishSession = useCallback(async (response: Envelope<{ session: Session }>) => {
    const accessToken = response.data.session.accessToken;
    const user = await loadCurrentUser(accessToken);
    setState({ status: "authenticated", user, accessToken });
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const response = await apiRequest<Envelope<{ session: Session }>>("/auth/login", {
      method: "POST", body: { email, password },
    });
    await establishSession(response);
  }, [establishSession]);

  const register = useCallback(async (email: string, password: string, displayName?: string) => {
    const response = await apiRequest<Envelope<{ session: Session }>>("/auth/register", {
      method: "POST", body: { email, password, ...(displayName ? { displayName } : {}) },
    });
    await establishSession(response);
  }, [establishSession]);

  const logout = useCallback(async () => {
    let accessToken =
      state.status === "authenticated" ? state.accessToken : null;

    try {
      if (!accessToken) accessToken = await refreshAccessToken();

      try {
        await apiRequest("/auth/logout", { method: "POST", accessToken });
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) throw error;
        accessToken = await refreshAccessToken();
        await apiRequest("/auth/logout", {
          method: "POST",
          accessToken,
        });
      }

      setState({ status: "anonymous", user: null, accessToken: null });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setState({ status: "anonymous", user: null, accessToken: null });
        return;
      }
      throw error;
    }
  }, [state]);

  const value = useMemo<AuthContextValue>(() => ({ ...state, login, register, logout, retrySession, refreshCurrentUser }), [state, login, register, logout, retrySession, refreshCurrentUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
