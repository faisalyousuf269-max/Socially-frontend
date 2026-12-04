# SOCIALY API Contract

This document describes the HTTP and realtime contract expected by the SOCIALY frontend. The frontend is API-only: it never falls back to mock data or simulated mutations.

## Conventions

- Base URL: `VITE_API_URL`, normally an origin plus `/api` (for example `https://api.example.com/api`). A relative `/api` is used when no value is provided.
- Credentials: all API requests use `withCredentials: true`. Authentication is carried by backend-managed HttpOnly cookies. The frontend never stores access or refresh tokens in `localStorage`.
- Request format: JSON unless the endpoint is explicitly marked as multipart.
- Successful response envelope:

```json
{
  "success": true,
  "data": {},
  "message": "Optional human-readable message"
}
```

- Error response body:

```json
{
  "success": false,
  "message": "Human-readable error",
  "code": "OPTIONAL_MACHINE_CODE",
  "errors": {
    "fieldName": ["Validation message"]
  }
}
```

- Pagination is cursor-based unless marked otherwise:

```json
{
  "items": [],
  "nextCursor": null,
  "hasMore": false
}
```

- Page-based admin lists use:

```json
{
  "items": [],
  "total": 0,
  "page": 1,
  "pageSize": 20,
  "totalPages": 0
}
```

- Refresh behavior: a `401` on a protected request triggers one `POST /auth/refresh` attempt. If refresh fails, the frontend clears the session and dispatches `socialy:session-expired`. Auth endpoints are excluded from automatic refresh.
- CORS must allow the frontend origin, credentials, the `Content-Type` header, and `X-Requested-With`.
- `404` and `501` are rendered as an unavailable feature notice rather than replaced with mock content.

## Authentication

| Method | Endpoint | Request | Response `data` |
| --- | --- | --- | --- |
| POST | `/auth/register` | `{ name, username, email, password }` | `{ user?, requiresEmailVerification?, message? }` |
| POST | `/auth/login` | `{ identifier, password }` | `{ user, requiresEmailVerification?, message? }` |
| POST | `/auth/admin/login` | `{ identifier, password }` | `{ user }` where `role` is `admin` or `super_admin` |
| GET | `/auth/me` | — | `{ user }` |
| POST | `/auth/refresh` | — | `{ user }` |
| POST | `/auth/logout` | — | `{ message }` |
| POST | `/auth/forgot-password` | `{ email }` | `{ message }` |
| POST | `/auth/reset-password` | `{ token, password }` | `{ message }` |
| POST | `/auth/verify-email` | `{ token }` | `{ message }` |
| POST | `/auth/resend-verification` | `{ email }` | `{ message }` |

`user` shape:

```json
{
  "id": "string",
  "name": "string",
  "username": "string",
  "email": "string",
  "avatarUrl": null,
  "bio": null,
  "role": "user",
  "emailVerified": true,
  "isPrivate": false,
  "createdAt": "ISO-8601"
}
```

## Users, Profiles, and Follows

| Method | Endpoint | Query / body | Response `data` |
| --- | --- | --- | --- |
| GET | `/users/:username` | — | `UserProfile` |
| GET | `/users/:username/posts` | `cursor?`, `limit?` | Cursor page of `Post` |
| PATCH | `/users/me` | `{ name, username, bio?, website?, avatarUrl? }` | `UserProfile` |
| GET | `/users/:username/followers` | `cursor?`, `limit?` | Cursor page of `UserSummary` |
| GET | `/users/:username/following` | `cursor?`, `limit?` | Cursor page of `UserSummary` |
| POST | `/users/:username/follow` | — | `{ followStatus, followersCount }` |
| DELETE | `/users/:username/follow` | — | `{ followStatus, followersCount }` |
| POST | `/users/:username/follow/accept` | — | `{ followStatus, followersCount }` |
| DELETE | `/users/:username/follow/request` | — | `{ followStatus, followersCount }` |
| POST | `/users/:username/block` | — | Empty success body |
| DELETE | `/users/:username/block` | — | Empty success body |
| POST | `/users/:username/report` | `{ reason }` | Empty success body |

`UserProfile` contains the `UserSummary` fields plus `bio`, `website`, `followersCount`, `followingCount`, `postsCount`, `canViewContent`, and `createdAt`. `followStatus` is one of `none`, `requested`, `following`, or `self`.

## Feed, Explore, Posts, Likes, and Comments

| Method | Endpoint | Query / body | Response `data` |
| --- | --- | --- | --- |
| GET | `/feed` | `cursor?`, `limit?` | Cursor page of `Post` |
| GET | `/explore` | `cursor?`, `limit?` | Cursor page of `Post` |
| GET | `/posts/:postId` | — | `Post` |
| POST | `/posts` | `{ caption, media: [{ url, publicId?, type, width?, height? }] }` | `Post` |
| DELETE | `/posts/:postId` | — | `{ message }` |
| POST | `/posts/:postId/report` | `{ reason }` | `{ message }` |
| POST | `/posts/:postId/like` | — | `{ isLiked, likesCount }` |
| DELETE | `/posts/:postId/like` | — | `{ isLiked, likesCount }` |
| GET | `/posts/:postId/comments` | `cursor?`, `limit?` | Cursor page of `Comment` |
| POST | `/posts/:postId/comments` | `{ text, parentId? }` | `Comment` |
| DELETE | `/posts/:postId/comments/:commentId` | — | Empty success body |
| POST | `/posts/:postId/comments/:commentId/like` | — | `Comment` |
| DELETE | `/posts/:postId/comments/:commentId/like` | — | `Comment` |

`Post`:

```json
{
  "id": "string",
  "author": "UserSummary",
  "caption": "string",
  "media": [{ "id": "string", "url": "string", "publicId": "string", "type": "image", "width": 1080, "height": 1080, "alt": "string" }],
  "hashtags": ["string"],
  "likesCount": 0,
  "commentsCount": 0,
  "isLiked": false,
  "isSaved": false,
  "commentsPreview": [],
  "createdAt": "ISO-8601",
  "updatedAt": "ISO-8601"
}
```

`Comment` includes `id`, `postId`, `author`, `text`, `parentId`, `likesCount`, `isLiked`, `createdAt`, and optional `replies`.

## Saved Posts and Collections

| Method | Endpoint | Query / body | Response `data` |
| --- | --- | --- | --- |
| GET | `/saved` | `cursor?`, `limit?`, `collectionId?` | Cursor page of `Post` |
| GET | `/saved/collections` | — | `SavedCollection[]` |
| POST | `/posts/:postId/save` | — | `{ isSaved, savesCount }` |
| DELETE | `/posts/:postId/save` | — | `{ isSaved, savesCount }` |

`SavedCollection` is `{ id, name, postCount, coverUrl }`.

## Search and Discovery

| Method | Endpoint | Query | Response `data` |
| --- | --- | --- | --- |
| GET | `/search` | `q`, `cursor?`, `limit?` | `{ users, hashtags, posts, nextCursor?, hasMore? }` |
| GET | `/search/suggestions` | `q`, `limit?` | `{ users, hashtags }` |
| GET | `/search/trending` | — | `{ hashtags, users }` |
| GET | `/search/discover` | `limit?` | `{ users, hashtags }` |

`Hashtag` is `{ name, postCount, isTrending? }`.

## Notifications

| Method | Endpoint | Query | Response `data` |
| --- | --- | --- | --- |
| GET | `/notifications` | `cursor?`, `limit?` | `{ items, nextCursor, hasMore, unreadCount }` |
| GET | `/notifications/unread-count` | — | `{ count }` |
| PATCH | `/notifications/:notificationId/read` | — | `{ message }` |
| PATCH | `/notifications/read-all` | — | `{ message }` |

`SocialNotification` contains `id`, `type` (`follow`, `like`, `comment`, `reply`, `mention`, `missed_call`), `actor`, optional `post`, optional `commentText`, optional `conversationId`, optional `callId`, `isRead`, and `createdAt`. A `missed_call` notification opens `/messages/:conversationId`.

## Uploads

| Method | Endpoint | Request | Response `data` |
| --- | --- | --- | --- |
| POST | `/uploads/authorize` | `{ filename, contentType, size, purpose }` | `{ cloudName, uploadUrl, fields, purpose, resourceType, maxBytes, maxMb, chunkSizeBytes, expiresAt }` |
| POST | `/uploads/complete` | `{ publicId, resourceType, purpose }` | `{ asset: UploadedAsset }` |
| POST | `/uploads` | `multipart/form-data` with `file` | `{ asset: UploadedAsset }` — post media, purpose `post` |
| POST | `/uploads/avatar` | `multipart/form-data` with `file` | `{ asset: UploadedAsset }` — profile picture, purpose `avatar`, images only |
| POST | `/uploads/story` | `multipart/form-data` with `file` | `{ asset: UploadedAsset }` — story media, purpose `story`, videos max 60s |
| POST | `/uploads/reel` | `multipart/form-data` with `file` | `{ asset: UploadedAsset }` — reel video, purpose `reel`, videos max 90s |

`UploadedAsset` is `{ url, publicId, width?, height?, format?, resourceType, bytes?, duration? }`. `purpose` is `post` (default), `avatar`, `story`, `reel` or `voice`; it decides the Cloudinary folder (`socialy/{posts|avatars|stories|reels|voices}/{userId}`) and the stored `Upload.purpose`. Profile pictures must use the `avatar` purpose, then the returned `url` is sent as `avatarUrl` in `PATCH /users/me`. Voice notes use the direct upload flow with purpose `voice` and an audio `contentType`. Accepted audio formats are WebM (including Opus), Ogg, MP4/M4A, MPEG, AAC and WAV, with or without `codecs` parameters; other media types are rejected with `400 UNSUPPORTED_MEDIA_TYPE`. There is no multipart `/uploads/voice` endpoint.

Media does not travel through the API. `POST /uploads/authorize` returns signed Cloudinary parameters plus the size cap for that purpose; the client posts the file to `uploadUrl` with every entry of `fields`, using 20 MB chunks (`X-Unique-Upload-Id` and `Content-Range` headers) when the file is larger than `chunkSizeBytes`. `POST /uploads/complete` then reads the asset from Cloudinary and re-checks its real size, format and duration before recording it; anything over a cap is deleted and rejected with `413 FILE_TOO_LARGE`.

Size caps: post images 20 MB, post videos 250 MB, reels 500 MB, story images 20 MB, story videos 100 MB, avatars 10 MB, voice notes 25 MB. Voice notes are limited to 5 minutes and use `resource_type: "video"` in Cloudinary. The multipart endpoints above are a compatibility relay for small files: they are limited by the hosting request-body limit (Vercel: ~4.5 MB).

Uploads do not define a `GET` route: any `GET /uploads` returns `404 ROUTE_NOT_FOUND`.

## Stories

Stories are visible for 24 hours. Every read endpoint enforces the audience on the server; a story the viewer cannot see returns `404 STORY_NOT_FOUND` (never `403`), so IDs cannot be probed.

| Method | Endpoint | Request | Response `data` |
| --- | --- | --- | --- |
| GET | `/stories/feed` | — | `{ groups: StoryGroup[] }` — own group first, then followed users with visible active stories |
| GET | `/stories/me` | — | `{ stories: Story[] }` — own active stories, newest first |
| POST | `/stories` | `{ media: { url, publicId, type }, audience, audienceUserIds? }` | `{ story }` |
| GET | `/stories/:storyId` | — | `{ story }` |
| POST | `/stories/:storyId/view` | — | `{ viewed, viewCount }` — a view is recorded once per viewer |
| GET | `/stories/:storyId/viewers` | — | `{ storyId, total, viewers: [{ ...UserSummary, viewedAt }] }` — owner only |
| DELETE | `/stories/:storyId` | — | `{ message }` — owner only |
| GET | `/stories/close-friends` | — | `{ users: UserSummary[] }` |
| POST | `/stories/close-friends/:username` | — | `{ user }` |
| DELETE | `/stories/close-friends/:username` | — | `{ message }` |

`Story`: `{ id, author, media: { url, publicId, type, width, height, duration }, isOwner, viewedByMe, audience?, audienceUserIds?, viewCount?, createdAt, expiresAt }`. `audience` and `viewCount` are only returned to the owner.

`StoryGroup`: `{ user, isOwn, hasUnseen, latestAt, stories: Story[] }`. `hasUnseen` is true when the viewer has not opened at least one story in the group.

`audience` is `public`, `close_friends` or `selected`. Public stories follow account visibility (private accounts require an accepted follow). `close_friends` is limited to the author's close friends list; `selected` is limited to `audienceUserIds`. Close friends must share a follow relationship with the owner.

Story media must be uploaded first with `POST /uploads/story`; `POST /stories` rejects media the caller does not own (`MEDIA_NOT_OWNED`). Videos longer than 60 seconds are rejected with `STORY_TOO_LONG`. Expired stories are excluded from feeds and return `404`.

## Direct Messages

Conversations are 1:1. Messaging is limited to people with a follow relationship (either direction), and blocked accounts cannot exchange messages. Every endpoint checks conversation membership; non-members receive `404 CONVERSATION_NOT_FOUND`.

| Method | Endpoint | Request | Response `data` |
| --- | --- | --- | --- |
| GET | `/messages/conversations` | `search?` | `{ conversations: ConversationSummary[] }` |
| POST | `/messages/conversations` | `{ userId }` | `{ conversation }` (idempotent per pair) |
| GET | `/messages/recipients` | `q?`, `limit?` | `{ users: UserSummary[] }` — followers + following |
| GET | `/messages/conversations/:conversationId/messages` | `cursor?`, `limit?` | `{ items, nextCursor, hasMore }` (chronological, newest page) |
| POST | `/messages/conversations/:conversationId/messages` | `{ text }`, `{ postId, text? }`, or `{ audioPublicId, text? }` | `{ message }` |
| POST | `/messages/conversations/:conversationId/read` | — | `{ updated, unreadCount: 0 }` |
| POST | `/messages/conversations/:conversationId/unread` | — | `{ unreadCount }` — clears the latest read receipt |
| PATCH | `/messages/conversations/:conversationId/preferences` | `{ muteMessages?, muteCalls? }` | `{ preferences }` |
| GET | `/messages/unread-count` | — | `{ count }` |
| POST | `/messages/share` | `{ postId, recipientIds: [], text? }` | `{ sent, results }` |

`ConversationSummary` is `{ id, user: UserSummary, lastMessage: { text, kind, senderId, createdAt } | null, unreadCount, preferences: { muteMessages, muteCalls, muted }, updatedAt }`. Mute preferences are stored per account and conversation in `ConversationPreference`; they silence message push/popups (`muteMessages`) and incoming/missed call alerts (`muteCalls`) without blocking delivery.

`Message` is `{ id, conversationId, senderId, isMine, kind: "text" | "post" | "call" | "voice", text, post: SharedPostPreview | null, audio: VoiceMessageAsset | null, call: CallLogSummary | null, status: "sent" | "delivered" | "read", readAt, createdAt }`. `SharedPostPreview` is `{ id, author, caption, media: [{ url, type, width, height }], createdAt }` and always references the existing post — shared content is never copied. `VoiceMessageAsset` is `{ url, playbackUrl, mimeType, publicId, duration, format, bytes }`; `audioPublicId` must reference a verified voice upload owned by the sender, otherwise the send is rejected with `VOICE_MESSAGE_NOT_FOUND`. The stored `url` is the original recording format; `playbackUrl` is the Cloudinary MP3 derivative (`mimeType: "audio/mpeg"`) and is what the player must use, because it works across Chrome, Safari and installed PWAs even when the recording is WebM/Opus. For older messages that predate `playbackUrl`, replace the delivery extension with `.mp3`. A message may be audio-only or audio plus text, but cannot combine `postId` and `audioPublicId`. `CallLogSummary` is `{ id, type, direction, outcome, answeredAt, endedAt, durationSeconds }`; call log messages are already read and never increment the unread badge.

Sharing validates that the sender can view the post and that every recipient can view it (`400 SHARED_CONTENT_FORBIDDEN`). Reels are not a separate model in this codebase; video posts are shared through the same post reference.

Realtime (Socket.IO namespace `/notifications`, authenticated by the same cookies): `message:new` with `{ conversationId, message, senderId, sender, mutedMessages, preview }` (the message is serialized from the recipient's perspective; `preview` is empty when message previews are disabled), and `messages:read` with `{ conversationId, readerId, readAt }`.

## Audio and Video Calls

One-to-one WebRTC calls live inside an existing DM conversation. Starting a call requires the same follow relationship and block checks as messaging. A call record is persisted before the recipient is rung, and the `Call` model's partial unique index allows at most one live call per account, which prevents duplicate and parallel calls.

| Method | Endpoint | Request | Response `data` |
| --- | --- | --- | --- |
| GET | `/calls/ice-servers` | — | `{ iceServers, turnEnabled, expiresAt }` |
| GET | `/calls/active` | — | `{ call: CallSession \| null }` |
| POST | `/calls` | `{ conversationId, type: "audio" \| "video" }` | `{ call }` — `201`, `409 CALL_BUSY` when either account is busy |
| GET | `/calls/:callId` | — | `{ call }` — participants only |
| POST | `/calls/:callId/accept` | — | `{ call }` — callee only, ringing → active |
| POST | `/calls/:callId/decline` | — | `{ call }` — callee only, ringing → declined |
| POST | `/calls/:callId/cancel` | — | `{ call }` — caller only, ringing → cancelled |
| POST | `/calls/:callId/end` | — | `{ call }` — either participant; cancels/declines while ringing or completes an active call |

`CallSession` is `{ id, conversationId, type, status: "ringing" | "active" | "ended", outcome: "completed" | "missed" | "declined" | "cancelled" | "interrupted" | "failed" | null, direction, caller, callee, answeredAt, endedAt, durationSeconds, createdAt, expiresAt, canAnswer, canCancel, canEnd, calleeOnline? }`. `calleeOnline` is a best-effort, process-local hint from the socket server.

Unanswered calls expire after `CALL_RING_TIMEOUT_SECONDS` (default 45). Timeouts are finalized by an in-process timer where available and lazily on every call read, so they still complete on serverless deployments; `npm run calls:cleanup` handles periodic cleanup. A call whose participants lose every socket connection is ended after `CALL_DISCONNECT_GRACE_SECONDS` (default 60), allowing mobile background reconnects.

Every ended call writes a `kind: "call"` message into the conversation. Ending never relies on the client having connected: the UI shows `Connecting…` until `RTCPeerConnection.connectionState` is `connected`, then starts the duration timer. Missed calls (including a call the caller cancelled before answer) create a `missed_call` notification for the recipient.

Signaling uses the existing authenticated `/notifications` namespace and the same user rooms as messages:

- Server → callee: `call:incoming` with `{ call }`.
- Server → caller: `call:accepted` with `{ callId, conversationId, answeredAt }`.
- Server → both: `call:ended` with `{ callId, conversationId, outcome, durationSeconds, answeredAt, endedAt, endedBy }`.
- Client → server: `call:signal` with `{ callId, type: "offer" | "answer" | "ice-candidate" | "rejoin", payload }` and an acknowledgement `{ ok, error? }`. The server derives the peer from the active `Call` record; a client cannot address another user or signal a call it is not in. Messages are relayed as `call:signal` with `{ callId, type, from, payload }`.

WebRTC ICE configuration is served by `GET /calls/ice-servers`. `TURN_URLS` plus either static `TURN_USERNAME`/`TURN_PASSWORD` or a coturn-compatible `TURN_SECRET` is required for production; when `TURN_SECRET` is set the API issues short-lived HMAC credentials and never exposes the secret. A public STUN server alone is not sufficient for NAT-restricted mobile networks. `turnEnabled: false` in the response means the deployment is STUN-only.

## Web Push

Standards-based Web Push (VAPID + Push API). The browser registers `/sw.js`, subscribes with the server's public VAPID key, and POSTs the subscription. Private keys never leave the backend.

| Method | Endpoint | Request / query | Response `data` |
| --- | --- | --- | --- |
| GET | `/push/public-key` | — | `{ enabled, publicKey }` — public |
| GET | `/push/subscriptions` | `endpoint?` | `{ devices: PushDevice[], enabled }` |
| POST | `/push/subscriptions` | `{ endpoint, expirationTime, keys: { p256dh, auth }, deviceLabel? }` | `{ device: PushDevice }` |
| DELETE | `/push/subscriptions/:subscriptionId` | — | `{ message }` |
| DELETE | `/push/subscriptions` | `endpoint` | `{ message }` |
| POST | `/push/test` | — | `{ sent, failed, removed, skipped }` |

`PushDevice` is `{ id, deviceLabel, platform, browser, createdAt, lastUsedAt, isCurrent }`. Endpoints and encryption keys are never returned after registration.

Permissions are requested only when the user enables notifications. One browser endpoint is bound to the active account and session; switching accounts re-registers it for the new account, and logout/session revocation/account deletion removes it. Delivery respects `NotificationPreferences.push` and the per-category flags, sends for likes, comments, replies, mentions, follows, new messages, missed calls and new stories, and skips a message push while that conversation is open on a connected client (`conversation:focus`). Call and missed-call pushes use the `calls` preference. Expired subscriptions are removed automatically.

iOS 16.4+ requires the app to be installed from Safari via Add to Home Screen; Android Chrome and desktop browsers work without installation. Push requires HTTPS (or localhost).

## User Settings

| Method | Endpoint | Request | Response `data` |
| --- | --- | --- | --- |
| GET | `/users/me/preferences` | — | `{ theme, notifications }` |
| PATCH | `/users/me/preferences` | `{ theme }` | `{ theme, notifications }` |
| GET | `/users/me/privacy` | — | `PrivacyPreferences` |
| PATCH | `/users/me/privacy` | Partial `PrivacyPreferences` | `PrivacyPreferences` |
| GET | `/users/me/notification-preferences` | — | `NotificationPreferences` |
| PATCH | `/users/me/notification-preferences` | Partial `NotificationPreferences` | `NotificationPreferences` |
| PATCH | `/users/me/password` | `{ currentPassword, newPassword }` | `{ message }` |
| GET | `/users/me/sessions` | — | `SessionInfo[]` |
| DELETE | `/users/me/sessions/:sessionId` | — | `{ message }` |
| DELETE | `/users/me/sessions` | — | `{ message }` |
| GET | `/users/me/blocked` | `cursor?`, `limit?` | Cursor page of `BlockedUser` |
| DELETE | `/users/me/blocked/:username` | — | `{ message }` |
| POST | `/users/me/deactivate` | `{ password }` | `{ message }` |
| DELETE | `/users/me` | `{ password, confirmation: "DELETE" }` | `{ message }` |

`PrivacyPreferences` is `{ isPrivate, showActivityStatus, allowMentions, allowTags }`, where the last two are `everyone`, `followers`, or `nobody`.

`NotificationPreferences` is `{ email, push, likes, comments, follows, mentions, messages, calls, messagePreviews, inApp }`. `messagePreviews: false` masks message text in push bodies and in-app alerts; `inApp: false` disables the in-app message popup; conversation-level mutes are managed through the message preference endpoints above.

## Admin

All admin endpoints require an authenticated `admin` or `super_admin`.

| Method | Endpoint | Query / body | Response `data` |
| --- | --- | --- | --- |
| GET | `/admin/stats` | — | `AdminStats` |
| GET | `/admin/users` | `page?`, `search?`, `status?`, `limit?` | `AdminUserPage` |
| PATCH | `/admin/users/:userId/status` | `{ status: "active" \| "suspended" }` | `{ message }` |
| PATCH | `/admin/users/:userId/role` | `{ role: "user" \| "admin" }` | `{ message }` |
| GET | `/admin/posts` | `page?`, `search?`, `status?`, `limit?` | `AdminPostPage` |
| PATCH | `/admin/posts/:postId/hide` | — | `{ message }` |
| DELETE | `/admin/posts/:postId` | — | `{ message }` |
| GET | `/admin/reports` | `page?`, `search?`, `status?`, `limit?` | `AdminReportPage` |
| PATCH | `/admin/reports/:reportId/resolve` | — | `{ message }` |
| PATCH | `/admin/reports/:reportId/dismiss` | — | `{ message }` |
| GET | `/admin/analytics` | `range?` (default `30d`) | `AdminAnalytics` |
| GET | `/admin/settings` | — | `AdminSettings` |
| PATCH | `/admin/settings` | Partial `AdminSettings` | `AdminSettings` |

`AdminStats` includes `users`, `posts`, `reports`, and `engagement` counters. `AdminAnalytics` includes totals, a daily `series`, and `topHashtags`. `AdminSettings` includes `siteName`, `supportEmail`, `registrationOpen`, `maintenanceMode`, `maxUploadSizeMb`, and `autoModeration`.

## Realtime

Realtime is optional and enabled only when `VITE_SOCKET_URL` is set.

- Socket.IO namespace: `/notifications`
- Connection uses credentials.
- Event: `notification:new` with a `SocialNotification` payload.
- Call events: `call:incoming`, `call:accepted`, `call:ended`, and `call:signal` (see Audio and Video Calls).
- Client presence events: `conversation:focus` (conversation id) and `conversation:blur`, used to suppress push for a conversation that is already open.
- If the socket URL is blank, the frontend skips the connection and continues to use HTTP notification endpoints. Calls are disabled because they require signaling.

## Availability Notes

- `404`: the feature or record does not exist. List pages may show an unavailable notice; missing records show an error or empty state.
- `501`: the endpoint is intentionally not implemented by the backend yet. The frontend shows an unavailable notice and does not fabricate data.
- `401`: refresh is attempted once for protected endpoints; failure ends the session.
- `403`: the frontend keeps the user on the current route and shows the returned error. Admin routes additionally guard by role.
- `429`: the returned message is shown to the user; no automatic retry loop is performed.
