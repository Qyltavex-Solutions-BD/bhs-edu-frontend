'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  BarChart3,
  Bell,
  CalendarClock,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Megaphone,
  Search,
  Settings2,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { env } from '@/src/lib/env';
import { formatDateLong, formatNumber } from '@/src/lib/formatters';
import { useAppSelector } from '@/src/store/hooks';
import { useGetBootstrapQuery } from '@/src/store/api';
import type { PortalKind } from '@/src/components/layout/portal/portal-nav.data';
import { EmptyState, LoadingSkeleton, PageHeader } from '@/src/components/shared/Feedback';
import { Button, Card, Input, Modal } from '@/src/components/ui/primitives';
import type {
  AppNotification,
  NotificationCategory,
} from '@/src/types/proposed/future';
import {
  useDeleteNotificationMutation,
  useGetMyNotificationsQuery,
  useGetNotificationPreferencesQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useUpdateNotificationPreferencesMutation,
} from '../api/notifications.api';

interface NotificationsCenterPageProps {
  portal?: PortalKind;
}

interface FilterTab {
  key: 'ALL' | NotificationCategory;
  labelBn: string;
}

const FILTER_TABS: FilterTab[] = [
  { key: 'ALL', labelBn: 'সব' },
  { key: 'NOTICE', labelBn: 'নোটিশ' },
  { key: 'EXAM', labelBn: 'পরীক্ষা' },
  { key: 'RESULT', labelBn: 'ফলাফল' },
  { key: 'ATTENDANCE', labelBn: 'হাজিরা' },
  { key: 'FINANCE', labelBn: 'অর্থ ও ফি' },
  { key: 'PAYROLL', labelBn: 'বেতন' },
  { key: 'ADMISSION', labelBn: 'ভর্তি' },
  { key: 'CERTIFICATE', labelBn: 'সনদপত্র' },
  { key: 'SYSTEM', labelBn: 'সিস্টেম' },
];

const PREFERENCE_CATEGORIES: Array<{ key: NotificationCategory; labelBn: string }> = [
  { key: 'NOTICE', labelBn: 'প্রাতিষ্ঠানিক নোটিশ' },
  { key: 'EVENT', labelBn: 'ক্যাম্পাস ইভেন্ট' },
  { key: 'ACADEMIC', labelBn: 'একাডেমিক ও রুটিন' },
  { key: 'EXAM', labelBn: 'পরীক্ষা ও নম্বর' },
  { key: 'RESULT', labelBn: 'ফলাফল ও মার্কশিট' },
  { key: 'ATTENDANCE', labelBn: 'হাজিরা ও RFID সতর্কতা' },
  { key: 'FINANCE', labelBn: 'ফি, রসিদ ও হিসাব' },
  { key: 'PAYROLL', labelBn: 'কর্মচারী বেতন-ভাতা' },
  { key: 'ADMISSION', labelBn: 'অনলাইন ভর্তি আবেদন' },
  { key: 'CERTIFICATE', labelBn: 'ছাড়পত্র ও প্রত্যয়নপত্র' },
  { key: 'SYSTEM', labelBn: 'সিস্টেম ও নিরাপত্তা' },
];

function getCategoryStyle(type: NotificationCategory) {
  switch (type) {
    case 'NOTICE':
      return {
        labelBn: 'নোটিশ',
        Icon: Megaphone,
        iconBoxClass: 'bg-primary/10 text-primary',
      };
    case 'EVENT':
    case 'ACADEMIC':
    case 'EXAM':
    case 'MARKS_DEADLINE':
      return {
        labelBn: type === 'EVENT' ? 'ইভেন্ট' : type === 'ACADEMIC' ? 'একাডেমিক' : 'পরীক্ষা',
        Icon: CalendarClock,
        iconBoxClass: 'bg-primary/10 text-primary',
      };
    case 'RESULT':
    case 'RESULT_PUBLISHED':
      return {
        labelBn: 'ফলাফল',
        Icon: BarChart3,
        iconBoxClass: 'bg-primary/10 text-primary',
      };
    case 'ATTENDANCE':
    case 'ATTENDANCE_SMS':
      return {
        labelBn: 'হাজিরা',
        Icon: UserCheck,
        iconBoxClass: 'bg-primary/10 text-primary',
      };
    case 'FINANCE':
      return {
        labelBn: 'অর্থ ও ফি',
        Icon: CreditCard,
        iconBoxClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
      };
    case 'PAYROLL':
      return {
        labelBn: 'বেতন-ভাতা',
        Icon: Wallet,
        iconBoxClass: 'bg-primary/10 text-primary',
      };
    case 'ADMISSION':
      return {
        labelBn: 'ভর্তি',
        Icon: UserPlus,
        iconBoxClass: 'bg-primary/10 text-primary',
      };
    case 'CERTIFICATE':
      return {
        labelBn: 'সনদপত্র',
        Icon: Award,
        iconBoxClass: 'bg-primary/10 text-primary',
      };
    case 'SYSTEM':
      return {
        labelBn: 'সিস্টেম',
        Icon: ShieldAlert,
        iconBoxClass: 'bg-destructive/10 text-destructive',
      };
    default:
      return {
        labelBn: 'বিজ্ঞপ্তি',
        Icon: Bell,
        iconBoxClass: 'bg-muted text-muted-foreground',
      };
  }
}

export function NotificationsCenterPage({ portal = 'admin' }: NotificationsCenterPageProps) {
  const router = useRouter();
  const auth = useAppSelector((s) => s.auth);
  const useMock = env.NEXT_PUBLIC_USE_MOCK_API;

  const [activeTab, setActiveTab] = useState<'ALL' | NotificationCategory>('ALL');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [prefsOpen, setPrefsOpen] = useState(false);

  const canQueryLive = !useMock && Boolean(auth.isHydrated && auth.isAuthenticated && auth.accessToken);

  const {
    data: liveData,
    isLoading: liveLoading,
    isFetching: liveFetching,
  } = useGetMyNotificationsQuery(
    {
      page,
      limit: 20,
      ...(unreadOnly ? { isRead: false } : {}),
      ...(activeTab !== 'ALL' ? { type: activeTab } : {}),
    },
    { skip: !canQueryLive },
  );

  const { data: mockDb, isLoading: mockLoading } = useGetBootstrapQuery(undefined, {
    skip: !useMock,
  });

  const { data: prefs } = useGetNotificationPreferencesQuery(undefined, {
    skip: !canQueryLive,
  });

  const [markRead, { isLoading: markingOne }] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: markingAll }] = useMarkAllNotificationsReadMutation();
  const [deleteNotif, { isLoading: deleting }] = useDeleteNotificationMutation();
  const [updatePrefs, { isLoading: savingPrefs }] = useUpdateNotificationPreferencesMutation();

  const [draftInApp, setDraftInApp] = useState<boolean | null>(null);
  const [draftSound, setDraftSound] = useState<boolean | null>(null);
  const [draftMuted, setDraftMuted] = useState<NotificationCategory[] | null>(null);

  const inAppEnabled = draftInApp ?? prefs?.inAppEnabled ?? true;
  const soundEnabled = draftSound ?? prefs?.soundEnabled ?? true;
  const mutedTypes = draftMuted ?? prefs?.mutedTypes ?? [];

  const mockItems = useMemo(() => {
    if (!useMock || !mockDb) return [] as AppNotification[];
    const roleFiltered = auth.role
      ? mockDb.notifications.filter((n) => n.targetRoles.includes(auth.role!))
      : mockDb.notifications;
    return roleFiltered.filter((n) => {
      if (unreadOnly && n.isRead) return false;
      if (activeTab !== 'ALL' && n.type !== activeTab) return false;
      return true;
    });
  }, [useMock, mockDb, auth.role, unreadOnly, activeTab]);

  const rawItems = useMock ? mockItems : (liveData?.items ?? []);
  const unreadCount = useMock
    ? mockItems.filter((n) => !n.isRead).length
    : (liveData?.unreadCount ?? 0);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rawItems;
    return rawItems.filter(
      (n) =>
        (n.titleBn || '').toLowerCase().includes(q) ||
        (n.titleEn || '').toLowerCase().includes(q) ||
        (n.bodyBn || '').toLowerCase().includes(q) ||
        (n.bodyEn || '').toLowerCase().includes(q),
    );
  }, [rawItems, searchQuery]);

  const meta = liveData?.meta ?? {
    total: visibleItems.length,
    page: 1,
    limit: 20,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  };

  const isLoading = useMock ? mockLoading : liveLoading || (!canQueryLive && !auth.isHydrated);

  const handleOpenPreferences = () => {
    setDraftInApp(prefs?.inAppEnabled ?? true);
    setDraftSound(prefs?.soundEnabled ?? true);
    setDraftMuted(prefs?.mutedTypes ?? []);
    setPrefsOpen(true);
  };

  const handleToggleMuted = (cat: NotificationCategory) => {
    setDraftMuted((prev) => {
      const current = prev ?? prefs?.mutedTypes ?? [];
      return current.includes(cat) ? current.filter((c) => c !== cat) : [...current, cat];
    });
  };

  const handleSavePreferences = async () => {
    try {
      await updatePrefs({
        inAppEnabled,
        soundEnabled,
        mutedTypes,
      }).unwrap();
      toast.success('নোটিফিকেশন পছন্দ সংরক্ষিত হয়েছে।');
      setPrefsOpen(false);
    } catch {
      toast.error('প্রেফারেন্স সংরক্ষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
    }
  };

  const handleMarkOneRead = async (n: AppNotification) => {
    try {
      await markRead({ id: n.id }).unwrap();
    } catch {
      toast.error('নোটিফিকেশন আপডেট করা যায়নি।');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllRead().unwrap();
      toast.success('সকল নোটিফিকেশন পঠিত হিসেবে চিহ্নিত হয়েছে।');
    } catch {
      toast.error('সব নোটিফিকেশন পঠিত করা যায়নি।');
    }
  };

  const handleDeleteOne = async (n: AppNotification) => {
    try {
      await deleteNotif(n.id).unwrap();
      toast.success('নোটিফিকেশন মুছে ফেলা হয়েছে।');
    } catch {
      toast.error('নোটিফিকেশন মুছে ফেলা যায়নি।');
    }
  };

  const handleOpenLink = async (n: AppNotification) => {
    if (!n.isRead) {
      await handleMarkOneRead(n);
    }
    if (n.link) {
      router.push(n.link);
    } else if (portal === 'admin' || portal === 'accountant' || portal === 'teacher' || portal === 'parent' || portal === 'student') {
      toast.info('এই নোটিফিকেশনের বিস্তারিত বার্তা এখানেই প্রদর্শিত হচ্ছে।');
    }
  };

  if (isLoading) {
    return <LoadingSkeleton rows={6} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="নোটিফিকেশন কেন্দ্র"
        description={
          unreadCount > 0
            ? `রিয়েল-টাইম বিজ্ঞপ্তি ও সিস্টেম সতর্কতা · বর্তমানে ${formatNumber(unreadCount, 'bn')}টি অপঠিত`
            : 'রিয়েল-টাইম বিজ্ঞপ্তি ও সিস্টেম সতর্কতা · সব নোটিফিকেশন পড়া হয়েছে'
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleOpenPreferences}>
              <Settings2 className="h-4 w-4" />
              সেটিংস
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={unreadCount === 0 || markingAll}
              onClick={() => void handleMarkAllRead()}
            >
              <CheckCheck className="h-4 w-4" />
              সব পঠিত করুন
            </Button>
          </>
        }
      />

      {/* Search, Filter Tabs, and Unread Toggle */}
      <Card className="p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="শিরোনাম বা বিবরণ দিয়ে খুঁজুন..."
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setUnreadOnly((v) => !v);
                setPage(1);
              }}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                unreadOnly
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-surface text-foreground hover:bg-surface-muted'
              }`}
            >
              <Bell className="h-4 w-4" />
              অপঠিত মাত্র
              {unreadCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold ${
                    unreadOnly
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-destructive text-destructive-foreground'
                  }`}
                >
                  {formatNumber(unreadCount, 'bn')}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FILTER_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setPage(1);
                }}
                className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                    : 'border-border bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground'
                }`}
              >
                {tab.labelBn}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Notification Cards */}
      {visibleItems.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            title="কোনো নোটিফিকেশন পাওয়া যায়নি"
            description={
              unreadOnly || activeTab !== 'ALL' || searchQuery.trim()
                ? 'বর্তমান ফিল্টার অনুযায়ী কোনো নোটিফিকেশন নেই। সব দেখতে ফিল্টার পরিবর্তন করুন।'
                : 'আপনার জন্য নতুন কোনো নোটিফিকেশন আসলে এখানে তাৎক্ষণিক দেখা যাবে।'
            }
          />
        </Card>
      ) : (
        <div className={`space-y-3 ${liveFetching ? 'opacity-80 transition-opacity' : ''}`}>
          {visibleItems.map((n) => {
            const { labelBn, Icon, iconBoxClass } = getCategoryStyle(n.type);
            const isUrgent = n.priority === 'URGENT';
            const isHigh = n.priority === 'HIGH';
            return (
              <Card
                key={n.id}
                className={`p-4 sm:p-5 transition-colors ${
                  !n.isRead
                    ? isUrgent
                      ? 'border-destructive/50 bg-destructive/5'
                      : 'border-primary/40 bg-primary/5'
                    : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <span
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBoxClass}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-md border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-foreground">
                          {labelBn}
                        </span>
                        {isUrgent && (
                          <span className="inline-flex items-center rounded-md bg-destructive/15 px-2 py-0.5 text-[11px] font-bold text-destructive">
                            জরুরি
                          </span>
                        )}
                        {isHigh && (
                          <span className="inline-flex items-center rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                            গুরুত্বপূর্ণ
                          </span>
                        )}
                        {!n.isRead && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                            <span className="h-2 w-2 rounded-full bg-primary" />
                            নতুন
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-foreground leading-snug">
                        {n.titleBn || n.titleEn}
                      </h3>

                      {(n.bodyBn || n.bodyEn) && (
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {n.bodyBn || n.bodyEn}
                        </p>
                      )}

                      <p className="text-xs text-muted-foreground tabular-nums pt-0.5">
                        {formatDateLong(n.createdAt, 'bn')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 sm:justify-end">
                    {n.link && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void handleOpenLink(n)}
                      >
                        বিস্তারিত দেখুন
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    )}

                    {!n.isRead && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={markingOne}
                        onClick={() => void handleMarkOneRead(n)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        পঠিত করুন
                      </Button>
                    )}

                    {!useMock && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={deleting}
                        aria-label="নোটিফিকেশন মুছুন"
                        onClick={() => void handleDeleteOne(n)}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!useMock && meta.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border pt-4">
          <p className="text-sm text-muted-foreground tabular-nums">
            পৃষ্ঠা {formatNumber(meta.page, 'bn')} / {formatNumber(meta.totalPages, 'bn')} · মোট{' '}
            {formatNumber(meta.total, 'bn')}টি
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!meta.hasPreviousPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
              পূর্ববর্তী
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!meta.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
            >
              পরবর্তী
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Preferences Modal */}
      <Modal
        open={prefsOpen}
        onClose={() => setPrefsOpen(false)}
        title="নোটিফিকেশন সেটিংস ও পছন্দ"
        maxWidth="max-w-lg"
      >
        <div className="space-y-5">
          <div className="space-y-3">
            <label className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/40 p-3.5 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-foreground">লাইভ পপআপ টোস্ট</p>
                <p className="text-xs text-muted-foreground">
                  নতুন নোটিফিকেশন এলে স্ক্রিনের উপরে পপআপ দেখাবে
                </p>
              </div>
              <input
                type="checkbox"
                checked={inAppEnabled}
                onChange={(e) => setDraftInApp(e.target.checked)}
                className="h-4 w-4 accent-primary cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/40 p-3.5 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-foreground">নোটিফিকেশন সাউন্ড</p>
                <p className="text-xs text-muted-foreground">
                  নতুন বার্তা পৌঁছালে হালকা সতর্কতা শব্দ বাজাবে
                </p>
              </div>
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => setDraftSound(e.target.checked)}
                className="h-4 w-4 accent-primary cursor-pointer"
              />
            </label>
          </div>

          <div className="space-y-2.5">
            <p className="text-sm font-semibold text-foreground">
              কোন ক্যাটাগরির নোটিফিকেশন বন্ধ (Mute) রাখতে চান:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              {PREFERENCE_CATEGORIES.map((cat) => {
                const isMuted = mutedTypes.includes(cat.key);
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => handleToggleMuted(cat.key)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      isMuted
                        ? 'border-destructive/50 bg-destructive/10 text-destructive'
                        : 'border-border bg-surface text-foreground hover:bg-surface-muted'
                    }`}
                  >
                    <span>{cat.labelBn}</span>
                    <span className="text-[11px] font-bold">
                      {isMuted ? 'মিউট' : 'চালু'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" onClick={() => setPrefsOpen(false)} disabled={savingPrefs}>
              বাতিল
            </Button>
            <Button
              variant="primary"
              disabled={savingPrefs}
              onClick={() => void handleSavePreferences()}
            >
              সংরক্ষণ করুন
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
