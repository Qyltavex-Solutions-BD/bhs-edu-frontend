'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Award,
  BarChart3,
  Bell,
  CalendarClock,
  CheckCheck,
  ChevronRight,
  CreditCard,
  Megaphone,
  ShieldAlert,
  UserCheck,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { formatDateShort, formatNumber } from '@/src/lib/formatters';
import type { AppNotification, NotificationCategory } from '@/src/types/proposed/future';

interface PortalNotificationMenuProps {
  notifications: AppNotification[];
  unreadCount: number;
  isOpen: boolean;
  onToggle: () => void;
  onClose?: () => void;
  onMarkRead: (args: { id?: string }) => void;
  onMarkAllRead?: () => void;
  portal?: string;
}

function getCategoryMeta(type: NotificationCategory) {
  switch (type) {
    case 'NOTICE':
      return { Icon: Megaphone, badgeClass: 'bg-primary/10 text-primary' };
    case 'EXAM':
      return { Icon: CalendarClock, badgeClass: 'bg-primary/10 text-primary' };
    case 'RESULT':
    case 'RESULT_PUBLISHED':
      return { Icon: BarChart3, badgeClass: 'bg-primary/10 text-primary' };
    case 'FINANCE':
      return { Icon: CreditCard, badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' };
    case 'PAYROLL':
      return { Icon: Wallet, badgeClass: 'bg-primary/10 text-primary' };
    case 'ATTENDANCE':
    case 'ATTENDANCE_SMS':
      return { Icon: UserCheck, badgeClass: 'bg-primary/10 text-primary' };
    case 'ADMISSION':
      return { Icon: UserPlus, badgeClass: 'bg-primary/10 text-primary' };
    case 'CERTIFICATE':
      return { Icon: Award, badgeClass: 'bg-primary/10 text-primary' };
    case 'EXAM':
    case 'EVENT':
    case 'ACADEMIC':
    case 'MARKS_DEADLINE':
      return { Icon: CalendarClock, badgeClass: 'bg-primary/10 text-primary' };
    case 'SYSTEM':
      return { Icon: ShieldAlert, badgeClass: 'bg-destructive/10 text-destructive' };
    default:
      return { Icon: Bell, badgeClass: 'bg-muted text-muted-foreground' };
  }
}

export function PortalNotificationMenu({
  notifications,
  unreadCount,
  isOpen,
  onToggle,
  onClose,
  onMarkRead,
  onMarkAllRead,
  portal,
}: PortalNotificationMenuProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClose = () => {
      if (onClose) onClose();
      else onToggle();
    };
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose, onToggle]);

  const closeMenu = () => {
    if (onClose) onClose();
    else if (isOpen) onToggle();
  };

  const badgeText =
    unreadCount > 99 ? `${formatNumber(99, 'bn')}+` : formatNumber(unreadCount, 'bn');

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={onToggle}
        aria-label="নোটিফিকেশন"
        aria-expanded={isOpen}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-xs hover:bg-muted transition-colors"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 && (
          <span
            aria-label={`${unreadCount}টি অপঠিত নোটিফিকেশন`}
            className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground shadow-xs"
          >
            {badgeText}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="নোটিফিকেশন তালিকা"
          className="absolute right-0 top-12 z-40 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border bg-card shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-foreground">নোটিফিকেশন</span>
              {unreadCount > 0 && (
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                  {badgeText} নতুন
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => (onMarkAllRead ? onMarkAllRead() : onMarkRead({}))}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                সব পড়া হয়েছে
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-border overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                কোনো নোটিফিকেশন নেই
              </div>
            ) : (
              notifications.map((n) => {
                const { Icon, badgeClass } = getCategoryMeta(n.type);
                const isUrgent = n.priority === 'URGENT' || n.priority === 'HIGH';
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      if (!n.isRead) {
                        onMarkRead({ id: n.id });
                      }
                      closeMenu();
                      if (n.link) {
                        router.push(n.link);
                      } else if (portal) {
                        router.push(`/${portal}/notifications`);
                      }
                    }}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60 ${
                      !n.isRead ? 'bg-primary/5' : ''
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${badgeClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-1 text-sm font-semibold text-foreground">
                          {n.titleBn || n.titleEn}
                        </p>
                        {!n.isRead && (
                          <span
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                        {n.bodyBn || n.bodyEn}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <span>{formatDateShort(n.createdAt, 'bn')}</span>
                        {isUrgent && (
                          <span
                            className={`rounded px-1.5 py-0.5 font-semibold ${
                              n.priority === 'URGENT'
                                ? 'bg-destructive/15 text-destructive'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {n.priority === 'URGENT' ? 'জরুরি' : 'গুরুত্বপূর্ণ'}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {portal && (
            <div className="border-t border-border bg-muted/30 px-4 py-2.5">
              <Link
                href={`/${portal}/notifications`}
                onClick={closeMenu}
                className="flex w-full items-center justify-center gap-1 rounded-lg py-1 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors"
              >
                সব নোটিফিকেশন দেখুন
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
