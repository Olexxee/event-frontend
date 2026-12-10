import type { PropsWithChildren } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

type RequirePlatformPermissionProps = PropsWithChildren<{
  permission: string;
}>;

export function RequirePlatformPermission({
  permission,
  children,
}: RequirePlatformPermissionProps) {
  const auth = useAuth();

  if (auth.status !== "authenticated") return null;
  if (!auth.user.permissions.includes(permission)) {
    return (
      <main className="admin-denied">
        <p className="eyebrow">ACCESS RESTRICTED</p>
        <h1>You do not have access to this workspace</h1>
        <p>
          This account does not have the platform permission required to open
          the Admin workspace. Access is determined by server-issued
          permissions, not by a client-side role selector.
        </p>
        <Link to="/">Return to Events</Link>
      </main>
    );
  }

  return children;
}
