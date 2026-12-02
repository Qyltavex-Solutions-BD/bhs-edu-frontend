'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from '@/src/lib/navigation';
import { Award, Building2, History, Layers, UserCheck, Users } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/src/components/shared/Feedback';
import { Button, Card } from '@/src/components/ui/primitives';
import { useGetPublicWebsiteManpowerQuery } from '@/src/features/content/api/content.api';

type ManpowerTab =
  | 'ASSISTANT_HEAD'
  | 'TEACHER'
  | 'OFFICER'
  | 'EMPLOYEE'
  | 'STRUCTURE'
  | 'EX_TEACHER';

const TABS: Array<{ key: ManpowerTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'TEACHER', label: 'শিক্ষক', icon: Users },
  { key: 'ASSISTANT_HEAD', label: 'সহকারী প্রধান শিক্ষক', icon: UserCheck },
  { key: 'OFFICER', label: 'কর্মকর্তা', icon: Award },
  { key: 'EMPLOYEE', label: 'কর্মচারী', icon: Building2 },
  { key: 'STRUCTURE', label: 'জনবল কাঠামো', icon: Layers },
  { key: 'EX_TEACHER', label: 'প্রাক্তন শিক্ষকবৃন্দ', icon: History },
];

export function PublicManpowerPage() {
  const [params] = useSearchParams();
  const initialTab = (params.get('tab')?.toUpperCase() as ManpowerTab) || 'TEACHER';
  const [tab, setTab] = useState<ManpowerTab>(
    TABS.some((t) => t.key === initialTab) ? initialTab : 'TEACHER'
  );

  const { data, isLoading, isError, refetch } = useGetPublicWebsiteManpowerQuery();

  const staffList: any[] = data?.staff ?? [];
  const exTeachers: any[] = data?.exTeachers ?? [];
  const assistantHeadmasters: any[] = data?.assistantHeadmasters ?? [];
  const structures: any[] = data?.structures ?? [];

  const filteredStaff = useMemo(() => {
    if (tab === 'ASSISTANT_HEAD') return assistantHeadmasters;
    if (tab === 'EX_TEACHER') return exTeachers;
    if (tab === 'TEACHER' || tab === 'OFFICER' || tab === 'EMPLOYEE') {
      return staffList.filter((s) => s.staffType === tab);
    }
    return [];
  }, [tab, staffList, exTeachers, assistantHeadmasters]);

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
        title={'জনবল, কর্মকর্তা ও প্রাক্তন শিক্ষকবৃন্দ'}
        description={'বিদ্যালয়ের শিক্ষক, সহকারী প্রধান শিক্ষক, কর্মকর্তা, কর্মচারী, অনুমোদিত জনবল কাঠামো ও প্রাক্তন শিক্ষকদের তালিকা'}
        actions={
          <Link href="/about/teachers">
            <Button variant="outline" size="sm">
              {'শিক্ষকমণ্ডলী ডিরেক্টরি'}
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {TABS.map(({ key, label, icon: Icon }) => (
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

      {tab === 'STRUCTURE' ? (
        structures.length === 0 ? (
          <EmptyState title={'জনবল কাঠামোর তথ্য পাওয়া যায়নি'} />
        ) : (
          <Card className="p-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-semibold text-muted-foreground">
                  <th className="py-2.5 pr-3">{'পদবি'}</th>
                  <th className="py-2.5 pr-3">{'শ্রেণি / ধরন'}</th>
                  <th className="py-2.5 pr-3 text-center">{'অনুমোদিত পদ'}</th>
                  <th className="py-2.5 text-center">{'কর্মরত'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {structures.map((st) => (
                  <tr key={st.id} className="hover:bg-muted/20">
                    <td className="py-2.5 pr-3 font-medium">{st.designation}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground">{st.staffType}</td>
                    <td className="py-2.5 pr-3 text-center tabular-nums">{st.approvedCount ?? 0}</td>
                    <td className="py-2.5 text-center tabular-nums">{st.filledCount ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )
      ) : filteredStaff.length === 0 ? (
        <EmptyState
          title={'এই বিভাগে কোনো তথ্য পাওয়া যায়নি'}
          description={'অ্যাডমিন প্যানেলের স্টাফ মডিউল থেকে তথ্য যুক্ত হলে এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।'}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredStaff.map((person) => (
            <Card key={person.id} className="p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-lg shrink-0 overflow-hidden">
                  {person.photo ? (
                    <img src={person.photo} alt={person.name} className="w-full h-full object-cover" />
                  ) : (
                    person.name?.charAt(0) || 'T'
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-foreground truncate">{person.name}</h3>
                  <p className="text-sm text-primary font-medium truncate">{person.designation}</p>
                </div>
              </div>
              {person.department?.name && (
                <p className="text-xs text-muted-foreground">{`বিভাগ: ${person.department.name}`}</p>
              )}
              {person.qualification && (
                <p className="text-xs text-muted-foreground">{`যোগ্যতা: ${person.qualification}`}</p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
