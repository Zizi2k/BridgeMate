# BridgeMate UI Refactor Instructions

## Primary objective

- Preserve the existing BridgeMate product behavior and domain features. The task is a full UI refactor, not a product rewrite: do not remove, weaken, or silently change existing features, permissions, validation, API contracts, or persistence behavior.
- Before changing a feature's UI, trace its current user flow and API usage. Keep the refactor compatible with the current Next.js App Router, MySQL/Drizzle backend, and existing deployments.
- Prefer incremental, reviewable changes that keep desktop and mobile behavior usable throughout the refactor.

## UI architecture

- Build distinct desktop and mobile UI shells/layouts. They may share domain logic, data hooks, and small reusable controls, but do not force both form factors through one layout that only shrinks at a breakpoint.
- Keep presentation components separate from page orchestration and domain/service logic. Use feature-oriented folders where useful; pages should compose feature screens and shells rather than contain large amounts of UI, request, or business-rule code.
- Put reusable primitive controls in a shared UI layer, feature-specific visual components beside their feature, and API/domain operations in services or feature data modules. Do not duplicate business rules in components.
- Reuse existing API endpoints and server-side authorization. Redux Toolkit is for client-side state/cache and request lifecycle; it is not a replacement for server validation, authorization, or the database as source of truth. Invalidate or update cached data after mutations and handle stale/error/loading states.

## Component and styling standards

- Use shadcn/ui components for common controls such as buttons, inputs, selects, search fields, dialogs, dropdowns, and menus. Initialize/configure shadcn/ui for this existing Next.js project before adding generated components; follow the official existing-project setup and add only the components needed.
- Use custom-styled, accessible controls throughout. Avoid browser-native-looking widgets and unstyled native UI. Preserve keyboard access, focus visibility, labels, validation feedback, and screen-reader semantics when building custom controls. Native HTML primitives may remain underneath when required for semantics or accessibility, but their appearance must fit the custom design system.
- Write component styles as SCSS modules (`*.module.scss`). Keep global CSS limited to resets, fonts, theme tokens, and app-wide foundations. Do not introduce new global feature styles.
- Use Iconify icons consistently. Do not use emoji as icons, labels, or decorative substitutes. Keep icon sizing and stroke/fill treatment consistent through shared wrappers where appropriate.
- Use `rem` and `em` for typography and most spacing/sizing; use `vw`/`svw` for fluid viewport-driven layout where appropriate. Avoid hard-coded `px` values except where a browser/API requires a pixel value (for example, a canvas/image processing boundary) or a documented one-pixel hairline.
- Implement a custom scrollbar that follows the active theme and degrades gracefully where scrollbar styling is unsupported.

## Design system and themes

- Support light and dark themes across the complete application, including dialogs, menus, tables, forms, empty/loading/error states, and scrollbars.
- Light theme: white or warm-white surfaces with a restrained moss/forest-green accent palette.
- Dark theme: charcoal surfaces centered on `#181818`, with readable white/light text and accessible contrast.
- Choose and document semantic design tokens for primary, secondary, accent, surface, border, text, muted text, success, warning, and danger colors. The primary color may vary by theme; keep its use consistent and verify contrast for text and interactive states.
- Avoid emoji and avoid introducing unrelated visual styles between features. Desktop and mobile should feel like the same product while using layouts appropriate to each device.

## Collaboration and agents

- Do not add or delegate work to agents unless the user has first been asked whether agents are needed and has explicitly agreed. Ask the user before each new agent/delegation decision; do not infer approval from this file or from a previous unrelated approval.

## Completion expectations

- Keep this refactor focused on UI architecture, interaction, responsive behavior, and visual styling while retaining the existing feature set.
- When asked to implement changes, report the areas changed and the checks actually performed. Do not claim checks that were not run.
