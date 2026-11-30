import { createBrowserRouter } from "react-router-dom";
import { OrganizerLayout } from "./layouts/OrganizerLayout";
import { PlatformLayout } from "./layouts/PlatformLayout";
import { RequireAuth } from "./guards/RequireAuth";
import { HomePage } from "./pages/HomePage";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { EventDetailsPage, EventDiscoveryPage } from "../modules/events/EventsPages";
import { AccountPage, AuthPage, VerifyEmailPage, ForgotPasswordPage, ResetPasswordPage } from "../modules/identity/IdentityPages";
import { OrganizerApplicationsPage, OrganizerOverviewPage } from "../modules/organizer/OrganizerPages";
import { OrganizationWorkspaceLayout } from "../modules/organizer/OrganizationWorkspaceLayout";
import { ManagedEventsPage } from "../modules/organizer/ManagedEventsPage";
import { EventEditorPage } from "../modules/organizer/EventEditorPage";

export const router = createBrowserRouter([
  { element: <PlatformLayout />, children: [
    { index: true, element: <HomePage /> },
    { path: "events", element: <EventDiscoveryPage /> },
    { path: "events/:eventId", element: <EventDetailsPage /> },
    { path: "login", element: <AuthPage mode="login" /> },
    { path: "register", element: <AuthPage mode="register" /> },
    { path: "account", element: <AccountPage /> },
    { path: "verify-email", element: <VerifyEmailPage /> },
    { path: "forgot-password", element: <ForgotPasswordPage /> },
    { path: "reset-password", element: <ResetPasswordPage /> },
    { path: "vybe/*", element: <PlaceholderPage title="Vybe" description="Vybe is planned as a staged experiences module." /> },
    { path: "connect/*", element: <PlaceholderPage title="Connect" description="Connect is reserved for a later phase." /> },
  ] },
  { path: "/organizer", element: <RequireAuth><OrganizerLayout /></RequireAuth>, children: [
    { index: true, element: <OrganizerOverviewPage /> },
    { path: "applications", element: <OrganizerApplicationsPage /> },
    { path: ":organizationId", element: <OrganizationWorkspaceLayout />, children: [
      { index: true, element: <ManagedEventsPage /> },
      { path: "events/new", element: <EventEditorPage mode="create" /> },
      { path: "events/:eventId/edit", element: <EventEditorPage mode="edit" /> },
    ] },
  ] },
  { path: "*", element: <PlaceholderPage title="Page not found" description="The page you requested does not exist." /> },
]);
