'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from '@/src/lib/navigation';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Phone,
  Mail,
  Paperclip,
  Printer,
  Search,
  ExternalLink,
  Download,
  Eye,
  FileText,
  Film,
  GraduationCap,
  Maximize2,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MasonryPhotoAlbum } from 'react-photo-album';

import { useGetPublicWebsiteHomeQuery } from '@/src/store/api';
import { formatDateLong, formatDateShort, formatNumber } from '@/src/lib/formatters';
import { ErrorState,
  EmptyState,
  getCampusPhoto,
  getNewsPhoto,
  InstitutionalArtwork,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { SchoolCampusMap } from '@/src/components/shared/SchoolCampusMap';
import { PublicFaqView } from '@/src/components/public/PublicFaqView';
import {
  NoticeDocumentModal,
  NoticeDocumentViewer,
  downloadNoticeDocument,
} from '@/src/components/shared/NoticeDocumentViewer';
import { ChromePdfViewer } from '@/src/components/shared/ChromePdfViewer';
import { Button, Card, FormField, Input, Select, Textarea } from '@/src/components/ui/primitives';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { AchievementType, MediaType, NoticeStatus, PublicationType } from '@/src/types/enums';
import type { Achievement, Notice } from '@/src/types/entities';
import { cn } from '@/src/lib/utils/cn';

type NoticeTab = 'all' | 'urgent' | 'exam' | 'admission';

export function PublicCareersListPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteHomeQuery();
  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton /></div>;
  if (isError || !db) return <div className="max-w-[1440px] mx-auto p-6"><ErrorState onRetry={refetch} /></div>;
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <PageHeader title={'নিয়োগ বিজ্ঞপ্তি (Careers)'} />
      {db.careers.filter((c) => c.isPublished).length === 0 ? (
        <EmptyState title={'বর্তমানে কোনো চলমান নিয়োগ বিজ্ঞপ্তি নেই'} />
      ) : (
        <div className="space-y-4">
          {db.careers.filter((c) => c.isPublished).map((car) => (
            <Link key={car.id} href={`/careers/${car.id}`} className="block">
              <Card className="p-6 hover:border-primary/50 transition-colors space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-foreground">{car.title}</h2>
                    {car.circularFile && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        {'সার্কুলার PDF'}
                      </span>
                    )}
                  </div>
                  <span className="text-sm text-destructive font-semibold tabular-nums">
                    {'শেষ তারিখ:'} {formatDateLong(car.deadline, 'bn')}
                  </span>
                </div>
                <p className="text-base text-muted-foreground line-clamp-2">{car.description}</p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

