import { baseApi } from '@/src/lib/api/base-api';
import type {
  AppNotification,
  NotificationCategory,
  NotificationPreference,
  NotificationPriority,
} from '@/src/types/proposed/future';

export interface NotificationQueryParams {
  page?: number;
  limit?: number;
  isRead?: boolean;
  type?: NotificationCategory | string;
}

export interface NotificationsListResponse {
  items: AppNotification[];
  unreadCount: number;
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface RawBackendNotification {
  id: string;
  notificationId?: string;
  type: NotificationCategory;
  priority?: NotificationPriority;
  title?: string;
  titleEn?: string | null;
  titleBn?: string;
  message?: string;
  messageEn?: string | null;
  bodyBn?: string;
  bodyEn?: string;
  link?: string | null;
  isRead: boolean;
  readAt?: string | null;
  targetRoles?: string[];
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export function normalizeNotificationItem(
  raw: RawBackendNotification,
): AppNotification {
  const titleBn = raw.titleBn ?? raw.title ?? 'নতুন নোটিফিকেশন';
  const bodyBn = raw.bodyBn ?? raw.message ?? '';
  return {
    id: raw.id,
    notificationId: raw.notificationId,
    type: raw.type,
    priority: raw.priority ?? 'NORMAL',
    title: raw.title ?? titleBn,
    titleBn,
    titleEn: raw.titleEn ?? raw.title ?? titleBn,
    message: raw.message ?? bodyBn,
    bodyBn,
    bodyEn: raw.bodyEn ?? raw.messageEn ?? bodyBn,
    link: raw.link ?? null,
    isRead: Boolean(raw.isRead),
    readAt: raw.readAt ?? null,
    targetRoles: raw.targetRoles ?? [],
    metadata: raw.metadata ?? null,
    createdAt: raw.createdAt,
  };
}

function unwrapEnvelope<T>(response: { data?: T } | T): T {
  if (
    response &&
    typeof response === 'object' &&
    'data' in response &&
    response.data !== undefined
  ) {
    return response.data;
  }
  return response as T;
}

function buildQueryUrl(params: NotificationQueryParams = {}): string {
  const sp = new URLSearchParams();
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  if (params.isRead !== undefined) sp.set('isRead', String(params.isRead));
  if (params.type) sp.set('type', String(params.type));
  const qs = sp.toString();
  return qs ? `/notifications?${qs}` : '/notifications';
}

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyNotifications: builder.query<
      NotificationsListResponse,
      NotificationQueryParams | void
    >({
      query: (params) => ({
        url: buildQueryUrl(params || {}),
        method: 'GET',
      }),
      transformResponse: (
        res:
          | {
              data?: {
                items?: RawBackendNotification[];
                unreadCount?: number;
                meta?: NotificationsListResponse['meta'];
              };
              items?: RawBackendNotification[];
              unreadCount?: number;
              meta?: NotificationsListResponse['meta'];
            }
          | undefined,
      ) => {
        const inner = unwrapEnvelope(res ?? {});
        const items = (inner?.items ?? []).map(normalizeNotificationItem);
        const unreadCount =
          typeof inner?.unreadCount === 'number'
            ? inner.unreadCount
            : items.filter((i) => !i.isRead).length;
        return {
          items,
          unreadCount,
          meta: inner?.meta ?? {
            total: items.length,
            page: 1,
            limit: 20,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        };
      },
      providesTags: ['Notifications'],
    }),

    getUnreadCount: builder.query<{ unreadCount: number }, void>({
      query: () => ({ url: '/notifications/unread-count', method: 'GET' }),
      transformResponse: (
        res: { data?: { unreadCount?: number }; unreadCount?: number } | undefined,
      ) => {
        const inner = unwrapEnvelope(res ?? {});
        return { unreadCount: Number(inner?.unreadCount ?? 0) };
      },
      providesTags: ['Notifications'],
    }),

    markNotificationRead: builder.mutation<unknown, { id?: string }>({
      query: ({ id }) =>
        id
          ? { url: `/notifications/${encodeURIComponent(id)}/read`, method: 'PATCH' }
          : { url: '/notifications/read-all', method: 'PATCH' },
      invalidatesTags: ['Notifications'],
    }),

    markAllNotificationsRead: builder.mutation<unknown, void>({
      query: () => ({ url: '/notifications/read-all', method: 'PATCH' }),
      invalidatesTags: ['Notifications'],
    }),

    deleteNotification: builder.mutation<unknown, string>({
      query: (id) => ({
        url: `/notifications/${encodeURIComponent(id)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Notifications'],
    }),

    getNotificationPreferences: builder.query<NotificationPreference, void>({
      query: () => ({ url: '/notifications/preferences', method: 'GET' }),
      transformResponse: (
        res:
          | { data?: NotificationPreference }
          | NotificationPreference
          | undefined,
      ) => {
        const inner = unwrapEnvelope(res ?? ({} as NotificationPreference));
        return {
          userId: inner?.userId,
          inAppEnabled: inner?.inAppEnabled ?? true,
          soundEnabled: inner?.soundEnabled ?? true,
          mutedTypes: inner?.mutedTypes ?? [],
          updatedAt: inner?.updatedAt,
        };
      },
      providesTags: ['Notifications'],
    }),

    updateNotificationPreferences: builder.mutation<
      NotificationPreference,
      Partial<Pick<NotificationPreference, 'inAppEnabled' | 'soundEnabled' | 'mutedTypes'>>
    >({
      query: (body) => ({
        url: '/notifications/preferences',
        method: 'PATCH',
        body,
      }),
      transformResponse: (
        res: { data?: NotificationPreference } | NotificationPreference,
      ) => unwrapEnvelope(res),
      invalidatesTags: ['Notifications'],
    }),
  }),
});

export const {
  useGetMyNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useDeleteNotificationMutation,
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} = notificationsApi;
