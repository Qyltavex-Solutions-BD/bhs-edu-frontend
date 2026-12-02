const isProd = process.env.NODE_ENV === 'production';
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? '';
const useMock = process.env.NEXT_PUBLIC_USE_MOCK_API;

if (isProd) {
  if (!apiUrl || /localhost|127\.0\.0\.1/i.test(apiUrl)) {
    console.error(
      `[check-prod-env] ERROR: NEXT_PUBLIC_API_URL must not target localhost in production (got "${apiUrl}").`,
    );
    process.exit(1);
  }
  if (useMock !== 'false') {
    console.error(
      `[check-prod-env] ERROR: NEXT_PUBLIC_USE_MOCK_API must be "false" in production (got "${useMock}").`,
    );
    process.exit(1);
  }
}

console.log('[check-prod-env] OK');
