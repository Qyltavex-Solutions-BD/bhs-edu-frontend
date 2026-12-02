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

export function PublicSubjectsPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteAcademicsQuery();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const selectedClass = useMemo(
    () => db?.classes.find((c) => c.id === classFilter) ?? null,
    [db, classFilter]
  );
  const supportsGroups = Boolean(selectedClass && selectedClass.numericValue >= 9);

  const categories = useMemo(() => {
    if (!db) return [];
    return Array.from(new Set(db.subjects.map((s) => s.category)));
  }, [db]);

  const filtered = useMemo(() => {
    if (!db) return [];
    const q = search.trim().toLowerCase();
    return db.subjects.filter((s) => {
      const catOk = categoryFilter === 'ALL' || s.category === categoryFilter;
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.nameBn ?? '').toLowerCase().includes(q) ||
        (s.officialCode ?? '').toLowerCase().includes(q);

      if (!catOk || !qOk) return false;
      if (classFilter === 'ALL') return true;

      const classMappings = db.classSubjects.filter(
        (cs) =>
          cs.academicYearId === 'ay-2026' &&
          cs.classId === classFilter &&
          cs.subjectId === s.id
      );
      if (classMappings.length === 0) return false;
      if (!supportsGroups || groupFilter === 'ALL') return true;

      return classMappings.some((cs) => cs.groupId === null || cs.groupId === groupFilter);
    });
  }, [db, search, classFilter, groupFilter, categoryFilter, supportsGroups]);

  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton /></div>;
  if (isError || !db) return <div className="max-w-[1440px] mx-auto p-6"><ErrorState onRetry={refetch} /></div>;

  const hasActiveFilter =
    search.trim().length > 0 ||
    classFilter !== 'ALL' ||
    groupFilter !== 'ALL' ||
    categoryFilter !== 'ALL';

  const handleReset = () => {
    setSearch('');
    setClassFilter('ALL');
    setGroupFilter('ALL');
    setCategoryFilter('ALL');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <PageHeader
        title={'à¦¬à¦¿à¦·à¦¯à¦¼à¦¸à¦®à§‚à¦¹à§‡à¦° à¦¤à¦¾à¦²à¦¿à¦•à¦¾ à¦“ à¦¬à§‹à¦°à§à¦¡ à¦•à§‹à¦¡'}
        description={'à¦¶à§à¦°à§‡à¦£à¦¿, à¦¬à¦¿à¦­à¦¾à¦— à¦“ à¦•à§à¦¯à¦¾à¦Ÿà¦¾à¦—à¦°à¦¿ à¦…à¦¨à§à¦¯à¦¾à¦¯à¦¼à§€ à¦à¦¨à¦¸à¦¿à¦Ÿà¦¿à¦¬à¦¿ à¦¬à§‹à¦°à§à¦¡ à¦•à§‹à¦¡à¦¸à¦¹ à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼à§‡à¦° à¦¸à¦•à¦² à¦ªà¦¾à¦ à§à¦¯à¦¬à¦¿à¦·à¦¯à¦¼ à¦¦à§‡à¦–à§à¦¨à¥¤'}
      />

      {/* Search, Class/Stream & Category Filter Bar */}
      <Card className="p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className={supportsGroups ? 'md:col-span-5 relative' : 'md:col-span-6 relative'}>
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={'à¦¬à¦¿à¦·à¦¯à¦¼à§‡à¦° à¦¨à¦¾à¦® à¦¬à¦¾ à¦¬à§‹à¦°à§à¦¡ à¦•à§‹à¦¡ à¦–à§à¦à¦œà§à¦¨ (à¦¯à§‡à¦®à¦¨: 109, à¦—à¦£à¦¿à¦¤)'}
              className="pl-9"
            />
          </div>

          <div className={supportsGroups ? 'md:col-span-3' : 'md:col-span-3'}>
            <Select
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setGroupFilter('ALL');
              }}
            >
              <option value="ALL">{'à¦¸à¦•à¦² à¦¶à§à¦°à§‡à¦£à¦¿ (à§¬à¦·à§à¦ â€“à§§à§¦à¦®)'}</option>
              {db.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameBn}
                </option>
              ))}
            </Select>
          </div>

          {supportsGroups && (
            <div className="md:col-span-2">
              <Select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
                <option value="ALL">{'à¦¸à¦•à¦² à¦¬à¦¿à¦­à¦¾à¦—'}</option>
                {db.academicGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nameBn}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div
            className={`${
              supportsGroups ? 'md:col-span-2' : 'md:col-span-3'
            } flex items-center justify-between md:justify-end gap-2`}
          >
            <p className="text-sm text-muted-foreground tabular-nums whitespace-nowrap">
              {`${formatNumber(filtered.length, 'bn')} / ${formatNumber(db.subjects.length, 'bn')}à¦Ÿà¦¿ à¦¬à¦¿à¦·à¦¯à¦¼`}
            </p>
            {hasActiveFilter && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {'à¦°à¦¿à¦¸à§‡à¦Ÿ'}
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border">
          <Button
            type="button"
            size="sm"
            variant={categoryFilter === 'ALL' ? 'primary' : 'outline'}
            onClick={() => setCategoryFilter('ALL')}
            className="whitespace-nowrap"
          >
            {'à¦¸à¦•à¦² à¦•à§à¦¯à¦¾à¦Ÿà¦¾à¦—à¦°à¦¿'}
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat}
              type="button"
              size="sm"
              variant={categoryFilter === cat ? 'primary' : 'outline'}
              onClick={() => setCategoryFilter(cat)}
              className="whitespace-nowrap"
            >
              <StatusBadge enumName="SubjectCategory" value={cat as SubjectCategory} />
            </Button>
          ))}
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title={'à¦•à§‹à¦¨à§‹ à¦¬à¦¿à¦·à¦¯à¦¼ à¦ªà¦¾à¦“à¦¯à¦¼à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿'}
          description={'à¦¶à§à¦°à§‡à¦£à¦¿, à¦¬à¦¿à¦­à¦¾à¦— à¦¬à¦¾ à¦•à§à¦¯à¦¾à¦Ÿà¦¾à¦—à¦°à¦¿ à¦ªà¦°à¦¿à¦¬à¦°à§à¦¤à¦¨ à¦•à¦°à§‡ à¦ªà§à¦¨à¦°à¦¾à¦¯à¦¼ à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨à¥¤'}
          action={
            <Button variant="outline" size="sm" onClick={handleReset}>
              <RotateCcw className="w-4 h-4" /> {'à¦«à¦¿à¦²à§à¦Ÿà¦¾à¦° à¦°à¦¿à¦¸à§‡à¦Ÿ à¦•à¦°à§à¦¨'}
            </Button>
          }
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-base border-collapse">
            <thead className="bg-surface-muted text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">{'à¦¬à§‹à¦°à§à¦¡ à¦•à§‹à¦¡'}</th>
                <th className="px-4 py-3 text-left font-semibold">{'à¦¬à¦¿à¦·à¦¯à¦¼à§‡à¦° à¦¨à¦¾à¦® (à¦¬à¦¾à¦‚à¦²à¦¾)'}</th>
                <th className="px-4 py-3 text-left font-semibold">{'à¦‡à¦‚à¦°à§‡à¦œà¦¿ à¦¨à¦¾à¦®'}</th>
                <th className="px-4 py-3 text-left font-semibold">{'à¦•à§à¦¯à¦¾à¦Ÿà¦¾à¦—à¦°à¦¿'}</th>
                <th className="px-4 py-3 text-left font-semibold">
                  {classFilter !== 'ALL'
                    ? 'à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¿à¦¤ à¦¶à§à¦°à§‡à¦£à¦¿à¦¤à§‡ à¦§à¦°à¦¨'
                    : 'à¦ªà¦¾à¦ à¦¦à¦¾à¦¨ à¦¶à§à¦°à§‡à¦£à¦¿'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((s) => {
                const mappedClassIds = Array.from(
                  new Set(
                    db.classSubjects
                      .filter((cs) => cs.subjectId === s.id && cs.academicYearId === 'ay-2026')
                      .map((cs) => cs.classId)
                  )
                );
                const mappedClasses = db.classes
                  .filter((c) => mappedClassIds.includes(c.id))
                  .sort((a, b) => a.numericValue - b.numericValue);

                const selectedClassEntries =
                  classFilter !== 'ALL'
                    ? db.classSubjects.filter(
                        (cs) =>
                          cs.academicYearId === 'ay-2026' &&
                          cs.classId === classFilter &&
                          cs.subjectId === s.id &&
                          (!supportsGroups ||
                            groupFilter === 'ALL' ||
                            cs.groupId === null ||
                            cs.groupId === groupFilter)
                      )
                    : [];

                return (
                  <tr key={s.id} className="hover:bg-surface-muted/30">
                    <td className="px-4 py-3.5 font-mono text-sm font-semibold tabular-nums text-primary">
                      {s.officialCode ?? 'â€”'}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-foreground">{s.nameBn ?? s.name}</td>
                    <td className="px-4 py-3.5 text-muted-foreground">{s.name}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge enumName="SubjectCategory" value={s.category} />
                    </td>
                    <td className="px-4 py-3.5">
                      {classFilter !== 'ALL' ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {selectedClassEntries.map((entry) => {
                            const grp = db.academicGroups.find((g) => g.id === entry.groupId);
                            return (
                              <span
                                key={entry.id}
                                className={`text-xs font-medium px-2.5 py-0.5 rounded-[var(--radius)] border whitespace-nowrap ${
                                  entry.isOptional
                                    ? 'bg-surface-muted text-muted-foreground border-border'
                                    : 'bg-primary/5 text-primary border-primary/20'
                                }`}
                              >
                                {grp
                                  ? `${grp.nameBn} Â· `
                                  : ''}
                                {entry.isOptional
                                  ? 'à¦à¦šà§à¦›à¦¿à¦• (à§ªà¦°à§à¦¥)'
                                  : 'à¦¬à¦¾à¦§à§à¦¯à¦¤à¦¾à¦®à§‚à¦²à¦•'}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {mappedClasses.map((c) => (
                            <Link
                              key={c.id}
                              href={`/academics/classes/${c.id}`}
                              className="text-xs font-medium px-2 py-0.5 rounded-[var(--radius)] border border-border bg-surface-muted/60 text-foreground hover:border-primary hover:text-primary transition-colors whitespace-nowrap"
                            >
                              {c.numericValue === 6 ? 'à§¬à¦·à§à¦ ' : `${formatNumber(c.numericValue, 'bn')}à¦®`}
                            </Link>
                          ))}
                        </div>
                      )}
                    </td>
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
 * 5. Hybrid Syllabus & Institutional Policies (`/academics/syllabus`)
 * â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

