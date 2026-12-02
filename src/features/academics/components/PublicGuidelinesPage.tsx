'use client';

import React, { useMemo, useState } from 'react';
import { BookOpen, FileText, ShieldCheck, Users } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/src/components/shared/Feedback';
import { Button, Card } from '@/src/components/ui/primitives';
import { useGetPublicWebsiteAcademicsQuery } from '@/src/store/api';

type DocTab = 'STUDENT_RULES' | 'PARENT_GUIDELINES' | 'DRESS_CODE' | 'CURRICULUM';

const DOC_TABS: Array<{ key: DocTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'STUDENT_RULES', label: 'শিক্ষার্থীর আচরণ বিধি', icon: ShieldCheck },
  { key: 'PARENT_GUIDELINES', label: 'অভিভাবক নির্দেশিকা', icon: Users },
  { key: 'DRESS_CODE', label: 'পোষাকরীতি', icon: BookOpen },
  { key: 'CURRICULUM', label: 'পাঠ্যক্রম নির্দেশিকা', icon: FileText },
];

export function PublicGuidelinesPage() {
  const [tab, setTab] = useState<DocTab>('STUDENT_RULES');
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteAcademicsQuery();

  const docs = useMemo(() => {
    const all: any[] = db?.academicDocuments ?? [];
    return all.filter((d) => d.type === tab);
  }, [db?.academicDocuments, tab]);

  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (isError || !db) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <PageHeader
        title={'আচরণ বিধি, অভিভাবক নির্দেশিকা ও পোষাকরীতি'}
        description={'শিক্ষার্থী ও অভিভাবকদের জন্য বিদ্যালয়ের অনুমোদিত নিয়মাবলি, নির্দেশিকা ও ইউনিফর্ম নীতিমালা'}
      />

      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {DOC_TABS.map(({ key, label, icon: Icon }) => (
          <Button
            key={key}
            variant={tab === key ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setTab(key)}
          >
            <Icon className="w-4 h-4" />
            {label}
          </Button>
        ))}
      </div>

      {docs.length === 0 ? (
        <EmptyState
          title={'এই বিভাগে কোনো প্রকাশিত নির্দেশিকা পাওয়া যায়নি'}
          description={'অ্যাডমিন প্যানেল থেকে নির্দেশিকা প্রকাশ করলে এখানে প্রদর্শিত হবে।'}
        />
      ) : (
        <div className="space-y-4">
          {docs.map((doc) => (
            <Card key={doc.id} className="p-6 space-y-3">
              <h2 className="text-lg font-bold text-foreground">{doc.title}</h2>
              <div className="text-base text-muted-foreground whitespace-pre-line leading-relaxed">
                {doc.content || doc.description}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
