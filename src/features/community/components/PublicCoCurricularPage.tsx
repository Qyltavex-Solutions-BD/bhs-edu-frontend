'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, Calendar, Compass, HeartHandshake, Users } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/src/components/shared/Feedback';
import { Button, Card } from '@/src/components/ui/primitives';
import { formatDateShort } from '@/src/lib/formatters';
import { useGetPublicWebsiteCoCurricularQuery } from '@/src/features/content/api/content.api';

type WingFilter = 'ALL' | 'SCOUTS' | 'CLUBS' | 'SERVICE';

export function PublicCoCurricularPage() {
  const [wing, setWing] = useState<WingFilter>('ALL');
  const { data, isLoading, isError, refetch } = useGetPublicWebsiteCoCurricularQuery();

  const events: any[] = data?.events ?? [];

  const filteredEvents = useMemo(() => {
    if (wing === 'ALL') return events;
    if (wing === 'SCOUTS') {
      return events.filter((e) =>
        ['SCOUTS', 'GIRL_GUIDES'].includes(e.category?.type)
      );
    }
    if (wing === 'CLUBS') {
      return events.filter((e) =>
        ['DEBATE', 'SCIENCE_FAIR', 'CULTURAL', 'SPORTS'].includes(e.category?.type)
      );
    }
    return events.filter((e) =>
      ['TREE_PLANTATION', 'NATIONAL_DAY', 'OTHER'].includes(e.category?.type)
    );
  }, [events, wing]);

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
        title={'সহ-পাঠ্যক্রমিক কার্যক্রম (স্কাউট, ক্লাব ও সেবা সংঘ)'}
        description={'শিক্ষার্থীদের নেতৃত্ব, সৃজনশীলতা ও মানবিক মূল্যবোধ বিকাশে বিদ্যালয়ের সহ-পাঠ্যক্রমিক সংগঠন ও কার্যক্রম'}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 space-y-2">
          <div className="flex items-center gap-2 text-primary font-bold">
            <Compass className="w-5 h-5" />
            {'স্কাউট ও গার্ল গাইড'}
          </div>
          <p className="text-sm text-muted-foreground">
            {'শৃঙ্খলা, ক্যাম্পিং, প্রাথমিক চিকিৎসা ও সামাজিক নেতৃত্ব প্রশিক্ষণ।'}
          </p>
        </Card>
        <Card className="p-5 space-y-2">
          <div className="flex items-center gap-2 text-primary font-bold">
            <Users className="w-5 h-5" />
            {'শিক্ষার্থী ক্লাবসমূহ'}
          </div>
          <p className="text-sm text-muted-foreground">
            {'বিতর্ক ক্লাব, বিজ্ঞান ক্লাব, আইসিটি ও সাংস্কৃতিক ক্লাবের নিয়মিত চর্চা ও প্রতিযোগিতা।'}
          </p>
        </Card>
        <Card className="p-5 space-y-2">
          <div className="flex items-center gap-2 text-primary font-bold">
            <HeartHandshake className="w-5 h-5" />
            {'সেবা সংঘ ও সামাজিক উদ্যোগ'}
          </div>
          <p className="text-sm text-muted-foreground">
            {'বৃক্ষরোপণ, পরিচ্ছন্নতা অভিযান, দুর্যোগ সহায়তা ও জাতীয় দিবস উদযাপন।'}
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {(
          [
            { key: 'ALL', label: 'সকল কার্যক্রম', icon: Award },
            { key: 'SCOUTS', label: 'স্কাউট ও গার্ল গাইড', icon: Compass },
            { key: 'CLUBS', label: 'ক্লাব (বিতর্ক, বিজ্ঞান, ক্রীড়া)', icon: Users },
            { key: 'SERVICE', label: 'সেবা সংঘ ও বৃক্ষরোপণ', icon: HeartHandshake },
          ] as const
        ).map(({ key, label, icon: Icon }) => (
          <Button
            key={key}
            variant={wing === key ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setWing(key)}
          >
            <Icon className="w-4 h-4" />
            {label}
          </Button>
        ))}
      </div>

      {filteredEvents.length === 0 ? (
        <EmptyState
          title={'এই বিভাগে কোনো কার্যক্রম প্রকাশিত নেই'}
          description={'নতুন সহ-পাঠ্যক্রমিক ইভেন্ট প্রকাশ হলে এখানে প্রদর্শিত হবে।'}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredEvents.map((ev) => (
            <Card key={ev.id} className="p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-primary font-semibold">
                  <span>{ev.category?.name || 'কার্যক্রম'}</span>
                  {ev.startDate && (
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDateShort(ev.startDate, 'bn')}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-foreground">{ev.title}</h3>
                {ev.description && (
                  <p className="text-sm text-muted-foreground line-clamp-3">{ev.description}</p>
                )}
              </div>
              <Link href={`/events/${ev.id}`}>
                <Button variant="outline" size="sm">
                  {'বিস্তারিত দেখুন'}
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
