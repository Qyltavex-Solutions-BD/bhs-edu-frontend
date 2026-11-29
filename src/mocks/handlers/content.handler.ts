import { db, addAudit, uid } from '../state';
import type { MockHandlerResult } from './types';

let mockNotificationPrefs = {
  inAppEnabled: true,
  soundEnabled: true,
  mutedTypes: [] as string[],
};

export function handleContentMock(
  endpoint: string,
  method: string,
  body?: unknown,
): MockHandlerResult | null {
  const [path, queryString] = endpoint.split('?');

  if (path === '/notifications' && method === 'GET') {
    const sp = new URLSearchParams(queryString || '');
    const page = Math.max(1, Number(sp.get('page') || '1'));
    const limit = Math.max(1, Number(sp.get('limit') || '20'));
    const isReadParam = sp.get('isRead');
    const typeParam = sp.get('type');

    let items = [...db.notifications];
    if (isReadParam === 'true' || isReadParam === 'false') {
      const flag = isReadParam === 'true';
      items = items.filter((n) => n.isRead === flag);
    }
    if (typeParam) {
      items = items.filter((n) => n.type === typeParam);
    }

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paged = items.slice((page - 1) * limit, page * limit);
    const unreadCount = db.notifications.filter((n) => !n.isRead).length;

    return {
      data: {
        items: paged,
        unreadCount,
        meta: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      },
    };
  }

  if (path === '/notifications/unread-count' && method === 'GET') {
    return {
      data: {
        unreadCount: db.notifications.filter((n) => !n.isRead).length,
      },
    };
  }

  if (path === '/notifications/preferences' && method === 'GET') {
    return { data: mockNotificationPrefs };
  }

  if (path === '/notifications/preferences' && method === 'PATCH') {
    const patch = (body as Partial<typeof mockNotificationPrefs>) ?? {};
    mockNotificationPrefs = {
      inAppEnabled: patch.inAppEnabled ?? mockNotificationPrefs.inAppEnabled,
      soundEnabled: patch.soundEnabled ?? mockNotificationPrefs.soundEnabled,
      mutedTypes: patch.mutedTypes ?? mockNotificationPrefs.mutedTypes,
    };
    return { data: mockNotificationPrefs };
  }

  if (path === '/notifications/read-all' && method === 'PATCH') {
    db.notifications.forEach((x) => {
      x.isRead = true;
    });
    return { data: { ok: true, unreadCount: 0 } };
  }

  const readMatch = path.match(/^\/notifications\/([^/]+)\/read$/);
  if (readMatch && method === 'PATCH') {
    const id = decodeURIComponent(readMatch[1]);
    const n = db.notifications.find((x) => x.id === id);
    if (n) n.isRead = true;
    return {
      data: {
        id,
        isRead: true,
        unreadCount: db.notifications.filter((x) => !x.isRead).length,
      },
    };
  }

  const deleteMatch = path.match(/^\/notifications\/([^/]+)$/);
  if (deleteMatch && method === 'DELETE') {
    const id = decodeURIComponent(deleteMatch[1]);
    const idx = db.notifications.findIndex((x) => x.id === id);
    if (idx >= 0) db.notifications.splice(idx, 1);
    return {
      data: {
        id,
        unreadCount: db.notifications.filter((x) => !x.isRead).length,
      },
    };
  }

  if (path === '/notifications/read' && method === 'POST') {
    const { id } = (body as { id?: string }) ?? {};
    if (id) {
      const n = db.notifications.find((x) => x.id === id);
      if (n) n.isRead = true;
    } else {
      db.notifications.forEach((x) => (x.isRead = true));
    }
    return { data: { ok: true } };
  }

  // 19. Toggle Role Permission in Permission Matrix
  if (path === '/roles/permission-toggle' && method === 'POST') {
    const { roleId, permissionId } = body as {
      roleId: string;
      permissionId: string;
    };
    const existingIdx = db.rolePermissions.findIndex(
      (rp) => rp.roleId === roleId && rp.permissionId === permissionId,
    );
    if (existingIdx >= 0) {
      db.rolePermissions.splice(existingIdx, 1);
    } else {
      db.rolePermissions.push({ id: uid('rp'), roleId, permissionId });
    }
    addAudit(
      'PERMISSION_TOGGLE',
      'Users',
      `Updated permission assignment for role ${roleId}.`,
    );
    return { data: { ok: true } };
  }

  return null;
}
