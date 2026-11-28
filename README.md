# Events Frontend

React + TypeScript frontend for the Events platform and its customer-facing experiences marketplace, Vybe.

## Current scope

This repository starts with the application shell and frontend engineering foundation. It does not yet implement customer journeys, authentication screens, organizer workspace, or backend API integration.

## Stack

- React 19
- TypeScript in strict mode
- Vite
- Node.js 22

## Architecture and delivery plan

- [Frontend architecture](docs/FRONTEND_ARCHITECTURE.md) — accepted layering, module boundaries, navigation, state, discovery algorithms, privacy and quality rules.
- [Frontend implementation plan](docs/FRONTEND_IMPLEMENTATION_PLAN.md) — phased delivery scope and acceptance criteria.

Locked architecture decisions:
- Hybrid navigation: shared platform navigation plus module-specific navigation.
- Location-first event discovery with manual location selection; device location is optional.
- Separate organizer workspace with its own operational layout and navigation.

## Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm run typecheck
npm run build
```

## Architecture rules

- Keep UI composition separate from domain API clients and feature workflows.
- Do not duplicate backend business rules in the browser.
- Treat the backend API and its approved contracts as the source of truth.
- Do not invent payment, booking, inventory, or authorization behavior in the frontend.
- Keep environment-specific configuration out of source control.
- Add routes and feature modules only when their user journeys are defined.
- Follow the module dependency rules in the [architecture document](docs/FRONTEND_ARCHITECTURE.md).
