'use client';

import React, { useState } from 'react';
import { useGetPublicNoticesQuery } from '@/src/features/notices/api/notices.api';
import { useGetPublicWebsiteHomeQuery } from '@/src/store/api';
import { ErrorState, LoadingSkeleton } from '@/src/components/shared/Feedback';
import { NoticeDocumentModal } from '@/src/components/shared/NoticeDocumentViewer';
import type { Notice } from '@/src/types/entities';

import { HomeHeroSection } from './HomeHeroSection';
import { HomeNoticeSection } from './HomeNoticeSection';
import { HomeWhyStudySection } from './HomeWhyStudySection';
import { HomeAdmissionBanner } from './HomeAdmissionBanner';
import { HomeCampusLifeSection } from './HomeCampusLifeSection';
import { HomeFacultySection } from './HomeFacultySection';
import { HomeStarsSection } from './HomeStarsSection';
import { HomeNewsSection } from './HomeNewsSection';
import { HomeContactMapSection } from './HomeContactMapSection';

export function HomePage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteHomeQuery();
  const { data: noticePage, isError: noticesError, isLoading: loadingNotices, refetch: refetchNotices } = useGetPublicNoticesQuery({ limit: 20 });
  const [previewNotice, setPreviewNotice] = useState<Notice | null>(null);

  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-24 pb-12">
        <LoadingSkeleton rows={8} />
      </div>
    );
  }

  if (isError || !db) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-24 pb-12">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  const liveNotices = noticePage?.items?.length ? noticePage.items : (db.notices ?? []);
  const presidentMsg =
    db.leadershipMessages.find((m) => m.type === 'CHAIRMAN' && m.isPublished) ||
    db.leadershipMessages[1];
  const principalMsg =
    db.leadershipMessages.find((m) => m.type === 'PRINCIPAL' && m.isPublished) ||
    db.leadershipMessages[0];

  const schoolName = db.schoolProfile?.name ?? '';
  const resolvedContact = db.contactInfo ?? {
    id: 'contact-fallback',
    address: db.schoolProfile?.address ?? '',
    phone: db.schoolProfile?.phone ?? '',
    email: db.schoolProfile?.email ?? '',
    mapUrl: null,
    createdAt: '',
    updatedAt: '',
  };

  return (
    <div className="space-y-16 pb-10">
      <HomeHeroSection db={db} notices={liveNotices} />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-20">
        <HomeNoticeSection
          notices={liveNotices}
          loading={loadingNotices && liveNotices.length === 0}
          loadFailed={noticesError && liveNotices.length === 0}
          onRetry={() => void refetchNotices()}
          presidentMsg={presidentMsg}
          principalMsg={principalMsg}
          onPreviewNotice={setPreviewNotice}
        />

        <HomeWhyStudySection schoolProfile={db.schoolProfile} />

        {db.admissionContent && (
          <HomeAdmissionBanner admissionContent={db.admissionContent} />
        )}

        <HomeCampusLifeSection
          galleries={db.galleries}
          galleryMedia={db.galleryMedia}
        />

        <HomeFacultySection
          staff={db.staff}
          departments={db.departments}
        />

        <HomeStarsSection achievements={db.achievements} />

        <HomeNewsSection news={db.news} />

        <HomeContactMapSection
          schoolName={schoolName}
          contactInfo={resolvedContact}
        />
      </div>

      <NoticeDocumentModal
        notice={previewNotice}
        school={db.schoolProfile ?? undefined}
        onClose={() => setPreviewNotice(null)}
      />
    </div>
  );
}
