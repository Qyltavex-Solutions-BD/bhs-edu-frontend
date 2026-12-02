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

import { useGetPublicCareerDetailQuery } from '@/src/store/api';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { formatDateLong, formatDateShort, formatNumber } from '@/src/lib/formatters';
import {
  EmptyState,
  ErrorState,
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

export function PublicCareerDetailPage() {
  const { id } = useParams();
  const careerId = typeof id === 'string' ? id : '';
  const {
    data: car,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetPublicCareerDetailQuery(careerId, { skip: !careerId });
  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton /></div>;
  const errorStatus = (error as { status?: number } | undefined)?.status;
  if (isError && errorStatus !== 404) {
    return (
      <div className="max-w-[1440px] mx-auto p-6">
        <ErrorState
          message={'নিয়োগ বিজ্ঞপ্তির তথ্য লোড করতে সমস্যা হয়েছে।'}
          onRetry={refetch}
        />
      </div>
    );
  }
  if (!car) return <div className="max-w-[1440px] mx-auto p-6"><EmptyState title={'নিয়োগ বিজ্ঞপ্তিটি পাওয়া যায়নি'} /></div>;
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <Link href="/careers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="w-4 h-4" /> {'সকল বিজ্ঞপ্তি'}
      </Link>
      <Card className="p-8 space-y-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{car.title}</h1>
        <p className="text-sm text-destructive font-semibold tabular-nums">
          {'আবেদনের শেষ তারিখ:'} {formatDateLong(car.deadline, 'bn')}
        </p>
        <p className="text-base leading-relaxed text-foreground/90 whitespace-pre-line">{car.description}</p>
        {car.circularFile && (
          <div className="pt-4 border-t border-border">
            <a href={resolveMediaUrl(car.circularFile)} target="_blank" rel="noopener noreferrer">
              <Button variant="primary">
                <Download className="w-4 h-4" /> {'নিয়োগ সার্কুলার পিডিএফ ডাউনলোড'}
              </Button>
            </a>
          </div>
        )}
      </Card>
    </div>
  );
}

