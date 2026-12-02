'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { io, type Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { env } from '@/src/lib/env';
import { apiTagTypes, baseApi } from '@/src/lib/api/base-api';
import { useAppDispatch, useAppSelector } from '@/src/store/hooks';
import { triggerSessionExpired } from '@/src/store/slices/authSlice';
import {
  normalizeNotificationItem,
  notificationsApi,
  type RawBackendNotification,
  useGetNotificationPreferencesQuery,
} from '../api/notifications.api';

function playNotificationChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1174.66, now + 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
    osc.onended = () => {
      void ctx.close().catch(() => undefined);
    };
  } catch {
    // Ignore browser autoplay / audio context restrictions
  }
}

export function NotificationSocketProvider() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const auth = useAppSelector((s) => s.auth);
  const shouldConnect =
    !env.NEXT_PUBLIC_USE_MOCK_API &&
    Boolean(auth.isHydrated && auth.isAuthenticated && auth.accessToken);

  const { data: prefs } = useGetNotificationPreferencesQuery(undefined, {
    skip: !shouldConnect,
  });

  const soundEnabledRef = useRef(true);
  const inAppEnabledRef = useRef(true);
  const wasConnectedOnceRef = useRef(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    soundEnabledRef.current = prefs?.soundEnabled ?? true;
    inAppEnabledRef.current = prefs?.inAppEnabled ?? true;
  }, [prefs?.soundEnabled, prefs?.inAppEnabled]);

  useEffect(() => {
    if (!shouldConnect || !auth.accessToken) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      wasConnectedOnceRef.current = false;
      return;
    }

    const wsOrigin = env.NEXT_PUBLIC_API_URL.replace(/\/api\/v1\/?$/, '');
    const socket = io(`${wsOrigin}/notifications`, {
      auth: { token: auth.accessToken },
      transports: ['websocket', 'polling'],
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 15000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      if (wasConnectedOnceRef.current) {
        dispatch(baseApi.util.invalidateTags(['Notifications']));
      }
      wasConnectedOnceRef.current = true;
    });

    socket.on('notification:unread-count', (payload?: { unreadCount?: number }) => {
      const nextCount = Math.max(0, Number(payload?.unreadCount ?? 0));
      dispatch(
        notificationsApi.util.updateQueryData('getUnreadCount', undefined, (draft) => {
          draft.unreadCount = nextCount;
        }),
      );
      dispatch(
        notificationsApi.util.updateQueryData(
          'getMyNotifications',
          { page: 1, limit: 15 },
          (draft) => {
            draft.unreadCount = nextCount;
          },
        ),
      );
    });

    socket.on(
      'notification:new',
      (
        payload:
          | { notification?: RawBackendNotification; unreadCount?: number }
          | (RawBackendNotification & {
              notification?: RawBackendNotification;
              unreadCount?: number;
            }),
      ) => {
        const rawItem =
          payload &&
          typeof payload === 'object' &&
          'notification' in payload &&
          payload.notification
            ? payload.notification
            : (payload as RawBackendNotification);
        if (!rawItem?.id) return;
        const item = normalizeNotificationItem(rawItem);
        const serverUnread =
          typeof payload?.unreadCount === 'number' ? Math.max(0, payload.unreadCount) : undefined;

      dispatch(
        notificationsApi.util.updateQueryData(
          'getMyNotifications',
          { page: 1, limit: 15 },
          (draft) => {
            const exists = draft.items.some((n) => n.id === item.id);
            if (!exists) {
              draft.items.unshift(item);
              if (draft.items.length > 15) {
                draft.items.pop();
              }
              draft.meta.total += 1;
            }
            if (serverUnread !== undefined) {
              draft.unreadCount = serverUnread;
            } else if (!exists && !item.isRead) {
              draft.unreadCount += 1;
            }
          },
        ),
      );

      dispatch(
        notificationsApi.util.updateQueryData('getUnreadCount', undefined, (draft) => {
          if (serverUnread !== undefined) {
            draft.unreadCount = serverUnread;
          } else if (!item.isRead) {
            draft.unreadCount += 1;
          }
        }),
      );

      dispatch(baseApi.util.invalidateTags(['Notifications']));

      if (inAppEnabledRef.current) {
        const action = item.link
          ? {
              label: 'দেখুন',
              onClick: () => {
                router.push(item.link!);
              },
            }
          : undefined;

        if (item.priority === 'URGENT' || item.priority === 'HIGH') {
          toast.warning(item.titleBn || item.titleEn, {
            description: item.bodyBn || item.bodyEn,
            duration: item.priority === 'URGENT' ? 8000 : 5500,
            action,
          });
        } else {
          toast(item.titleBn || item.titleEn, {
            description: item.bodyBn || item.bodyEn,
            duration: 4500,
            action,
          });
        }

        if (soundEnabledRef.current) {
          playNotificationChime();
        }
      }
    });

    socket.on('notification:read', (payload?: { id?: string; unreadCount?: number }) => {
      const targetId = payload?.id;
      const serverUnread =
        typeof payload?.unreadCount === 'number' ? Math.max(0, payload.unreadCount) : undefined;

      if (targetId) {
        dispatch(
          notificationsApi.util.updateQueryData(
            'getMyNotifications',
            { page: 1, limit: 15 },
            (draft) => {
              const target = draft.items.find(
                (n) => n.id === targetId || n.notificationId === targetId,
              );
              if (target && !target.isRead) {
                target.isRead = true;
                target.readAt = new Date().toISOString();
              }
              if (serverUnread !== undefined) {
                draft.unreadCount = serverUnread;
              }
            },
          ),
        );
      }

      if (serverUnread !== undefined) {
        dispatch(
          notificationsApi.util.updateQueryData('getUnreadCount', undefined, (draft) => {
            draft.unreadCount = serverUnread;
          }),
        );
      }
      dispatch(baseApi.util.invalidateTags(['Notifications']));
    });

    socket.on('notification:read-all', (payload?: { unreadCount?: number }) => {
      const serverUnread = Math.max(0, Number(payload?.unreadCount ?? 0));
      const nowIso = new Date().toISOString();

      dispatch(
        notificationsApi.util.updateQueryData(
          'getMyNotifications',
          { page: 1, limit: 15 },
          (draft) => {
            for (const item of draft.items) {
              if (!item.isRead) {
                item.isRead = true;
                item.readAt = nowIso;
              }
            }
            draft.unreadCount = serverUnread;
          },
        ),
      );

      dispatch(
        notificationsApi.util.updateQueryData('getUnreadCount', undefined, (draft) => {
          draft.unreadCount = serverUnread;
        }),
      );
      dispatch(baseApi.util.invalidateTags(['Notifications']));
    });

    socket.on('domain:invalidate', (payload?: { tags?: string[] }) => {
      const rawTags = Array.isArray(payload?.tags) ? payload.tags : [];
      const validTags = rawTags.filter((tag): tag is (typeof apiTagTypes)[number] =>
        (apiTagTypes as readonly string[]).includes(tag),
      );
      if (validTags.length > 0) {
        dispatch(baseApi.util.invalidateTags(validTags));
      }
    });

    socket.on('session:revoked', () => {
      socket.disconnect();
      dispatch(triggerSessionExpired());
      toast.error('আপনার সেশনটি বাতিল করা হয়েছে বা মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় লগইন করুন।');
    });

    return () => {
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [shouldConnect, auth.accessToken, dispatch, router]);

  return null;
}
