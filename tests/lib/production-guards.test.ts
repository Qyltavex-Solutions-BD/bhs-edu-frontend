import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parseEnv } from '@/src/lib/env';
import { hybridBaseQuery } from '@/src/lib/api/hybrid-base-query';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function makeBaseQueryApi() {
  return {
    dispatch: () => undefined,
    getState: () => ({ auth: { accessToken: null } }),
    extra: undefined,
    endpoint: 'test',
    type: 'query' as const,
    abort: () => undefined,
    signal: new AbortController().signal,
  };
}

test('Item 1: missing NEXT_PUBLIC_USE_MOCK_API defaults to false and only explicit "true" enables mock', () => {
  assert.equal(parseEnv({}).NEXT_PUBLIC_USE_MOCK_API, false);
  assert.equal(parseEnv({ NEXT_PUBLIC_USE_MOCK_API: 'false' }).NEXT_PUBLIC_USE_MOCK_API, false);
  assert.equal(parseEnv({ NEXT_PUBLIC_USE_MOCK_API: 'true' }).NEXT_PUBLIC_USE_MOCK_API, true);
});

test('Item 1 (behavioral): hybridBaseQuery does NOT fall back to mock on 404 or FETCH_ERROR when mock is disabled', async () => {
  const originalFetch = globalThis.fetch;

  try {
    // 1. Simulate 404 on a non-requireLiveApi route
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'Not Found' }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;

    const notFoundRes = await hybridBaseQuery(
      { url: '/legacy-unregistered-route', method: 'GET' },
      makeBaseQueryApi(),
      {},
    );
    assert.ok('error' in notFoundRes && notFoundRes.error, '404 must return error, not mock data');
    assert.equal(notFoundRes.error.status, 404);

    // 2. Simulate /bootstrap returning 404 from backend -> must NOT hit mockAdapter
    const bootstrapRes = await hybridBaseQuery(
      { url: '/bootstrap', method: 'GET' },
      makeBaseQueryApi(),
      {},
    );
    assert.ok('error' in bootstrapRes && bootstrapRes.error, '/bootstrap must not silently serve mock data');
    assert.equal(bootstrapRes.error.status, 404);

    // 3. Simulate network FETCH_ERROR -> must return error, not mock data
    globalThis.fetch = (async () => {
      throw new TypeError('fetch failed');
    }) as typeof fetch;

    const netErrRes = await hybridBaseQuery(
      { url: '/legacy-unregistered-route', method: 'GET' },
      makeBaseQueryApi(),
      {},
    );
    assert.ok('error' in netErrRes && netErrRes.error, 'Network failure must return error, not mock data');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Item 2: Future Modules route is protected at route-level and avoids unconditional /bootstrap', () => {
  const routePage = readSrc('app/admin/future-modules/page.tsx');
  assert.match(routePage, /NEXT_PUBLIC_ENABLE_FUTURE_MODULES/);
  assert.match(routePage, /notFound\(\)/);

  const viewPage = readSrc('src/views/future/FutureModulesPage.tsx');
  assert.match(viewPage, /skip:\s*!canLoadMockPreview/);
  assert.equal(/if\s*\(\s*isLoading\s*\|\|\s*!/.test(viewPage), false);
});

test('Item 3: Public detail pages distinguish 404 from non-404 API/network errors and support Retry', () => {
  for (const rel of [
    'src/features/about/components/PublicTeacherDetailPage.tsx',
    'src/features/community/components/PublicCareerDetailPage.tsx',
  ]) {
    const src = readSrc(rel);
    assert.match(src, /errorStatus\s*!==\s*404/);
    assert.match(src, /<ErrorState/);
    assert.match(src, /onRetry=\{refetch\}/);
  }

  for (const rel of [
    'src/features/community/components/PublicNewsDetailPage.tsx',
    'src/features/community/components/PublicEventDetailPage.tsx',
  ]) {
    const src = readSrc(rel);
    assert.match(src, /if\s*\(\s*isError\s*\|\|\s*!db\s*\)/);
    assert.match(src, /<ErrorState\s+onRetry=\{refetch\}/);
  }
});

test('Item 4 & 5: PublicContactPage has no form/toast and handles Loading, Error+Retry, Empty, and Success', () => {
  const src = readSrc('src/features/community/components/PublicContactPage.tsx');
  assert.equal(/<form\b|handleSubmit|toast\.|বার্তা পাঠান/.test(src), false);
  assert.equal(/officeHours|অফিস সময়/.test(src), false);
  assert.match(src, /<LoadingSkeleton/);
  assert.match(src, /<ErrorState/);
  assert.match(src, /onRetry=\{refetch\}/);
  assert.match(src, /যোগাযোগের তথ্য এখনো দেওয়া হয়নি/);

  const homeContact = readSrc('src/features/home/components/HomeContactMapSection.tsx');
  assert.equal(/যোগাযোগ ও বার্তা পাঠান|officeHours|অফিস সময়/.test(homeContact), false);
  assert.match(homeContact, /যোগাযোগের তথ্য দেখুন/);

  const faq = readSrc('src/components/public/PublicFaqView.tsx');
  assert.equal(/অনলাইনে বার্তা পাঠান|officeHours|অফিস সময়/.test(faq), false);
});

test('Item 5: PublicLayout, PublicFaqView, and PublicTeacherDetailPage supplementary queries handle failures', () => {
  const layout = readSrc('src/components/layout/PublicLayout.tsx');
  assert.match(layout, /layoutError/);
  assert.match(layout, /refetchLayout/);

  const faq = readSrc('src/components/public/PublicFaqView.tsx');
  assert.match(faq, /layoutError/);
  assert.match(faq, /refetchLayout/);

  const teacherDetail = readSrc('src/features/about/components/PublicTeacherDetailPage.tsx');
  assert.match(teacherDetail, /listError/);
  assert.match(teacherDetail, /refetchList/);
});

test('Item 6: PublicFooter does not invent hardcoded phone, email, or EIIN fallbacks', () => {
  const footer = readSrc('src/components/layout/public/PublicFooter.tsx');
  assert.equal(/\+880\s*1711|info@bhs\.edu\.bd|113587/.test(footer), false);
});
