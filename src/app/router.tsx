import { createBrowserRouter } from "react-router-dom";
import { OrganizerLayout } from "./layouts/OrganizerLayout";
import { PlatformLayout } from "./layouts/PlatformLayout";
import { RequireAuth } from "./guards/RequireAuth";
import { HomePage } from "./pages/HomePage";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { EventDetailsPage, EventDiscoveryPage } from "../modules/events/EventsPages";
import { VybeDiscoveryPage } from "../modules/vybe/VybeDiscoveryPage";
import { VybeOfferingDetailsPage } from "../modules/vybe/VybeOfferingDetailsPage";
import { VybeProviderWorkspacePage } from "../modules/vybe/VybeProviderWorkspacePage";
import { VybeOfferingEditorPage } from "../modules/vybe/VybeOfferingEditorPage";
import { AccountPage, AuthPage, VerifyEmailPage, ForgotPasswordPage, ResetPasswordPage } from "../modules/identity/IdentityPages";
import { OrganizerApplicationsPage, OrganizerOverviewPage } from "../modules/organizer/OrganizerPages";
import { OrganizationWorkspaceLayout } from "../modules/organizer/OrganizationWorkspaceLayout";
import { ManagedEventsPage } from "../modules/organizer/ManagedEventsPage";
import { EventEditorPage } from "../modules/organizer/EventEditorPage";
import { OrganizerToolPage } from "../modules/organizer/OrganizerToolPages";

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
    { path: "vybe", element: <VybeDiscoveryPage /> },
    { path: "vybe/:offeringId", element: <VybeOfferingDetailsPage /> },
    { path: "connect/*", element: <PlaceholderPage title="Connect" description="A future connection layer shaped around shared real-world experiences. Its purpose, privacy and safety boundaries are still being defined." /> },
  ] },
  { path: "/organizer", element: <RequireAuth><OrganizerLayout /></RequireAuth>, children: [
    { index: true, element: <OrganizerOverviewPage /> },
    { path: "applications", element: <OrganizerApplicationsPage /> },
    { path: ":organizationId", element: <OrganizationWorkspaceLayout />, children: [
      { index: true, element: <ManagedEventsPage /> },
      { path: "events/new", element: <EventEditorPage mode="create" /> },
      { path: "events/:eventId/edit", element: <EventEditorPage mode="edit" /> },
      { path: "vybe", element: <VybeProviderWorkspacePage /> },
      { path: "vybe/offerings/new", element: <VybeOfferingEditorPage mode="create" /> },
      { path: "vybe/offerings/:offeringId/edit", element: <VybeOfferingEditorPage mode="edit" /> },
      { path: "access", element: <OrganizerToolPage tool="access" /> },
      { path: "ticketing", element: <OrganizerToolPage tool="ticketing" /> },
      { path: "operations", element: <OrganizerToolPage tool="operations" /> },
      { path: "settings", element: <OrganizerToolPage tool="settings" /> },
    ] },
  ] },
  { path: "*", element: <PlaceholderPage title="Page not found" description="The page you requested does not exist." /> },
]);
