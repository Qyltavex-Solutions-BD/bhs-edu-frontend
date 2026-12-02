import { env } from './env';

/**
 * Resolves a CMS/Notice media path against the live backend API base URL when it starts
 * with `/cms/` or `/notices/`, while keeping external URLs, preset photo keys, and
 * static `/images/*` or `blob:`/`data:` assets unchanged.
 */
export function resolveMediaUrl(value?: string | null): string {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return '';
  if (trimmed.startsWith('/cms/') || trimmed.startsWith('/notices/')) {
    const apiBase = env.NEXT_PUBLIC_API_URL.replace(/\/+$/, '');
    return `${apiBase}${trimmed}`;
  }
  return trimmed;
}
