# SOCIALY Frontend

SOCIALY is a production-oriented, Instagram-inspired social frontend built with React, TypeScript, Vite, Tailwind CSS, React Router, Axios, Zustand, Motion, Lucide, React Hook Form, and Zod.

The application is API-only. It does not ship mock users, posts, comments, analytics, or simulated mutations. Every screen reads from and writes to the backend described in [API_CONTRACT.md](./API_CONTRACT.md).

## Requirements

- Node.js 20 or newer (developed with Node 24)
- npm 10 or newer
- A running SOCIALY API with credentialed CORS enabled

## Setup

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

On macOS or Linux:

```bash
npm install
cp .env.example .env
npm run dev
```

The development server runs at `http://localhost:5173`.

## Environment Variables

Create `.env` from `.env.example`:

```dotenv
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

- `VITE_API_URL`: API base URL including the `/api` prefix. Defaults to `/api` when omitted.
- `VITE_SOCKET_URL`: Socket.IO origin. Required for realtime messages, notifications and audio/video calls; those features are disabled without it.
- Never place secrets, private keys, or server credentials in `VITE_` variables. Vite exposes them to the browser.
- Calls additionally require HTTPS in production and a TURN server configured on the backend. The backend serves ICE configuration and never exposes TURN secrets.

For cross-origin API deployments, the backend must allow the frontend origin, credentials, `Content-Type`, and `X-Requested-With`.

## Scripts

```bash
npm run dev        # Start Vite
npm run build      # Typecheck and create dist/
npm run preview    # Preview the production build
npm run typecheck  # TypeScript project build with no emit
npm run lint       # ESLint with zero-warning enforcement
```

Run all quality gates before deployment:

```bash
npm run typecheck
npm run lint
npm run build
```

## Routes

Public and authentication routes:

- `/` - session splash and redirect
- `/login`
- `/register`
- `/forgot-password`
- `/reset-password`
- `/verify-email`
- `/admin/login`

Authenticated routes:

- `/home` - feed
- `/explore`
- `/search`
- `/profile/:username`
- `/post/:postId`
- `/notifications`
- `/create`
- `/saved`
- `/settings`
- `/settings/edit-profile`
- `/settings/privacy`
- `/settings/security`

Admin routes, restricted to `admin` and `super_admin`:

- `/admin/dashboard`
- `/admin/users`
- `/admin/posts`
- `/admin/reports`
- `/admin/analytics`
- `/admin/settings`

Unknown paths render a styled not-found page. Route-level code splitting keeps feature pages out of the initial bundle.

## Architecture

```text
src/
  components/    UI, auth, post, profile, layout, settings, and admin components
  config/        Environment and application limits
  hooks/         Cursor and page query helpers, debounce, intersection, media queries
  layouts/       App, auth, settings, and admin shells
  pages/         Public, authenticated, settings, and admin pages
  routes/        Route guards and scroll restoration
  schemas/       Zod form and API validation schemas
  services/      Axios API clients and realtime client
  store/         Zustand auth, UI, toast, and notification state
  types/         Shared API, user, post, admin, settings, and notification types
  utils/         API error normalization, date, number, and class helpers
```

### Authentication

- Authentication is cookie-based. The frontend calls the API with `withCredentials: true` and never writes access or refresh tokens to `localStorage`.
- A protected request that receives `401` triggers one `POST /auth/refresh` retry. If refresh fails, the session is cleared and the app returns to sign-in.
- `RequireAuth` gates member routes. `RequireAdmin` gates the admin console. `GuestOnly` keeps authenticated users out of member auth pages. `AdminGuestOnly` initializes the session before showing the admin sign-in form and redirects authenticated users appropriately.
- Session initialization is centralized in the auth store and guarded by an `initialized` flag.

### Data Fetching and Mutations

- All HTTP calls live in `src/services/*`.
- Cursor pages use `useCursorQuery`; page-based admin lists use `usePagedQuery`.
- Mutations update local state only after a successful API response. There are no optimistic fake counters or mock success paths.
- `UnavailableNotice` handles `404` and `501` responses for backend features that are not implemented yet.

### Audio and Video Calls

- The two call buttons in the DM header start a one-to-one WebRTC call. The microphone/camera is acquired before `POST /calls`, so a denied permission never rings the other person.
- `CallProvider` is mounted in `AppLayout`, which makes the incoming-call screen global across authenticated pages. The call store owns the `RTCPeerConnection`, local/remote streams, mute/camera/facing controls, duration timer and cleanup.
- Signaling uses the existing Socket.IO namespace through `call:signal`; the server derives and authorizes the peer. Lifecycle events are `call:incoming`, `call:accepted` and `call:ended`.
- The UI shows `Calling…`/`Ringing…`, then `Connecting…`. It switches to the in-call timer only after the peer connection reports `connected`, and surfaces `Reconnecting…` during ICE recovery.
- Ended calls appear as `kind: "call"` bubbles in the thread with direction, outcome and duration; missed calls also appear in Notifications.
- Closing or reloading the tab ends the call with a `keepalive` request. Socket reconnects recover the authoritative call state from `GET /calls/:id`.

### Web Push and PWA

- `public/sw.js` is the service worker for Web Push. It shows notifications with the payload icon/badge, handles call vibration and `requireInteraction`, opens the payload's deep link on click, and re-subscribes on `pushsubscriptionchange`.
- `public/manifest.webmanifest` plus the PNG icons (`icon-192`, `icon-512`, maskable variants, `apple-touch-icon`, `badge-96`) provide install metadata. `index.html` includes the manifest, Apple touch icon, and iOS standalone meta tags.
- Push permission is requested only after an explicit enable action in onboarding or notification settings; the app never prompts on login. `PushOnboarding` explains the benefit and an iOS user can dismiss it for seven days.
- `PushAccountBinding` in `App.tsx` registers the worker, re-binds an existing browser subscription to the active account, and repairs it on `visibilitychange` or a `PUSH_SUBSCRIPTION_CHANGED` worker message.
- Notification settings list registered devices, send a test push, and expose `push`, `messages`, `calls`, `likes`, `comments`, `follows`, `mentions` and `stories` preferences.
- iOS 16.4+ only delivers Web Push to a Home Screen web app. The settings and onboarding screens detect a normal iOS tab and show the Share → Add to Home Screen → Open as Web App steps. Android Chrome and desktop browsers subscribe directly.
- `vercel.json` serves `/sw.js` with `Cache-Control: max-age=0` and `Service-Worker-Allowed: /`, and sends the manifest with `application/manifest+json`.

### UI and Accessibility

- Tailwind CSS powers the responsive light/dark design system.
- Motion is used for route, dialog, and list transitions.
- Interactive controls have focus-visible styles and accessible labels.
- Loading, empty, error, unavailable, and retry states are implemented throughout.

## Error Handling

- API errors are normalized by `src/utils/api-error.ts`.
- Form-level errors are rendered with `FormAlert`; field validation uses React Hook Form and Zod.
- A global error boundary catches unexpected render errors.
- A toast layer reports transient successes and failures.
- The UI shows backend-provided messages when available and avoids leaking stack traces.

## Deployment

The project is configured for Vercel with `vercel.json`.

1. Import the repository into Vercel.
2. Set `VITE_API_URL` to the production API URL, including `/api`.
3. Set `VITE_SOCKET_URL` to the persistent Socket.IO host. Realtime messaging, notifications and calls are disabled when it is empty; Vercel serverless functions cannot host the socket or WebRTC signaling.
4. Deploy. `npm run build` emits `dist/`, and all non-file routes rewrite to `index.html` for client-side routing. Serve over HTTPS so camera/microphone permissions and Web Push work.
5. Confirm `/manifest.webmanifest`, `/sw.js`, the icon files, and the VAPID public key from `GET /api/push/public-key` load on the deployed domain. On iOS, install the app to the Home Screen before enabling notifications.

The same build can be hosted on any static host with an SPA fallback to `index.html`. Ensure the API allows the production frontend origin with credentials.

Background delivery after the browser is fully closed cannot be verified by the local typecheck/lint/build gates; test it on real Android and iOS hardware against the HTTPS deployment.

## API Contract

See [API_CONTRACT.md](./API_CONTRACT.md) for endpoint paths, request and response envelopes, pagination shapes, authentication behavior, admin contracts, realtime events, and availability handling.

## Notes

- The frontend intentionally does not fabricate data when an endpoint is missing. Unavailable features show an explicit notice.
- Uploads accept JPEG, PNG, and WebP images up to 10 MB through the create-post flow.
- The admin console disables self-demotion and role changes for `super_admin` accounts to prevent accidental lockout.
