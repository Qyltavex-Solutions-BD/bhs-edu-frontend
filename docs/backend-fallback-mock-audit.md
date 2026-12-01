# BHS Frontend: ব্যাকএন্ড, ফলব্যাক ও মক ডেটা অডিট

অডিট ও আপডেট তারিখ: ১ ডিসেম্বর ২০২৬  
অ্যাপ্লিকেশন: `bhs-frontend`

## সারসংক্ষেপ

পাবলিক ওয়েবসাইটের প্রয়োজনীয় ফিচারগুলো লাইভ ব্যাকএন্ড API-তে যুক্ত করা হয়েছে এবং স্টুডেন্ট পোর্টাল (`/student/*`) সম্পূর্ণভাবে রিমুভ করা হয়েছে (বর্তমানে ৪টি পোর্টাল সক্রিয়: **Admin**, **Accountant**, **Teacher**, **Parent**)।

মূল ৭টি নির্দেশিত আইটেমের implementation সম্পন্ন হয়েছে। পুনরায় source-level audit-এ Contact form সত্যিই অপসারিত পাওয়া গেছে। তবে Contact-সংক্রান্ত দুটি ছোট অসঙ্গতি এবং shared backend test failure এখনো বাকি; সেগুলো নিচে আলাদাভাবে উল্লেখ করা হয়েছে।

---

## বাস্তবায়িত পরিবর্তনসমূহ

### ১. মক মোড নিরাপত্তা (`NEXT_PUBLIC_USE_MOCK_API`)
- [x] `NEXT_PUBLIC_USE_MOCK_API` অনুপস্থিত থাকলে ডিফল্ট `false` করা হয়েছে; শুধু স্পষ্টভাবে `'true'` হলেই মক মোড চালু হবে (`src/lib/env.ts`)।
- [x] মক মোড বন্ধ অবস্থায় `404` বা `FETCH_ERROR` হলে মক ডেটা দেখানো বন্ধ করা হয়েছে (`src/lib/api/hybrid-base-query.ts`)।
- [x] এনভায়রনমেন্ট স্কিমা টেস্ট আপডেট করা হয়েছে (`tests/lib/env.test.ts`)।

### ২. Future Modules সুরক্ষা
- [x] `/admin/future-modules` ডিরেক্ট URL দিয়েও অ্যাক্সেস ব্লক করা হয়েছে: `NEXT_PUBLIC_ENABLE_FUTURE_MODULES=false` থাকলে `notFound()` রিটার্ন করে (`app/admin/future-modules/page.tsx`)।
- [x] `FutureModulesPage`-এ প্রোডাকশন পাথ থেকে `/bootstrap` মক কল বাদ দেওয়া হয়েছে (`skip: !canLoadMockPreview`), ইনডিফিনিট `LoadingSkeleton` সরিয়ে Unavailable ও `ErrorState` যুক্ত করা হয়েছে (`src/views/future/FutureModulesPage.tsx`)।

### ৩. পাবলিক ডিটেইল পেজ এরর হ্যান্ডলিং
- [x] `PublicTeacherDetailPage` (`src/features/about/components/PublicTeacherDetailPage.tsx`) ও `PublicCareerDetailPage` (`src/features/community/components/PublicCareerDetailPage.tsx`): Loading, Success, `404` / Not Found (`EmptyState`) এবং নন-`404` API/Network Error (`ErrorState` + Retry) আলাদা করা হয়েছে।
- [x] `PublicNewsDetailPage` (`src/features/community/components/PublicNewsDetailPage.tsx`) ও `PublicEventDetailPage` (`src/features/community/components/PublicEventDetailPage.tsx`): Loading, API Error (`ErrorState` + Retry), Not Found (`EmptyState`) এবং Success আলাদা করা হয়েছে।

### ৪. Public Contact ফর্ম অপসারণ (ইচ্ছাকৃত)
- [x] Public side-এ যোগাযোগ/বার্তা পাঠানোর প্রয়োজন নেই—তাই `PublicContactPage` (`src/features/community/components/PublicContactPage.tsx`) থেকে “বার্তা পাঠান” ফর্ম, ফর্ম স্টেট, ভ্যালিডেশন, ভুয়া `toast.success` এবং অপ্রয়োজনীয় ইমপোর্ট সম্পূর্ণভাবে সরানো হয়েছে।
- [x] বর্তমানে `PublicContactPage`-এ শুধু ব্যাকএন্ড থেকে পাওয়া অফিসিয়াল তথ্য (ঠিকানা, ফোন, ইমেইল ও ম্যাপ) দেখানো হয় এবং Loading, API/Network Error + Retry, Empty (`"যোগাযোগের তথ্য এখনো দেওয়া হয়নি"`) ও Success স্টেট রাখা হয়েছে।
- *(দ্রষ্টব্য: Contact form ইচ্ছাকৃতভাবে সরানো হয়েছে; এর জন্য কোনো ব্যাকএন্ড এন্ডপয়েন্ট বা টেবিল তৈরি করা হবে না।)*

### Contact অংশে এখনো বাকি ছোট কাজ
- [ ] `src/features/home/components/HomeContactMapSection.tsx`-এর button text এখনো `"যোগাযোগ ও বার্তা পাঠান"`; কিন্তু destination `/contact`-এ কোনো form নেই। বিভ্রান্তি এড়াতে এটি `"যোগাযোগের তথ্য দেখুন"` করা দরকার।
- [ ] Frontend-এ optional `officeHours` পড়ার code আছে, কিন্তু `ContactInformation` TypeScript interface এবং `edu-backend/prisma/schema/website-content.prisma`-এর `ContactInformation` model-এ fieldটি নেই। Office hours দেখাতে চাইলে backend schema/API/admin form-এ field যোগ করতে হবে; প্রয়োজন না হলে frontend-এর dead read সরাতে হবে।

### ৫. Layout, FAQ ও সাপ্লিমেন্টারি কুয়েরি এরর হ্যান্ডলিং
- [x] `PublicLayout` (`src/components/layout/PublicLayout.tsx`): লেআউট/নোটিশ কুয়েরি ফেইল করলে নীরব না থেকে দৃশ্যমান degraded-mode সতর্কবার্তা ও Retry বাটন দেখায়।
- [x] `PublicFaqView` (`src/components/public/PublicFaqView.tsx`): যোগাযোগ সাইডবারে Loading, Error + Retry দেখায় এবং হার্ডকোডেড `EIIN` ফলব্যাক সরানো হয়েছে।
- [x] `PublicTeacherDetailPage`: সাপ্লিমেন্টারি শিক্ষক তালিকা ও লেআউট কুয়েরি ফেইল করলে দৃশ্যমান Error/Retry দেখায়।

### ৬. ফলব্যাক গভর্ন্যান্স (P2)
- [x] `PublicFooter.tsx`, `PublicHeader.tsx`, `AboutOverviewPage.tsx`, `HomePage.tsx` থেকে যাচাইবিহীন হার্ডকোডেড `EIIN`, `schoolCode`, `establishedYear`, ফোন, ইমেইল ও ঠিকানার ফলব্যাক সরানো হয়েছে।

### ৭. রিগ্রেশন টেস্ট ও প্রোডাকশন এনভায়রনমেন্ট চেক
- [x] আচরণগত ও ইন্টিগ্রেশন টেস্ট যুক্ত করা হয়েছে (`tests/lib/production-guards.test.ts`): অনুপস্থিত env → mock `false`, `hybridBaseQuery`-তে `404`/`FETCH_ERROR`/`/bootstrap` মক ফলব্যাক না হওয়া, disabled Future Modules, ডিটেইল পেজ `404` বনাম network error, Contact ফর্ম অনুপস্থিতি, Layout/FAQ এরর স্টেট এবং স্টুডেন্ট পোর্টাল অপসারণ যাচাই করে।
- [x] প্রোডাকশন এনভায়রনমেন্ট ভ্যালিডেশন স্ক্রিপ্ট যুক্ত করা হয়েছে (`scripts/check-prod-env.mjs`, `npm run check-prod-env`)।

---

## ভ্যালিডেশন ও টেস্ট ফলাফল

- `npm run lint` (`tsc --noEmit`): **পাস** (`exit code 0`)
- `npm test` (`tsx --test tests/**/*.test.ts`): **পাস** — ৪২টি টেস্টের ৪২টিই পাস, ০টি ফেল, ০টি স্কিপ (`tests/lib/env.test.ts`, `tests/lib/production-guards.test.ts` সহ)
- `npm run check-prod-env`: **পাস** (`[check-prod-env] OK`)
- `npm run build` (`next build --webpack`): **পাস** — optimized production build, TypeScript, ১৭১টি static page generation এবং build trace collection সফল (`exit code 0`)।

## শেয়ার্ড ব্যাকএন্ড (`edu-backend`) অবস্থা
- `npx nest build`: **পাস** (`exit code 0`)
- [ ] `npm test -- --runInBand`: ৩টি suite-এর মধ্যে ১টি পাস, ২টি ফেল—`test/app.e2e-spec.ts`-এ generated Prisma `./enums` module পাওয়া যায়নি এবং `test/notices.e2e-spec.ts`-এ generated Notice types/enum অনুপস্থিত। এটি Contact form-এর সঙ্গে সম্পর্কিত নয়, তবে repository সম্পূর্ণ green নয়।
