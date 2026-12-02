# স্কুল ওয়েবসাইট CMS: কোন অংশ Dynamic হবে, কোনটি Live ERP, আর কোনটি Fixed থাকবে — পূর্ণাঙ্গ অডিট ও সিদ্ধান্ত গাইড

> **লক্ষ্য প্রজেক্টসমূহ:** `edu-backend` + `bhs-edu-frontend` (ভোজেশ্বর উচ্চ বিদ্যালয়, EIIN: `113587`) + `butphs-edu-frontend` (বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়, EIIN: `113585`, কোড: `৬১০২`)  
> **উদ্দেশ্য:** অ্যাডমিন প্যানেল থেকে ওয়েবসাইট পরিচালনার জন্য কেবল প্রয়োজনীয় ও পরিবর্তনশীল অংশগুলোকে **Dynamic CMS** করা, প্রাতিষ্ঠানিক/আইনগত/টেমপ্লেট অংশগুলোকে **Fixed** রাখা এবং কোরের তথ্যগুলোকে ডুপ্লিকেট না করে **Live ERP** থেকে অটো-সিঙ্ক করা।

---

## ১. মূল নীতি: ৩-স্তরের সিদ্ধান্ত কাঠামো (3-Tier Classification Rule)

বাংলাদেশের একটি মাধ্যমিক বিদ্যালয়ের ওয়েবসাইটের সবকিছু এডিটেবল CMS বানালে ৩টি বড় সমস্যা তৈরি হয়:
1. **ভুল এডিটে সিস্টেম ভেঙে যাওয়া:** ভুল করে EIIN, স্কুল কোড, প্রতিষ্ঠার সন বা থিম বদলে ফেললে অ্যাডমিট কার্ড, মার্কশিট, TC ও ব্র্যান্ডিংয়ে ত্রুটি হয়।
2. **ডাটা ডুপ্লিকেশন:** শিক্ষক তালিকা, নোটিশ, রুটিন বা শিক্ষার্থী সংখ্যা কোর ERP-তে থাকার পরও CMS-এ আলাদা করে এন্ট্রি দিলে দু'জায়গায় দুই রকম তথ্য দেখায়।
3. **অযথা কোড ও মেইনটেন্যান্স জটিলতা:** ১৩-দফা ভর্তি ফরমের প্রতি লাইন বা স্ট্যাটিক আইনগত টেক্সট ডাটাবেসে রাখার কোনো বাস্তব সুবিধা নেই।

তাই পুরো ওয়েবসাইট ও প্রতিষ্ঠান মডিউলকে ৩টি স্পষ্ট ভাগে ভাগ করা উচিত:

| স্তর | নাম | কখন ব্যবহার হবে? | কোথা থেকে নিয়ন্ত্রিত হবে? |
| :--- | :--- | :--- | :--- |
| **Tier 1** | **Dynamic CMS** ✅ | সাপ্তাহিক, মাসিক বা বাৎসরিক ভিত্তিতে বদলায় (ব্যানার, নিউজ, ইভেন্ট, গ্যালারি, কমিটি, বাণী, ক্যারিয়ার, ভর্তি তারিখ, যোগাযোগ) | **অ্যাডমিন প্যানেল** (`/admin/website/*`, `/admin/news`, `/admin/events`, `/admin/careers`) |
| **Tier 2** | **Live Core ERP Auto-Sync** 🔄 | যেসব তথ্য মূল স্কুল ERP-তে ইতোমধ্যেই আছে (শিক্ষক তালিকা, নোটিশ, রুটিন, সিলেবাস, ফলাফল, শিক্ষার্থী/হাজিরা পরিসংখ্যান) | **কোর ERP মডিউল** (`/admin/staff`, `/notices`, `/admin/academic`, `/admin/results`) — CMS-এ ডুপ্লিকেট এডিটর থাকবে না |
| **Tier 3** | **Fixed / System-Locked** 🔒 | থিম/ডিজাইন, লেআউট, মেনু রুট, EIIN/স্কুল কোড/স্থাপিত সন, ১৩-দফা ফর্ম স্ট্রাকচার, নীতিমালা ও ফুটার ক্রেডিট | **কোডবেস / Seed / Super-Admin Lock** — রুটিন অ্যাডমিন CMS থেকে লক বা হাইড থাকবে |

---

## ২. বর্তমান কোডবেস ও ডাটাবেজ অডিট (এক নজরে)

### ক) ডাটাবেজে ইতোমধ্যে কী কী মডেল আছে (`edu-backend/prisma/schema/`)
ব্যাকএন্ডের [institution.prisma](file:///d:/Qyltavex%20Solutions%20BD/edu/edu-backend/prisma/schema/institution.prisma), [website-content.prisma](file:///d:/Qyltavex%20Solutions%20BD/edu/edu-backend/prisma/schema/website-content.prisma) এবং [notice-event.prisma](file:///d:/Qyltavex%20Solutions%20BD/edu/edu-backend/prisma/schema/notice-event.prisma)-তে ইতোমধ্যে প্রায় সব টেবিল তৈরি আছে:
- **ইতিমধ্যে লাইভ API আছে:** `Notice` (`/notices`, Cloudflare R2 PDF সহ), `QuickLink` (`/institution/quick-link*`), এবং `SchoolProfile` (কেবল `GET /institution/profile` রিড-অনলি)।
- **টেবিল আছে, কিন্তু ব্যাকএন্ড CRUD API এখনো নেই:** `WebsiteBanner`, `LeadershipMessage`, `ManagingCommitteeMember`, `Administrator`, `SchoolFacility`, `InstitutionContent`, `Gallery`, `GalleryMedia`, `AdmissionContent`, `ContactInformation`, `Publication`, `Achievement`, `News`, `EventCategory`, `Event`, `Career`।
- **অ্যাগ্রিগেট-অনলি টেবিল:** `AttendancePublicSummary` (পাবলিক হাজিরার সারসংক্ষেপ—ম্যানুয়াল CMS নয়)।

### খ) ফ্রন্টএন্ডে বর্তমানে কী অবস্থা (`bhs-edu-frontend` ও `butphs-edu-frontend`)
উভয় ফ্রন্টএন্ডেই নিচের অ্যাডমিন CMS পেজগুলো বানানো আছে, কিন্তু বর্তমানে [content.api.ts](file:///d:/Qyltavex%20Solutions%20BD/edu/bhs-edu-frontend/src/features/content/api/content.api.ts) (`/cms/upsert`, `/cms/toggle`, `/cms/delete`, `/cms/reorder`, `/cms/contact-info`, `/cms/admission-content`) ও `useGetBootstrapQuery()`-র মাধ্যমে **মক ডাটায়** চলছে:
- [AdminWebsiteHomePage.tsx](file:///d:/Qyltavex%20Solutions%20BD/edu/bhs-edu-frontend/src/features/admin-website/components/AdminWebsiteHomePage.tsx) (`branding`, `banners`, `quick-links`, `contact`)
- [AdminWebsiteAboutPage.tsx](file:///d:/Qyltavex%20Solutions%20BD/edu/bhs-edu-frontend/src/features/admin-website/components/AdminWebsiteAboutPage.tsx) (`history`, `mission`, `leadership`, `committee`, `facilities`)
- [AdminWebsiteMediaPage.tsx](file:///d:/Qyltavex%20Solutions%20BD/edu/bhs-edu-frontend/src/features/admin-website/components/AdminWebsiteMediaPage.tsx) (`gallery`, `admission`, `publications`, `achievements`)
- [AdminNoticesAndEventsPage.tsx](file:///d:/Qyltavex%20Solutions%20BD/edu/bhs-edu-frontend/src/features/admin-content/components/AdminNoticesAndEventsPage.tsx) (`notices` লাইভ, তবে `news`, `events`, `careers` মক)
- [AdminWebsiteCmsPage.tsx](file:///d:/Qyltavex%20Solutions%20BD/edu/bhs-edu-frontend/src/features/admin-content/components/AdminWebsiteCmsPage.tsx) ও [AdminInstitutionPage.tsx](file:///d:/Qyltavex%20Solutions%20BD/edu/bhs-edu-frontend/src/features/admin-core/components/AdminInstitutionPage.tsx) (লিগ্যাসি/সমন্বিত রুট)

> [!IMPORTANT]
> বর্তমান ফ্রন্টএন্ডের `AdminWebsiteHomePage.tsx`-এ **বিদ্যালয়ের নাম, EIIN, বিদ্যালয় কোড ও স্থাপিত সন** এবং `AdminWebsiteMediaPage.tsx`-এ `galleryMedia` ও ব্যানারে **১০ মেগাবাইট পর্যন্ত Base64 Data URL** বানানোর কোড আছে। লাইভ ব্যাকএন্ড করার সময় আইডেন্টিটি ফিল্ড লক করতে হবে এবং Base64-এর বদলে **Cloudflare R2 ফাইল আপলোড** ব্যবহার করতে হবে।

---

## ৩. অংশভিত্তিক চূড়ান্ত সিদ্ধান্ত ম্যাট্রিক্স (Dynamic vs Live ERP vs Fixed)

### ৩.১ বিদ্যালয় পরিচিতি ও ব্র্যান্ডিং (`SchoolProfile` + Header/Footer/Print)

| ফিল্ড / অংশ | শ্রেণি | কারণ ও সিদ্ধান্ত |
| :--- | :---: | :--- |
| বিদ্যালয়ের মূল নাম (`name`, বাংলা/ইংরেজি) | **Fixed / Super-Admin Only** 🔒 | হেডার, অ্যাডমিট কার্ড, মার্কশিট, প্রশংসাপত্র ও TC-তে ব্যবহৃত হয়। সাধারণ অ্যাডমিনের রুটিন CMS-এ এডিটযোগ্য রাখা ঝুঁকিপূর্ণ। |
| `EIIN` (`113587` / `113585`), `schoolCode` (`৬১০২`), `establishedYear` (`1978` / `1898`) | **Fixed / Seed-Locked** 🔒 | বোর্ড কর্তৃক স্থায়ীভাবে নির্ধারিত আইডি ও প্রতিষ্ঠা সন; একবার সেট হলে পরিবর্তন হয় না। UI-তে **Read-Only ব্যাজ** হিসেবে দেখানো উচিত। |
| অফিশিয়াল লোগো / ক্রেস্ট (`logo`, Favicon) এবং থিম কালার (`#1C6440` BHS / `#102A78` BUTPHS) | **Fixed (Code & Asset)** 🔒 | প্রতিটি স্কুলের নিজস্ব ভিজ্যুয়াল পরিচয়, ডার্ক/লাইট মোড কনট্রাস্ট এবং CSS টোকেনের সাথে সরাসরি যুক্ত। |
| **মূলমন্ত্র (Motto)**, সংক্ষিপ্ত পরিচিতি (`description`), `website` URL | **Dynamic (Settings / Infrequent)** ✅ | প্রয়োজনে অ্যাডমিন প্রোফাইল সেটিংস থেকে হালনাগাদ করতে পারবেন। |
| **অফিস ফোন, হেল্পলাইন, ইমেইল, অফিসের ঠিকানা, সোশ্যাল লিংক (`socialLinks`)** | **Dynamic CMS** ✅ | নম্বর বা ফেসবুক/ইউটিউব লিংক বদলালে অ্যাডমিন প্যানেল থেকে সাথে সাথে আপডেট হওয়া প্রয়োজন। |

---

### ৩.২ হোমপেজ (`HomePage` ও পাবলিক ল্যান্ডিং সেকশন)

| হোমপেজ সেকশন | শ্রেণি | কারণ ও বাস্তবায়ন দিকনির্দেশনা |
| :--- | :---: | :--- |
| **হিরো ব্যানার স্লাইডার (`WebsiteBanner`)** | **Dynamic CMS** ✅ | অনুষ্ঠান, ক্রীড়া, ভর্তি বা নতুন ক্যাম্পাস ছবি যুক্ত/লুকানো/ক্রম (`sortOrder`) বদলানো প্রায়ই লাগে। ছবি, শিরোনাম, সাবটাইটেল ও CTA লিংক থাকবে। |
| **ডিজিটাল নোটিশ বোর্ড ও স্ক্রলিং টিকার** | **Live Core ERP** 🔄 | ইতোমধ্যে `/notices` মডিউল দিয়ে ১০০% লাইভ; শুধু `HomePage.tsx` থেকে মক `db.schoolProfile` নির্ভরতা সরিয়ে লাইভ `SchoolProfile` নিলেই হবে। |
| **সভাপতি ও প্রধান শিক্ষকের বাণী (`LeadershipMessage`)** | **Dynamic CMS** ✅ | নতুন সভাপতি/প্রধান শিক্ষক দায়িত্ব নিলে ছবি, নাম, পদবি ও বাণী পরিবর্তন হয়। BHS-এর পাশাপাশি BUTPHS-এর `/about/chairman-message` ও `/about/head-teacher-message` পেজও এই একটাই লাইভ API ব্যবহার করবে। |
| **ভর্তি ক্যাম্পেইন ব্যানার (`AdmissionContent`)** | **Dynamic CMS (আংশিক)** ✅ | বছরের নির্দিষ্ট সময়ে ভর্তি `OPEN / UPCOMING / CLOSED`, সেশন (`২০২৭`), আবেদনের শুরু-শেষ তারিখ, পরীক্ষার তারিখ, ফরম ফি ও হেল্পলাইন বদলায়। |
| **ক্যাম্পাস লাইফ / গ্যালারি প্রিভিউ (`Gallery` + `GalleryMedia`)** | **Dynamic CMS** ✅ | জাতীয় দিবস, বার্ষিক ক্রীড়া, বিজ্ঞান মেলার ছবি/ভিডিও লিংক নিয়মিত যোগ হয়। |
| **আমাদের শিক্ষকমণ্ডলী (`HomeFacultySection`)** | **Live Core ERP** 🔄 | এটি CMS নয়—সরাসরি `StaffModule` (`TEACHER` স্ট্যাটাস `ACTIVE`) থেকে ডিপার্টমেন্ট ও ডেজিগনেশনসহ অটো-সিঙ্ক হবে। |
| **কৃতি শিক্ষার্থী ও অ্যালামনাই (`Achievement` / Stars)** | **Dynamic CMS** ✅ | প্রতি বছর SSC বৃত্তি, বিজ্ঞান অলিম্পিয়াড বিজয়ী ও উল্লেখযোগ্য প্রাক্তন শিক্ষার্থীদের (`INSTITUTION_ACHIEVEMENT`, `STUDENT_STAR`, `NOTABLE_ALUMNI`) তালিকা বাড়বে। |
| **সাম্প্রতিক সংবাদ ও ইভেন্ট (`News` / `Event`)** | **Dynamic CMS** ✅ | বিদ্যালয়ের নিয়মিত সংবাদ, ক্রীড়া/বিতর্ক/সাংস্কৃতিক ইভেন্ট প্রকাশ ও হাইড করার জন্য CMS আবশ্যক। |
| **হোমপেজ KPI কাউন্টার (শিক্ষার্থী, শিক্ষক, শ্রেণি সংখ্যা)** | **Live Core ERP** 🔄 | কখনো CMS থেকে হাতে সংখ্যা লিখবেন না—ডাটাবেজের আসল `Student` + `Staff` + `SchoolClass` + `AttendancePublicSummary` থেকে ডাইনামিকভাবে গণনা হয়ে আসবে। |
| **যোগাযোগ ও গুগল ম্যাপ (`ContactInformation`)** | **Dynamic CMS** ✅ | ফোন, ইমেইল, অফিস সময়, ঠিকানা এবং Google Maps `embed/mapUrl` অ্যাডমিন থেকে সেট করা যাবে। |
| **দ্রুত লিংক (`QuickLink`)** | **Dynamic CMS** ✅ | শিক্ষা বোর্ড, NCTB, DSHE বা ফরম লিংক (`sortOrder`, `openInNewTab`, `isActive`)—ব্যাকএন্ড API ইতোমধ্যে আছে। |
| **হিরো লেআউট, ৪-বাটন ফ্লোটিং ডক, সেকশন অর্ডার, অ্যানিমেশন, কার্ড ডিজাইন** | **Fixed (Code)** 🔒 | ইউজার যেন হোমপেজের গ্রিড বা কার্ডের ডিজাইন ভাঙতে না পারেন—শুধু ভিতরের কনটেন্ট/ডাটা বদলাবে, কাঠামো ফিক্সড থাকবে। |

---

### ৩.৩ পরিচিতি ও প্রাতিষ্ঠানিক পেজসমূহ (`/about/*` ও `/admin/website/about`)

| সাব-মডিউল | শ্রেণি | কারণ ও সিদ্ধান্ত |
| :--- | :---: | :--- |
| **ম্যানেজিং কমিটি (`ManagingCommitteeMember`)** | **Dynamic CMS** ✅ | প্রতি ২ বছর পর বা উপ-নির্বাচনে কমিটি পরিবর্তন হয় (`name`, `designation`, `photo`, `phone`, `startDate`, `endDate`)। |
| **প্রশাসনিক তালিকা (`Administrator`)** | **Dynamic CMS (Staff-linked)** ✅ | প্রধান শিক্ষক / সহকারী প্রধান শিক্ষকের মেয়াদ (`startDate`, `endDate`) ও ছবি। সম্ভব হলে `Staff` টেবিলের `staffId` থেকে তথ্য টেনে আনা উত্তম। |
| **অবকাঠামো ও সুবিধা (`SchoolFacility`)** | **Dynamic CMS (Infrequent)** ✅ | নতুন ল্যাব, মাল্টিমিডিয়া রুম বা গ্রন্থাগার সুবিধা যুক্ত হলে ছবি ও বর্ণনাসহ আপডেট করা যাবে। |
| **লক্ষ্য ও দৃষ্টিভঙ্গি (`mission`, `vision`)** | **Semi-Fixed / Rare Edit** 🔒 | প্রতিষ্ঠানের মূল দর্শন সচরাচর বদলায় না; তবে প্রোফাইল সেটিংসে হালনাগাদের সীমিত অপশন রাখা যায়। |
| **প্রতিষ্ঠানের ইতিহাস ও ঐতিহ্য (`InstitutionContent`: `HISTORY`, `TRADITION`)** | **Fixed / Super-Admin Only** 🔒 | ১৯৭৮ (BHS) বা ১৮৯৮ (BUTPHS) সালের ইতিহাস একটি স্থায়ী দলিল—সাধারণ CMS অপারেটরের হাতে বারবার এডিটের বদলে `SUPER_ADMIN` বা কনটেন্ট-লক পর্যায়ে রাখা নিরাপদ। |

---

### ৩.৪ একাডেমিক, ভর্তি, প্রকাশনা ও অন্যান্য পাবলিক পেজ (`/academics/*`, `/admission/*`, ইত্যাদি)

| পেজ / মডিউল | শ্রেণি | কোন সোর্স থেকে চলবে? |
| :--- | :---: | :--- |
| শ্রেণি, বিষয়, সিলেবাস, ক্লাস রুটিন, পরীক্ষার সময়সূচি, একাডেমিক ক্যালেন্ডার | **Live Core ERP** 🔄 | সম্পূর্ণভাবে `AcademicModule` ও `ExaminationModule` থেকে আসবে (পৃথক CMS নেই)। |
| পাবলিক ফলাফল ও মার্কশিট (`/results`) | **Live Core ERP** 🔄 | `ExaminationModule`-এর `PUBLISHED` রেজাল্ট থেকে অটোমেটিক। |
| অনলাইন ভর্তি আবেদন ও স্ট্যাটাস ট্র্যাকিং (`/admission/apply`, `/status`) | **Live Core ERP** 🔄 | `AdmissionModule` (`OnlineAdmission`) থেকে অটোমেটিক। |
| **১৩-দফা ভর্তি ফরমের ফিল্ডসমূহ (`AdmissionContent`-এর `01..13` নোটিশ ও অঙ্গীকারনামা টেক্সট)** | **Fixed Template** 🔒 | এগুলো বাংলাদেশের বোর্ড/ভর্তি ফরম্যাট অনুযায়ী স্থির—অ্যাডমিন UI-তে ১৩টি টেক্সটবক্স এডিট করতে দেওয়া অপ্রয়োজনীয়। কেবল **ভর্তি অবস্থা, সেশন, তারিখ, ফি, হেল্পলাইন ও PDF ফরম লিংক** CMS-এ থাকবে। |
| **নিয়োগ বিজ্ঞপ্তি (`Career`)** | **Dynamic CMS** ✅ | নতুন শিক্ষক/কর্মচারী নিয়োগ বিজ্ঞপ্তি, সার্কুলার PDF ও ডেডলাইন নিয়মিত প্রকাশ ও বন্ধ করা লাগে। |
| **প্রকাশনা ও ম্যাগাজিন (`Publication`)** | **Dynamic CMS** ✅ | বার্ষিকী, দেয়াল পত্রিকা ও জার্নাল PDF প্রতি বছর যুক্ত হয়। |
| **ক্লাব ও সহশিক্ষা কার্যক্রম (BUTPHS `/clubs/[slug]`, `/activities/[slug]`)** | **Dynamic CMS (`EventCategory` / `Event` ভিত্তিক)** ✅ | আলাদা হার্ডকোডেড পেজের বদলে `Event` ও `EventCategory` (`SCOUTS`, `GIRL_GUIDES`, `DEBATE`, `SPORTS`, `CULTURAL`) থেকেই ডাইনামিকভাবে ফিড করা উচিত। |
| **FAQ (`/faq`), Privacy Policy, Terms & Conditions, Terms of Service** | **Fixed (Code)** 🔒 | আইনগত নীতিমালা ও সাধারণ FAQ কোডে স্থির রাখা সবচেয়ে নিরাপদ; এগুলো বারবার বদলায় না। |
| **ফুটার কপিরাইট ও ডেভেলপার/মেইনটেন্যান্স ক্রেডিট** | **Fixed (Code)** 🔒 | সফটওয়্যার ভেন্ডরের ক্রেডিট ও কপিরাইট স্ট্রাকচার কোনো স্কুল অ্যাডমিন যেন CMS থেকে মুছে ফেলতে না পারেন, সেজন্য কোডে ফিক্সড থাকবে। |

---

## ৪. গুরুত্বপূর্ণ কারিগরি সতর্কতা (বাস্তবায়নের আগে অবশ্যই করণীয়)

1. **Base64 ইমেজ/ভিডিও সম্পূর্ণ বন্ধ করে Cloudflare R2 আপলোড ব্যবহার:**
   - বর্তমানে `AdminWebsiteHomePage`, `AdminWebsiteAboutPage` ও `AdminWebsiteMediaPage`-তে `FileReader.readAsDataURL()` দিয়ে `data:image/...` এবং `10 MB` পর্যন্ত ভিডিও ডাটা-ইউআরএল পাঠানো হচ্ছে।
   - লাইভ ব্যাকএন্ডে এগুলোকে সরাসরি `multipart/form-data` বা Presigned URL-এর মাধ্যমে **Cloudflare R2**-তে আপলোড করতে হবে (যেভাবে `NoticeModule`-এ `attachmentKey` + `StorageCleanup` করা হয়েছে), এবং ডিলিট/রিপ্লেসের সময় পুরোনো R2 অবজেক্ট ডিলিট করতে হবে।
2. **BHS ও BUTPHS-এর স্কুল-স্পেসিফিক ডিফল্ট পৃথকীকরণ:**
   - [website-content.prisma](file:///d:/Qyltavex%20Solutions%20BD/edu/edu-backend/prisma/schema/website-content.prisma#L57-L88)-এর `AdmissionContent` মডেলে এখনো BUTPHS-এর নাম ও EIIN (`113585`) `@default(...)` হিসেবে হার্ডকোডেড আছে। এই স্কিমা ডিফল্টগুলো সরিয়ে প্রতিটি স্কুলের `Seed` ও `SchoolProfile` থেকেই পড়া উচিত, যাতে BHS ও BUTPHS-এর কোনো তথ্য মিশে না যায়।
3. **পাবলিক API বনাম অ্যাডমিন API (পাবলিশ গার্ড ও ক্যাশ ইনভ্যালিডেশন):**
   - পাবলিক এন্ডপয়েন্ট (যেমন `GET /public/website/home`, `GET /cms/news`, `GET /cms/events`) **কোনো Auth ছাড়াই** কেবল `isPublished = true` ও `isActive = true` ডাটা ফেরত দেবে।
   - অ্যাডমিন এন্ডপয়েন্ট (`/admin/cms/*`) কঠোরভাবে `@Roles('ADMIN')` (`SUPER_ADMIN` শুধু লকড প্রোফাইল ফিল্ডের জন্য) ও `AuditLogInterceptor` দ্বারা সুরক্ষিত থাকবে।
   - পাবলিক ডাটা এডিট হলে ফ্রন্টএন্ড RTK Query-র `'Institution'` / `'Bootstrap'` ট্যাগ (এবং প্রয়োজনে `domain:invalidate`) সাথে সাথে রিফ্রেশ হবে।
4. **লগইন ও এডিট অডিট লগ:**
   - অ্যাডমিন যখন কোনো নিউজ, কমিটি সদস্য, ব্যানার বা ভর্তি তারিখ আপডেট করবেন, প্রতিটি পরিবর্তন `AuditLog`-এ রেকর্ড হবে।

---

## ৫. বাস্তবায়নের ধাপভিত্তিক প্রস্তাবিত রোডম্যাপ (যখন কাজ শুরু করবেন)

1. **Phase 1 — Backend Core CMS API + R2 Media Upload Service:**
   - একক বা মডুলার `CmsModule` / `InstitutionModule` তৈরি করে `SchoolProfile` (অনুমোদিত এডিটেবল ফিল্ড মাত্র), `ContactInformation`, `WebsiteBanner`, `LeadershipMessage`, `ManagingCommitteeMember`, `SchoolFacility`, `InstitutionContent`, `AdmissionContent`, `Gallery`/`GalleryMedia`, `News`, `Event`/`EventCategory`, `Career`, `Publication`, `Achievement`-এর REST CRUD + `reorder` + `toggle` + R2 ফাইল আপলোড তৈরি।
   - `GET /public/website/bootstrap` (বা ডোমেইন-ভিত্তিক পাবলিক এন্ডপয়েন্ট) তৈরি, যেটি কোর `Staff`, `Academic`, `Notice`, `AttendancePublicSummary` মিলে পাবলিক সাইটের লাইভ ডাটা দেবে।
2. **Phase 2 — Frontend Admin CMS লক ও সংযোগ (`bhs` + `butphs`):**
   - `AdminWebsiteHomePage`-এ `EIIN`, `schoolCode`, `establishedYear`, `name`-কে Read-Only/Super-Admin লকে নেওয়া; `AdminWebsiteMediaPage`-এ Base64 সরিয়ে R2 ফাইল আপলোডার যুক্ত করা।
   - `hybrid-base-query.ts`-এ `cms` ও `public-website` রুটকে `requireLiveApi`-তে নিয়ে `content.api.ts`-কে আসল ব্যাকএন্ড এন্ডপয়েন্টে যুক্ত করা।
3. **Phase 3 — Public Website লাইভ ইন্টিগ্রেশন (`HomePage` ও সাব-পেজসমূহ):**
   - `HomePage` এবং সব পাবলিক `/about/*`, `/news`, `/events`, `/gallery`, `/publications`, `/achievements`, `/careers`, `/admission/*`, `/contact` পেজ থেকে `useGetBootstrapQuery()` সরিয়ে লাইভ ব্যাকএন্ড API-তে নেওয়া (BHS ও BUTPHS উভয়েই)।
4. **Phase 4 — Verification Gate:**
   - BHS (`localhost:3000`) ও BUTPHS (`localhost:3001`) উভয়েই অ্যাডমিন CMS থেকে পরিবর্তন করে (যেমন: ব্যানার পরিবর্তন, নিউজ পাবলিশ, কমিটি আপডেট, ভর্তি তারিখ পরিবর্তন) পাবলিক হোমপেজে রিয়েল ডাটাবেস রিফ্লেকশন, R2 ইমেজ লোড, `tsc --noEmit` ও `next build --webpack` যাচাই।

---

## ৬. কোডবেস-স্পেসিফিক অতিরিক্ত ফাইন্ডিংস (যা সরাসরি ফাইল অডিটে পাওয়া গেছে)

1. **`SchoolProfile` ও `ContactInformation` ডুপ্লিকেশন নিরসন:**
   - বর্তমানে `AdminWebsiteHomePage.tsx`-এর `branding` ট্যাবেও `phone`, `email`, `address` এডিট হয় এবং `contact` ট্যাবেও (`ContactInformation`) আবার আলাদাভাবে `phone`, `email`, `address` + `mapUrl` এডিট হয়।
   - **সঠিক সিদ্ধান্ত:** ঠিকানা, ফোন ও ইমেইলের জন্য **একক সোর্স (`SchoolProfile` বা `ContactInformation` যেকোনো একটি)** রাখুন এবং অপরটিকে সেটার সাথে সিঙ্ক করুন, যাতে অ্যাডমিনকে এক নম্বর বদলাতে দু'জায়গায় এডিট করতে না হয়।
2. **`QuickLink` ব্যাকএন্ড API ইতিমধ্যেই রেডি আছে!**
   - `edu-backend/src/modules/institution/quick-link/quick-link.controller.ts`-এ `GET /quick-links`, `GET /quick-links/:id`, `POST /quick-links`, `PATCH /quick-links/:id`, `DELETE /quick-links/:id` ইতোমধ্যেই তৈরি করা আছে।
   - কিন্তু ফ্রন্টএন্ডের `hybrid-base-query.ts` (`requireLiveApi` রেজেক্স)-এ `quick-links` এখনো যুক্ত করা হয়নি—তাই কেবল রাউট লিস্টে `quick-links` যোগ করে এবং `reorder` এন্ডপয়েন্ট দিলে এটি সাথে সাথেই লাইভ হবে।
3. **হেডার ও ফুটারের হার্ডকোড টেক্সট (`PublicDesktopNav` ও `PublicFooter`):**
   - বর্তমানে `PublicDesktopNav.tsx` (লাইন ১৭৬) ও `PublicFooter.tsx` (লাইন ২৫)-এ `'স্থাপিত ১৯৭৮ · EIIN ১১৩৫৮৭'` ধরনের স্ট্রিং হার্ডকোডেড ফলব্যাক হিসেবে আছে; আর `PublicFooter.tsx` (লাইন ৮৮–৯৫)-এ **Qyltavex Developer & Maintenance Credit** কোডে ফিক্সড আছে—এই Developer Credit কোডেই Fixed রাখা উচিত, আর EIIN/স্থাপিত সন Locked `SchoolProfile` থেকে পড়বে।
4. **BUTPHS-এর অতিরিক্ত পাবলিক রুট ম্যাপিং (`butphs-edu-frontend`):**
   - `/about/chairman-message` ও `/about/head-teacher-message` → `LeadershipMessage` (Dynamic CMS)
   - `/about/stars` → `Achievement` (`STUDENT_STAR` / `NOTABLE_ALUMNI`, Dynamic CMS)
   - `/clubs/[slug]` ও `/activities/[slug]` → `Event` + `EventCategory` (Dynamic CMS)
   - `/others/fees` ও `/others/online-admission` / `/others/admission-form` → `AdmissionContent` + `Finance`/`Admission` (Core ERP + Dynamic Admission Banner)
   - `/others/media` → `Gallery` (Dynamic CMS)
   - `/others/community` → আপাতত Static/Fixed (কমিউনিটি ফোরাম আলাদা ফেজ)
