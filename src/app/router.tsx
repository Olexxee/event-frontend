import { createBrowserRouter } from "react-router-dom";
import { OrganizerLayout } from "./layouts/OrganizerLayout";
import { PlatformLayout } from "./layouts/PlatformLayout";
import { RequireAuth } from "./guards/RequireAuth";
import { RequirePlatformPermission } from "./guards/RequirePlatformPermission";
import { AdminLayout } from "./layouts/AdminLayout";
import { AdminOverviewPage } from "../modules/admin/AdminOverviewPage";
import { AdminReviewQueuesPage } from "../modules/admin/AdminReviewQueuesPage";
import { AdminProviderShowcaseReviewPage } from "../modules/admin/AdminProviderShowcaseReviewPage";
import { HomePage } from "./pages/HomePage";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { EventDetailsPage, EventDiscoveryPage } from "../modules/events/EventsPages";
import { VybeDiscoveryPage } from "../modules/vybe/VybeDiscoveryPage";
import { VybeOfferingDetailsPage } from "../modules/vybe/VybeOfferingDetailsPage";
import { VybeProviderWorkspacePage } from "../modules/vybe/VybeProviderWorkspacePage";
import { ProviderEntityWorkspacePage } from "../modules/vybe/ProviderEntityWorkspacePage";
import { ProviderEntityApplicationsPage } from "../modules/vybe/ProviderEntityApplicationsPage";
import { ProviderShowcasePage } from "../modules/vybe/ProviderShowcasePage";
import { AccountPage, AuthPage, VerifyEmailPage, ForgotPasswordPage, ResetPasswordPage } from "../modules/identity/IdentityPages";
import { OrganizerApplicationsPage, OrganizerOverviewPage } from "../modules/organizer/OrganizerPages";
import { OrganizationWorkspaceLayout } from "../modules/organizer/OrganizationWorkspaceLayout";
import { ManagedEventsPage } from "../modules/organizer/ManagedEventsPage";
import { OrganizationDashboardPage } from "../modules/organizer/OrganizationDashboardPage";
import { EventEditorPage } from "../modules/organizer/EventEditorPage";
import { EventDraftPreviewPage } from "../modules/organizer/EventDraftPreviewPage";
import { OrganizerToolPage } from "../modules/organizer/OrganizerToolPages";
import { GuestAccessPage } from "../modules/organizer/GuestAccessPage";
import { TicketingWorkspacePage } from "../modules/organizer/TicketingWorkspacePage";
import { CustomerOrdersPage, CustomerTicketsPage } from "../modules/events/CustomerCommercePages";

export const router = createBrowserRouter([
  { element: <PlatformLayout />, children: [
    { index: true, element: <HomePage /> },
    { path: "events", element: <EventDiscoveryPage /> },
    { path: "events/:eventId", element: <EventDetailsPage /> },
    { path: "login", element: <AuthPage mode="login" /> },
    { path: "register", element: <AuthPage mode="register" /> },
    { path: "account", element: <AccountPage /> },
    { path: "account/orders", element: <CustomerOrdersPage /> },
    { path: "account/tickets", element: <CustomerTicketsPage /> },
    { path: "verify-email", element: <VerifyEmailPage /> },
    { path: "forgot-password", element: <ForgotPasswordPage /> },
    { path: "reset-password", element: <ResetPasswordPage /> },
    { path: "vybe", element: <VybeDiscoveryPage /> },
    { path: "vybe/provider", element: <RequireAuth><ProviderEntityWorkspacePage /></RequireAuth> },
    { path: "vybe/provider/:providerEntityId/applications", element: <RequireAuth><ProviderEntityApplicationsPage /></RequireAuth> },
    { path: "vybe/provider/:providerEntityId/showcase", element: <RequireAuth><ProviderShowcasePage /></RequireAuth> },
    { path: "vybe/:offeringId", element: <VybeOfferingDetailsPage /> },
    { path: "connect/*", element: <PlaceholderPage title="Connect" description="A future connection layer shaped around shared real-world experiences. Its purpose, privacy and safety boundaries are still being defined." /> },
  ] },
  { path: "/admin", element: <RequireAuth><RequirePlatformPermission permission="platform:admin:read"><AdminLayout /></RequirePlatformPermission></RequireAuth>, children: [
    { index: true, element: <AdminOverviewPage /> },
    { path: "reviews", element: <AdminReviewQueuesPage /> },
    { path: "vybe-showcase", element: <RequirePlatformPermission permission="platform:vybe:providers:review"><AdminProviderShowcaseReviewPage /></RequirePlatformPermission> },
  ] },
  { path: "/organizer", element: <RequireAuth><OrganizerLayout /></RequireAuth>, children: [
    { index: true, element: <OrganizerOverviewPage /> },
    { path: "applications", element: <OrganizerApplicationsPage /> },
    { path: ":organizationId", element: <OrganizationWorkspaceLayout />, children: [
      { index: true, element: <OrganizationDashboardPage /> },
      { path: "events", element: <ManagedEventsPage /> },
      { path: "events/new", element: <EventEditorPage mode="create" /> },
      { path: "events/:eventId/edit", element: <EventEditorPage mode="edit" /> },
      { path: "events/:eventId/preview", element: <EventDraftPreviewPage /> },
      { path: "vybe", element: <VybeProviderWorkspacePage /> },
      { path: "access", element: <GuestAccessPage /> },
      { path: "ticketing", element: <TicketingWorkspacePage /> },
      { path: "operations", element: <OrganizerToolPage tool="operations" /> },
      { path: "settings", element: <OrganizerToolPage tool="settings" /> },
    ] },
  ] },
  { path: "*", element: <PlaceholderPage title="Page not found" description="The page you requested does not exist." /> },
]);
