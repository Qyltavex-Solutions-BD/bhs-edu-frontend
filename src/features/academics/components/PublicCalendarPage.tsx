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

export function PublicCalendarPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteAcademicsQuery();
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [monthFilter, setMonthFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const availableMonths = useMemo(() => {
    if (!db) return [];
    return Array.from(
      new Set(
        db.academicEvents
          .map((ev) => ev.startDate.slice(0, 7))
          .filter((ym) => ym.length === 7)
      )
    ).sort();
  }, [db]);

  const sortedEvents = useMemo(() => {
    if (!db) return [];
    const q = search.trim().toLowerCase();
    return [...db.academicEvents]
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .filter((ev) => {
        const typeOk = typeFilter === 'ALL' || ev.eventType === typeFilter;
        const monthOk = monthFilter === 'ALL' || ev.startDate.slice(0, 7) === monthFilter;
        const qOk =
          !q ||
          ev.title.toLowerCase().includes(q) ||
          (ev.description ?? '').toLowerCase().includes(q);
        return typeOk && monthOk && qOk;
      });
  }, [db, typeFilter, monthFilter, search]);

  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton /></div>;
  if (isError || !db) return <div className="max-w-[1440px] mx-auto p-6"><ErrorState onRetry={refetch} /></div>;

  const counts = {
    ALL: db.academicEvents.length,
    [AcademicEventType.EVENT]: db.academicEvents.filter((e) => e.eventType === AcademicEventType.EVENT).length,
    [AcademicEventType.HOLIDAY]: db.academicEvents.filter((e) => e.eventType === AcademicEventType.HOLIDAY).length,
    [AcademicEventType.ADMISSION]: db.academicEvents.filter((e) => e.eventType === AcademicEventType.ADMISSION).length,
  };

  const tabs = [
    { key: 'ALL', label: 'à¦¸à¦•à¦² à¦¸à§‚à¦šà¦¿', count: counts.ALL },
    { key: AcademicEventType.EVENT, label: 'à¦ªà¦°à§€à¦•à§à¦·à¦¾ à¦“ à¦…à¦¨à§à¦·à§à¦ à¦¾à¦¨', count: counts[AcademicEventType.EVENT] },
    { key: AcademicEventType.HOLIDAY, label: 'à¦¸à¦°à¦•à¦¾à¦°à¦¿ à¦›à§à¦Ÿà¦¿', count: counts[AcademicEventType.HOLIDAY] },
    { key: AcademicEventType.ADMISSION, label: 'à¦­à¦°à§à¦¤à¦¿ à¦•à¦¾à¦°à§à¦¯à¦•à§à¦°à¦®', count: counts[AcademicEventType.ADMISSION] },
  ];

  const totalShownDays = sortedEvents.reduce(
    (sum, ev) => sum + getDurationDays(ev.startDate, ev.endDate),
    0
  );

  const hasActiveFilter = typeFilter !== 'ALL' || monthFilter !== 'ALL' || search.trim().length > 0;
  const resetFilters = () => {
    setTypeFilter('ALL');
    setMonthFilter('ALL');
    setSearch('');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="no-print">
        <PageHeader
          title={'à¦à¦•à¦¾à¦¡à§‡à¦®à¦¿à¦• à¦•à§à¦¯à¦¾à¦²à§‡à¦¨à§à¦¡à¦¾à¦° à§¨à§¦à§¨à§¬'}
          description={'à§¨à§¦à§¨à§¬ à¦¶à¦¿à¦•à§à¦·à¦¾à¦¬à¦°à§à¦·à§‡à¦° à¦¸à¦•à¦² à¦¸à¦°à¦•à¦¾à¦°à¦¿ à¦›à§à¦Ÿà¦¿, à¦ªà¦°à§€à¦•à§à¦·à¦¾, à¦«à¦²à¦¾à¦«à¦² à¦ªà§à¦°à¦•à¦¾à¦¶, à¦œà¦¾à¦¤à§€à¦¯à¦¼ à¦¦à¦¿à¦¬à¦¸ à¦à¦¬à¦‚ à¦­à¦°à§à¦¤à¦¿ à¦•à¦¾à¦°à§à¦¯à¦•à§à¦°à¦®à§‡à¦° à¦•à¦¾à¦²à¦¾à¦¨à§à¦•à§à¦°à¦®à¦¿à¦• à¦¤à¦¾à¦²à¦¿à¦•à¦¾à¥¤'}
          actions={
            <Button variant="outline" size="sm" onClick={triggerPrint} className="whitespace-nowrap">
              <Printer className="w-4 h-4" /> {'à¦•à§à¦¯à¦¾à¦²à§‡à¦¨à§à¦¡à¦¾à¦° à¦ªà§à¦°à¦¿à¦¨à§à¦Ÿ à¦•à¦°à§à¦¨'}
            </Button>
          }
        />
      </div>

      {/* Printable Institutional Letterhead */}
      <div className="hidden print:flex items-center justify-between border-b border-border pb-4 mb-4">
        <div className="flex items-center gap-3">
          <SchoolEmblem size={44} />
          <div>
            <h1 className="text-lg font-bold text-foreground">
              {db.schoolProfile.name}
            </h1>
            <p className="text-sm text-muted-foreground tabular-nums">
              {`à¦à¦•à¦¾à¦¡à§‡à¦®à¦¿à¦• à¦•à§à¦¯à¦¾à¦²à§‡à¦¨à§à¦¡à¦¾à¦° à§¨à§¦à§¨à§¬ Â· EIIN: ${db.schoolProfile.eiin} Â· ${db.schoolProfile.address}`}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Tabs, Month Selector & Search */}
      <Card className="p-4 space-y-4 no-print">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => (
            <Button
              key={tab.key}
              type="button"
              size="sm"
              variant={typeFilter === tab.key ? 'primary' : 'outline'}
              onClick={() => setTypeFilter(tab.key)}
              className="whitespace-nowrap tabular-nums"
            >
              {tab.label} ({formatNumber(tab.count, 'bn')})
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center pt-1 border-t border-border">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={'à¦…à¦¨à§à¦·à§à¦ à¦¾à¦¨ à¦¬à¦¾ à¦›à§à¦Ÿà¦¿à¦° à¦¨à¦¾à¦® à¦–à§à¦à¦œà§à¦¨...'}
              className="pl-9"
            />
          </div>
          <div className="md:col-span-3">
            <Select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
              <option value="ALL">{'à¦¸à¦•à¦² à¦®à¦¾à¦¸ (à§¨à§¦à§¨à§¬)'}</option>
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {getMonthLabel(ym, 'bn')}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-2">
            <span className="text-sm text-muted-foreground tabular-nums whitespace-nowrap">
              {`${formatNumber(sortedEvents.length, 'bn')}à¦Ÿà¦¿ à¦¸à§‚à¦šà¦¿`}
            </span>
            {hasActiveFilter && (
              <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="whitespace-nowrap">
                <RotateCcw className="w-3.5 h-3.5" /> {'à¦°à¦¿à¦¸à§‡à¦Ÿ'}
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Professional Institutional Calendar Table */}
      {sortedEvents.length === 0 ? (
        <EmptyState
          title={'à¦•à§‹à¦¨à§‹ à¦•à§à¦¯à¦¾à¦²à§‡à¦¨à§à¦¡à¦¾à¦° à¦¸à§‚à¦šà¦¿ à¦ªà¦¾à¦“à¦¯à¦¼à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿'}
          description={'à¦§à¦°à¦¨, à¦®à¦¾à¦¸ à¦¬à¦¾ à¦…à¦¨à§à¦¸à¦¨à§à¦§à¦¾à¦¨ à¦¶à¦¬à§à¦¦ à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¨ à¦•à¦°à§‡ à¦ªà§à¦¨à¦°à¦¾à¦¯à¦¼ à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨à¥¤'}
          action={
            <Button variant="outline" size="sm" onClick={resetFilters}>
              <RotateCcw className="w-4 h-4" /> {'à¦«à¦¿à¦²à§à¦Ÿà¦¾à¦° à¦°à¦¿à¦¸à§‡à¦Ÿ à¦•à¦°à§à¦¨'}
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-base border-collapse min-w-[760px]">
              <thead className="bg-surface-muted text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3.5 text-left font-semibold w-16">
                    {'à¦•à§à¦°à¦®à¦¿à¦•'}
                  </th>
                  <th className="px-4 py-3.5 text-left font-semibold w-64">
                    {'à¦¤à¦¾à¦°à¦¿à¦– à¦“ à¦¬à¦¾à¦°'}
                  </th>
                  <th className="px-4 py-3.5 text-left font-semibold">
                    {'à¦•à¦¾à¦°à§à¦¯à¦•à§à¦°à¦® / à¦›à§à¦Ÿà¦¿à¦° à¦¬à¦¿à¦¬à¦°à¦£'}
                  </th>
                  <th className="px-4 py-3.5 text-center font-semibold w-28">
                    {'à¦¸à¦®à¦¯à¦¼à¦•à¦¾à¦²'}
                  </th>
                  <th className="px-4 py-3.5 text-left font-semibold w-40">
                    {'à¦§à¦°à¦¨'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sortedEvents.map((ev, idx) => {
                  const days = getDurationDays(ev.startDate, ev.endDate);
                  const isMultiDay = ev.endDate !== ev.startDate;
                  const startWeekday = getWeekdayLabel(ev.startDate, 'bn');
                  const endWeekday = isMultiDay ? getWeekdayLabel(ev.endDate, 'bn') : '';

                  return (
                    <tr key={ev.id} className="hover:bg-surface-muted/30 transition-colors">
                      <td className="px-4 py-4 align-top font-mono text-sm font-semibold text-muted-foreground tabular-nums">
                        {formatNumber(idx + 1, 'bn').padStart(2, 'à§¦')}
                      </td>

                      <td className="px-4 py-4 align-top tabular-nums">
                        <p className="font-semibold text-foreground whitespace-nowrap">
                          {formatDateLong(ev.startDate, 'bn')}
                          {isMultiDay && ` â€“ ${formatDateLong(ev.endDate, 'bn')}`}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {isMultiDay ? `${startWeekday} â€“ ${endWeekday}` : startWeekday}
                        </p>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <p className="font-semibold text-foreground text-base leading-snug">
                          {ev.title}
                        </p>
                        {ev.description && (
                          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                            {ev.description}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4 align-top text-center tabular-nums whitespace-nowrap">
                        <span className="inline-block text-sm font-semibold px-2.5 py-1 rounded-[var(--radius)] border border-border bg-surface-muted/60 text-foreground">
                          {days > 1
                            ? `${formatNumber(days, 'bn')} à¦¦à¦¿à¦¨`
                            : 'à§§ à¦¦à¦¿à¦¨'}
                        </span>
                      </td>

                      <td className="px-4 py-4 align-top whitespace-nowrap">
                        <StatusBadge enumName="AcademicEventType" value={ev.eventType} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-surface-muted/50 border-t border-border">
                <tr>
                  <td colSpan={3} className="px-4 py-3 text-sm font-medium text-muted-foreground">
                    {`à¦®à§‹à¦Ÿ à¦¤à¦¾à¦²à¦¿à¦•à¦¾à¦­à§à¦•à§à¦¤ à¦¸à§‚à¦šà¦¿: ${formatNumber(sortedEvents.length, 'bn')}à¦Ÿà¦¿`}
                  </td>
                  <td className="px-4 py-3 text-center text-sm font-semibold text-foreground tabular-nums whitespace-nowrap">
                    {`${formatNumber(totalShownDays, 'bn')} à¦¦à¦¿à¦¨`}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                    {'à¦¶à¦¿à¦•à§à¦·à¦¾à¦¬à¦°à§à¦· à§¨à§¦à§¨à§¬'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ *
 * 9. Digital Resources & Smart Classrooms (`/academics/resources`)
 * â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

