# রিয়েল-টাইম Socket.IO নোটিফিকেশন সিস্টেম — পূর্ণাঙ্গ আর্কিটেকচার, অ্যাকশন-টু-রোল ম্যাট্রিক্স ও ফেজ-ভিত্তিক ইমপ্লিমেন্টেশন ডকুমেন্টেশন

> **তৈরির তারিখ:** ২৯ নভেম্বর ২০২৬  
> **আওতাভুক্ত প্রজেক্টসমূহ (৩টি রিপোজিটরি):**
> 1. **ব্যাকএন্ড:** `edu-backend` (`http://localhost:4000/api/v1`, NestJS 11 + Prisma 7 + Socket.IO 4.8 + Redis + `@nestjs/event-emitter`)
> 2. **ফ্রন্টএন্ড ১ (BHS):** `bhs-edu-frontend` (`http://localhost:3000`, Next.js 16 + Redux Toolkit + RTK Query, Forest Green থিম `#1C6440`)
> 3. **ফ্রন্টএন্ড ২ (BUTPHS):** `butphs-edu-frontend` (`http://localhost:3001`, Next.js 16 + Redux Toolkit + RTK Query, Royal Navy `#102A78` / Cerulean `#0074D9` / Gold `#C4A449` থিম)

---

## ১. নির্বাহী সারসংক্ষেপ ও বর্তমান কোডবেস অডিট (Verified Gap Analysis)

তিনটি প্রজেক্ট (`edu-backend`, `bhs-edu-frontend`, `butphs-edu-frontend`) সম্পূর্ণ অ্যানালাইসিস করে নিশ্চিত হওয়া গেছে যে ব্যাকএন্ড এবং ফ্রন্টএন্ডে নোটিফিকেশনের **প্রাথমিক কাঠামো (scaffold)** আংশিকভাবে থাকলেও **রিয়েল-টাইম ডায়নামিক সিস্টেম এখনো ইমপ্লিমেন্ট করা হয়নি** এবং বেশ কিছু গুরুতর আর্কিটেকচারাল ও সিকিউরিটি গ্যাপ রয়েছে।

### ১.১ ব্যাকএন্ড (`edu-backend`) — বর্তমানে যা আছে ও যা ঘাটতি আছে
- **ইনস্টলকৃত প্যাকেজ (`package.json`):** `@nestjs/websockets` (`^11.0.0`), `@nestjs/platform-socket.io` (`^11.0.0`), `socket.io` (`^4.8.4`), `@nestjs/event-emitter` (`^3.1.0`), `ioredis` (`^6.0.0`) ইতিমধ্যেই ইনস্টল আছে। `EventEmitterModule.forRoot()` এবং গ্লোবাল `RedisModule` (`RedisService`) `AppModule`-এ যুক্ত আছে।
- **বিদ্যমান ফাইল (`src/modules/notification/`):**
  - `notification.gateway.ts`: `namespace: '/notifications'`-এ Socket.IO গেটওয়ে তৈরি আছে (`userSockets` Map, `sendToUser`, `sendToRole`, `broadcast`)।
  - `notification.service.ts`: `createAndSend`, `getMyNotifications`, `getUnreadCount`, `markAsRead`, `markAllAsRead`।
  - `notification.controller.ts`: `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` (`JwtAuthGuard` দ্বারা সুরক্ষিত)।
- **শনাক্তকৃত গুরুতর বাগ ও গ্যাপ (Critical Gaps):**
  1. **Zero Domain Integration:** পুরো `edu-backend/src/modules/**`-এ `modules.module.ts` ছাড়া আর কোথাও (`NoticeService`, `Attendance`, `Examination`, `Finance`, `Admission`, `Academic`, `Staff`) `NotificationService` বা `NotificationGateway` ব্যবহার করা হয়নি। `EventEmitter2`-ও শুধু `auth.service.ts`-এ `'activity.log'` ইভেন্ট পাঠায়, কিন্তু কোনো `@OnEvent` লিসেনার নেই।
  2. **Shared Broadcast `isRead` বাগ:** `prisma/schema/notice-event.prisma`-এর `Notification` মডেলে ব্রডকাস্ট নোটিফিকেশন `userId = null` হিসেবে ১টি রো-তে সেভ হয়। ফলে কোনো **একজন** ইউজার `markAsRead` বা `markAllAsRead` কল করলে `isRead = true` হয়ে **সকল ইউজারের** জন্য ওই ব্রডকাস্ট পঠিত হয়ে যায়! এছাড়া `Notice.audiences` (`PUBLIC`, `ADMIN`, `TEACHER`, `PARENT`, `ACCOUNTANT`) ফিল্টারিংও `getMyNotifications`-এ নেই।
  3. **WebSocket Authentication স্পুফিং ঝুঁকি:** `notification.gateway.ts`-এ `handleConnection` কোনো JWT যাচাই না করেই `handshake.query.userId` / `auth.userId` বিশ্বাস করে এবং `join_user` / `join_role` ইভেন্টে যেকোনো ক্লায়েন্ট যেকোনো `user:<id>` বা `role:ADMIN` রুমে ঢুকে যেতে পারে!
  4. **`NotificationType` Enum অসম্পূর্ণ:** বর্তমানে `prisma/schema/enums.prisma`-তে শুধু `NOTICE`, `EVENT`, `EXAM`, `RESULT`, `ACADEMIC`, `SYSTEM` আছে—`ADMISSION`, `ATTENDANCE`, `FINANCE`, `PAYROLL`, `CERTIFICATE` নেই।
  5. **হরিজন্টাল স্কেলিং:** `@socket.io/redis-adapter` এখনো ইনস্টল বা গেটওয়েতে যুক্ত নেই, ফলে একাধিক প্রসেস/কনটেইনারে সকেট ইভেন্ট সিঙ্ক হবে না।

### ১.২ ফ্রন্টএন্ড (`bhs-edu-frontend` ও `butphs-edu-frontend`) — বর্তমানে যা আছে ও যা ঘাটতি আছে
- **কোনো `socket.io-client` নেই:** উভয় ফ্রন্টএন্ডের `package.json`-এ `socket.io-client` অনুপস্থিত।
- **API কন্ট্রাক্ট অমিল (`src/features/notifications/api/notifications.api.ts`):**
  - বর্তমানে শুধু `markNotificationRead: POST /notifications/read` মিউটেশন আছে—অথচ ব্যাকএন্ডে এই রাউটই নেই! ব্যাকএন্ডে আছে `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`।
  - ফ্রন্টএন্ডের `AppNotification` (`titleBn`, `bodyBn`) টাইপ ব্যাকএন্ডের (`title`, `message`) মডেলের সাথে মেলে না।
- **মক `/bootstrap` নির্ভরতা (`PortalLayout.tsx` ও `hybrid-base-query.ts`):**
  - `PortalLayout.tsx` লাইভ `/notifications` API কল না করে `useGetBootstrapQuery()`-এর স্ট্যাটিক মক অ্যারে থেকে `db.notifications` পড়ে।
  - `hybrid-base-query.ts`-এর `requireLiveApi` রেজেক্সে `/notifications` যুক্ত নেই!
  - **`hybrid-base-query.ts` লাইন ২৯–৩২ (`resolveAppRole`):** এখানে `'ACCOUNTANT'` রোল বাদ পড়েছে (অথচ `ThemeSync.tsx` ও `AuthPages.tsx`-এ আছে)।
  - **`hybrid-base-query.ts` লাইন ২০৫ পার্থক্য:** BHS-এ `404`/`FETCH_ERROR` হলে মক ফলব্যাক হয়, কিন্তু BUTPHS-এ `useMockApi=false` থাকলে লাইভ API এরর থ্রো করে।
- **পোর্টাল রাউট, সাইডবার ও বেল ড্রপডাউন গ্যাপ:**
  - `app/admin/notifications/page.tsx` এবং `app/accountant/notifications/page.tsx` দুই প্রজেক্টেই **অনুপস্থিত**।
  - `portal-nav.data.ts`-এ শুধু `TEACHER_NAV`-এ `/teacher/notifications` আছে; `ADMIN`, `ACCOUNTANT`, `PARENT`, `STUDENT` সাইডবারে নোটিফিকেশন লিংক নেই।
  - `portal-nav.data.ts`-এর `getCurrentNavContext` ফাংশনে `accountant` কেস বাদ পড়েছে (ব্রেডক্রাম্ব ভেঙে যায়)।
  - `src/middleware.ts`-এ `PROTECTED_PREFIXES` ও `matcher`-এ `/accountant/:path*` বাদ পড়েছে।
  - `PortalNotificationMenu.tsx`-এ outside-click / `Escape` ক্লোজ, "সব দেখুন" (`/${portal}/notifications`) লিংক, এবং ডাইনামিক সিমান্টিক ব্যাজ কালার (`bg-destructive` বনাম হার্ডকোডেড `#DF6153`) অনুপস্থিত।
  - মক সিডে (`ntf-1`) `'TEACHER'` রোলের জন্য `/admin/examinations/marks-entry` লিংক দেওয়া আছে—টিচার ক্লিক করলে `/unauthorized`-এ চলে যায়! রিয়েল সিস্টেমে **Role-Aware Link** ব্যবহার বাধ্যতামূলক।

---

## ২. ইন্ডাস্ট্রি-স্ট্যান্ডার্ড টার্গেট আর্কিটেকচার (End-to-End Architecture)

### ২.১ আর্কিটেকচারাল প্রিন্সিপলস
1. **Event-Driven Decoupling (`EventEmitter2`):** কোনো ডোমেইন সার্ভিস (`AttendanceDailyService`, `FinanceService`, `ResultProcessingService` ইত্যাদি) সরাসরি `NotificationGateway` বা `Prisma.notification` কল করবে না। প্রতিটি বিজনেস অ্যাকশন ডাটাবেজ ট্রানজ্যাকশন সফল হওয়ার **পরে** টাইপড ডোমেইন ইভেন্ট (`eventEmitter.emit('exam.results_published', payload)`) ফায়ার করবে।
2. **Normalized Master + Per-User Recipient Fan-Out:** প্রতিটি নোটিফিকেশনের মূল কনটেন্ট `Notification` টেবিলে থাকবে এবং প্রতিটি প্রাপকের জন্য `NotificationRecipient` (`userId`, `isRead`, `readAt`, `deletedAt`) রো তৈরি হবে। এতে ব্রডকাস্ট নোটিফিকেশনও **একজনের রিড স্টেট অন্যজনকে প্রভাবিত করবে না**।
3. **Zero-Trust Authenticated WebSocket Gateway:** ক্লায়েন্ট `accessToken` ছাড়া `/notifications` নেমস্পেসে কানেক্ট করতে পারবে না। গেটওয়ে হ্যান্ডশেক স্টেজেই JWT + Redis ব্ল্যাকলিস্ট (`user_logout:${sub}`) + `User.isActive` যাচাই করে সার্ভার-সাইড থেকে ইউজারকে `user:{userId}`, `role:{ROLE}`, ও ডাইনামিক `section:{sectionId}` রুমে যুক্ত করবে।
4. **Live Cache + Toast + Auto-Invalidation:** ফ্রন্টএন্ডে সকেট ইভেন্ট এলে শুধু ঘণ্টা আইকন (`🔔`) আপডেট হবে না—পাশাপাশি `sonner` টোস্ট দেখাবে, `unreadCount` + লিস্ট আপডেট করবে এবং প্রাসঙ্গিক RTK Query ট্যাগ (`Notices`, `Exams`, `Results`, `Finance`, `Attendance`, `Admissions`) ইনভ্যালিডেট করে খোলা পেজের ডাটাও রিয়েল-টাইমে রিফ্রেশ করবে।
5. **Dual-Frontend Shared Pattern (BHS + BUTPHS):** উভয় ফ্রন্টএন্ড একই API ও Socket.IO কন্ট্রাক্ট ব্যবহার করবে, এবং UI কম্পোনেন্টগুলোতে কেবল সিমান্টিক থিম টোকেন (`bg-primary`, `bg-surface`, `bg-destructive`, `border-border`, `text-foreground`) ব্যবহৃত হবে—যাতে BHS (Forest Green) ও BUTPHS (Royal Navy + Gold + Cerulean) উভয় থিম ও Light/Dark মোডে অটো-অ্যাডাপ্ট করে।

### ২.২ রিয়েল-টাইম ডেটা ফ্লো ডায়াগ্রাম

```mermaid
flowchart TD
    A["Domain Controller / Service<br/>(Admin / Teacher / Accountant / Public)"] -->|"1. DB Transaction Commit"| B["Prisma PostgreSQL"]
    A -->|"2. Emit Typed Event (After Commit)"| C["NestJS EventEmitter2"]
    C -->|"3. Async @OnEvent Listener"| D["NotificationOrchestratorService"]
    D -->|"4. Resolve Target userIds & Role Links"| B
    D -->|"5. Create Notification + NotificationRecipient rows<br/>(Idempotent via eventKey)"| B
    D -->|"6. Push Real-Time Events"| E["NotificationGateway (/notifications)<br/>JWT Auth + Redis Adapter"]
    E -->|"7a. room user:{userId} -> notification:new"| F["Next.js SocketProvider<br/>(BHS :3000 & BUTPHS :3001)"]
    E -->|"7b. domain:invalidate (optional cache sync)"| F
    F -->|"8. Prepend Cache + Unread Badge + Toast + Re-fetch Active Views"| G["PortalHeader Bell + Notifications Page"]
```

### ২.৩ ক্লায়েন্ট-সার্ভার সিকোয়েন্স ডায়াগ্রাম (Auth, Delivery & Multi-Tab Sync)

```mermaid
sequenceDiagram
    participant U1 as User Session A (Browser Tab 1)
    participant U2 as User Session B (Browser Tab 2)
    participant GW as Socket.IO Gateway (/notifications)
    participant NS as NotificationService + DB
    participant DS as Domain Service (e.g. Finance/Marks)

    U1->>GW: Connect wss://api/notifications { auth: { token: JWT } }
    GW->>GW: Verify JWT + Redis logout check + User.isActive
    GW-->>U1: Join user:{userId}, role:{ROLE} -> emit unreadCount
    DS->>NS: Emit domain event (e.g. fee.collected)
    NS->>NS: Save Notification + NotificationRecipient (isRead=false)
    NS->>GW: emitToUsers([parentUserId], 'notification:new', payload)
    GW-->>U1: 'notification:new' + updated unreadCount
    GW-->>U2: 'notification:new' + updated unreadCount
    U1->>NS: PATCH /notifications/:id/read
    NS->>GW: emitToUser(userId, 'notification:read', { id, unreadCount })
    GW-->>U2: Sync read state & badge instantly across tabs
```

---

## ৩. ডাটাবেজ স্কিমা ডিজাইন (`edu-backend/prisma/schema/`)

### ৩.১ `NotificationType` ও নতুন Enum আপগ্রেড (`enums.prisma`)
বর্তমান `NotificationType`-কে সব মডিউল কভার করার জন্য নিম্নরূপে প্রসারিত করতে হবে:

```prisma
enum NotificationType {
  NOTICE       // সাধারণ ও জরুরি নোটিশ
  EVENT        // স্কুল অনুষ্ঠান ও একাডেমিক ক্যালেন্ডার ইভেন্ট
  ADMISSION    // অনলাইন ভর্তি আবেদন ও ভর্তি কনফার্মেশন
  ATTENDANCE   // অনুপস্থিতি, দেরি ও RFID এন্ট্রি/এক্সিট সতর্কতা
  EXAM         // পরীক্ষা তৈরি, রুটিন, সিট প্ল্যান, হল ডিউটি, মার্কস ডেডলাইন
  RESULT       // ফলাফল প্রক্রিয়াকরণ, প্রকাশ ও স্থগিত (Withheld)
  FINANCE      // ফি ইনভয়েস, পেমেন্ট রসিদ, বকেয়া/মওকুফ, রসিদ বাতিল (VOID)
  PAYROLL      // স্টাফ/শিক্ষক বেতন ও ভাতা পরিশোধ
  CERTIFICATE  // প্রমোশন, ট্রান্সফার সার্টিফিকেট (TC), প্রশংসাপত্র, RFID কার্ড
  ACADEMIC     // ক্লাস রুটিন, সিলেবাস, টিচার অ্যাসাইনমেন্ট, ডিজিটাল রিসোর্স
  SYSTEM       // অ্যাকাউন্ট তৈরি, রোল পরিবর্তন, পাসওয়ার্ড/সেশন নিরাপত্তা
}

enum NotificationPriority {
  LOW
  NORMAL
  HIGH
  URGENT
}
```

### ৩.২ `Notification`, `NotificationRecipient` ও `NotificationPreference` (`notice-event.prisma`)

```prisma
model Notification {
  id           String               @id @default(uuid()) @db.Uuid
  eventKey     String?              @unique @db.VarChar(180) // ডুপ্লিকেট প্রিভেনশন (Idempotency)
  type         NotificationType     @default(NOTICE)
  priority     NotificationPriority @default(NORMAL)
  title        String               @db.VarChar(200)         // বাংলা শিরোনাম (ডিফল্ট)
  titleEn      String?              @db.VarChar(200)         // ইংরেজি শিরোনাম (ঐচ্ছিক)
  message      String                                        // বাংলা সংক্ষিপ্ত বার্তা
  messageEn    String?                                       // ইংরেজি বার্তা (ঐচ্ছিক)
  link         String?              @db.VarChar(255)         // ডিফল্ট ডিপ-লিংক
  roleLinks    Json?                                         // রোল-ভিত্তিক ডিপ-লিংক e.g. { "ADMIN": "/admin/...", "TEACHER": "/teacher/..." }
  actorId      String?              @db.Uuid               // যে ইউজার অ্যাকশনটি ট্রিগার করেছে
  targetRoles  String[]             @default([])             // অডিট ও ফিল্টারিংয়ের জন্য টার্গেট রোলসমূহ
  metadata     Json?                                         // { entityType, entityId, studentId, examId, receiptNo, amount ... }
  createdAt    DateTime             @default(now())

  actor        User?                   @relation("NotificationActor", fields: [actorId], references: [id], onDelete: SetNull)
  recipients   NotificationRecipient[]

  @@index([type, createdAt])
  @@index([createdAt])
}

model NotificationRecipient {
  id             String       @id @default(uuid()) @db.Uuid
  notificationId String       @db.Uuid
  userId         String       @db.Uuid
  resolvedLink   String?      @db.VarChar(255) // প্রাপকের রোল অনুযায়ী নির্দিষ্ট লিংক
  isRead         Boolean      @default(false)
  readAt         DateTime?
  isArchived     Boolean      @default(false)
  deletedAt      DateTime?
  createdAt      DateTime     @default(now())

  notification   Notification @relation(fields: [notificationId], references: [id], onDelete: Cascade)
  user           User         @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([notificationId, userId])
  @@index([userId, deletedAt, isRead, createdAt(sort: Desc)])
  @@index([userId, createdAt(sort: Desc)])
}

model NotificationPreference {
  id           String             @id @default(uuid()) @db.Uuid
  userId       String             @unique @db.Uuid
  inAppEnabled Boolean            @default(true)
  soundEnabled Boolean            @default(true)
  mutedTypes   NotificationType[] @default([])
  updatedAt    DateTime           @updatedAt

  user         User               @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

> **নোট (`bhs-edu-frontend` / `butphs-edu-frontend` ব্যাকওয়ার্ড-কম্প্যাটিবিলিটি):** API রেসপন্সে প্রতিটি আইটেমের `id` হিসেবে `NotificationRecipient.id` (অথবা `notificationId` সহ) রিটার্ন করা হবে এবং `title`, `message`, `type`, `priority`, `link` (`resolvedLink ?? notification.link`), `isRead`, `readAt`, `metadata`, `createdAt` পাঠানো হবে—যাতে ফ্রন্টএন্ডে প্রতি ইউজারের `markAsRead` ও `unreadCount` ১০০% স্বাধীন থাকে।

---

## ৪. Socket.IO সিকিউরিটি, রুম ডিজাইন ও Redis স্কেলিং (`edu-backend`)

### ৪.১ সিকিউরড হ্যান্ডশেক ও রুম অ্যাসাইনমেন্ট
- **নেমস্পেস:** `/notifications` (API গ্লোবাল প্রিফিক্স `/api/v1`-এর বাইরে মূল HTTP সার্ভারে)।
- **JWT যাচাইকরণ (`NotificationGateway.handleConnection`):**
  1. ক্লায়েন্ট `io(wsBaseUrl + '/notifications', { auth: { token: accessToken }, withCredentials: true })` দিয়ে কানেক্ট করবে।
  2. `JwtService.verifyAsync(token, { secret: jwtConfig.accessSecret })` দিয়ে টোকেন ডিকোড হবে।
  3. Redis-এ `user_logout:${payload.sub}` চেক করে দেখতে হবে টোকেনটি লগআউটের আগের (`iat * 1000 < logoutAt`) কি না।
  4. Prisma থেকে `User` (`isActive`, `userRoles.role.name`, `staff.id`, `parent.id`, `student.id`) লোড করতে হবে। ব্যর্থ হলে `client.emit('auth:error', ...)` ও `client.disconnect(true)`।
- **সার্ভার-নিয়ন্ত্রিত রুম (No Client Spoofing):**
  - **অবশ্যই রিমুভ করতে হবে:** বর্তমান গেটওয়ের অসুরক্ষিত `@SubscribeMessage('join_user')` এবং `@SubscribeMessage('join_role')`! ক্লায়েন্ট কখনোই নিজে রুম নাম পাঠিয়ে জয়েন করবে না।
  - সার্ভার অটোমেটিক জয়েন করাবে:
    - `user:${user.id}` — ব্যক্তিগত ও টার্গেটেড সকল নোটিফিকেশনের জন্য
    - `role:${roleName}` (যেমন `role:ADMIN`, `role:TEACHER`, `role:ACCOUNTANT`, `role:PARENT`, `role:STUDENT`) — লাইভ ড্যাশবোর্ড/ইনভ্যালিডেশন ও রোল-ব্রডকাস্টের জন্য
    - `portal:authenticated` — সার্বজনীন (`PUBLIC`) পোর্টাল ব্রডকাস্ট ইভেন্টের জন্য
- **Redis Adapter (`@socket.io/redis-adapter`):**
  - একটি কাস্টম `RedisIoAdapter extends IoAdapter` (`src/shared/socket/redis-io.adapter.ts`) তৈরি করে `main.ts`-এ `app.useWebSocketAdapter(redisIoAdapter)` যুক্ত করতে হবে, যাতে `REDIS_HOST`/`REDIS_PORT`-এর মাধ্যমে এক বা একাধিক ব্যাকএন্ড ইনস্ট্যান্সে রুম ও ব্রডকাস্ট সিঙ্ক হয়।

### ৪.২ WebSocket ইভেন্ট কন্ট্রাক্ট (Standard Events)

| ইভেন্ট নাম | দিক (Direction) | টার্গেট রুম | পেলোড (Payload Schema) | কাজ |
|---|---|---|---|---|
| `notification:new` | Server -> Client | `user:{userId}` | `{ notification: LiveNotificationDto, unreadCount: number }` | নতুন নোটিফিকেশন এলে লিস্টের শুরুতে যুক্ত, ব্যাজ আপডেট ও টোস্ট দেখানো |
| `notification:read` | Server -> Client | `user:{userId}` | `{ id: string, readAt: string, unreadCount: number }` | একই ইউজারের অন্য ট্যাব/ডিভাইসে রিড স্টেট ও ব্যাজ সিঙ্ক করা |
| `notification:read-all` | Server -> Client | `user:{userId}` | `{ markedAt: string, unreadCount: 0 }` | সব ট্যাবে একসাথে সব নোটিফিকেশন পঠিত মার্ক করা |
| `domain:invalidate` | Server -> Client | `user:{userId}` / `role:{ROLE}` | `{ tags: string[], entity?: string, entityId?: string }` | খোলা পেজের RTK Query ডাটা (যেমন নোটিশ, ফলাফল, ফি) লাইভ রিফ্রেশ করা |
| `session:revoked` | Server -> Client | `user:{userId}` | `{ reason: 'ACCOUNT_DISABLED' \| 'SESSION_REVOKED' \| 'ROLE_CHANGED' }` | অ্যাডমিন অ্যাকাউন্ট বন্ধ করলে বা সেশন বাতিল করলে তাৎক্ষণিক লগআউট/রোল রিফ্রেশ |

---

## ৫. সম্পূর্ণ অ্যাকশন-টু-রোল নোটিফিকেশন ম্যাট্রিক্স ("কে কখন কোন কোন অ্যাকশন থেকে নোটিফিকেশন পাবে")

নিচের টেবিলগুলো `edu-backend/src/modules/**`-এর প্রতিটি স্টেট-চেঞ্জিং কন্ট্রোলার ও সার্ভিস বিশ্লেষণ করে তৈরি করা হয়েছে। প্রতিটি ইভেন্টের ক্ষেত্রে **Actor (যে কাজটি করে)** সাধারণত নিজে ওই নোটিফিকেশন পায় না (যেখানে সেল্ফ-অডিট/রোল-সতর্কতা প্রয়োজন কেবল সেখানে বাদে)।

### ৫.১ নোটিশ, নিউজ ও একাডেমিক/সহশিক্ষা ইভেন্ট মডিউল (`notice`, `academic-event`)

| # | ব্যাকএন্ড এন্ডপয়েন্ট ও সার্ভিস | অ্যাক্টর (Actor) | ডোমেইন ইভেন্ট | প্রাপক ও DB রেজোলিউশন (Recipients) | ধরন ও প্রায়োরিটি | বাংলা শিরোনাম ও বার্তা টেমপ্লেট | রোল-ভিত্তিক ডিপ-লিংক (`roleLinks`) |
|---|---|---|---|---|---|---|---|
| ১ | `POST /notices` (যদি `status === PUBLISHED`) অথবা `PATCH /notices/:id/publish` (`NoticeController`) | `ADMIN` | `notice.published` | `notice.audiences` অনুযায়ী:<br>• `PUBLIC` হলে সকল সক্রিয় পোর্টাল ইউজার (`ADMIN`, `TEACHER`, `ACCOUNTANT`, `PARENT`, `STUDENT`)<br>• নচেৎ নির্দিষ্ট রোলের ইউজাররা (`UserRole -> Role.name IN audiences`) | `NOTICE`<br>(`isUrgent ? URGENT : HIGH`) | **শিরোনাম:** `isUrgent ? 'জরুরি নোটিশ:' : 'নতুন নোটিশ:'` + `{notice.title}`<br>**বার্তা:** `{notice.memoNo ? 'স্মারক ' + notice.memoNo + ' — ' : ''}` + নোটিশটি প্রকাশিত হয়েছে। | • `ADMIN`: `/admin/notices`<br>• `TEACHER`: `/teacher/notices`<br>• `ACCOUNTANT`: `/accountant/notices`<br>• `PARENT`: `/parent/notices`<br>• `STUDENT`: `/student/notices` |
| ২ | `PATCH /notices/:id` (যদি আগে থেকেই `PUBLISHED` থাকে এবং `isUrgent` বা গুরুত্বপূর্ণ তথ্য বদলায়) | `ADMIN` | `notice.updated` | উক্ত `notice.audiences`-এর ইউজাররা (রোল অনুযায়ী) | `NOTICE` (`NORMAL`) | **শিরোনাম:** `নোটিশ সংশোধিত: {notice.title}`<br>**বার্তা:** `প্রকাশিত নোটিশটির তথ্য আপডেট করা হয়েছে।` | ওপরের মতোই (রোল-ভিত্তিক `/notices`) |
| ৩ | `POST /academic/events`, `PATCH /academic/events/:id` (`AcademicEventController`) | `ADMIN` | `academic_event.upserted` | সকল সক্রিয় পোর্টাল ইউজার (`ADMIN` ব্যতীত `TEACHER`, `PARENT`, `ACCOUNTANT`, `STUDENT`) | `EVENT` (`NORMAL`) | **শিরোনাম:** `{event.type === HOLIDAY ? 'ছুটির ঘোষণা:' : 'একাডেমিক ইভেন্ট:'} {event.title}`<br>**বার্তা:** `তারিখ: {startDate} — একাডেমিক ক্যালেন্ডার দেখুন।` | • `ADMIN`: `/admin/academic/events`<br>• `TEACHER`: `/teacher/dashboard`<br>• `PARENT`: `/parent/dashboard`<br>• `ACCOUNTANT`: `/accountant/notices` |

### ৫.২ অনলাইন ভর্তি মডিউল (`admission.controller.ts`)

| # | ব্যাকএন্ড এন্ডপয়েন্ট | অ্যাক্টর | ডোমেইন ইভেন্ট | প্রাপক ও DB রেজোলিউশন | ধরন ও প্রায়োরিটি | বাংলা শিরোনাম ও বার্তা | রোল-ভিত্তিক ডিপ-লিংক |
|---|---|---|---|---|---|---|---|
| ১ | `POST /public/admissions` (`AdmissionController.submitPublicApplication`) | Public আবেদনকারী | `admission.submitted` | **সকল `ADMIN`** ইউজার | `ADMISSION` (`HIGH`) | **শিরোনাম:** `নতুন অনলাইন ভর্তি আবেদন ({applicationNo})`<br>**বার্তা:** `{studentNameBn} — শ্রেণি: {targetClassName}, অভিভাবক মোবাইল: {guardianPhone}।` | • `ADMIN`: `/admin/students/admissions` |
| ২ | `POST`/`PATCH /admin/admissions/status` -> `ADMITTED` হলে | `ADMIN` | `admission.admitted` | • **নবভর্তি শিক্ষার্থীর `SectionClassTeacher`** (`Staff.userId`)<br>• **`ACCOUNTANT`** (ভর্তি ফি/ইনভয়েস প্রস্তুতের জন্য)<br>• **`PARENT`** (`Parent.userId`, যদি পোর্টাল অ্যাকাউন্ট লিংক করা থাকে) | `ADMISSION` (`HIGH`) | **শিরোনাম:** `নতুন শিক্ষার্থী ভর্তি সম্পন্ন`<br>**বার্তা:** `{studentNameBn} ({className} - {sectionName}, রোল: {roll}) হিসেবে ভর্তি হয়েছে।` | • `TEACHER`: `/teacher/students`<br>• `ACCOUNTANT`: `/accountant/collect-fee`<br>• `PARENT`: `/parent/children` |
| ৩ | `POST`/`PATCH /admin/admissions/status` -> `APPROVED` / `REJECTED` হলে | `ADMIN` | `admission.status_changed` | অন্যান্য **`ADMIN`** / রিভিউয়ার (এবং অভিভাবকের ইমেইল/SMS চ্যানেল থাকলে সেখানে) | `ADMISSION` (`NORMAL`) | **শিরোনাম:** `ভর্তি আবেদন {APPROVED ? 'অনুমোদিত' : 'বাতিল'}: {applicationNo}`<br>**বার্তা:** `{studentNameBn}-এর আবেদনটির অবস্থা হালনাগাদ করা হয়েছে।` | • `ADMIN`: `/admin/students/admissions` |

### ৫.৩ দৈনিক হাজিরা, RFID স্ক্যান ও SMS মডিউল (`attendance.controller.ts`)

| # | ব্যাকএন্ড এন্ডপয়েন্ট | অ্যাক্টর | ডোমেইন ইভেন্ট | প্রাপক ও DB রেজোলিউশন | ধরন ও প্রায়োরিটি | বাংলা শিরোনাম ও বার্তা | রোল-ভিত্তিক ডিপ-লিংক |
|---|---|---|---|---|---|---|---|
| ১ | `POST /attendance/batch` (`AttendanceController.saveBatch`) | `TEACHER` / `ADMIN` | `attendance.batch_saved` | • **অনুপস্থিত (`ABSENT`) বা দেরি (`LATE`) হওয়া প্রতিটি শিক্ষার্থীর `Parent`** (`ParentStudent -> Parent.userId`)<br>• **শ্রেণির `STUDENT`** (যদি `Student.userId` থাকে)<br>• **`ADMIN`**: `domain:invalidate` লাইভ ড্যাশবোর্ড আপডেট (প্রতি শিক্ষার্থীতে `ADMIN`-কে নোটিফিকেশন স্প্যাম করা হবে না; কেবল `SectionClassTeacher` টিচার না হলে তাকে সারসংক্ষেপ দেওয়া যাবে) | `ATTENDANCE` (`URGENT` যখন `ABSENT`, `HIGH` যখন `LATE`) | **শিরোনাম (অভিভাবক):** `{ABSENT ? 'অনুপস্থিতির সতর্কতা:' : 'বিলম্বে উপস্থিতি:'} {studentNameBn}`<br>**বার্তা:** `আজ ({date}) {className}-{sectionName}-এ আপনার সন্তান {ABSENT ? 'অনুপস্থিত' : 'বিলম্বে উপস্থিত'} ছিল।` | • `PARENT`: `/parent/attendance`<br>• `STUDENT`: `/student/attendance`<br>• `TEACHER`: `/teacher/attendance`<br>• `ADMIN`: `/admin/attendance/daily` |
| ২ | `POST /attendance/rfid/simulate` (`AttendanceController.simulateRfidScan`) | Gate Reader / `ADMIN` / `TEACHER` | `attendance.rfid_scanned` | • **শিক্ষার্থীর `Parent`** (`ENTRY`, `EXIT`, বা `LATE` স্ক্যানে)<br>• কার্ড অকার্যকর/অজানা হলে **`ADMIN`**-কে সতর্কতা | `ATTENDANCE` (`HIGH`) | **শিরোনাম:** `RFID {ENTRY ? 'স্কুলে প্রবেশ' : 'স্কুল ত্যাগ'}: {studentNameBn}`<br>**বার্তা:** `সময়: {time} — কার্ড: {cardNumber}।` | • `PARENT`: `/parent/attendance`<br>• `ADMIN`: `/admin/attendance/daily` |
| ৩ | `POST /attendance/sms/retry` / `retry-all` বা SMS ব্যর্থ হলে | `ADMIN` / Worker | `attendance.sms_failed` | কেবল **`ADMIN`** (যদি কোনো SMS `FAILED` হয়) | `SYSTEM` (`NORMAL`) | **শিরোনাম:** `হাজিরা SMS প্রেরণ অসম্পূর্ণ`<br>**বার্তা:** `{failedCount}টি অভিভাবক SMS পাঠাতে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।` | • `ADMIN`: `/admin/attendance/sms-logs` |

### ৫.৪ পরীক্ষা, রুটিন, হল রুম, মার্কস এন্ট্রি ও ফলাফল মডিউল (`examination/**`)

| # | ব্যাকএন্ড এন্ডপয়েন্ট | অ্যাক্টর | ডোমেইন ইভেন্ট | প্রাপক ও DB রেজোলিউশন | ধরন ও প্রায়োরিটি | বাংলা শিরোনাম ও বার্তা | রোল-ভিত্তিক ডিপ-লিংক |
|---|---|---|---|---|---|---|---|
| ১ | `POST /examination/exams` (`ExamController.create`) | `ADMIN` | `exam.created` | সংশ্লিষ্ট `classId`-এর নির্ধারিত **`TeacherAssignment -> Staff.userId`** এবং **`SectionClassTeacher -> Staff.userId`** | `EXAM` (`HIGH`) | **শিরোনাম:** `নতুন পরীক্ষা নির্ধারিত: {exam.name}`<br>**বার্তা:** `{className}-এর {exam.name} যুক্ত হয়েছে। নম্বর এন্ট্রির শেষ তারিখ: {marksEntryDeadline}।` | • `TEACHER`: `/teacher/examinations`<br>• `ADMIN`: `/admin/examinations` |
| ২ | `PATCH /examination/exams/:id` (যখন `marksEntryDeadline`, `status`, `isLocked`, বা তারিখ বদলায়) | `ADMIN` | `exam.updated` | • `marksEntryDeadline` / `isLocked` বদলালে -> শ্রেণির অ্যাসাইনড **`TEACHER`**-রা<br>• `status === CANCELLED` হলে -> শ্রেণির **`TEACHER`** + শ্রেণির শিক্ষার্থীদের **`PARENT`** ও **`STUDENT`** | `EXAM` (`HIGH`) | **শিরোনাম:** `পরীক্ষার তথ্য হালনাগাদ: {exam.name}`<br>**বার্তা:** `{changeSummaryBn}` (যেমন: নম্বর জমার সময়সীমা/অবস্থা পরিবর্তিত হয়েছে)। | • `TEACHER`: `/teacher/marks-entry`<br>• `PARENT`: `/parent/examinations`<br>• `STUDENT`: `/student/examinations` |
| ৩ | `POST /examination/exams/:examId/routine`, `POST` / `PATCH` / `DELETE /examination/routines/:routineId` (`ExamRoutineController`) | `ADMIN` | `exam.routine_changed` | • সংশ্লিষ্ট `exam.classId` (ও প্রযোজ্য হলে `sectionId`)-এর সকল সক্রিয় শিক্ষার্থীর **`PARENT`** ও **`STUDENT`**<br>• উক্ত শ্রেণির/বিষয়ের **`TEACHER`**-রা | `EXAM` (`POSTPONED`/`CANCELLED` হলে `URGENT`, নচেৎ `HIGH`) | **শিরোনাম:** `পরীক্ষার রুটিন {POSTPONED ? 'স্থগিত/পরিবর্তিত' : 'প্রকাশিত'}: {exam.name}`<br>**বার্তা:** `{subjectName} — {examDate} ({startTime} - {endTime})।` | • `PARENT`: `/parent/examinations`<br>• `STUDENT`: `/student/examinations`<br>• `TEACHER`: `/teacher/examinations`<br>• `ADMIN`: `/admin/examinations/routines` |
| ৪ | `POST` / `PATCH /examination/hall-rooms` (`ExamHallRoomController` — যখন `invigilatorStaffId` বা `assistantInvigilatorStaffId` সেট/পরিবর্তিত হয়) | `ADMIN` | `exam.invigilator_assigned` | নির্ধারিত **`invigilatorStaff.userId`** ও **`assistantInvigilatorStaff.userId`** | `EXAM` (`HIGH`) | **শিরোনাম:** `পরীক্ষার হল পরিদর্শক দায়িত্ব: {roomNumber}`<br>**বার্তা:** `{hallName} (আসন ধারণক্ষমতা: {capacity})-এ আপনাকে পরিদর্শক হিসেবে দায়িত্ব দেওয়া হয়েছে।` | • `TEACHER`: `/teacher/examinations`<br>• `ADMIN`: `/admin/examinations/seat-plan` |
| ৫ | `POST /examination/marks/bulk` বা `POST /examination/marks` (`MarkEntryController`) | `TEACHER` / `ADMIN` | `exam.marks_submitted` | **সতর্কতা:** ফলাফল প্রকাশের আগে **কখনোই `PARENT`/`STUDENT`-কে নয়!** কেবল টিচার নম্বর সাবমিট করলে **`ADMIN`** (এবং **`SectionClassTeacher`**) নোটিফিকেশন পাবেন। | `EXAM` (`NORMAL`) | **শিরোনাম:** `নম্বর এন্ট্রি সম্পন্ন: {subjectName}`<br>**বার্তা:** `{teacherName} {className}-{sectionName}-এর {count} জন শিক্ষার্থীর {examName} নম্বর সংরক্ষণ করেছেন।` | • `ADMIN`: `/admin/examinations/marks-entry`<br>• `TEACHER`: `/teacher/marks-entry` |
| ৬ | `PATCH /examination/marks/:id/lock` বা `bulk-lock` (`MarkEntryController`) | `ADMIN` | `exam.marks_lock_toggled` | সংশ্লিষ্ট বিষয়ের **`TeacherAssignment -> Staff.userId`** | `EXAM` (`HIGH`) | **শিরোনাম:** `নম্বর এন্ট্রি {isLocked ? 'লক' : 'আনলক'} করা হয়েছে`<br>**বার্তা:** `{examName}-এর {subjectName} নম্বর সংশোধনের জন্য {isLocked ? 'বন্ধ' : 'উন্মুক্ত'} করা হয়েছে।` | • `TEACHER`: `/teacher/marks-entry` |
| ৭ | `POST /examination/results/process/:examId` (`ResultProcessingController`) | `ADMIN` | `exam.results_processed` | **`ADMIN`** ও সংশ্লিষ্ট শ্রেণির **`SectionClassTeacher`**-রা (প্রকাশের পূর্বে রিভিউয়ের জন্য—`PARENT`-দের নয়) | `RESULT` (`NORMAL`) | **শিরোনাম:** `ফলাফল প্রক্রিয়াজাত সম্পন্ন: {exam.name}`<br>**বার্তা:** `{totalStudents} জন শিক্ষার্থীর গ্রেড ও মেধাক্রম তৈরি হয়েছে। রিভিউ করে প্রকাশ করুন।` | • `ADMIN`: `/admin/results/publication`<br>• `TEACHER`: `/teacher/results` |
| ৮ | `PATCH /examination/results/publish/:examId` (`ResultProcessingController.publishResults`) | `ADMIN` | `exam.results_published` | **সবচেয়ে গুরুত্বপূর্ণ ব্রডকাস্ট ইভেন্ট:**<br>• উক্ত পরীক্ষার `ResultSummary` ও সক্রিয় ভর্তি থাকা **সকল শিক্ষার্থীর `PARENT`** (`Parent.userId`)<br>• **সকল `STUDENT`** (`Student.userId`)<br>• উক্ত শ্রেণির **`TEACHER`**-রা (`TeacherAssignment` / `SectionClassTeacher`) | `RESULT` (`URGENT`) | **শিরোনাম:** `ফলাফল প্রকাশিত হয়েছে: {exam.name}`<br>**বার্তা (অভিভাবক):** `{studentNameBn} (রোল: {roll}) — GPA: {gpa}, ফলাফল: {resultStatus}। পূর্ণাঙ্গ মার্কশিট দেখুন।`<br>**বার্তা (টিচার):** `{className}-এর {exam.name} ফলাফল প্রকাশিত হয়েছে।` | • `PARENT`: `/parent/results`<br>• `STUDENT`: `/student/results`<br>• `TEACHER`: `/teacher/results`<br>• `ADMIN`: `/admin/results` |
| ৯ | `PATCH /examination/results/withhold/:examId` (`ResultProcessingController.withholdResults`) | `ADMIN` | `exam.results_withheld` | শ্রেণির **`TEACHER`**-রা + **`ADMIN`** (এবং আগে পাবলিশড থাকলে **`PARENT`**-রা) | `RESULT` (`HIGH`) | **শিরোনাম:** `ফলাফল সাময়িক স্থগিত: {exam.name}`<br>**বার্তা:** `{className}-এর প্রকাশিত ফলাফল সংশোধন/যাচাইয়ের জন্য স্থগিত করা হয়েছে।` | • `PARENT`: `/parent/results`<br>• `TEACHER`: `/teacher/results`<br>• `ADMIN`: `/admin/results/publication` |

### ৫.৫ অর্থ, ফি কালেকশন, বকেয়া ও পেরোল মডিউল (`finance.controller.ts`)

| # | ব্যাকএন্ড এন্ডপয়েন্ট | অ্যাক্টর | ডোমেইন ইভেন্ট | প্রাপক ও DB রেজোলিউশন | ধরন ও প্রায়োরিটি | বাংলা শিরোনাম ও বার্তা | রোল-ভিত্তিক ডিপ-লিংক |
|---|---|---|---|---|---|---|---|
| ১ | `POST /finance/invoices/generate` (`FinanceController.generateInvoices`) | `ACCOUNTANT` / `ADMIN` | `finance.invoices_generated` | যাদের জন্য `netAmount > 0` বকেয়া ইনভয়েস তৈরি হয়েছে সেই প্রতিটি শিক্ষার্থীর **`PARENT`** (`Parent.userId`) ও **`STUDENT`** | `FINANCE` (`HIGH`) | **শিরোনাম:** `নতুন ফি ইনভয়েস: ৳{netAmount}`<br>**বার্তা:** `{studentNameBn}-এর {month/title} ফি বাবদ ৳{netAmount} নির্ধারিত হয়েছে (শেষ তারিখ: {dueDate})।` | • `PARENT`: `/parent/dashboard`<br>• `ACCOUNTANT`: `/accountant/dues` |
| ২ | `POST /finance/collect` (`FinanceController.collectFee`) | `ACCOUNTANT` / `ADMIN` | `finance.fee_collected` | • **নির্দিষ্ট শিক্ষার্থীর `PARENT`** (`Parent.userId`) ও `STUDENT`<br>• অ্যাকাউন্ট্যান্ট কালেক্ট করলে **`ADMIN`**-এর লাইভ ড্যাশবোর্ড `domain:invalidate` (বড় অঙ্ক হলে বা অডিটের জন্য নোটিফিকেশন অপশনাল) | `FINANCE` (`HIGH`) | **শিরোনাম:** `ফি জমা সফল (রসিদ: {receiptNo})`<br>**বার্তা:** `{studentNameBn}-এর ৳{totalPaid} ({paymentMethod}) সফলভাবে জমা হয়েছে।` | • `PARENT`: `/parent/dashboard`<br>• `ACCOUNTANT`: `/accountant/transactions`<br>• `ADMIN`: `/admin/finance` |
| ৩ | `POST /finance/transactions/:id/void` (`FinanceController.voidTransaction`) | `ACCOUNTANT` / `ADMIN` | `finance.transaction_voided` | • **নির্দিষ্ট শিক্ষার্থীর `PARENT`** (`Parent.userId`)<br>• **সকল `ADMIN`** (অ্যান্টি-ফ্রড ক্রিটিক্যাল অ্যালার্ট, বিশেষ করে অ্যাকাউন্ট্যান্ট ভয়েড করলে) | `FINANCE` (`URGENT`) | **শিরোনাম:** `মানি রসিদ বাতিল (VOID): {receiptNo}`<br>**বার্তা:** `৳{totalPaid}-এর রসিদটি বাতিল করা হয়েছে। কারণ: {voidReason}।` | • `ADMIN`: `/admin/finance`<br>• `ACCOUNTANT`: `/accountant/transactions`<br>• `PARENT`: `/parent/dashboard` |
| ৪ | `POST /finance/waivers` ও `DELETE /finance/waivers/:id` (`FinanceController`) | `ACCOUNTANT` / `ADMIN` | `finance.waiver_changed` | • **শিক্ষার্থীর `PARENT`** (`Parent.userId`)<br>• অ্যাকাউন্ট্যান্ট দিলে **`ADMIN`** | `FINANCE` (`NORMAL`) | **শিরোনাম:** `ফি মওকুফ {CREATED ? 'অনুমোদিত' : 'বাতিল'}`<br>**বার্তা:** `{studentNameBn}-এর {feeHeadName} খাতে {value} ছাড় {CREATED ? 'যুক্ত' : 'প্রত্যাহার'} হয়েছে।` | • `ADMIN`: `/admin/finance`<br>• `ACCOUNTANT`: `/accountant/waivers`<br>• `PARENT`: `/parent/dashboard` |
| ৫ | `POST /finance/expenses` / `DELETE /finance/expenses/:id` ও `DELETE /finance/misc-incomes/:id` | `ACCOUNTANT` / `ADMIN` | `finance.ledger_alert` | অ্যাকাউন্ট্যান্ট করলে **`ADMIN`** (অন্যথায় `domain:invalidate` কেবল `ADMIN` ও `ACCOUNTANT`-এর জন্য) | `FINANCE` (`NORMAL`) | **শিরোনাম:** `{EXPENSE ? 'নতুন ব্যয় ভাউচার:' : 'আয়/ব্যয় রেকর্ড মুছে ফেলা হয়েছে'} {voucherNo}`<br>**বার্তা:** `{category} — পরিমাণ: ৳{amount} (অ্যাকাউন্ট্যান্ট: {actorName})।` | • `ADMIN`: `/admin/finance`<br>• `ACCOUNTANT`: `/accountant/expenses` |
| ৬ | `POST /finance/salaries` ও `DELETE /finance/salaries/:id` (`FinanceController`) | `ACCOUNTANT` / `ADMIN` | `payroll.salary_disbursed` | • **নির্দিষ্ট স্টাফ/শিক্ষকের `User`** (`Staff.userId`) — তিনি `TEACHER`, `ACCOUNTANT` বা `ADMIN` যে-ই হোন!<br>• ডিলিট করলে **`ADMIN`**-কেও অ্যালার্ট | `PAYROLL` (`HIGH`) | **শিরোনাম:** `বেতন-ভাতা পরিশোধ ({monthName} {year})`<br>**বার্তা:** `ভাউচার {voucherNo} — নিট বেতন ৳{netPaid} ({paymentMethod}) পরিশোধ করা হয়েছে।` | • `TEACHER`: `/teacher/profile`<br>• `ACCOUNTANT`: `/accountant/payroll`<br>• `ADMIN`: `/admin/finance` |

### ৫.৬ শিক্ষার্থী জীবনচক্র, প্রমোশন, সনদ, রুটিন, সিলেবাস ও ডিজিটাল শিক্ষা (`academic`, `digital-education`)

| # | ব্যাকএন্ড এন্ডপয়েন্ট | অ্যাক্টর | ডোমেইন ইভেন্ট | প্রাপক ও DB রেজোলিউশন | ধরন ও প্রায়োরিটি | বাংলা শিরোনাম ও বার্তা | রোল-ভিত্তিক ডিপ-লিংক |
|---|---|---|---|---|---|---|---|
| ১ | `POST /academic/promotions/execute` ও `rollback-batch` (`PromotionController`) | `ADMIN` | `student.promoted` / `rolled_back` | • প্রতিটি শিক্ষার্থীর **`PARENT`** (`Parent.userId`) ও **`STUDENT`**<br>• নতুন ও পুরোনো সেকশনের **`SectionClassTeacher`**-রা | `CERTIFICATE` (`HIGH`) | **শিরোনাম:** `শ্রেণি প্রমোশন: {studentNameBn}`<br>**বার্তা:** `{toClassName} ({toSectionName}, নতুন রোল: {newRoll})-এ উন্নীত হয়েছে।` | • `PARENT`: `/parent/children`<br>• `STUDENT`: `/student/academic-information`<br>• `TEACHER`: `/teacher/students` |
| ২ | `POST /academic/transfer-certificates` (`TransferCertificateController`) | `ADMIN` | `student.tc_issued` | • শিক্ষার্থীর **`PARENT`**<br>• সেকশনের **`SectionClassTeacher`**<br>• **`ACCOUNTANT`** (বকেয়া/ক্লিয়ারেন্স সমন্বয়ের জন্য) | `CERTIFICATE` (`URGENT`) | **শিরোনাম:** `বদলি সনদ (TC) ইস্যু: {studentNameBn}`<br>**বার্তা:** `TC নম্বর {tcNo} ইস্যু হয়েছে এবং শিক্ষার্থী/RFID কার্ড নিষ্ক্রিয় করা হয়েছে।` | • `PARENT`: `/parent/children`<br>• `TEACHER`: `/teacher/students`<br>• `ACCOUNTANT`: `/accountant/dues`<br>• `ADMIN`: `/admin/students/transfers` |
| ৩ | `POST /academic/testimonials` (`TestimonialController`) | `ADMIN` | `student.testimonial_issued` | শিক্ষার্থীর **`PARENT`** (`Parent.userId`) ও **`STUDENT`** | `CERTIFICATE` (`NORMAL`) | **শিরোনাম:** `প্রশংসাপত্র প্রস্তুত: {studentNameBn}`<br>**বার্তা:** `রেফারেন্স {refNo} সহ প্রশংসাপত্র ইস্যু করা হয়েছে।` | • `PARENT`: `/parent/children`<br>• `ADMIN`: `/admin/students/testimonials` |
| ৪ | `POST /academic/rfid-cards`, `PATCH .../status`, `POST .../replace` (`RfidCardController`) | `ADMIN` | `student.rfid_card_updated` | শিক্ষার্থীর **`PARENT`** (`Parent.userId`) ও **`STUDENT`** | `CERTIFICATE` (`LOST`/`BLOCKED` হলে `HIGH`, নচেৎ `NORMAL`) | **শিরোনাম:** `RFID স্মার্ট কার্ড {ISSUED/REPLACED/LOST/BLOCKED}: {cardNumber}`<br>**বার্তা:** `{studentNameBn}-এর কার্ডের অবস্থা বর্তমানে '{statusBn}'।` | • `PARENT`: `/parent/children`<br>• `ADMIN`: `/admin/students/rfid-cards` |
| ৫ | `POST` / `PATCH` / `PATCH .../release` `/academic/teacher-assignments` ও `POST` / `DELETE /academic/class-teachers` | `ADMIN` | `academic.teacher_assigned` | সংশ্লিষ্ট **নিয়োগপ্রাপ্ত বা অব্যাহতিপ্রাপ্ত শিক্ষক (`Staff.userId`)** | `ACADEMIC` (`HIGH`) | **শিরোনাম:** `শ্রেণি/বিষয় দায়িত্ব {ASSIGNED ? 'প্রদান' : 'পরিবর্তন'}`<br>**বার্তা:** `আপনাকে {className}-{sectionName}-এ {subjectName ?? 'শ্রেণি শিক্ষক'}-এর দায়িত্ব {ASSIGNED ? 'দেওয়া' : 'থেকে অব্যাহতি দেওয়া'} হয়েছে।` | • `TEACHER`: `/teacher/classes`<br>• `ADMIN`: `/admin/academic/teacher-assignments` |
| ৬ | `POST` / `PATCH` / `DELETE /class-routines` (`ClassRoutineController`) | `ADMIN` | `academic.routine_updated` | • সংশ্লিষ্ট শিক্ষক (`Staff.userId`, আগে অন্য শিক্ষক থাকলে তাকেও)<br>• উক্ত `sectionId`-এর শিক্ষার্থীদের **`PARENT`** ও **`STUDENT`** | `ACADEMIC` (`NORMAL`) | **শিরোনাম:** `ক্লাস রুটিন হালনাগাদ: {className}-{sectionName}`<br>**বার্তা:** `{dayBn} বার, পিরিয়ড {periodNumber} ({subjectName}) হালনাগাদ হয়েছে।` | • `TEACHER`: `/teacher/routines`<br>• `PARENT`: `/parent/routines`<br>• `STUDENT`: `/student/routine` |
| ৭ | `POST /academic/syllabi` (প্রকাশিত হলে) ও `PATCH /academic/syllabi/:id/publish` (`SyllabusController`) | `ADMIN` | `academic.syllabus_published` | সংশ্লিষ্ট `classId`-এর শিক্ষার্থীদের **`PARENT`** ও **`STUDENT`** + উক্ত শ্রেণির **`TEACHER`**-রা | `ACADEMIC` (`NORMAL`) | **শিরোনাম:** `সিলেবাস প্রকাশিত: {title}`<br>**বার্তা:** `{className}-এর নতুন পাঠ্যক্রম/সিলেবাস পিডিএফ আপলোড হয়েছে।` | • `PARENT`: `/parent/academic-resources`<br>• `TEACHER`: `/teacher/academic-resources`<br>• `STUDENT`: `/student/academic-resources` |
| ৮ | `POST /digital-education/resources` (`DigitalEducationController`) | `TEACHER` / `ADMIN` | `academic.resource_uploaded` | সংশ্লিষ্ট `classId` থাকলে ওই শ্রেণির **`PARENT`** ও **`STUDENT`** (নচেৎ সকল অভিভাবক/শিক্ষার্থী) + **`TEACHER`**-রা | `ACADEMIC` (`NORMAL`) | **শিরোনাম:** `নতুন ডিজিটাল শিক্ষা উপকরণ: {title}`<br>**বার্তা:** `{className ?? 'সকল শ্রেণি'}-এর জন্য '{resourceTypeBn}' যুক্ত হয়েছে।` | • `PARENT`: `/parent/academic-resources`<br>• `STUDENT`: `/student/academic-resources`<br>• `TEACHER`: `/teacher/academic-resources` |
| ৯ | `PATCH /academic/years/:id/set-active` (`AcademicYearController`) | `ADMIN` | `system.academic_year_switched` | **`ADMIN`**, **`TEACHER`**, **`ACCOUNTANT`** | `SYSTEM` (`HIGH`) | **শিরোনাম:** `সক্রিয় শিক্ষাবর্ষ পরিবর্তন: {year.name}`<br>**বার্তা:** `প্রতিষ্ঠানের ডিফল্ট শিক্ষাবর্ষ এখন {year.name}।` | রোল-ভিত্তিক ড্যাশবোর্ড |

### ৫.৭ স্টাফ, ইউজার, পোর্টাল অ্যাক্সেস ও নিরাপত্তা মডিউল (`staff`, `auth`)

| # | ব্যাকএন্ড এন্ডপয়েন্ট | অ্যাক্টর | ডোমেইন ইভেন্ট | প্রাপক ও ডিপেন্ডেন্সি | ধরন ও প্রায়োরিটি | বাংলা শিরোনাম ও বার্তা | রোল-ভিত্তিক ডিপ-লিংক |
|---|---|---|---|---|---|---|---|
| ১ | `POST /staff/:id/portal-account` ও `POST /academic/parents/:id/portal-account` | `ADMIN` | `auth.portal_account_created` | সদ্য তৈরি `User` (স্বাগত ইন-অ্যাপ নোটিফিকেশন + ইমেইল/অডিট) | `SYSTEM` (`NORMAL`) | **শিরোনাম:** `পোর্টাল অ্যাকাউন্ট সক্রিয় হয়েছে`<br>**বার্তা:** `স্বাগতম! আপনার রোল-ভিত্তিক পোর্টাল ব্যবহারের জন্য প্রস্তুত।` | ইউজারের নিজস্ব ড্যাশবোর্ড |
| ২ | `PATCH /users/:id/status`, `PATCH /staff/:id/portal-access`, `PATCH /academic/parents/:id/portal-access` (যখন `isActive === false`), অথবা `DELETE /auth/sessions*` | `ADMIN` বা স্বয়ং ইউজার | `auth.session_revoked` | টার্গেট `user:${userId}`-এর সক্রিয় Socket.IO সেশন | **Real-Time Socket Control** (`session:revoked`) | সার্ভার-সাইড `gateway.disconnectUser(userId)` + ফ্রন্টএন্ডে তাৎক্ষণিক লগআউট | `/login` |
| ৩ | `POST/PATCH/DELETE /users/:userId/roles` (`UserRoleController`) | `ADMIN` | `auth.user_roles_updated` | টার্গেট **`User`** (`user:${userId}`) | `SYSTEM` (`HIGH`) | **শিরোনাম:** `অ্যাকাউন্ট রোল/অনুমতি আপডেট`<br>**বার্তা:** `অ্যাডমিন আপনার সিস্টেম রোল বা অনুমতি হালনাগাদ করেছেন।` | ইউজারের প্রোফাইল/ড্যাশবোর্ড |
| ৪ | `POST /auth/change-password`, `POST /auth/reset-password` | স্বয়ং ইউজার / `ADMIN` | `auth.password_changed` | টার্গেট **`User`** (`user:${userId}`) | `SYSTEM` (`HIGH`) | **শিরোনাম:** `নিরাপত্তা সতর্কতা: পাসওয়ার্ড পরিবর্তিত`<br>**বার্তা:** `আপনার অ্যাকাউন্টের পাসওয়ার্ড সম্প্রতি পরিবর্তন করা হয়েছে।` | `/${portal}/profile` |

---

## ৬. এক নজরে রোল-ভিত্তিক প্রাপ্যতা (Role-by-Role Summary)

| পোর্টাল / রোল | প্রধানত যেসব নোটিফিকেশন পাবে |
|---|---|
| **ADMIN** (`SUPER_ADMIN`, `SCHOOL_ADMIN`, `PRINCIPAL`) | অনলাইন ভর্তি আবেদন, টিচারের মার্কস এন্ট্রি সম্পন্ন, রেজাল্ট প্রসেসিং সম্পন্ন, অ্যাকাউন্ট্যান্টের মানি রসিদ ভয়েড (`VOID`) ও বড় ব্যয়/ডিলিট অ্যালার্ট, RFID অজানা কার্ড / SMS ব্যর্থতা, স্টাফ স্ট্যাটাস পরিবর্তন, এবং `ADMIN`/`PUBLIC` নোটিশ। |
| **ACCOUNTANT** (`ACCOUNTANT`) | নতুন শিক্ষার্থী ভর্তি (ভর্তি ফি নেওয়ার জন্য), ট্রান্সফার সার্টিফিকেট (TC) ইস্যু (বকেয়া ক্লিয়ারেন্সের জন্য), ফি রসিদ ভয়েড/মওকুফ অডিট (অন্য অ্যাডমিন করলে), শিক্ষাবর্ষ পরিবর্তন, এবং `ACCOUNTANT`/`PUBLIC` নোটিশ। |
| **TEACHER** (`TEACHER`) | নিজস্ব বিষয়/শ্রেণি শিক্ষক দায়িত্ব (`TeacherAssignment` / `SectionClassTeacher`), পরীক্ষার সময়সূচি ও নম্বর এন্ট্রি ডেডলাইন, মার্কস লক/আনলক, হল পরিদর্শক ডিউটি (`ExamHallRoom`), ফলাফল প্রকাশ, ক্লাস রুটিন পরিবর্তন, বেতন পরিশোধ (`StaffSalaryPayment`), এবং `TEACHER`/`PUBLIC` নোটিশ। |
| **PARENT** (`PARENT`) | কেবল নিজ সন্তানের অনুপস্থিতি/দেরি/RFID এন্ট্রি-এক্সিট, নিজ সন্তানের ফি ইনভয়েস/জমা রসিদ/রসিদ বাতিল/মওকুফ, সন্তানের শ্রেণির পরীক্ষার রুটিন, সন্তানের রেজাল্ট প্রকাশ (`GPA` সহ), প্রমোশন/TC/প্রশংসাপত্র/RFID কার্ড স্ট্যাটাস, ক্লাস রুটিন/সিলেবাস/ডিজিটাল রিসোর্স, এবং `PARENT`/`PUBLIC` নোটিশ। |
| **STUDENT** (`STUDENT`, ফিচার ফ্ল্যাগ অন হলে) | নিজ শ্রেণির পরীক্ষা/রুটিন/ফলাফল, নিজস্ব হাজিরা, ক্লাস রুটিন/সিলেবাস/ডিজিটাল রিসোর্স, প্রমোশন/TC, এবং `PUBLIC` নোটিশ। |

---

## ৭. ফ্রন্টএন্ড আর্কিটেকচার ও ডুয়াল-প্রজেক্ট প্যারিটি (`bhs-edu-frontend` ও `butphs-edu-frontend`)

দুই ফ্রন্টএন্ডেই **একই** লজিক ও রিয়েল-টাইম সিস্টেম প্রয়োগ করতে হবে—তবে সিমান্টিক থিম টোকেন ব্যবহার করায় BHS-এ `#1C6440` (Forest Green) এবং BUTPHS-এ `#102A78` / `#0074D9` / `#C4A449` (Royal Navy/Gold) অটোমেটিক কাজ করবে।

### ৭.১ অপরিহার্য বাগ-ফিক্স ও অবকাঠামো আপডেট (উভয় ফ্রন্টএন্ডে)
1. **প্যাকেজ:** উভয় প্রজেক্টে `socket.io-client` ইনস্টল করতে হবে।
2. **`src/lib/api/hybrid-base-query.ts`:**
   - লাইন ২৯: `resolveAppRole`-এ `'ACCOUNTANT'` যুক্ত করতে হবে:
     `['ACCOUNTANT', 'SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'PARENT', 'STUDENT']`।
   - লাইন ১৬৭: `requireLiveApi` রেজেক্সে `notifications` যুক্ত করতে হবে:
     `/^\/(?:notifications|notices|auth|academic|staff|attendance|admin|users|audit-logs|finance|examination|institution|digital-education)(?:[/?]|$)/`
   - `NEXT_PUBLIC_USE_MOCK_API=false` অবস্থায় `/notifications` সরাসরি ব্যাকএন্ড `/api/v1/notifications*`-এ যাবে।
   - মক মোড ইউনিট টেস্ট (`tests/integration/portal-journeys.test.ts`, `content.handler.ts`) অক্ষত রাখতে মক হ্যান্ডলারেও `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` সাপোর্ট রাখা (এবং পুরোনো `POST /notifications/read` অ্যালিয়াস রাখা যাতে এক্সিস্টিং টেস্ট পাস থাকে)।
3. **`src/middleware.ts`:** `PROTECTED_PREFIXES` এবং `config.matcher`-এ `'/accountant'` ও `'/accountant/:path*'` যুক্ত করতে হবে।
4. **`src/components/layout/portal/portal-nav.data.ts`:**
   - `ADMIN_NAV_GROUPS`, `ACCOUNTANT_NAV_GROUPS`, `PARENT_NAV`, ও `STUDENT_NAV`-এ `/{portal}/notifications` লিংক যুক্ত করতে হবে (`TEACHER_NAV`-এ ইতিমধ্যেই আছে)।
   - `getCurrentNavContext`-এ `accountant` পোর্টালের জন্য `ACCOUNTANT_NAV_GROUPS` সার্চ কেস যুক্ত করতে হবে।
5. **নতুন অ্যাপ রাউট (উভয় ফ্রন্টএন্ডে):**
   - `app/admin/notifications/page.tsx` -> `<NotificationsCenterPage portal="admin" />`
   - `app/accountant/notifications/page.tsx` -> `<NotificationsCenterPage portal="accountant" />`
   - `app/teacher/notifications/page.tsx`, `app/parent/notifications/page.tsx`, `app/student/notifications/page.tsx` -> একীভূত `<NotificationsCenterPage portal="..." />`-এ আপগ্রেড।

### ৭.২ `notifications.api.ts` ও রিয়েল-টাইম Socket Provider (`src/features/notifications/`)
- **RTK Query Endpoints (`notifications.api.ts`):**
  - `getMyNotifications` (`GET /notifications`, query: `{ page, limit, isRead?, type? }`, `providesTags: ['Notifications']`)
  - `getUnreadCount` (`GET /notifications/unread-count`, `providesTags: ['Notifications']`)
  - `markNotificationRead` (`PATCH /notifications/:id/read`, `invalidatesTags: ['Notifications']` + Optimistic Cache Update)
  - `markAllNotificationsRead` (`PATCH /notifications/read-all`, `invalidatesTags: ['Notifications']` + Optimistic Cache Update)
  - `getNotificationPreferences` / `updateNotificationPreferences` (`GET` / `PATCH /notifications/preferences`)
- **`NotificationSocketProvider` (Mounted inside `PortalLayout.tsx` বা `StoreProvider.tsx`):**
  - `auth.isAuthenticated && auth.accessToken` হলে `env.NEXT_PUBLIC_API_URL.replace(/\/api\/v1\/?$/, '')`-এর `/notifications` নেমস্পেসে `io(...)` দিয়ে কানেক্ট করবে (`transports: ['websocket', 'polling']`)।
  - `accessToken` রোটেট হলে (যেমন `/auth/refresh`-এর পর) নতুন টোকেন নিয়ে সকেট রিকানেক্ট করবে; `logout` বা `sessionExpired` হলে `socket.disconnect()`।
  - `notification:new` পেলে:
    1. RTK Query `getUnreadCount` ও `getMyNotifications` (page 1) ক্যাশ তাৎক্ষণিক আপডেট (`dispatch(notificationsApi.util.updateQueryData(...))`)।
    2. `sonner` টোস্ট দেখানো (`action: { label: 'দেখুন', onClick: () => router.push(link) }`)।
    3. প্রিফারেন্স অনুযায়ী মৃদু নোটিফিকেশন সাউন্ড (ঐচ্ছিক, কেবল ইউজার ইন্টারঅ্যাকশনের পর)।
  - `notification:read` ও `notification:read-all` পেলে: অন্য ট্যাব থেকে রিড হওয়া নোটিফিকেশনের ক্যাশ সাথে সাথে সিঙ্ক।
  - `domain:invalidate` পেলে: `dispatch(baseApi.util.invalidateTags(tags))`।
  - `session:revoked` পেলে: `dispatch(triggerSessionExpired())` বা রোল রিফ্রেশ।
- **`PortalNotificationMenu.tsx` আপগ্রেড (উভয় ফ্রন্টএন্ডে):**
  - Outside-click ও `Escape` কী হ্যান্ডলার যোগ করা।
  - ব্যাজ কালার `bg-[#DF6153]` বদলে `bg-destructive text-white` করা (যাতে BHS ও BUTPHS থিম অনুযায়ী ঠিক থাকে)।
  - প্রতিটি আইটেমে টাইপ ব্যাজ আইকন, `URGENT`/`HIGH` প্রায়োরিটি ইন্ডিকেটর, `title`, `message`, আপেক্ষিক/বাংলা সময়।
  - ড্রপডাউনের নিচে **"সব নোটিফিকেশন দেখুন"** বাটন -> `/${portal}/notifications`-এ নেভিগেট করবে।

---

## ৮. ধাপে-ধাপে ইমপ্লিমেন্টেশন রোডম্যাপ (Phase-by-Phase Execution Plan)

### Phase 1: ব্যাকএন্ড ডাটাবেজ স্কিমা ও মাইগ্রেশন (`edu-backend`)
- [x] `prisma/schema/enums.prisma`: `NotificationType` এনাম প্রসারিত (`ADMISSION`, `ATTENDANCE`, `FINANCE`, `PAYROLL`, `CERTIFICATE` যোগ) এবং `NotificationPriority` (`LOW`, `NORMAL`, `HIGH`, `URGENT`) যোগ করা।
- [x] `prisma/schema/notice-event.prisma` ও `auth.prisma`: `Notification` (`eventKey`, `priority`, `titleEn`, `messageEn`, `roleLinks`, `actorId`, `targetRoles`), `NotificationRecipient` (`userId`, `notificationId`, `resolvedLink`, `isRead`, `readAt`, `isArchived`, `deletedAt`), এবং `NotificationPreference` মডেল তৈরি করা।
- [x] Prisma মাইগ্রেশন (`npx prisma migrate dev`) ও `prisma:generate` চালানো এবং বিদ্যমান কোনো `Notification` ডাটা থাকলে তা `NotificationRecipient`-এ মাইগ্রেট/ব্যাকফিল করা।
- [x] **Verification Gate:** `npx prisma validate` + `npm run build` পাস + ডাটাবেজে নতুন টেবিল ও ইনডেক্স যাচাই।

### Phase 2: ব্যাকএন্ড Socket.IO সিকিউরিটি, রুম ম্যানেজমেন্ট ও Redis অ্যাডাপ্টার (`edu-backend`)
- [x] `@socket.io/redis-adapter` প্যাকেজ ইনস্টল ও `src/shared/socket/redis-io.adapter.ts` তৈরি (`REDIS_HOST`, `REDIS_PORT`, `CORS_ORIGINS` সহ)।
- [x] `src/main.ts`-এ `app.useWebSocketAdapter(...)` সেট করা।
- [x] `NotificationModule`-এ `JwtModule` + `RedisModule` + `PrismaModule` ইম্পোর্ট করা।
- [x] `NotificationGateway.handleConnection` আপগ্রেড:
  - `handshake.auth?.token` বা `Authorization: Bearer` থেকে JWT ভেরিফাই, Redis `user_logout:{sub}` চেক, `User.isActive` চেক।
  - অসুরক্ষিত `join_user` এবং `join_role` মেসেজ হ্যান্ডলার অপসারণ।
  - সার্ভার থেকে অটোমেটিক `user:{id}`, `role:{ROLE}`, এবং `portal:authenticated` রুমে যুক্ত করা।
  - কানেক্ট হওয়ার পরই ক্লায়েন্টকে প্রাথমিক `unreadCount` ইমিট করা এবং `disconnectUser(userId)` হেল্পার যুক্ত করা।
- [x] **Verification Gate:** বৈধ JWT ছাড়া কানেকশন রিজেক্ট হয় এবং বৈধ JWT-তে সঠিক রুমে জয়েন হয় তা কোডে নিশ্চিত + `tsc --noEmit && nest build` পাস।

### Phase 3: ব্যাকএন্ড নোটিফিকেশন কোর সার্ভিস, কন্ট্রোলার ও প্রেফারেন্স (`edu-backend`)
- [x] `NotificationService` রিফ্যাক্টর করা: `dispatch`, `eventKey` idempotency, প্রিফারেন্স ফিল্টার, `NotificationRecipient` বাল্ক ডেলিভারি এবং `notification:new` / `notification:read` / `notification:read-all` সিঙ্ক।
- [x] `RecipientResolverService` (`src/modules/notification/recipient-resolver.service.ts`) তৈরি করা—`getUsersByRoles`, `getParentsOfStudents`, `getStudentUsers`, `getClassOrSectionParents`, `getSectionClassTeachers`, `getSubjectTeachers`, ও `resolveLinkForRoles`।
- [x] `NotificationController` আপগ্রেড করা: `GET /notifications`, `GET /notifications/unread-count`, `GET /notifications/preferences`, `PATCH /notifications/preferences`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`, `DELETE /notifications/:id`।
- [x] **Verification Gate:** `tsc --noEmit && nest build` এবং ইউনিট টেস্টে (`test/notification.unit.test.mjs`) ব্রডকাস্ট রিড আইসোলেশন, প্রিফারেন্স, idempotency ও রোল-লিংক রেজোলিউশন যাচাইকৃত।

### Phase 4: ব্যাকএন্ড ডোমেইন ইভেন্ট ইন্টিগ্রেশন (`EventEmitter2` + Listeners) (`edu-backend`)
সবগুলো ডোমেইন মডিউলে টাইপড ইভেন্ট কনস্ট্যান্ট (`src/modules/notification/events/notification-events.ts`) এবং `@OnEvent(..., { async: true })` লিসেনার (`src/modules/notification/listeners/domain-notifications.listener.ts`) যুক্ত করা হয়েছে:
- [x] **Group A (Notices & Events):** `NoticeService` (`create` when published, `publish`, `update`) ও `AcademicEventService` (`create`, `update`)।
- [x] **Group B (Admissions & Attendance/RFID):** `AdmissionService` (`submitPublicApplication`, `updateStatus` -> `ADMITTED`/`APPROVED`/`REJECTED`), `AttendanceDailyService` (`saveBatch` -> `ABSENT`/`LATE`), `AttendanceRfidService` (`simulateScan` -> `ENTRY`/`EXIT`)।
- [x] **Group C (Examinations, Marks & Results):** `ExamService` (`create`, `update`), `ExamRoutineService` (`create`, `update`, `softDelete`), `ExamHallRoomService` (`invigilatorStaffId`), `MarkEntryService` (`createSingleMark`, `createBulkMarks`, `toggleMarkLock`, `bulkToggleMarkLock`), `ResultProcessingService` (`processExamResults`, `publishResults`, `withholdResults`)।
- [x] **Group D (Finance & Payroll):** `FinanceService` (`generateInvoices`, `collectFee`, `voidTransaction`, `createWaiver`, `deleteWaiver`, `deleteMiscIncome`, `createExpense`, `deleteExpense`, `createSalaryPayment`, `deleteSalaryPayment`)।
- [x] **Group E (Academic Lifecycle & Staff/Auth):** `PromotionService` (`promoteBulkStudents`, `rollbackBatch`), `TransferCertificateService` (`issue`), `TestimonialService` (`issue`), `RfidCardService` (`issue`, `updateStatus`, `replace`), `TeacherAssignmentService`, `SectionClassTeacherService`, `ClassRoutineService`, `SyllabusService`, `DigitalEducationService`, `AcademicYearService` (`setActive`), `StaffMemberService`, `ParentService`, `UserService`, `PasswordService` ও `AuthService`।
- [x] **Verification Gate:** `tsc --noEmit && nest build` (`0` errors), `node --test test/notification.unit.test.mjs` (`4/4` pass), ও লাইভ Socket.IO হ্যান্ডশেক + REST ভেরিফিকেশন (`Guest rejected: MISSING_TOKEN`, `Teacher JWT -> notification:unread-count`, `GET /notifications` & `/preferences` -> `200 OK`) পাস।

### Phase 5: ফ্রন্টএন্ড API, Auth/Role ফিক্স ও Socket ক্লায়েন্ট ফাউন্ডেশন (`bhs` + `butphs`)
- [x] উভয় ফ্রন্টএন্ডে (`bhs-edu-frontend`, `butphs-edu-frontend`) `npm install socket.io-client` (`^4.8.4`) সম্পন্ন।
- [x] `src/lib/api/hybrid-base-query.ts`: `resolveAppRole`-এ `'ACCOUNTANT'` এবং `requireLiveApi` রেজেক্সে `notifications` যুক্ত।
- [x] `src/middleware.ts`: `'/accountant'` ও `'/accountant/:path*'` সুরক্ষিত রুটে যোগ করা (`/accountant/login` বাদ দিয়ে যাতে রিডাইরেক্ট লুপ না হয়)।
- [x] `src/types/proposed/future.ts`: `NotificationCategory`, `NotificationPriority`, এবং `AppNotification` টাইপ ব্যাকএন্ডের লাইভ পেলোডের সাথে কম্প্যাটিবল করা।
- [x] `src/features/notifications/api/notifications.api.ts` ও `src/store/api.ts`: `getMyNotifications`, `getUnreadCount`, `markNotificationRead`, `markAllNotificationsRead`, `deleteNotification`, `getNotificationPreferences`, `updateNotificationPreferences` যুক্ত করা।
- [x] `src/mocks/handlers/content.handler.ts` ও `src/mocks/fixtures/future.fixtures.ts`: `ACCOUNTANT` ও রোল-সঠিক `TEACHER` লিংক যোগ এবং লাইভ ও লিগ্যাসি উভয় মক এন্ডপয়েন্ট সাপোর্ট।
- [x] **Verification Gate:** উভয় ফ্রন্টএন্ডে `tsc --noEmit` + `tsx --test tests/**/*.test.ts` (`35/35`) পাস।

### Phase 6: ফ্রন্টএন্ড রিয়েল-টাইম Socket Provider, Toast, Live Cache Sync ও বেল ড্রপডাউন (`bhs` + `butphs`)
- [x] `src/features/notifications/socket/NotificationSocketProvider.tsx` তৈরি:
  - লগইন থাকা ইউজারের `accessToken` দিয়ে `/notifications`-এ সংযুক্ত হওয়া, টোকেন রোটেট হলে অটো-রিকানেক্ট, লগআউটে ডিসকানেক্ট।
  - `notification:new` রিসিভ হলে `updateQueryData` (তালিকা + `unreadCount` ইনস্ট্যান্ট আপডেট), `sonner` টোস্ট ("দেখুন" বাটনসহ), এবং প্রিফারেন্স অনুযায়ী সাউন্ড।
  - `notification:read`, `notification:read-all`, `domain:invalidate`, ও `session:revoked` হ্যান্ডলিং।
- [x] `src/components/layout/PortalLayout.tsx`: স্ট্যাটিক `useGetBootstrapQuery` বদলে লাইভ `useGetMyNotificationsQuery({ page: 1, limit: 15 })` + `useGetUnreadCountQuery()` (মক মোডে ফলব্যাক সহ) এবং `NotificationSocketProvider` র‍্যাপ করা।
- [x] `src/components/layout/portal/PortalNotificationMenu.tsx` আপগ্রেড:
  - Outside-click ও `Escape` কী বন্ধ করা।
  - `portal` প্রপস নিয়ে নিচে **"সব নোটিফিকেশন দেখুন"** (`/${portal}/notifications`) লিংক যোগ।
  - টাইপ অনুযায়ী আইকন, `URGENT` হাইলাইট, পঠিত/অপঠিত ব্যাকগ্রাউন্ড, এবং `bg-destructive` ব্যাজ (সিমান্টিক টোকেন—BHS ও BUTPHS উভয় থিমে পারফেক্ট)।
- [x] **Verification Gate:** ২টি ব্রাউজার উইন্ডোতে একসাথে অ্যাডমিন + টিচার/অভিভাবক লগইন করে রিয়েল-টাইম রিলোড ছাড়া বেল ব্যাজ ও টোস্ট যাচাই।

### Phase 7: ৫টি পোর্টালের পূর্ণাঙ্গ নোটিফিকেশন সেন্টার পেজ ও নেভিগেশন (`bhs` + `butphs`)
- [x] `src/features/notifications/components/NotificationsCenterPage.tsx` (শেয়ার্ড কম্পোনেন্ট—সিমান্টিক থিম টোকেনে তৈরি, Light/Dark ও রেসপন্সিভ):
  - সার্চ ও টাইপ ফিল্টার ট্যাব (`সব`, `নোটিশ`, `পরীক্ষা ও ফল`, `হাজিরা`, `অর্থ ও ফি`, `ভর্তি`, `সিস্টেম`)।
  - `অপঠিত মাত্র` টগল, পেজিনেশন, প্রতিটি কার্ডে "পঠিত করুন" + ডিপ-লিংক নেভিগেশন + মুছে ফেলা (`Soft Delete`)।
  - নোটিফিকেশন প্রেফারেন্স ড্রয়ার/মডাল (In-App টোস্ট/সাউন্ড ও ক্যাটাগরি মিউট কন্ট্রোল)।
- [x] সকল ৫টি পোর্টালের পেজ তৈরি/আপডেট:
  - `app/admin/notifications/page.tsx` (নতুন)
  - `app/accountant/notifications/page.tsx` (নতুন)
  - `app/teacher/notifications/page.tsx` (আপডেট)
  - `app/parent/notifications/page.tsx` (আপডেট)
  - `app/student/notifications/page.tsx` (আপডেট)
- [x] `src/components/layout/portal/portal-nav.data.ts` ও `src/components/shared/CommandPalette.tsx`:
  - `ADMIN`, `ACCOUNTANT`, `TEACHER`, `PARENT`, `STUDENT` সাইডবারে ও `Cmd+K` কমান্ড প্যালেটে `/{portal}/notifications` যোগ করা।
  - `getCurrentNavContext`-এ `accountant` কেস ফিক্স করা।
- [x] **Verification Gate:** `bhs-edu-frontend` (port 3000) এবং `butphs-edu-frontend` (port 3001) দুই প্রজেক্টেই `tsc --noEmit`, `npm run test`, ও `npm run build` পাস + ৫টি পোর্টালের UI ও Light/Dark থিম যাচাই।

### Phase 8: এন্ড-টু-এন্ড রিয়েল-টাইম ইন্টিগ্রেশন টেস্টিং ও প্রোডাকশন হার্ডেনিং
- [ ] **মাল্টি-রোল E2E ব্রাউজার সিনারিও টেস্ট (`localhost:3000` ও `localhost:3001` উভয়েই):**
  1. **Notice Publish:** Admin নোটিশ পাবলিশ করলে কেবল নির্ধারিত `audiences`-এর রোলগুলোতে রিয়েল-টাইম টোস্ট + বেল ব্যাজ (`+1`) আসবে; অন্য রোলে যাবে না।
  2. **Attendance Absent/RFID:** Teacher `ABSENT` সেভ করলে নির্দিষ্ট সন্তানের Parent পোর্টালে সাথে সাথে `URGENT` নোটিফিকেশন ও `/parent/attendance` লিংক যাবে; অন্য Parent পাবে না।
  3. **Exam Result Publish:** Admin রেজাল্ট পাবলিশ করলে Parent, Student, ও শ্রেণি শিক্ষকের কাছে সাথে সাথে GPA সহ নোটিফিকেশন যাবে।
  4. **Fee Collect & Void:** Accountant ফি সংগ্রহ করলে Parent-এর কাছে রসিদ নং সহ নোটিফিকেশন যাবে; রসিদ `VOID` করলে Admin-এর কাছে অ্যান্টি-ফ্রড সতর্কতা ও Parent-এর কাছে বিজ্ঞপ্তি যাবে।
  5. **Broadcast Isolation & Multi-Tab Sync:** User A কোনো ব্রডকাস্ট পঠিত করলে User A-এর দ্বিতীয় ট্যাবে অপঠিত সংখ্যা কমবে, কিন্তু User B-এর অপঠিত সংখ্যা অপরিবর্তিত থাকবে।
  6. **Security & Reconnect:** আনঅথেনটিকেটেড সকেট রিজেক্ট হবে; টোকেন রিফ্রেশের পর সকেট পুনরায় কানেক্ট থাকবে; Admin ইউজার ডিঅ্যাক্টিভেট করলে লাইভ সেশন সঙ্গে সঙ্গে বন্ধ হবে।
- [ ] **লোড ও স্কেলিং চেক:** বাল্ক ইনভয়েস/রেজাল্ট পাবলিশের (৫০০+ প্রাপক) সময় Prisma `createMany` + ব্যাচড সকেট এমিট পারফরম্যান্স যাচাই।
