'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink, Film } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/src/components/shared/Feedback';
import { Button, Card } from '@/src/components/ui/primitives';
import { useGetPublicWebsiteVideosQuery } from '@/src/features/content/api/content.api';

export function PublicVideoGalleryPage() {
  const { data, isLoading, isError, refetch } = useGetPublicWebsiteVideosQuery();
  const videos: any[] = data?.videos ?? [];

  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <PageHeader
        title={'ভিডিও গ্যালারি'}
        description={'বিদ্যালয়ের অনুষ্ঠান, স্মার্ট ক্লাস ও সাংস্কৃতিক কার্যক্রমের ভিডিও সংগ্রহ'}
        actions={
          <Link href="/gallery">
            <Button variant="outline" size="sm">
              {'ছবির গ্যালারি দেখুন'}
            </Button>
          </Link>
        }
      />

      {videos.length === 0 ? (
        <EmptyState
          title={'এখনো কোনো ভিডিও প্রকাশিত হয়নি'}
          description={'অ্যাডমিন CMS গ্যালারি থেকে ভিডিও মিডিয়া যোগ করলে এখানে প্রদর্শিত হবে।'}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {videos.map((v) => (
            <Card key={v.id} className="p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <Film className="w-4 h-4" />
                  {v.gallery?.title || 'ভিডিও গ্যালারি'}
                </div>
                <h3 className="text-base font-bold text-foreground">
                  {v.caption || v.gallery?.title || 'বিদ্যালয়ের ভিডিও'}
                </h3>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(v.mediaUrl, '_blank', 'noopener,noreferrer')}
              >
                <ExternalLink className="w-4 h-4" />
                {'ভিডিও দেখুন'}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
