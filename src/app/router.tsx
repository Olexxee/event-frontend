import { createBrowserRouter } from "react-router-dom";
import { OrganizerLayout } from "./layouts/OrganizerLayout";
import { PlatformLayout } from "./layouts/PlatformLayout";
import { HomePage } from "./pages/HomePage";
import { PlaceholderPage } from "./pages/PlaceholderPage";

export const router = createBrowserRouter([
  {
    element: <PlatformLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "events", element: <PlaceholderPage title="Discover events" description="Event discovery will connect to the public Events API in the next delivery phase." /> },
      { path: "events/:eventId", element: <PlaceholderPage title="Event details" description="Public event details will be implemented against the backend contract." /> },
      { path: "vybe/*", element: <PlaceholderPage title="Vybe" description="Vybe is planned as a staged experiences module." /> },
      { path: "connect/*", element: <PlaceholderPage title="Connect" description="Connect is reserved for a later phase." /> },
    ],
  },
  {
    path: "/organizer",
    element: <OrganizerLayout />,
    children: [
      { index: true, element: <PlaceholderPage title="Organizer overview" description="The organizer workspace shell is ready. Organizer operations will follow after identity and organization contracts are confirmed." /> },
    ],
  },
  { path: "*", element: <PlaceholderPage title="Page not found" description="The page you requested does not exist." /> },
]);
