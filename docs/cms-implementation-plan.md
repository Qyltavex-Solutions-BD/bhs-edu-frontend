# স্কুল ওয়েবসাইট CMS: পূর্ণাঙ্গ ধাপে ধাপে বাস্তবায়ন পরিকল্পনা (Phases 1–6)

> **ভিত্তি ডকুমেন্ট:** [cms-dynamic-vs-fixed-guide.md](file:///d:/Qyltavex%20Solutions%20BD/edu/bhs-edu-frontend/docs/cms-dynamic-vs-fixed-guide.md)  
> **সমন্বিত প্রজেক্ট:** `edu-backend` + `bhs-edu-frontend` (`localhost:3000`) + `butphs-edu-frontend` (`localhost:3001`)

---

## কাজের সারসংক্ষেপ ও স্কোপ

- **Fixed / Super-Admin Locked (অপরিবর্তনীয়):** `SchoolProfile`-এর মূল `name`, `eiin`, `schoolCode`, `establishedYear`, অফিশিয়াল লোগো/ক্রেস্ট, BHS/BUTPHS থিম ও লেআউট, ১৩-দফা ভর্তি ফর্মের স্ট্যাটিক ফিল্ড লেবেল/অঙ্গীকারনামা, `InstitutionContent` (`HISTORY`/`TRADITION` লকড), `FAQ`, `Privacy Policy`, `Terms`, এবং ফুটারের `Qyltavex` ক্রেডিট ও কপিরাইট কাঠামো।
- **Live Core ERP Auto-Sync (CMS ডুপ্লিকেট নয়):** নোটিশ ও টিকার (`/notices`), শিক্ষকমণ্ডলী (`/staff`), হোমপেজ KPI কাউন্টার (শিক্ষার্থী/শিক্ষক/শ্রেণি/`AttendancePublicSummary`), একাডেমিক রুটিন/সিলেবাস/পরীক্ষা, এবং পাবলিক ফলাফল।
- **Dynamic CMS (অ্যাডমিন প্যানেল থেকে এডিটেবল):**
  1. **যোগাযোগ, ব্র্যান্ডিং-এর নমনীয় অংশ ও কুইক লিংক:** `motto`, `description`, `website`, `socialLinks`, `phone`, `email`, `address`, `mapUrl` (একক সোর্সে সিঙ্ক করা, ডুপ্লিকেশন ছাড়া) + `QuickLink` (সাজানোসহ)।
  2. **হোমপেজ ব্যানার স্লাইডার (`WebsiteBanner`):** ছবি (R2 আপলোড), শিরোনাম, সাবটাইটেল, লিংক, ক্রম ও অ্যাক্টিভ টগল।
  3. **নেতৃত্বের বাণী (`LeadershipMessage`):** সভাপতি ও প্রধান শিক্ষকের ছবি (R2), নাম, পদবি ও বাণী।
  4. **ম্যানেজিং কমিটি ও প্রশাসনিক তালিকা (`ManagingCommitteeMember`, `Administrator`):** ছবি (R2), নাম, পদবি, ফোন, মেয়াদ (`startDate`/`endDate`)।
  5. **অবকাঠামো ও সুবিধা (`SchoolFacility`) + মৌলিক লক্ষ্য/দৃষ্টিভঙ্গি (`mission`, `vision`)**।
  6. **ভর্তি ক্যাম্পেইন (`AdmissionContent` — শুধু মৌসুমি ফিল্ড):** `admissionStatus` (`OPEN`/`UPCOMING`/`CLOSED`), `academicSession`, শুরু/শেষ/পরীক্ষার তারিখ, `applicationFee`, `helplinePhone`, PDF লিংক (R2)।
  7. **ছবি ও ভিডিও গ্যালারি (`Gallery` + `GalleryMedia`)** (R2 আপলোড, Base64 নয়)।
  8. **সংবাদ, ইভেন্ট ও ক্লাব কার্যক্রম, এবং নিয়োগ বিজ্ঞপ্তি (`News`, `Event`/`EventCategory`, `Career`)** — PDF/ইমেজ R2 আপলোডসহ।
  9. **প্রকাশনা ও অর্জন (`Publication`, `Achievement` / Stars & Alumni)** — R2 কভার ও PDF আপলোডসহ।

---

### Phase 1: ব্যাকএন্ড স্কিমা ক্লিনআপ, মিডিয়া স্টোরেজ ও সিড সিঙ্ক (`edu-backend`)
- [x] `prisma/schema/website-content.prisma`-এর `AdmissionContent` থেকে হার্ডকোডেড BUTPHS ডিফল্ট টেক্সট/EIIN (`113585`) অপসারণ ও স্কিমায় প্রয়োজনীয় `admissionStatus`, `showOnHomepage`, `bannerTitle`, `bannerSubtitle`, `eligibleClasses` ও মিডিয়া কী ফিল্ড নিশ্চিত করা (`prisma migrate dev --name cms_fields_and_cleanup` + `prisma validate`)।
- [x] `prisma/schema/institution.prisma`: `SchoolProfile`-এ `motto` ও `ContactInformation` একক সোর্স সিঙ্কের জন্য প্রয়োজনীয় রিলেশন/ফিল্ড যাচাই।
- [x] `src/shared/storage/` (`StorageService`): CMS ছবি ও PDF আপলোডের জন্য পোলি-পার্ট/সাইনড মিডিয়া হেল্পার (`/cms/media` upload + read/redirect + `StorageCleanup` দিয়ে পুরোনো ফাইল ডিলিট) প্রস্তুত করা।
- [x] `prisma/seeds/institution.seed.ts` (এবং `prisma/seeds/cms.seed.ts`): BHS/BUTPHS উভয় পরিবেশের জন্য পরিচ্ছন্ন প্রাথমিক `WebsiteBanner`, `LeadershipMessage`, `ManagingCommitteeMember`, `SchoolFacility`, `AdmissionContent`, `ContactInformation`, `QuickLink`, `Gallery`, `EventCategory`, `Event`, `News`, `Career`, `Publication`, `Achievement` সিড তৈরি ও চালানো।
- [x] **Verification Gate:** `prisma validate`, `prisma migrate deploy`, `prisma:seed`, `tsc --noEmit` ও `nest build` পাস।

### Phase 2: ব্যাকএন্ড Core CMS API (প্রোফাইল-লক, ব্যানার, কুইক লিংক, পরিচিতি ও কমিটি) (`edu-backend`)
- [x] নতুন/বর্ধিত `CmsModule` ও কন্ট্রোলার/সার্ভিস তৈরি (`@Roles('ADMIN')` + `AuditLogInterceptor` সুরক্ষিত):
  - `SchoolProfile` (`PATCH /cms/profile`): কেবল `motto`, `description`, `website`, `phone`, `email`, `address`, `mission`, `vision`, `socialLinks` এডিটযোগ্য রাখা; `name`, `eiin`, `schoolCode`, `establishedYear`, `logo` রুটিন CMS থেকে ইগনোর/লকড রাখা।
  - `ContactInformation` (`GET /cms/contact`, `PUT /cms/contact`): `SchoolProfile`-এর `phone`, `email`, `address`-এর সাথে অটো-সিঙ্ক রাখা (ডুপ্লিকেশন রোধ)।
  - `QuickLink` (`institution/quick-link`): বিদ্যমান CRUD-এ `POST /quick-links/reorder` যোগ করা।
  - `WebsiteBanner` CRUD + `reorder` + `toggle` (`/cms/banners/*`, R2 ছবি আপলোডসহ)।
  - `LeadershipMessage` CRUD + `toggle` (`/cms/leadership/*`, R2 ছবি)।
  - `ManagingCommitteeMember` & `Administrator` CRUD (`/cms/committee/*`, `/cms/administrators/*`, R2 ছবি)।
  - `SchoolFacility` CRUD + `toggle` (`/cms/facilities/*`) ও `InstitutionContent` (কেবল `INFRASTRUCTURE`/`INTRODUCTION` এডিট; `HISTORY`/`TRADITION` ফিক্সড/সুরক্ষিত)।
- [x] **Verification Gate:** Unit/integration টেস্ট + Swagger-এ সব এন্ডপয়েন্ট ভেরিফিকেশন (`tsc --noEmit && nest build`)।

### Phase 3: ব্যাকএন্ড Community, Admission & Public Website API (`edu-backend`)
- [x] `Gallery` ও `GalleryMedia` CRUD + `reorder` + `toggle` (`/cms/galleries/*`, R2 ছবি ও YouTube/ভিডিও লিংক)।
- [x] `AdmissionContent` (`GET /cms/admission-content`, `PUT /cms/admission-content` — কেবল মৌসুমি ক্যাম্পেইন ফিল্ড ও R2 PDF লিংক এডিটযোগ্য; ১৩-দফা ফর্ম লেবেল অপরিবর্তিত)।
- [x] `Publication` CRUD + `toggle` (`/cms/publications/*`, R2 কভার ও PDF), `Achievement` CRUD + `toggle` (`/cms/achievements/*`, R2 ছবি)।
- [x] `News` CRUD + `toggle` (`/cms/news/*`), `EventCategory` + `Event` CRUD + `toggle` (`/cms/events/*`), `Career` CRUD + `toggle` (`/cms/careers/*`, R2 সার্কুলার PDF)।
- [x] **পাবলিক সমন্বিত API (`GET /public/website/home` ও `/public/website/*`, Auth-মুক্ত):**
  - শুধু `isPublished = true` / `isActive = true` CMS কনটেন্ট,
  - কোর ERP থেকে সরাসরি লাইভ `Staff` (শিক্ষকমণ্ডলী), `Notice` (প্রকাশিত), এবং আসল KPI কাউন্টার (সক্রিয় শিক্ষার্থী, শিক্ষক, শ্রেণি ও `AttendancePublicSummary`) একত্রে রিটার্ন করা।
- [x] **Verification Gate:** `edu-backend` পূর্ণাঙ্গ টেস্ট + লাইভ `curl`/Node API ভেরিফিকেশন (পাবলিক এন্ডপয়েন্ট খসড়া ডাটা লিক করে না তা নিশ্চিত করা)।

### Phase 4: ফ্রন্টএন্ড API লেয়ার ও Admin CMS আপগ্রেড (`bhs` + `butphs` উভয়েই)
- [x] `src/lib/api/hybrid-base-query.ts`-এ `cms`, `quick-links`, `public/website` রুটগুলো `requireLiveApi`-তে যোগ করা।
- [x] `src/features/content/api/content.api.ts`-কে লাইভ REST এন্ডপয়েন্ট ও R2 `FormData` মিডিয়া আপলোডে মাইগ্রেট করা।
- [x] `AdminWebsiteHomePage.tsx`: `name`, `eiin`, `schoolCode`, `establishedYear` ফিল্ডগুলোকে Read-Only/Fixed লক করা; `branding` ও `contact` ডুপ্লিকেশন দূর করা; ব্যানারে R2 ইমেজ আপলোড ও আসল DB রিঅর্ডার যুক্ত করা।
- [x] `AdminWebsiteAboutPage.tsx`, `AdminWebsiteMediaPage.tsx`, `AdminNoticesAndEventsPage.tsx`: `Base64 Data URL` reader সরিয়ে R2 ফাইল/PDF আপলোডার বসানো (`Career` সার্কুলার PDF সহ); `AdmissionContent` ট্যাবে কেবল মৌসুমি ক্যাম্পেইন ফিল্ড রাখা; `HISTORY`/`TRADITION` ফিক্সড/প্রটেক্টেড করা।
- [x] `tsc --noEmit` ও `tsx --test` পাস + Chrome-এ `localhost:3000` (BHS) ও `localhost:3001` (BUTPHS)-এ অ্যাডমিন CMS CRUD লাইভ টেস্ট।

### Phase 5: ফ্রন্টএন্ড পাবলিক ওয়েবসাইট লাইভ ইন্টিগ্রেশন (`bhs` + `butphs` উভয়েই)
- [x] `PublicLayout.tsx`, `PublicHeader.tsx`, `PublicDesktopNav.tsx`, `PublicFooter.tsx`: `useGetBootstrapQuery()` বাদ দিয়ে লাইভ `GET /public/website/layout` (বা `home`) থেকে `schoolProfile` ও `quickLinks` নেওয়া (হার্ডকোডেড টেক্সটের জায়গায় Locked `SchoolProfile` + Fixed `Qyltavex` ক্রেডিট রাখা)।
- [x] `HomePage.tsx` ও হোম সেকশনসমূহ (`HomeHeroSection`, `HomeNoticeSection`, `HomeAdmissionBanner`, `HomeCampusLifeSection`, `HomeFacultySection` — লাইভ `Staff` থেকে, `HomeWhyStudySection` — আসল KPI সহ, `HomeStarsSection`, `HomeNewsSection`, `HomeContactMapSection`): সম্পূর্ণ লাইভ ব্যাকএন্ড ডাটায় নেওয়া।
- [x] পাবলিক সাব-পেজ (`/about/*`, `/news`, `/events`, `/gallery`, `/publications`, `/achievements`, `/careers`, `/admission/*`, `/contact`) এবং BUTPHS-এর অতিরিক্ত রুট (`/about/chairman-message`, `/about/head-teacher-message`, `/about/stars`, `/clubs/[slug]`, `/activities/[slug]`, `/others/*`) লাইভ API-তে নেওয়া।
- [x] `tsc --noEmit` ও `tsx --test` পাস + Chrome-এ লাইভ পাবলিক সাইট ভেরিফিকেশন।

### Phase 6: পূর্ণাঙ্গ এন্ড-টু-এন্ড ক্রস-অ্যাপ ব্রাউজার ভেরিফিকেশন ও প্রোডাকশন বিল্ড
- [x] অ্যাডমিন CMS (`localhost:3000/admin/website/*` ও `localhost:3001/admin/website/*`) থেকে ব্যানার, নিউজ, ইভেন্ট, ক্যারিয়ার (PDF), কমিটি, নেতৃত্বের বাণী, গ্যালারি, ভর্তি ক্যাম্পেইন ও যোগাযোগ তথ্য পরিবর্তন -> ডাটাবেজ ও R2-তে সংরক্ষণ -> রিফ্রেশ করে পাবলিক সাইটে তাৎক্ষণিক ভিজিবিলিটি যাচাই (Light & Dark মোড)।
- [x] অপ্রকাশিত (`Draft`/`Inactive`) কনটেন্ট পাবলিক সাইটে লুকানো থাকে তা যাচাই।
- [x] ৩টি রিপোজিটরিতেই চূড়ান্ত প্রোডাকশন বিল্ড (`edu-backend`: `tsc --noEmit && nest build`; `bhs` ও `butphs`: `tsc --noEmit && tsx --test && next build --webpack && check-bundle-budget.mjs`) সম্পন্ন।
