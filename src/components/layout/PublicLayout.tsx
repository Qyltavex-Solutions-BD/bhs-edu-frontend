'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/src/store/hooks';
import { toggleTheme } from '@/src/store/slices/uiSlice';
import { useGetPublicNoticesQuery } from '@/src/features/notices/api/notices.api';
import {
  useGetPublicWebsiteLayoutQuery,
  useGetPublicWebsiteTeachersQuery,
} from '@/src/store/api';
import { NoticeStatus } from '@/src/types/enums';
import {
  NoticeTickerBar,
  PublicHeader,
  PublicQuickSearchModal,
  PublicMobileMenu,
  PublicFooter,
  PUBLIC_NAV,
  QUICK_SEARCH_SHORTCUTS,
  isGroupActive,
} from './public';

export { NoticeTickerBar };

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const theme = useAppSelector((s) => s.ui.theme);
  const auth = useAppSelector((s) => s.auth);
  const dispatch = useAppDispatch();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { data: layout, isError: layoutError, refetch: refetchLayout } = useGetPublicWebsiteLayoutQuery();
  const { data: teacherData } = useGetPublicWebsiteTeachersQuery(undefined, { skip: !searchOpen });
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpandedGroup, setMobileExpandedGroup] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);

  const closeTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const isHome = pathname === '/';
  const isAtHeroTop = isHome && !scrolled && !openDropdown && !mobileOpen;

  // Scroll listener for seamless Hero-Blend -> Sticky Glass transition
  useEffect(() => {
    setMounted(true);
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close overlays automatically on route change
  useEffect(() => {
    setOpenDropdown(null);
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // Global keyboard shortcuts: Ctrl/Cmd+K for Quick Search, Escape to close menus/modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpenDropdown(null);
        setMobileOpen(false);
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpenDropdown(null);
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Auto-focus search input when modal opens & reset query on close
  useEffect(() => {
    if (searchOpen) {
      const id = window.setTimeout(() => searchInputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    } else {
      setSearchQuery('');
    }
  }, [searchOpen]);

  // Cleanup hover close timer on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const handleOpenDropdown = (id: string) => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpenDropdown(id);
  };

  const handleScheduleCloseDropdown = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setOpenDropdown(null);
      closeTimerRef.current = null;
    }, 130);
  };

  const handleOpenMobileDrawer = () => {
    const activeGroup = PUBLIC_NAV.find(
      (g) => g.children && isGroupActive(g, pathname)
    );
    setMobileExpandedGroup(activeGroup ? activeGroup.id : 'academics');
    setMobileOpen(true);
  };

  const { data: noticePage, isError: noticesError, refetch: refetchNotices } = useGetPublicNoticesQuery({ limit: 20 });
  const publicNotices = noticePage?.items;
  const school = layout?.schoolProfile ?? undefined;
  const portalUrl = auth.isAuthenticated
    ? auth.role === 'TEACHER'
      ? '/teacher/dashboard'
      : auth.role === 'PARENT'
        ? '/parent/dashboard'
        : auth.role === 'ACCOUNTANT'
          ? '/accountant/dashboard'
          : '/admin'
    : '/login';

  const tickerNotices = useMemo(
    () =>
      (publicNotices ?? [])
        .filter((n) => n.status === NoticeStatus.PUBLISHED)
        .slice(0, 6),
    [publicNotices]
  );

  const latestNotice = tickerNotices[0];

  // Live search results for Quick Search Modal
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        shortcuts: QUICK_SEARCH_SHORTCUTS,
        notices: tickerNotices.slice(0, 3),
        staff: [] as { id: string; name: string; designation: string }[],
        academics: [] as { id: string; label: string; meta: string; to: string }[],
      };
    }

    const shortcuts = QUICK_SEARCH_SHORTCUTS.filter(
      (item) =>
        item.labelBn.toLowerCase().includes(q) ||
        item.labelEn.toLowerCase().includes(q) ||
        item.descBn.toLowerCase().includes(q) ||
        item.descEn.toLowerCase().includes(q)
    );

    const notices = (publicNotices ?? [])
      .filter(
        (n) =>
          n.status === NoticeStatus.PUBLISHED &&
          (n.title.toLowerCase().includes(q) || n.memoNo?.toLowerCase().includes(q))
      )
      .slice(0, 4);

    const staff = (teacherData?.teachers ?? [])
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.nameBn?.toLowerCase().includes(q) ?? false) ||
          s.designation.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((s) => ({
        id: s.id,
        name: s.nameBn || s.name,
        designation: s.designation,
      }));

    return {
      shortcuts,
      notices,
      staff,
      academics: [] as { id: string; label: string; meta: string; to: string }[],
    };
  }, [searchQuery, publicNotices, teacherData?.teachers, tickerNotices]);

  const hasAnySearchResult =
    searchResults.shortcuts.length > 0 ||
    searchResults.notices.length > 0 ||
    searchResults.staff.length > 0 ||
    searchResults.academics.length > 0;

  const navigateFromSearch = (to: string) => {
    setSearchOpen(false);
    router.push(to);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-white focus:rounded"
      >
        {'মূল বিষয়বস্তুতে যান'}
      </a>

      {/* Header */}
      <PublicHeader
        isHome={isHome}
        isAtHeroTop={isAtHeroTop}
        school={school}
        pathname={pathname}
        openDropdown={openDropdown}
        onOpenDropdown={handleOpenDropdown}
        onScheduleCloseDropdown={handleScheduleCloseDropdown}
        onCloseDropdown={() => setOpenDropdown(null)}
        latestNotice={latestNotice}
        onOpenSearch={() => setSearchOpen(true)}
        theme={theme}
        onToggleTheme={() => dispatch(toggleTheme())}
        portalUrl={mounted ? portalUrl : '/login'}
        isAuthenticated={mounted && auth.isAuthenticated}
        onOpenMobileDrawer={handleOpenMobileDrawer}
      />

      {/* On inner pages, show the solid BHS Notice Ticker right under the sticky header */}
      {!isHome && <NoticeTickerBar notices={tickerNotices} />}

      {/* Quick Search Modal */}
      <PublicQuickSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchResults={searchResults}
        hasAnySearchResult={hasAnySearchResult}
        onNavigate={navigateFromSearch}
        searchInputRef={searchInputRef}
      />

      {/* Mobile Drawer */}
      <PublicMobileMenu
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        expandedGroup={mobileExpandedGroup}
        onToggleGroup={(id) =>
          setMobileExpandedGroup(mobileExpandedGroup === id ? null : id)
        }
        onOpenSearch={() => setSearchOpen(true)}
        pathname={pathname}
        portalUrl={mounted ? portalUrl : '/login'}
        isAuthenticated={mounted && auth.isAuthenticated}
        theme={theme}
        onToggleTheme={() => dispatch(toggleTheme())}
      />

      {/* Main Content */}
      <main id="main-content" className="flex-1">
        {(layoutError || noticesError) && (
          <div
            role="alert"
            className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-300 dark:border-amber-800 px-4 py-2 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-center gap-3"
          >
            <span>{'সার্ভার থেকে কিছু সাধারণ তথ্য লোড করতে সমস্যা হয়েছে।'}</span>
            <button
              type="button"
              onClick={() => {
                if (layoutError) void refetchLayout();
                if (noticesError) void refetchNotices();
              }}
              className="underline font-semibold hover:opacity-80 cursor-pointer"
            >
              {'পুনরায় চেষ্টা করুন'}
            </button>
          </div>
        )}
        {children}
      </main>

      {/* Footer */}
      <PublicFooter
        school={school}
        contactInfo={layout?.contactInfo ?? undefined}
        quickLinks={layout?.quickLinks}
      />
    </div>
  );
}
