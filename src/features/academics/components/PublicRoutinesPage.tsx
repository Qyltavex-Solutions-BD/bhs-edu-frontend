'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { formatYear } from '@/src/lib/formatters';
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

export function PublicRoutinesPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteAcademicsQuery();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialClass = searchParams.get('classId') ?? 'cls-10';
  const initialSection = searchParams.get('sectionId') ?? '';

  const [selectedClassId, setSelectedClassId] = useState(initialClass);
  const [selectedSectionId, setSelectedSectionId] = useState(initialSection);

  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton /></div>;
  if (isError || !db) return <div className="max-w-[1440px] mx-auto p-6"><ErrorState onRetry={refetch} /></div>;

  const validClassId = db.classes.some((c) => c.id === selectedClassId) ? selectedClassId : db.classes[0]?.id ?? 'cls-10';
  const classSections = db.sections.filter((s) => s.classId === validClassId && s.isActive);
  const effectiveSecId = classSections.some((s) => s.id === selectedSectionId)
    ? selectedSectionId
    : classSections[0]?.id ?? '';

  const activeClass = db.classes.find((c) => c.id === validClassId);
  const activeSection = classSections.find((s) => s.id === effectiveSecId);
  const activeYear = db.academicYears.find((year) => year.isActive) ?? db.academicYears[0];
  const sct = db.sectionClassTeachers.find(
    (t) => t.sectionId === effectiveSecId && t.academicYearId === activeYear?.id
  );
  const classTeacher = sct ? db.staff.find((st) => st.id === sct.staffId) : null;

  const days = [WeekDay.SUNDAY, WeekDay.MONDAY, WeekDay.TUESDAY, WeekDay.WEDNESDAY, WeekDay.THURSDAY];
  const todayDay = getTodayWeekDay();
  const routines = db.classRoutines.filter(
    (r) => r.sectionId === effectiveSecId && r.academicYearId === activeYear?.id
  );

  const handleClassChange = (newClassId: string) => {
    setSelectedClassId(newClassId);
    const firstSec = db.sections.find((s) => s.classId === newClassId && s.isActive);
    const nextSecId = firstSec?.id ?? '';
    setSelectedSectionId(nextSecId);
    setSearchParams({ classId: newClassId, ...(nextSecId ? { sectionId: nextSecId } : {}) });
  };

  const handleSectionChange = (newSecId: string) => {
    setSelectedSectionId(newSecId);
    setSearchParams({ classId: validClassId, sectionId: newSecId });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="no-print">
        <PageHeader
          title={`à¦¸à¦¾à¦ªà§à¦¤à¦¾à¦¹à¦¿à¦• à¦•à§à¦²à¦¾à¦¸ à¦°à§à¦Ÿà¦¿à¦¨ ${activeYear?.name ? formatYear(activeYear.name, 'bn') : ''}`}
          description={'à¦¶à§à¦°à§‡à¦£à¦¿ à¦“ à¦¶à¦¾à¦–à¦¾ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§‡ à¦°à¦¬à¦¿ à¦¥à§‡à¦•à§‡ à¦¬à§ƒà¦¹à¦¸à§à¦ªà¦¤à¦¿à¦¬à¦¾à¦°à§‡à¦° à¦ªà¦¾à¦ à¦¦à¦¾à¦¨à§‡à¦° à¦¸à¦®à¦¯à¦¼à¦¸à§‚à¦šà¦¿ à¦¦à§‡à¦–à§à¦¨ à¦“ à¦ªà§à¦°à¦¿à¦¨à§à¦Ÿ à¦•à¦°à§à¦¨à¥¤'}
          actions={
            <Button variant="outline" size="sm" onClick={triggerPrint} className="whitespace-nowrap">
              <Printer className="w-4 h-4" /> {'à¦°à§à¦Ÿà¦¿à¦¨ à¦ªà§à¦°à¦¿à¦¨à§à¦Ÿ à¦•à¦°à§à¦¨'}
            </Button>
          }
        />
      </div>

      {/* Selector & Class Teacher Meta Strip */}
      <Card className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full lg:max-w-md">
          <Select value={validClassId} onChange={(e) => handleClassChange(e.target.value)}>
            {db.classes.map((c) => (
              <option key={c.id} value={c.id}>{c.nameBn}</option>
            ))}
          </Select>
          <Select value={effectiveSecId} onChange={(e) => handleSectionChange(e.target.value)}>
            {classSections.map((s) => (
              <option key={s.id} value={s.id}>
                {'à¦¶à¦¾à¦–à¦¾:'} {s.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-primary shrink-0" />
            <span className="text-muted-foreground">{'à¦¶à§à¦°à§‡à¦£à¦¿à¦¶à¦¿à¦•à§à¦·à¦•:'}</span>
            <span className="font-semibold text-foreground">
              {classTeacher ? classTeacher.name : 'à¦¨à¦¿à¦°à§à¦§à¦¾à¦°à¦¿à¦¤ à¦¹à¦¯à¦¼à¦¨à¦¿'}
            </span>
          </div>
          <div className="flex items-center gap-2 tabular-nums">
            <Clock className="w-4 h-4 text-primary shrink-0" />
            <span className="text-muted-foreground">{'à¦¸à¦®à¦¾à¦¬à§‡à¦¶:'}</span>
            <span className="font-semibold text-foreground">{'à¦¸à¦•à¦¾à¦² à§¯:à§ªà§«'}</span>
          </div>
        </div>
      </Card>

      {/* Printable Letterhead (visible in print) */}
      <div className="hidden print:flex items-center justify-between border-b border-border pb-4 mb-4">
        <div className="flex items-center gap-3">
          <SchoolEmblem size={44} />
          <div>
            <h1 className="text-lg font-bold text-foreground">
              {db.schoolProfile.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              {`à¦¸à¦¾à¦ªà§à¦¤à¦¾à¦¹à¦¿à¦• à¦•à§à¦²à¦¾à¦¸ à¦°à§à¦Ÿà¦¿à¦¨ ${activeYear?.name ? formatYear(activeYear.name, 'bn') : ''} Â· ${activeClass?.nameBn ?? ''} (à¦¶à¦¾à¦–à¦¾: ${activeSection?.name ?? ''})`}
            </p>
          </div>
        </div>
        {classTeacher && (
          <p className="text-sm text-muted-foreground">
            {'à¦¶à§à¦°à§‡à¦£à¦¿à¦¶à¦¿à¦•à§à¦·à¦•:'} {classTeacher.name}
          </p>
        )}
      </div>

      {/* Timetable Grid or Graceful Empty Section Guidance */}
      {routines.length === 0 ? (
        <EmptyState
          title={'à¦à¦‡ à¦¶à¦¾à¦–à¦¾à¦° à¦°à§à¦Ÿà¦¿à¦¨ à¦à¦–à¦¨à§‹ à¦ªà§à¦°à¦•à¦¾à¦¶à¦¿à¦¤ à¦¹à¦¯à¦¼à¦¨à¦¿'}
          description={'à¦¬à¦°à§à¦¤à¦®à¦¾à¦¨à§‡ à¦à¦‡ à¦¶à§à¦°à§‡à¦£à¦¿à¦° "à¦•" à¦¶à¦¾à¦–à¦¾à¦° à¦ªà§‚à¦°à§à¦£à¦¾à¦™à§à¦— à¦¸à¦¾à¦ªà§à¦¤à¦¾à¦¹à¦¿à¦• à¦°à§à¦Ÿà¦¿à¦¨ à¦ªà§à¦°à¦•à¦¾à¦¶à¦¿à¦¤ à¦°à¦¯à¦¼à§‡à¦›à§‡à¥¤ à¦…à¦¨à§à¦¯ à¦¶à¦¾à¦–à¦¾ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§‡ à¦°à§à¦Ÿà¦¿à¦¨ à¦¦à§‡à¦–à§à¦¨ à¦…à¦¥à¦¬à¦¾ à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼ à¦…à¦«à¦¿à¦¸à§‡ à¦¯à§‹à¦—à¦¾à¦¯à§‹à¦— à¦•à¦°à§à¦¨à¥¤'}
          action={
            classSections[0] && classSections[0].id !== effectiveSecId ? (
              <Button variant="primary" size="sm" onClick={() => handleSectionChange(classSections[0].id)}>
                {`à¦¶à¦¾à¦–à¦¾ "${classSections[0].name}" à¦¦à§‡à¦–à§à¦¨`}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-base border-collapse min-w-[980px]">
            <thead className="bg-surface-muted text-muted-foreground">
              <tr>
                <th className="p-3.5 border-b border-r border-border text-left font-semibold w-32">
                  {'à¦¬à¦¾à¦° / à¦ªà¦¿à¦°à¦¿à¦¯à¦¼à¦¡'}
                </th>
                {PERIOD_META.slice(0, 3).map((pm) => (
                  <th key={pm.period} className="p-3.5 border-b border-border text-left">
                    <div className="font-semibold text-foreground">{pm.labelBn}</div>
                    <div className="text-sm text-muted-foreground tabular-nums mt-0.5">
                      {pm.timeBn}
                    </div>
                  </th>
                ))}
                <th className="p-3 border-b border-x border-border text-center bg-surface-muted/80 w-24">
                  <div className="text-sm font-semibold text-primary">{'à¦Ÿà¦¿à¦«à¦¿à¦¨ à¦¬à¦¿à¦°à¦¤à¦¿'}</div>
                  <div className="text-sm text-muted-foreground tabular-nums mt-0.5">
                    {'à§§à§¨:à§§à§«â€“à§§à§¨:à§ªà§«'}
                  </div>
                </th>
                {PERIOD_META.slice(3).map((pm) => (
                  <th key={pm.period} className="p-3.5 border-b border-border text-left">
                    <div className="font-semibold text-foreground">{pm.labelBn}</div>
                    <div className="text-sm text-muted-foreground tabular-nums mt-0.5">
                      {pm.timeBn}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {days.map((day, dayIdx) => {
                const isToday = todayDay === day;
                const renderCell = (p: number) => {
                  const slot = routines.find((r) => r.day === day && r.periodNumber === p);
                  if (!slot) {
                    return <td key={p} className="p-3.5 text-sm text-muted-foreground/60 align-top">â€”</td>;
                  }
                  const ta = db.teacherAssignments.find((x) => x.id === slot.teacherAssignmentId);
                  const cs = ta ? db.classSubjects.find((x) => x.id === ta.classSubjectId) : null;
                  const sub = cs ? db.subjects.find((x) => x.id === cs.subjectId) : null;
                  const staff = db.staff.find((x) => x.id === slot.staffId);
                  return (
                    <td key={p} className="p-3.5 align-top">
                      <p className="font-semibold text-foreground text-sm">
                        {sub?.nameBn ?? sub?.name}
                      </p>
                      <p className="text-sm text-muted-foreground mt-0.5">{staff?.name}</p>
                      <p className="text-sm text-primary font-medium tabular-nums mt-1">
                        {slot.room}
                      </p>
                    </td>
                  );
                };

                return (
                  <tr key={day} className={isToday ? 'bg-primary/5' : undefined}>
                    <td className="p-3.5 font-semibold border-r border-border bg-surface-muted/30 whitespace-nowrap align-top">
                      <div className="flex flex-col gap-1">
                        <StatusBadge enumName="WeekDay" value={day} />
                        {isToday && (
                          <span className="text-sm font-semibold text-primary">
                            {'à¦†à¦œà¦•à§‡à¦° à¦¦à¦¿à¦¨'}
                          </span>
                        )}
                      </div>
                    </td>
                    {renderCell(1)}
                    {renderCell(2)}
                    {renderCell(3)}
                    {dayIdx === 0 && (
                      <td
                        rowSpan={days.length}
                        className="p-3 border-x border-border bg-surface-muted/40 text-center align-middle"
                      >
                        <div className="flex flex-col items-center justify-center gap-1 text-sm font-semibold text-muted-foreground">
                          <Clock className="w-4 h-4 text-primary" />
                          <span>{'à¦Ÿà¦¿à¦«à¦¿à¦¨'}</span>
                          <span className="tabular-nums">{'à§©à§¦ à¦®à¦¿.'}</span>
                        </div>
                      </td>
                    )}
                    {PERIOD_META.slice(3).map((pm) => renderCell(pm.period))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ *
 * 7. Examinations & Grading Policy (`/academics/examination`)
 * â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

