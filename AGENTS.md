<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:theme-reference-rules -->
# Theme Reference (Light, Nature-Forward)

Use semantic CSS tokens in `app/globals.css` as the source of truth for styling.

- Keep `tailwind.cssVariables` set to `true` in `components.json`.
- Prefer semantic utilities in components: `bg-background`, `text-foreground`, `bg-primary`, `text-primary-foreground`, `border-border`, `ring-ring`.
- Keep the default experience relatively light, with earthy green and warm neutral accents.
- Adjust only token values in `:root` / `.dark` whenever possible instead of hardcoded utility colors.
- Use `--radius` as the base token and keep derived radius tokens in `@theme inline`.
- For new design tokens, define both light and dark values and expose them in `@theme inline`.

Current palette direction:

- Primary (forest): `#3B6D11`-adjacent in OKLCH.
- Secondary/muted: warm neutral leaf/sand tones.
- Background/card: bright, readable, and low-contrast textured where helpful.
<!-- END:theme-reference-rules -->

## Event management

- Event and registration data is Prisma-backed. Keep capacity checks, waitlist promotion, cancellation, and check-in inside the transaction helpers in `lib/events/registration.ts`; those operations lock the event row to serialize concurrent changes.
- Keep organizer authorization in server routes and reuse `Permissions`. `MAINTAINER` and `ADMIN` can manage events and attendee data; only `ADMIN` can delete events.
- RVU-only registration requires a verified session and an exact domain listed in `RVU_EMAIL_DOMAINS`. Leave the setting empty until the institution's approved domain list is supplied; an empty list intentionally fails closed.
- Keep attendee exports private, filtered, formula-safe, and audit logged. Do not expose registration records through public event pages or APIs.
- Event email delivery uses the shared SMTP transport in `lib/email.ts`; failures should be logged without undoing a successful registration.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
