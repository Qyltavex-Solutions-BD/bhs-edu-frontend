'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from '@/src/lib/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  Layers,
  Library,
  MapPin,
  MonitorPlay,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useGetPublicWebsiteAcademicsQuery } from '@/src/store/api';
import { formatDateLong, formatNumber, formatTime12h } from '@/src/lib/formatters';
import { ErrorState,
  EmptyState,
  InstitutionalArtwork,
  LoadingSkeleton,
  PageHeader,
  SchoolEmblem,
} from '@/src/components/shared/Feedback';
import { Button, Card, Input, Modal, Select } from '@/src/components/ui/primitives';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { getTodayWeekDay, PERIOD_META } from '@/src/lib/classRoutine';
import { triggerPrint } from '@/src/lib/utils/cn';
import {
  AcademicDocumentType,
  AcademicEventType,
  ResourceType,
  SubjectCategory,
  WeekDay,
} from '@/src/types/enums';
import type { SyllabusExamTerm, SyllabusFile } from '@/src/types/entities';

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ *
 * Helpers & Authentic Institutional Document Content
 * â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

function getWeekdayLabel(dateStr: string, locale: 'bn' | 'en'): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('bn-BD', {
    weekday: 'long',
  }).format(d);
}

function getMonthLabel(yearMonth: string, locale: 'bn' | 'en'): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  const d = new Date(y, m - 1, 1);
  return new Intl.DateTimeFormat('bn-BD', {
    month: 'long',
  }).format(d);
}

function getDurationDays(start: string, end: string): number {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 1;
  return Math.round((e - s) / 86400000) + 1;
}

interface StructuredDocSection {
  headingBn: string;
  headingEn: string;
  pointsBn: string[];
  pointsEn: string[];
}

const STRUCTURED_DOC_SECTIONS: Record<AcademicDocumentType, StructuredDocSection[]> = {
  [AcademicDocumentType.CURRICULUM]: [
    {
      headingBn: 'à§§. à¦¶à§à¦°à§‡à¦£à¦¿à¦­à¦¿à¦¤à§à¦¤à¦¿à¦• à¦¶à¦¿à¦•à§à¦·à¦¾à¦•à§à¦°à¦® à¦•à¦¾à¦ à¦¾à¦®à§‹ (à§¬à¦·à§à¦ â€“à§§à§¦à¦®)',
      headingEn: '1. Class-wise Curriculum Framework (Classes 6â€“10)',
      pointsBn: [
        'à¦·à¦·à§à¦  à¦¥à§‡à¦•à§‡ à¦…à¦·à§à¦Ÿà¦® à¦¶à§à¦°à§‡à¦£à¦¿: à¦¬à¦¾à¦‚à¦²à¦¾, à¦‡à¦‚à¦°à§‡à¦œà¦¿, à¦—à¦£à¦¿à¦¤, à¦¸à¦¾à¦§à¦¾à¦°à¦£ à¦¬à¦¿à¦œà§à¦žà¦¾à¦¨, à¦¬à¦¾à¦‚à¦²à¦¾à¦¦à§‡à¦¶ à¦“ à¦¬à¦¿à¦¶à§à¦¬à¦ªà¦°à¦¿à¦šà¦¯à¦¼, à¦¤à¦¥à§à¦¯ à¦“ à¦¯à§‹à¦—à¦¾à¦¯à§‹à¦— à¦ªà§à¦°à¦¯à§à¦•à§à¦¤à¦¿, à¦§à¦°à§à¦® à¦“ à¦¨à§ˆà¦¤à¦¿à¦• à¦¶à¦¿à¦•à§à¦·à¦¾ à¦à¦¬à¦‚ à¦•à§ƒà¦·à¦¿ à¦¶à¦¿à¦•à§à¦·à¦¾ (à¦à¦šà§à¦›à¦¿à¦•)à¥¤',
        'à¦¨à¦¬à¦® à¦“ à¦¦à¦¶à¦® à¦¶à§à¦°à§‡à¦£à¦¿ (à¦à¦¸à¦à¦¸à¦¸à¦¿): à¦¸à¦¾à¦§à¦¾à¦°à¦£ à¦†à¦¬à¦¶à§à¦¯à¦¿à¦• à¦¬à¦¿à¦·à¦¯à¦¼à§‡à¦° à¦ªà¦¾à¦¶à¦¾à¦ªà¦¾à¦¶à¦¿ à¦¬à¦¿à¦œà§à¦žà¦¾à¦¨, à¦®à¦¾à¦¨à¦¬à¦¿à¦• à¦“ à¦¬à§à¦¯à¦¬à¦¸à¦¾à¦¯à¦¼ à¦¶à¦¿à¦•à§à¦·à¦¾ à¦¬à¦¿à¦­à¦¾à¦—à§‡ à¦¬à¦¿à¦­à¦•à§à¦¤ à¦¹à¦¯à¦¼à§‡ à¦¬à§‹à¦°à§à¦¡ à¦¨à¦¿à¦°à§à¦§à¦¾à¦°à¦¿à¦¤ à¦ªà¦¾à¦ à§à¦¯à¦¸à§‚à¦šà¦¿ à¦…à¦¨à§à¦¸à¦°à¦£à¥¤',
        'à¦¸à¦•à¦² à¦¶à§à¦°à§‡à¦£à¦¿à¦¤à§‡ à¦à¦¨à¦¸à¦¿à¦Ÿà¦¿à¦¬à¦¿ à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ à¦¸à¦°à¦•à¦¾à¦°à¦¿ à¦ªà¦¾à¦ à§à¦¯à¦¬à¦‡ à¦“ à¦¸à§ƒà¦œà¦¨à¦¶à§€à¦² à¦ªà§à¦°à¦¶à§à¦¨à¦ªà¦¦à§à¦§à¦¤à¦¿ à¦…à¦¨à§à¦¯à¦¾à¦¯à¦¼à§€ à¦ªà¦¾à¦ à¦¦à¦¾à¦¨ à¦ªà¦°à¦¿à¦šà¦¾à¦²à¦¨à¦¾à¥¤',
      ],
      pointsEn: [
        'Classes 6â€“8: Bangla, English, Mathematics, General Science, Bangladesh & Global Studies, ICT, Religion & Moral Education, and Agriculture Studies.',
        'Classes 9â€“10 (SSC): Common compulsory subjects alongside three specialized streams â€” Science, Humanities, and Business Studies.',
        'All classes strictly follow NCTB-approved textbooks and secondary board assessment guidelines.',
      ],
    },
    {
      headingBn: 'à§¨. à¦¬à¦¾à¦°à§à¦·à¦¿à¦• à¦®à§‚à¦²à§à¦¯à¦¾à¦¯à¦¼à¦¨ à¦“ à¦®à¦¾à¦¨à¦¬à¦£à§à¦Ÿà¦¨ à¦¨à§€à¦¤à¦¿à¦®à¦¾à¦²à¦¾',
      headingEn: '2. Annual Assessment & Marks Distribution',
      pointsBn: [
        'à¦¶à¦¿à¦•à§à¦·à¦¾à¦¬à¦°à§à¦·à§‡ à¦¦à§à¦Ÿà¦¿ à¦ªà§à¦°à¦§à¦¾à¦¨ à¦ªà¦°à§€à¦•à§à¦·à¦¾ (à¦…à¦°à§à¦§à¦¬à¦¾à¦°à§à¦·à¦¿à¦• à¦“ à¦¬à¦¾à¦°à§à¦·à¦¿à¦•) à¦à¦¬à¦‚ à¦¦à¦¶à¦® à¦¶à§à¦°à§‡à¦£à¦¿à¦° à¦œà¦¨à§à¦¯ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨à¦¿ à¦“ à¦®à¦¡à§‡à¦² à¦Ÿà§‡à¦¸à§à¦Ÿ à¦…à¦¨à§à¦·à§à¦ à¦¿à¦¤ à¦¹à¦¯à¦¼à¥¤',
        'à¦¤à¦¤à§à¦¤à§à¦¬à§€à¦¯à¦¼ (à¦¸à§ƒà¦œà¦¨à¦¶à§€à¦² à¦“ à¦¬à¦¹à§à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨à¦¿) à¦à¦¬à¦‚ à¦¬à¦¿à¦œà§à¦žà¦¾à¦¨/à¦†à¦‡à¦¸à¦¿à¦Ÿà¦¿ à¦¬à¦¿à¦·à¦¯à¦¼à§‡à¦° à¦¬à§à¦¯à¦¬à¦¹à¦¾à¦°à¦¿à¦• à¦…à¦‚à¦¶à§‡ à¦ªà§ƒà¦¥à¦•à¦­à¦¾à¦¬à§‡ à¦¨à§à¦¯à§‚à¦¨à¦¤à¦® à§©à§©% à¦¨à¦®à§à¦¬à¦° à¦…à¦°à§à¦œà¦¨ à¦†à¦¬à¦¶à§à¦¯à¦•à¥¤',
        'à¦¸à¦®à¦¨à§à¦¬à¦¿à¦¤ à¦šà§‚à¦¡à¦¼à¦¾à¦¨à§à¦¤ à¦«à¦²à¦¾à¦«à¦²à§‡ à¦…à¦°à§à¦§à¦¬à¦¾à¦°à§à¦·à¦¿à¦• à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦° à§©à§¦% à¦à¦¬à¦‚ à¦¬à¦¾à¦°à§à¦·à¦¿à¦• à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦° à§­à§¦% à¦—à§à¦°à§à¦¤à§à¦¬ à¦¬à¦¿à¦¬à§‡à¦šà¦¨à¦¾ à¦•à¦°à¦¾ à¦¹à¦¯à¦¼à¥¤',
      ],
      pointsEn: [
        'Two major assessments (Half-Yearly and Annual) are conducted each academic year, plus Selection & Model Tests for SSC candidates.',
        'Students must achieve at least 33% separately in Written, MCQ, and Practical components where applicable.',
        'Consolidated final promotion combines 30% weightage from Half-Yearly and 70% from Annual examinations.',
      ],
    },
  ],
  [AcademicDocumentType.STUDENT_RULES]: [
    {
      headingBn: 'à§§. à¦‰à¦ªà¦¸à§à¦¥à¦¿à¦¤à¦¿ à¦“ à¦¸à¦®à¦¯à¦¼à¦¾à¦¨à§à¦¬à¦°à§à¦¤à¦¿à¦¤à¦¾',
      headingEn: '1. Attendance & Punctuality',
      pointsBn: [
        'à¦¸à¦•à¦¾à¦² à§¯:à§ªà§« à¦˜à¦Ÿà¦¿à¦•à¦¾à¦° à¦®à¦§à§à¦¯à§‡ à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼à§‡ à¦‰à¦ªà¦¸à§à¦¥à¦¿à¦¤ à¦¹à¦¯à¦¼à§‡ à¦ªà§à¦°à¦¾à¦¤à§à¦¯à¦¹à¦¿à¦• à¦¸à¦®à¦¾à¦¬à§‡à¦¶à§‡ à¦…à¦‚à¦¶à¦—à§à¦°à¦¹à¦£ à¦¬à¦¾à¦§à§à¦¯à¦¤à¦¾à¦®à§‚à¦²à¦•à¥¤',
        'à¦¬à¦¾à¦°à§à¦·à¦¿à¦• à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦¯à¦¼ à¦…à¦‚à¦¶à¦—à§à¦°à¦¹à¦£à§‡à¦° à¦œà¦¨à§à¦¯ à¦¶à¦¿à¦•à§à¦·à¦¾à¦¬à¦°à§à¦·à§‡ à¦¨à§à¦¯à§‚à¦¨à¦¤à¦® à§®à§¦% à¦¶à§à¦°à§‡à¦£à¦¿ à¦‰à¦ªà¦¸à§à¦¥à¦¿à¦¤à¦¿ à¦¨à¦¿à¦¶à§à¦šà¦¿à¦¤ à¦•à¦°à¦¤à§‡ à¦¹à¦¬à§‡à¥¤',
        'à¦…à¦¸à§à¦¸à§à¦¥à¦¤à¦¾ à¦¬à¦¾ à¦œà¦°à§à¦°à¦¿ à¦•à¦¾à¦°à¦£à§‡ à¦…à¦¨à§à¦ªà¦¸à§à¦¥à¦¿à¦¤ à¦¥à¦¾à¦•à¦²à§‡ à¦…à¦­à¦¿à¦­à¦¾à¦¬à¦•à§‡à¦° à¦¸à§à¦¬à¦¾à¦•à§à¦·à¦°à¦¿à¦¤ à¦›à§à¦Ÿà¦¿à¦° à¦†à¦¬à§‡à¦¦à¦¨à¦ªà¦¤à§à¦° à¦¶à§à¦°à§‡à¦£à¦¿à¦¶à¦¿à¦•à§à¦·à¦•à§‡à¦° à¦¨à¦¿à¦•à¦Ÿ à¦œà¦®à¦¾ à¦¦à¦¿à¦¤à§‡ à¦¹à¦¬à§‡à¥¤',
      ],
      pointsEn: [
        'Students must arrive by 9:45 AM and participate in the daily morning assembly.',
        'A minimum of 80% classroom attendance across the academic year is mandatory to sit for annual examinations.',
        'In case of illness or unavoidable absence, a guardian-signed leave application must be submitted to the class teacher.',
      ],
    },
    {
      headingBn: 'à§¨. à¦¶à§à¦°à§‡à¦£à¦¿à¦•à¦•à§à¦·, à¦²à§à¦¯à¦¾à¦¬ à¦“ à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦° à¦¶à§ƒà¦™à§à¦–à¦²à¦¾',
      headingEn: '2. Classroom, Laboratory & Examination Discipline',
      pointsBn: [
        'à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼ à¦ªà§à¦°à¦¾à¦™à§à¦—à¦£à§‡ à¦®à§‹à¦¬à¦¾à¦‡à¦² à¦«à§‹à¦¨ à¦¬à¦¾ à¦…à¦¨à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ à¦‡à¦²à§‡à¦•à¦Ÿà§à¦°à¦¨à¦¿à¦• à¦¡à¦¿à¦­à¦¾à¦‡à¦¸ à¦¬à¦¹à¦¨ à¦¸à¦®à§à¦ªà§‚à¦°à§à¦£ à¦¨à¦¿à¦·à¦¿à¦¦à§à¦§à¥¤',
        'à¦¬à¦¿à¦œà§à¦žà¦¾à¦¨ à¦—à¦¬à§‡à¦·à¦£à¦¾à¦—à¦¾à¦°, à¦•à¦®à§à¦ªà¦¿à¦‰à¦Ÿà¦¾à¦° à¦²à§à¦¯à¦¾à¦¬ à¦“ à¦—à§à¦°à¦¨à§à¦¥à¦¾à¦—à¦¾à¦°à§‡à¦° à¦†à¦¸à¦¬à¦¾à¦¬à¦ªà¦¤à§à¦° à¦“ à¦¯à¦¨à§à¦¤à§à¦°à¦ªà¦¾à¦¤à¦¿ à¦¯à¦¤à§à¦¨à¦¸à¦¹à¦•à¦¾à¦°à§‡ à¦¬à§à¦¯à¦¬à¦¹à¦¾à¦° à¦•à¦°à¦¤à§‡ à¦¹à¦¬à§‡à¥¤',
        'à¦ªà¦°à§€à¦•à§à¦·à¦¾ à¦¹à¦²à§‡ à¦…à¦¸à¦¦à§à¦ªà¦¾à¦¯à¦¼ à¦…à¦¬à¦²à¦®à§à¦¬à¦¨ à¦•à¦°à¦²à§‡ à¦¸à¦‚à¦¶à§à¦²à¦¿à¦·à§à¦Ÿ à¦¬à¦¿à¦·à¦¯à¦¼à§‡à¦° à¦ªà¦°à§€à¦•à§à¦·à¦¾ à¦¬à¦¾à¦¤à¦¿à¦²à¦¸à¦¹ à¦ªà§à¦°à¦¾à¦¤à¦¿à¦·à§à¦ à¦¾à¦¨à¦¿à¦• à¦¶à¦¾à¦¸à§à¦¤à¦¿à¦®à§‚à¦²à¦• à¦¬à§à¦¯à¦¬à¦¸à§à¦¥à¦¾ à¦—à§à¦°à¦¹à¦£ à¦•à¦°à¦¾ à¦¹à¦¬à§‡à¥¤',
      ],
      pointsEn: [
        'Mobile phones and unauthorized electronic gadgets are strictly prohibited on campus.',
        'Laboratory apparatus, ICT equipment, and library books must be handled responsibly.',
        'Any unfair means in examinations will lead to cancellation of the paper and disciplinary action.',
      ],
    },
  ],
  [AcademicDocumentType.PARENT_GUIDELINES]: [
    {
      headingBn: 'à§§. à¦¡à¦¿à¦œà¦¿à¦Ÿà¦¾à¦² à¦¹à¦¾à¦œà¦¿à¦°à¦¾ à¦“ à¦à¦¸à¦à¦®à¦à¦¸ à¦ªà¦°à§à¦¯à¦¬à§‡à¦•à§à¦·à¦£',
      headingEn: '1. Digital Attendance & SMS Alert Monitoring',
      pointsBn: [
        'à¦¦à¦¶à¦® à¦¶à§à¦°à§‡à¦£à¦¿à¦° à¦¶à¦¿à¦•à§à¦·à¦¾à¦°à§à¦¥à§€à¦¦à§‡à¦° RFID à¦•à¦¾à¦°à§à¦¡ à¦ªà¦¾à¦žà§à¦š à¦à¦¬à¦‚ à¦¸à¦•à¦² à¦¶à§à¦°à§‡à¦£à¦¿à¦° à¦…à¦¨à§à¦ªà¦¸à§à¦¥à¦¿à¦¤à¦¿à¦° à¦¤à¦¥à§à¦¯ à¦¸à§à¦¬à¦¯à¦¼à¦‚à¦•à§à¦°à¦¿à¦¯à¦¼à¦­à¦¾à¦¬à§‡ à¦¨à¦¿à¦¬à¦¨à§à¦§à¦¿à¦¤ à¦…à¦­à¦¿à¦­à¦¾à¦¬à¦• à¦¨à¦®à§à¦¬à¦°à§‡ à¦à¦¸à¦à¦®à¦à¦¸ à¦ªà¦¾à¦ à¦¾à¦¨à§‹ à¦¹à¦¯à¦¼à¥¤',
        'à¦®à§‹à¦¬à¦¾à¦‡à¦² à¦¨à¦®à§à¦¬à¦° à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¿à¦¤ à¦¹à¦²à§‡ à¦¦à§à¦°à§à¦¤ à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼ à¦…à¦«à¦¿à¦¸à§‡ à¦¯à§‹à¦—à¦¾à¦¯à§‹à¦— à¦•à¦°à§‡ à¦¤à¦¥à§à¦¯ à¦¹à¦¾à¦²à¦¨à¦¾à¦—à¦¾à¦¦ à¦•à¦°à¦¾à¦° à¦…à¦¨à§à¦°à§‹à¦§ à¦•à¦°à¦¾ à¦¹à¦šà§à¦›à§‡à¥¤',
        'à¦…à¦­à¦¿à¦­à¦¾à¦¬à¦• à¦ªà§‹à¦°à§à¦Ÿà¦¾à¦²à§‡ à¦²à¦—à¦‡à¦¨ à¦•à¦°à§‡ à¦¸à¦¨à§à¦¤à¦¾à¦¨à§‡à¦° à¦®à¦¾à¦¸à¦¿à¦• à¦‰à¦ªà¦¸à§à¦¥à¦¿à¦¤à¦¿, à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦° à¦®à¦¾à¦°à§à¦•à¦¶à¦¿à¦Ÿ à¦“ à¦¨à§‹à¦Ÿà¦¿à¦¶ à¦¯à§‡à¦•à§‹à¦¨à§‹ à¦¸à¦®à¦¯à¦¼ à¦¦à§‡à¦–à¦¾ à¦¯à¦¾à¦¬à§‡à¥¤',
      ],
      pointsEn: [
        'Automated SMS notifications are sent to registered guardian numbers for Class 10 RFID entry/exit and all-class absences.',
        'Please notify the school office promptly if your registered mobile number changes.',
        'Guardians can log in to the Parent Portal anytime to review attendance records, marksheets, and school notices.',
      ],
    },
    {
      headingBn: 'à§¨. à¦…à¦­à¦¿à¦­à¦¾à¦¬à¦•-à¦¶à¦¿à¦•à§à¦·à¦• à¦¸à¦®à¦¨à§à¦¬à¦¯à¦¼',
      headingEn: '2. Parent-Teacher Collaboration',
      pointsBn: [
        'à¦…à¦°à§à¦§à¦¬à¦¾à¦°à§à¦·à¦¿à¦• à¦“ à¦¬à¦¾à¦°à§à¦·à¦¿à¦• à¦«à¦²à¦¾à¦«à¦² à¦ªà§à¦°à¦•à¦¾à¦¶à§‡à¦° à¦ªà¦° à¦¨à¦¿à¦°à§à¦§à¦¾à¦°à¦¿à¦¤ à¦…à¦­à¦¿à¦­à¦¾à¦¬à¦• à¦¸à¦®à¦¾à¦¬à§‡à¦¶à§‡ à¦‰à¦ªà¦¸à§à¦¥à¦¿à¦¤ à¦¥à¦¾à¦•à¦¾ à¦à¦•à¦¾à¦¨à§à¦¤ à¦•à¦¾à¦®à§à¦¯à¥¤',
        'à¦¬à¦¾à¦¡à¦¼à¦¿à¦¤à§‡ à¦¨à¦¿à¦¯à¦¼à¦®à¦¿à¦¤ à¦ªà¦¾à¦ à¦¾à¦­à§à¦¯à¦¾à¦¸ à¦¨à¦¿à¦¶à§à¦šà¦¿à¦¤à¦•à¦°à¦£ à¦“ à¦Ÿà¦¿à¦«à¦¿à¦¨/à¦¬à¦¿à¦¶à§à¦°à¦¾à¦®à§‡à¦° à¦¸à§à¦·à¦® à¦°à§à¦Ÿà¦¿à¦¨ à¦¬à¦œà¦¾à¦¯à¦¼ à¦°à¦¾à¦–à¦¤à§‡ à¦¶à¦¿à¦•à§à¦·à¦•à¦¦à§‡à¦° à¦¸à¦¾à¦¥à§‡ à¦¯à§‹à¦—à¦¾à¦¯à§‹à¦— à¦°à¦¾à¦–à§à¦¨à¥¤',
      ],
      pointsEn: [
        'Guardians are encouraged to attend parent-teacher meetings following Half-Yearly and Annual result publication.',
        'Maintain regular communication with the class teacher to support consistent study habits at home.',
      ],
    },
  ],
  [AcademicDocumentType.DRESS_CODE]: [
    {
      headingBn: 'à§§. à¦›à¦¾à¦¤à§à¦°à¦¦à§‡à¦° à¦¨à¦¿à¦°à§à¦§à¦¾à¦°à¦¿à¦¤ à¦ªà§‹à¦¶à¦¾à¦•',
      headingEn: '1. Uniform Specification for Boys',
      pointsBn: [
        'à¦¸à¦¾à¦¦à¦¾ à¦°à¦™à§‡à¦° à¦¹à¦¾à¦«/à¦«à§à¦² à¦¹à¦¾à¦¤à¦¾ à¦¶à¦¾à¦°à§à¦Ÿ (à¦¬à¦¾à¦® à¦ªà¦•à§‡à¦Ÿà§‡ à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼à§‡à¦° à¦®à¦¨à§‹à¦—à§à¦°à¦¾à¦®à¦¯à§à¦•à§à¦¤ à¦¬à§à¦¯à¦¾à¦œ)à¥¤',
        'à¦¨à§‡à¦­à¦¿ à¦¬à§à¦²à§ à¦°à¦™à§‡à¦° à¦«à§à¦² à¦ªà§à¦¯à¦¾à¦¨à§à¦Ÿ à¦à¦¬à¦‚ à¦•à¦¾à¦²à§‹ à¦¬à§‡à¦²à§à¦Ÿà¥¤',
        'à¦•à¦¾à¦²à§‹ à¦°à¦™à§‡à¦° à¦œà§à¦¤à¦¾ à¦“ à¦¸à¦¾à¦¦à¦¾ à¦®à§‹à¦œà¦¾ (à¦¶à§€à¦¤à¦•à¦¾à¦²à§‡ à¦¨à§‡à¦­à¦¿ à¦¬à§à¦²à§ à¦¸à§‹à¦¯à¦¼à§‡à¦Ÿà¦¾à¦°/à¦œà§à¦¯à¦¾à¦•à§‡à¦Ÿ)à¥¤',
      ],
      pointsEn: [
        'White half-sleeve or full-sleeve shirt with the official school monogram badge on the left pocket.',
        'Navy blue full trousers with a plain black belt.',
        'Clean black shoes with white socks (navy blue sweater/jacket during winter).',
      ],
    },
    {
      headingBn: 'à§¨. à¦›à¦¾à¦¤à§à¦°à§€à¦¦à§‡à¦° à¦¨à¦¿à¦°à§à¦§à¦¾à¦°à¦¿à¦¤ à¦ªà§‹à¦¶à¦¾à¦• à¦“ à¦†à¦‡à¦¡à¦¿ à¦•à¦¾à¦°à§à¦¡',
      headingEn: '2. Uniform Specification for Girls & ID Card',
      pointsBn: [
        'à¦¨à§‡à¦­à¦¿ à¦¬à§à¦²à§ à¦°à¦™à§‡à¦° à¦•à¦¾à¦®à¦¿à¦œ, à¦¸à¦¾à¦¦à¦¾ à¦¸à¦¾à¦²à§‹à¦¯à¦¼à¦¾à¦° à¦à¦¬à¦‚ à¦¸à¦¾à¦¦à¦¾ à¦“à¦¡à¦¼à¦¨à¦¾/à¦¸à§à¦•à¦¾à¦°à§à¦«à¥¤',
        'à¦¸à¦¾à¦¦à¦¾ à¦•à§‡à¦¡à¦¸/à¦•à¦¾à¦²à§‹ à¦œà§à¦¤à¦¾, à¦¸à¦¾à¦¦à¦¾ à¦®à§‹à¦œà¦¾ à¦à¦¬à¦‚ à¦ªà¦°à¦¿à¦šà§à¦›à¦¨à§à¦¨à¦­à¦¾à¦¬à§‡ à¦¬à¦¾à¦à¦§à¦¾ à¦šà§à¦²à¥¤',
        'à¦¸à¦•à¦² à¦›à¦¾à¦¤à§à¦°-à¦›à¦¾à¦¤à§à¦°à§€à¦° à¦œà¦¨à§à¦¯ à¦—à¦²à¦¾à¦¯à¦¼ à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼à§‡à¦° à¦¨à¦¿à¦°à§à¦§à¦¾à¦°à¦¿à¦¤ à¦†à¦‡à¦¡à¦¿ à¦•à¦¾à¦°à§à¦¡ à¦ªà¦°à¦¿à¦§à¦¾à¦¨ à¦¬à¦¾à¦§à§à¦¯à¦¤à¦¾à¦®à§‚à¦²à¦•à¥¤',
      ],
      pointsEn: [
        'Navy blue kameez with white salwar and white orna/scarf.',
        'White keds or black shoes with white socks and neatly tied hair.',
        'Wearing the official school ID card lanyard is mandatory for every student on campus.',
      ],
    },
  ],
};

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ *
 * 1. Academics Overview Page (`/academics`)
 * â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

export function AcademicsOverviewPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteAcademicsQuery();
  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton /></div>;
  if (isError || !db) return <div className="max-w-[1440px] mx-auto p-6"><ErrorState onRetry={refetch} /></div>;

  const publishedSyllabusFiles = db.syllabusFiles.filter((f) => f.isPublished).length;
  const publishedResources = db.digitalResources.filter((r) => r.isPublished).length;
  const scheduledExamDays = db.examRoutines.filter((r) => !r.isDeleted).length;

  const modules = [
    {
      to: '/academics/classes',
      icon: GraduationCap,
      titleBn: 'à¦¶à§à¦°à§‡à¦£à¦¿ à¦“ à¦¶à¦¾à¦–à¦¾ (à§¬à¦·à§à¦ â€“à§§à§¦à¦®)',
      titleEn: 'Classes & Sections (6â€“10)',
      descBn: 'à¦ªà§à¦°à¦¤à¦¿à¦Ÿà¦¿ à¦¶à§à¦°à§‡à¦£à¦¿à¦° à¦¶à¦¾à¦–à¦¾, à¦¶à§à¦°à§‡à¦£à¦¿à¦¶à¦¿à¦•à§à¦·à¦•, à¦¬à¦¿à¦­à¦¾à¦— à¦“ à¦¨à¦¿à¦°à§à¦§à¦¾à¦°à¦¿à¦¤ à¦¬à¦¿à¦·à¦¯à¦¼à¦¸à¦®à§‚à¦¹à¥¤',
      descEn: 'Sections, class teachers, streams, and configured subjects per class.',
      meta: `${formatNumber(db.classes.length, 'bn')}à¦Ÿà¦¿ à¦¶à§à¦°à§‡à¦£à¦¿ Â· ${formatNumber(db.sections.length, 'bn')}à¦Ÿà¦¿ à¦¶à¦¾à¦–à¦¾`,
    },
    {
      to: '/academics/subjects',
      icon: Layers,
      titleBn: 'à¦¬à¦¿à¦·à¦¯à¦¼à¦¸à¦®à§‚à¦¹ à¦“ à¦¬à§‹à¦°à§à¦¡ à¦•à§‹à¦¡',
      titleEn: 'Subjects & Board Codes',
      descBn: 'à¦à¦¨à¦¸à¦¿à¦Ÿà¦¿à¦¬à¦¿ à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ à¦¬à¦¾à¦§à§à¦¯à¦¤à¦¾à¦®à§‚à¦²à¦•, à¦¬à¦¿à¦­à¦¾à¦—à¦­à¦¿à¦¤à§à¦¤à¦¿à¦• à¦“ à¦à¦šà§à¦›à¦¿à¦• à¦¬à¦¿à¦·à¦¯à¦¼à§‡à¦° à¦¤à¦¾à¦²à¦¿à¦•à¦¾à¥¤',
      descEn: 'NCTB compulsory, stream-specific, and optional subject catalog.',
      meta: `${formatNumber(db.subjects.length, 'bn')}à¦Ÿà¦¿ à¦ªà¦¾à¦ à§à¦¯à¦¬à¦¿à¦·à¦¯à¦¼`,
    },
    {
      to: '/academics/syllabus',
      icon: FileText,
      titleBn: 'à¦¸à¦¿à¦²à§‡à¦¬à¦¾à¦¸ à¦“ à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼ à¦¨à§€à¦¤à¦¿à¦®à¦¾à¦²à¦¾',
      titleEn: 'Syllabus & School Policies',
      descBn: 'à¦¶à§à¦°à§‡à¦£à¦¿ à¦“ à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦­à¦¿à¦¤à§à¦¤à¦¿à¦• à¦…à¦§à§à¦¯à¦¾à¦¯à¦¼-à¦¤à¦¾à¦²à¦¿à¦•à¦¾, à¦…à¦«à¦¿à¦¸à¦¿à¦¯à¦¼à¦¾à¦² à¦ªà¦¿à¦¡à¦¿à¦à¦« à¦¡à¦¾à¦‰à¦¨à¦²à§‹à¦¡ à¦“ à¦†à¦šà¦°à¦£à¦¬à¦¿à¦§à¦¿à¥¤',
      descEn: 'Class & exam chapter syllabus, official PDF downloads, and school rules.',
      meta: `${formatNumber(publishedSyllabusFiles, 'bn')}à¦Ÿà¦¿ à¦¸à¦¿à¦²à§‡à¦¬à¦¾à¦¸ à¦«à¦¾à¦‡à¦²`,
    },
    {
      to: '/academics/routines',
      icon: Clock,
      titleBn: 'à¦¸à¦¾à¦ªà§à¦¤à¦¾à¦¹à¦¿à¦• à¦•à§à¦²à¦¾à¦¸ à¦°à§à¦Ÿà¦¿à¦¨',
      titleEn: 'Weekly Class Routines',
      descBn: 'à¦¶à§à¦°à§‡à¦£à¦¿ à¦“ à¦¶à¦¾à¦–à¦¾à¦­à¦¿à¦¤à§à¦¤à¦¿à¦• à¦°à¦¬à¦¿â€“à¦¬à§ƒà¦¹à¦¸à§à¦ªà¦¤à¦¿à¦¬à¦¾à¦°à§‡à¦° à¦ªà§‚à¦°à§à¦£à¦¾à¦™à§à¦— à¦ªà¦¾à¦ à¦¦à¦¾à¦¨à§‡à¦° à¦¸à¦®à¦¯à¦¼à¦¸à§‚à¦šà¦¿à¥¤',
      descEn: 'Sundayâ€“Thursday timetable by class, section, teacher, and classroom.',
      meta: `${formatNumber(db.classRoutines.length, 'bn')}à¦Ÿà¦¿ à¦ªà¦¿à¦°à¦¿à¦¯à¦¼à¦¡ à¦¸à§à¦²à¦Ÿ`,
    },
    {
      to: '/academics/examination',
      icon: ShieldCheck,
      titleBn: 'à¦ªà¦°à§€à¦•à§à¦·à¦¾ à¦“ à¦—à§à¦°à§‡à¦¡à¦¿à¦‚ à¦¨à§€à¦¤à¦¿à¦®à¦¾à¦²à¦¾',
      titleEn: 'Examinations & Grading',
      descBn: 'à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦° à¦°à§à¦Ÿà¦¿à¦¨, à¦¹à¦² à¦¨à¦¿à¦°à§à¦¦à§‡à¦¶à¦¿à¦•à¦¾, à¦ªà¦¾à¦¸ à¦¨à§€à¦¤à¦¿ à¦“ à§«.à§¦à§¦ à¦—à§à¦°à§‡à¦¡à¦¿à¦‚ à¦¸à§à¦•à§‡à¦²à¥¤',
      descEn: 'Exam timetable, hall rules, pass criteria, and 5.00 GPA grading scale.',
      meta: `${formatNumber(scheduledExamDays, 'bn')}à¦Ÿà¦¿ à¦¨à¦¿à¦°à§à¦§à¦¾à¦°à¦¿à¦¤ à¦ªà¦°à§€à¦•à§à¦·à¦¾`,
    },
    {
      to: '/academics/academic-calendar',
      icon: Calendar,
      titleBn: 'à¦à¦•à¦¾à¦¡à§‡à¦®à¦¿à¦• à¦•à§à¦¯à¦¾à¦²à§‡à¦¨à§à¦¡à¦¾à¦° à§¨à§¦à§¨à§¬',
      titleEn: 'Academic Calendar 2026',
      descBn: 'à¦¶à¦¿à¦•à§à¦·à¦¾à¦¬à¦°à§à¦·à§‡à¦° à¦¸à¦°à¦•à¦¾à¦°à¦¿ à¦›à§à¦Ÿà¦¿, à¦ªà¦°à§€à¦•à§à¦·à¦¾, à¦«à¦²à¦¾à¦«à¦² à¦“ à¦­à¦°à§à¦¤à¦¿ à¦•à¦¾à¦°à§à¦¯à¦•à§à¦°à¦®à§‡à¦° à¦¸à¦®à¦¯à¦¼à¦¸à§‚à¦šà¦¿à¥¤',
      descEn: 'Annual holidays, examinations, result days, and admission milestones.',
      meta: `${formatNumber(db.academicEvents.length, 'bn')}à¦Ÿà¦¿ à¦¬à¦¾à¦°à§à¦·à¦¿à¦• à¦¸à§‚à¦šà¦¿`,
    },
    {
      to: '/academics/resources',
      icon: MonitorPlay,
      titleBn: 'à¦¡à¦¿à¦œà¦¿à¦Ÿà¦¾à¦² à¦¶à¦¿à¦•à§à¦·à¦¾ à¦°à¦¿à¦¸à§‹à¦°à§à¦¸',
      titleEn: 'Digital Education Resources',
      descBn: 'à¦¸à§à¦®à¦¾à¦°à§à¦Ÿ à¦•à§à¦²à¦¾à¦¸à¦°à§à¦®, à¦†à¦‡à¦¸à¦¿à¦Ÿà¦¿ à¦²à§à¦¯à¦¾à¦¬ à¦à¦¬à¦‚ à¦¶à§à¦°à§‡à¦£à¦¿à¦­à¦¿à¦¤à§à¦¤à¦¿à¦• à¦¡à¦¿à¦œà¦¿à¦Ÿà¦¾à¦² à¦ªà¦¾à¦ à¦¸à¦¾à¦®à¦—à§à¦°à§€à¥¤',
      descEn: 'Smart classrooms, ICT lab facilities, and curated multimedia lessons.',
      meta: `${formatNumber(publishedResources, 'bn')}à¦Ÿà¦¿ à¦¡à¦¿à¦œà¦¿à¦Ÿà¦¾à¦² à¦ªà¦¾à¦ `,
    },
    {
      to: '/academics/library',
      icon: Library,
      titleBn: 'à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼ à¦—à§à¦°à¦¨à§à¦¥à¦¾à¦—à¦¾à¦°',
      titleEn: 'School Library',
      descBn: 'à¦ªà¦¾à¦ à¦•à¦•à§à¦·à§‡à¦° à¦¸à¦®à¦¯à¦¼à¦¸à§‚à¦šà¦¿, à¦…à¦¨à§à¦¸à¦¨à§à¦§à¦¾à¦¨à¦¯à§‹à¦—à§à¦¯ à¦¬à¦‡à¦¯à¦¼à§‡à¦° à¦¤à¦¾à¦²à¦¿à¦•à¦¾ à¦“ à¦ªà¦¾à¦ à§à¦¯à¦¬à¦‡ à¦¬à¦¿à¦¤à¦°à¦£à¥¤',
      descEn: 'Reading room schedule, searchable book catalog, and textbook distributions.',
      meta: `${formatNumber(db.libraryBooks.length, 'bn')}à¦Ÿà¦¿ à¦¤à¦¾à¦²à¦¿à¦•à¦¾à¦­à§à¦•à§à¦¤ à¦¬à¦‡`,
    },
  ];

  const stats = [
    {
      label: 'à¦¶à§à¦°à§‡à¦£à¦¿ à¦•à¦¾à¦°à§à¦¯à¦•à§à¦°à¦®',
      value: 'à§¬à¦·à§à¦  â€“ à§§à§¦à¦®',
      sub: `${formatNumber(db.sections.length, 'bn')}à¦Ÿà¦¿ à¦¸à¦•à§à¦°à¦¿à¦¯à¦¼ à¦¶à¦¾à¦–à¦¾`,
    },
    {
      label: 'à¦¬à§‹à¦°à§à¦¡ à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ à¦¬à¦¿à¦·à¦¯à¦¼',
      value: formatNumber(db.subjects.length, 'bn'),
      sub: `${formatNumber(db.books.length, 'bn')}à¦Ÿà¦¿ à¦¨à¦¿à¦°à§à¦§à¦¾à¦°à¦¿à¦¤ à¦ªà¦¾à¦ à§à¦¯à¦¬à¦‡`,
    },
    {
      label: 'à¦®à¦¾à¦§à§à¦¯à¦®à¦¿à¦• à¦¬à¦¿à¦­à¦¾à¦—',
      value: formatNumber(db.academicGroups.length, 'bn'),
      sub: 'à¦¬à¦¿à¦œà§à¦žà¦¾à¦¨, à¦®à¦¾à¦¨à¦¬à¦¿à¦• à¦“ à¦¬à§à¦¯à¦¬à¦¸à¦¾à¦¯à¦¼ à¦¶à¦¿à¦•à§à¦·à¦¾',
    },
    {
      label: 'à¦¡à¦¿à¦œà¦¿à¦Ÿà¦¾à¦² à¦“ à¦²à§à¦¯à¦¾à¦¬ à¦¸à§à¦¬à¦¿à¦§à¦¾',
      value: formatNumber(db.digitalClassrooms.length + 1, 'bn'),
      sub: 'à¦¸à§à¦®à¦¾à¦°à§à¦Ÿ à¦•à§à¦²à¦¾à¦¸à¦°à§à¦®, à¦†à¦‡à¦¸à¦¿à¦Ÿà¦¿ à¦“ à¦¬à¦¿à¦œà§à¦žà¦¾à¦¨ à¦²à§à¦¯à¦¾à¦¬',
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-12">
      {/* Editorial Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b border-border pb-10">
        <div className="lg:col-span-7 space-y-5">
          <p className="text-sm font-semibold text-primary tracking-wide">
            {'à¦à¦•à¦¾à¦¡à§‡à¦®à¦¿à¦• à¦•à¦¾à¦°à§à¦¯à¦•à§à¦°à¦® Â· à¦¶à¦¿à¦•à§à¦·à¦¾à¦¬à¦°à§à¦· à§¨à§¦à§¨à§¬'}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight leading-tight">
            {'à¦·à¦·à§à¦  à¦¥à§‡à¦•à§‡ à¦¦à¦¶à¦® à¦¶à§à¦°à§‡à¦£à¦¿à¦° à¦¸à§à¦¸à¦‚à¦—à¦ à¦¿à¦¤ à¦®à¦¾à¦§à§à¦¯à¦®à¦¿à¦• à¦¶à¦¿à¦•à§à¦·à¦¾ à¦•à¦¾à¦ à¦¾à¦®à§‹'}
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
            {'à¦­à§‹à¦œà§‡à¦¶à§à¦¬à¦° à¦‰à¦šà§à¦š à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼à§‡ à¦œà¦¾à¦¤à§€à¦¯à¦¼ à¦¶à¦¿à¦•à§à¦·à¦¾à¦•à§à¦°à¦® à¦“ à¦ªà¦¾à¦ à§à¦¯à¦ªà§à¦¸à§à¦¤à¦• à¦¬à§‹à¦°à§à¦¡ (à¦à¦¨à¦¸à¦¿à¦Ÿà¦¿à¦¬à¦¿) à¦…à¦¨à§à¦¸à§ƒà¦¤ à¦ªà¦¾à¦ à§à¦¯à¦¸à§‚à¦šà¦¿, à¦¨à¦¿à¦¯à¦¼à¦®à¦¿à¦¤ à¦¶à§à¦°à§‡à¦£à¦¿ à¦®à§‚à¦²à§à¦¯à¦¾à¦¯à¦¼à¦¨, à¦†à¦§à§à¦¨à¦¿à¦• à¦¬à¦¿à¦œà§à¦žà¦¾à¦¨ à¦“ à¦•à¦®à§à¦ªà¦¿à¦‰à¦Ÿà¦¾à¦° à¦—à¦¬à§‡à¦·à¦£à¦¾à¦—à¦¾à¦° à¦à¦¬à¦‚ à¦¡à¦¿à¦œà¦¿à¦Ÿà¦¾à¦² à¦‰à¦ªà¦¸à§à¦¥à¦¿à¦¤à¦¿ à¦¬à§à¦¯à¦¬à¦¸à§à¦¥à¦¾à¦° à¦®à¦¾à¦§à§à¦¯à¦®à§‡ à¦ªà§à¦°à¦¤à¦¿à¦Ÿà¦¿ à¦¶à¦¿à¦•à§à¦·à¦¾à¦°à§à¦¥à§€à¦° à¦®à¦¾à¦¨à¦¸à¦®à§à¦®à¦¤ à¦¶à¦¿à¦•à§à¦·à¦¾ à¦¨à¦¿à¦¶à§à¦šà¦¿à¦¤ à¦•à¦°à¦¾ à¦¹à¦¯à¦¼à¥¤'}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href="/academics/classes">
              <Button variant="primary">
                {'à¦¶à§à¦°à§‡à¦£à¦¿ à¦“ à¦¶à¦¾à¦–à¦¾ à¦¦à§‡à¦–à§à¦¨'}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/academics/routines">
              <Button variant="outline">{'à¦¸à¦¾à¦ªà§à¦¤à¦¾à¦¹à¦¿à¦• à¦°à§à¦Ÿà¦¿à¦¨'}</Button>
            </Link>
            <Link href="/results">
              <Button variant="outline">{'à¦…à¦¨à¦²à¦¾à¦‡à¦¨ à¦«à¦²à¦¾à¦«à¦²'}</Button>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <InstitutionalArtwork
            variant="digital-classroom"
            className="h-64 sm:h-80 w-full border border-border"
            title={'à¦®à¦¾à¦²à§à¦Ÿà¦¿à¦®à¦¿à¦¡à¦¿à¦¯à¦¼à¦¾ à¦¸à§à¦®à¦¾à¦°à§à¦Ÿ à¦¶à§à¦°à§‡à¦£à¦¿à¦•à¦•à§à¦· à¦“ à¦¨à¦¿à¦¯à¦¼à¦®à¦¿à¦¤ à¦ªà¦¾à¦ à¦¦à¦¾à¦¨'}
            subtitle={'à¦­à§‹à¦œà§‡à¦¶à§à¦¬à¦° à¦‰à¦šà§à¦š à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼ Â· à¦¸à§à¦¥à¦¾à¦ªà¦¿à¦¤ à§§à§¯à§­à§® Â· EIIN à§§à§§à§©à§«à§®à§­'}
          />
        </div>
      </section>

      {/* Academic Summary Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5 space-y-1.5">
            <p className="text-sm font-medium text-muted-foreground">{s.label}</p>
            <p className="text-2xl sm:text-3xl font-bold text-primary tabular-nums">{s.value}</p>
            <p className="text-sm text-muted-foreground">{s.sub}</p>
          </Card>
        ))}
      </section>

      {/* Secondary Streams (Classes 9â€“10) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-foreground">
              {'à¦®à¦¾à¦§à§à¦¯à¦®à¦¿à¦• à¦¸à§à¦¤à¦°à§‡à¦° à¦¬à¦¿à¦­à¦¾à¦—à¦¸à¦®à§‚à¦¹ (à§¯à¦® à¦“ à§§à§¦à¦® à¦¶à§à¦°à§‡à¦£à¦¿)'}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {'à§¬à¦·à§à¦  à¦¥à§‡à¦•à§‡ à§®à¦® à¦¶à§à¦°à§‡à¦£à¦¿à¦¤à§‡ à¦¸à¦®à¦¨à§à¦¬à¦¿à¦¤ à¦­à¦¿à¦¤à§à¦¤à¦¿ à¦¶à¦¿à¦•à§à¦·à¦¾à¦° à¦ªà¦° à§¯à¦® à¦¶à§à¦°à§‡à¦£à¦¿à¦¤à§‡ à¦¶à¦¿à¦•à§à¦·à¦¾à¦°à§à¦¥à§€à¦°à¦¾ à¦¤à¦¿à¦¨à¦Ÿà¦¿ à¦¬à¦¿à¦­à¦¾à¦—à§‡ à¦­à¦°à§à¦¤à¦¿ à¦¹à¦¤à§‡ à¦ªà¦¾à¦°à§‡à¥¤'}
            </p>
          </div>
          <Link href="/academics/classes/cls-9" className="text-sm font-semibold text-primary hover:underline whitespace-nowrap">
            {'à§¯à¦® à¦¶à§à¦°à§‡à¦£à¦¿à¦° à¦¬à¦¿à¦·à¦¯à¦¼à¦¬à¦¿à¦¨à§à¦¯à¦¾à¦¸ à¦¦à§‡à¦–à§à¦¨ â†’'}
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {db.academicGroups.map((grp) => {
            const grpSubjects = db.classSubjects.filter(
              (cs) => cs.classId === 'cls-10' && cs.academicYearId === 'ay-2026' && cs.groupId === grp.id
            );
            return (
              <Card key={grp.id} className="p-5 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-foreground">
                      {grp.nameBn}
                    </h3>
                    <span className="text-sm font-medium text-primary tabular-nums">
                      {`${formatNumber(grpSubjects.length, 'bn')}à¦Ÿà¦¿ à¦¬à¦¿à¦­à¦¾à¦—à§€à¦¯à¦¼ à¦¬à¦¿à¦·à¦¯à¦¼`}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{grp.description}</p>
                </div>
                <div className="pt-2 border-t border-border flex items-center justify-between text-sm text-muted-foreground">
                  <span>{'à¦†à¦¬à¦¶à§à¦¯à¦¿à¦• + à¦¬à¦¿à¦­à¦¾à¦—à§€à¦¯à¦¼ + à¦à¦šà§à¦›à¦¿à¦•'}</span>
                  <Link href="/academics/classes/cls-10" className="font-semibold text-primary hover:underline">
                    {'à¦¬à¦¿à¦¸à§à¦¤à¦¾à¦°à¦¿à¦¤'}
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Complete Academic Modules Grid */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">
            {'à¦à¦•à¦¾à¦¡à§‡à¦®à¦¿à¦• à¦¸à§‡à¦¬à¦¾ à¦“ à¦¤à¦¥à§à¦¯à¦­à¦¾à¦£à§à¦¡à¦¾à¦°'}
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {'à¦¶à§à¦°à§‡à¦£à¦¿, à¦¬à¦¿à¦·à¦¯à¦¼, à¦°à§à¦Ÿà¦¿à¦¨, à¦ªà¦°à§€à¦•à§à¦·à¦¾, à¦•à§à¦¯à¦¾à¦²à§‡à¦¨à§à¦¡à¦¾à¦° à¦à¦¬à¦‚ à¦ªà¦¾à¦ à¦¾à¦—à¦¾à¦° à¦¸à¦‚à¦•à§à¦°à¦¾à¦¨à§à¦¤ à¦¸à¦•à¦² à¦¤à¦¥à§à¦¯ à¦à¦• à¦¸à§à¦¥à¦¾à¦¨à§‡à¥¤'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <Link key={m.to} href={m.to} className="group block h-full">
                <Card className="p-5 h-full flex flex-col justify-between hover:border-primary/50 transition-colors space-y-4">
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-[var(--radius)] bg-primary/10 text-primary flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors">
                        {m.titleBn}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {m.descBn}
                      </p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-border flex items-center justify-between text-sm">
                    <span className="text-muted-foreground font-medium tabular-nums">{m.meta}</span>
                    <ArrowRight className="w-4 h-4 text-primary group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Direct Result Verification Strip */}
      <Card className="p-6 bg-surface-muted/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-[var(--radius)] bg-primary text-white flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">
              {'à¦¬à§‹à¦°à§à¦¡ à¦¸à§à¦Ÿà¦¾à¦‡à¦² à¦…à¦¨à¦²à¦¾à¦‡à¦¨ à¦«à¦²à¦¾à¦«à¦² à¦“ à¦ªà§à¦°à¦¿à¦¨à§à¦Ÿà¦¯à§‹à¦—à§à¦¯ à¦®à¦¾à¦°à§à¦•à¦¶à¦¿à¦Ÿ'}
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              {'à¦²à¦—à¦‡à¦¨ à¦›à¦¾à¦¡à¦¼à¦¾à¦‡ à¦¶à§à¦°à§‡à¦£à¦¿ à¦“ à¦°à§‹à¦² à¦¨à¦®à§à¦¬à¦° à¦¬à¦¾ à¦¶à¦¿à¦•à§à¦·à¦¾à¦°à§à¦¥à§€ à¦†à¦‡à¦¡à¦¿ à¦¦à¦¿à¦¯à¦¼à§‡ à¦ªà§à¦°à¦•à¦¾à¦¶à¦¿à¦¤ à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦° à¦ªà§‚à¦°à§à¦£à¦¾à¦™à§à¦— à¦®à¦¾à¦°à§à¦•à¦¶à¦¿à¦Ÿ à¦¯à¦¾à¦šà¦¾à¦‡ à¦“ à¦ªà§à¦°à¦¿à¦¨à§à¦Ÿ à¦•à¦°à§à¦¨à¥¤'}
            </p>
          </div>
        </div>
        <Link href="/results" className="shrink-0">
          <Button variant="primary" className="whitespace-nowrap">
            {'à¦«à¦²à¦¾à¦«à¦² à¦…à¦¨à§à¦¸à¦¨à§à¦§à¦¾à¦¨ à¦•à¦°à§à¦¨'}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </Card>
    </div>
  );
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ *
 * 2. Classes & Sections Directory (`/academics/classes`)
 * â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

