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
import { SYLLABUS_TERM_LABELS } from '../model/syllabus';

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

export function PublicSyllabusPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteAcademicsQuery();
  const [searchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') === 'guidelines' ? 'guidelines' : 'syllabus';
  const initialClass = searchParams.get('classId') ?? 'cls-10';
  const initialTerm = (searchParams.get('term') as SyllabusExamTerm | null) ?? 'HALF_YEARLY';

  const [activeTab, setActiveTab] = useState<'syllabus' | 'guidelines'>(initialTab);
  const [selectedClassId, setSelectedClassId] = useState(initialClass);
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [selectedTerm, setSelectedTerm] = useState<SyllabusExamTerm>(
    initialTerm === 'ANNUAL' || initialTerm === 'SELECTION' ? initialTerm : 'HALF_YEARLY'
  );
  const [previewFile, setPreviewFile] = useState<SyllabusFile | null>(null);
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);

  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton /></div>;
  if (isError || !db) return <div className="max-w-[1440px] mx-auto p-6"><ErrorState onRetry={refetch} /></div>;

  const sortedClasses = [...db.classes].sort((a, b) => a.numericValue - b.numericValue);
  const activeClass = sortedClasses.find((c) => c.id === selectedClassId) ?? sortedClasses[sortedClasses.length - 1];
  const supportsGroups = (activeClass?.numericValue ?? 0) >= 9;
  const supportsSelection = activeClass?.numericValue === 10;
  const effectiveGroup = supportsGroups ? groupFilter : 'ALL';
  const effectiveTerm: SyllabusExamTerm =
    selectedTerm === 'SELECTION' && !supportsSelection ? 'HALF_YEARLY' : selectedTerm;

  const availableTerms: SyllabusExamTerm[] = supportsSelection
    ? ['HALF_YEARLY', 'ANNUAL', 'SELECTION']
    : ['HALF_YEARLY', 'ANNUAL'];

  const matchingFiles = db.syllabusFiles.filter(
    (f) =>
      f.isPublished &&
      f.classId === activeClass?.id &&
      f.examTerm === effectiveTerm &&
      (!f.groupId || effectiveGroup === 'ALL' || f.groupId === effectiveGroup)
  );

  const matchingEntries = db.syllabusEntries
    .filter(
      (e) =>
        e.classId === activeClass?.id &&
        e.examTerm === effectiveTerm &&
        (e.groupId === null || e.groupId === undefined || effectiveGroup === 'ALL' || e.groupId === effectiveGroup)
    )
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const activeGroupObj =
    effectiveGroup !== 'ALL' ? db.academicGroups.find((g) => g.id === effectiveGroup) : null;

  const policyDocs = db.academicDocuments.filter(
    (d) => d.isPublished && d.type !== AcademicDocumentType.CURRICULUM
  );
  const activeDoc = policyDocs.find((d) => d.id === previewDocId) ?? policyDocs[0];
  const sections = activeDoc ? STRUCTURED_DOC_SECTIONS[activeDoc.type] ?? [] : [];

  const handleClassChange = (nextClassId: string) => {
    setSelectedClassId(nextClassId);
    const nextCls = db.classes.find((c) => c.id === nextClassId);
    if (!nextCls || nextCls.numericValue < 9) {
      setGroupFilter('ALL');
    }
    if ((!nextCls || nextCls.numericValue !== 10) && selectedTerm === 'SELECTION') {
      setSelectedTerm('HALF_YEARLY');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="no-print space-y-5">
        <PageHeader
          title={'à¦¸à¦¿à¦²à§‡à¦¬à¦¾à¦¸ à¦“ à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼ à¦¨à§€à¦¤à¦¿à¦®à¦¾à¦²à¦¾'}
          description={'à§¨à§¦à§¨à§¬ à¦¶à¦¿à¦•à§à¦·à¦¾à¦¬à¦°à§à¦·à§‡à¦° à¦¶à§à¦°à§‡à¦£à¦¿ à¦“ à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦­à¦¿à¦¤à§à¦¤à¦¿à¦• à¦…à¦§à§à¦¯à¦¾à¦¯à¦¼-à¦¤à¦¾à¦²à¦¿à¦•à¦¾, à¦…à¦«à¦¿à¦¸à¦¿à¦¯à¦¼à¦¾à¦² à¦¸à¦¿à¦²à§‡à¦¬à¦¾à¦¸ à¦ªà¦¿à¦¡à¦¿à¦à¦« à¦¡à¦¾à¦‰à¦¨à¦²à§‹à¦¡ à¦à¦¬à¦‚ à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼à§‡à¦° à¦†à¦šà¦°à¦£à¦¬à¦¿à¦§à¦¿ à¦“ à¦¡à§à¦°à§‡à¦¸ à¦•à§‹à¦¡à¥¤'}
        />

        {/* Top 2-Tab Navigation */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('syllabus')}
            className={`px-4 py-2 text-sm font-semibold rounded-[var(--radius)] border transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'syllabus'
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-surface text-foreground border-border hover:border-primary/40'
            }`}
          >
            {'à¦¶à§à¦°à§‡à¦£à¦¿ à¦“ à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦­à¦¿à¦¤à§à¦¤à¦¿à¦• à¦¸à¦¿à¦²à§‡à¦¬à¦¾à¦¸ (à§¨à§¦à§¨à§¬)'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guidelines')}
            className={`px-4 py-2 text-sm font-semibold rounded-[var(--radius)] border transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'guidelines'
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-surface text-foreground border-border hover:border-primary/40'
            }`}
          >
            {'à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼ à¦¨à§€à¦¤à¦¿à¦®à¦¾à¦²à¦¾ à¦“ à¦¡à§à¦°à§‡à¦¸ à¦•à§‹à¦¡'}
          </button>
        </div>
      </div>

      {activeTab === 'syllabus' && (
        <div className="space-y-6">
          {/* Class, Stream & Exam Term Filter Bar */}
          <Card className="p-4 sm:p-5 no-print">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-3">
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  {'à¦¶à§à¦°à§‡à¦£à¦¿ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨'}
                </label>
                <Select
                  value={activeClass?.id ?? 'cls-10'}
                  onChange={(e) => handleClassChange(e.target.value)}
                >
                  {sortedClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameBn ?? c.name}
                    </option>
                  ))}
                </Select>
              </div>

              {supportsGroups && (
                <div className="md:col-span-3">
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    {'à¦¬à¦¿à¦­à¦¾à¦— (à§¯à¦®â€“à§§à§¦à¦®)'}
                  </label>
                  <Select value={effectiveGroup} onChange={(e) => setGroupFilter(e.target.value)}>
                    <option value="ALL">{'à¦¸à¦•à¦² à¦¬à¦¿à¦­à¦¾à¦—'}</option>
                    {db.academicGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.nameBn ?? g.name}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              <div className={supportsGroups ? 'md:col-span-6' : 'md:col-span-9'}>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  {'à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦° à¦ªà¦°à§à¦¬'}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {availableTerms.map((term) => {
                    const isSelected = effectiveTerm === term;
                    const label = SYLLABUS_TERM_LABELS[term];
                    return (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setSelectedTerm(term)}
                        className={`px-3.5 py-2 text-sm font-medium rounded-[var(--radius)] border transition-colors whitespace-nowrap cursor-pointer ${
                          isSelected
                            ? 'bg-primary/10 text-primary border-primary font-semibold'
                            : 'bg-surface text-muted-foreground border-border hover:text-foreground hover:border-primary/40'
                        }`}
                      >
                        {label.bn}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Card>

          {/* Official Syllabus File Attachment Strip */}
          {matchingFiles.length > 0 && (
            <div className="space-y-3 no-print">
              {matchingFiles.map((file) => {
                const fileGroup = file.groupId
                  ? db.academicGroups.find((g) => g.id === file.groupId)
                  : null;
                return (
                  <Card
                    key={file.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-[var(--radius)] bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground tabular-nums">
                          <span className="font-semibold text-primary">
                            {file.fileType === 'PDF'
                              ? 'à¦…à¦«à¦¿à¦¸à¦¿à¦¯à¦¼à¦¾à¦² à¦¸à¦¿à¦²à§‡à¦¬à¦¾à¦¸ PDF'
                              : 'à¦¸à¦¿à¦²à§‡à¦¬à¦¾à¦¸ à¦¸à¦‚à¦¯à§à¦•à§à¦¤à¦¿ (à¦›à¦¬à¦¿)'}
                          </span>
                          <span aria-hidden="true">Â·</span>
                          <span>{file.fileSize}</span>
                          <span aria-hidden="true">Â·</span>
                          <span>
                            {'à¦ªà§à¦°à¦•à¦¾à¦¶:'} {formatDateLong(file.publishedAt, 'bn')}
                          </span>
                          {fileGroup && (
                            <>
                              <span aria-hidden="true">Â·</span>
                              <span>{fileGroup.nameBn}</span>
                            </>
                          )}
                        </div>
                        <h2 className="text-base font-bold text-foreground leading-snug">
                          {file.title}
                        </h2>
                        <p className="text-sm font-mono text-muted-foreground truncate">
                          {file.fileName}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {file.fileUrl ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPreviewFile(file)}
                            className="whitespace-nowrap"
                          >
                            <Eye className="w-4 h-4" />
                            {'à¦ªà§à¦°à¦¿à¦­à¦¿à¦‰ à¦¦à§‡à¦–à§à¦¨'}
                          </Button>
                          <a href={file.fileUrl} download={file.fileName}>
                            <Button variant="primary" size="sm" className="whitespace-nowrap">
                              <Download className="w-4 h-4" />
                              {'à¦«à¦¾à¦‡à¦² à¦¡à¦¾à¦‰à¦¨à¦²à§‹à¦¡'}
                            </Button>
                          </a>
                        </>
                      ) : (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={triggerPrint}
                          className="whitespace-nowrap"
                        >
                          <Printer className="w-4 h-4" />
                          {'à¦ªà¦¿à¦¡à¦¿à¦à¦« à¦¡à¦¾à¦‰à¦¨à¦²à§‹à¦¡ / à¦ªà§à¦°à¦¿à¦¨à§à¦Ÿ'}
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Printable Official A4 Chapter-wise Syllabus Table */}
          <Card className="print-sheet p-5 sm:p-8 space-y-6">
            {/* Institutional Letterhead */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
              <div className="flex items-center gap-3.5">
                <SchoolEmblem size={48} />
                <div>
                  <p className="text-base font-bold text-foreground">
                    {db.schoolProfile.name}
                  </p>
                  <p className="text-sm text-muted-foreground tabular-nums">
                    {`à¦¸à§à¦¥à¦¾à¦ªà¦¿à¦¤: ${formatNumber(db.schoolProfile.establishedYear, 'bn')} Â· EIIN: ${db.schoolProfile.eiin} Â· ${db.schoolProfile.address}`}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={triggerPrint} className="no-print whitespace-nowrap">
                <Printer className="w-4 h-4" />
                {'à¦ªà§à¦°à¦¿à¦¨à§à¦Ÿ / à¦ªà¦¿à¦¡à¦¿à¦à¦«'}
              </Button>
            </div>

            {/* Syllabus Heading & Summary Metadata */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground leading-snug">
                  {`${activeClass?.nameBn ?? activeClass?.name} â€” ${SYLLABUS_TERM_LABELS[effectiveTerm].bn} à¦¸à¦¿à¦²à§‡à¦¬à¦¾à¦¸ à§¨à§¦à§¨à§¬`}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground tabular-nums">
                  <span>
                    {activeGroupObj
                      ? `à¦¬à¦¿à¦­à¦¾à¦—: ${activeGroupObj.nameBn ?? activeGroupObj.name}`
                      : supportsGroups
                        ? 'à¦¸à¦•à¦² à¦¬à¦¿à¦­à¦¾à¦— (à¦†à¦¬à¦¶à§à¦¯à¦¿à¦• à¦“ à¦¬à¦¿à¦­à¦¾à¦—à§€à¦¯à¦¼ à¦¬à¦¿à¦·à¦¯à¦¼)'
                        : 'à¦¸à¦¾à¦§à¦¾à¦°à¦£ à¦®à¦¾à¦§à§à¦¯à¦®à¦¿à¦• à¦ªà¦¾à¦ à§à¦¯à¦•à§à¦°à¦® (à¦à¦¨à¦¸à¦¿à¦Ÿà¦¿à¦¬à¦¿)'}
                  </span>
                  <span aria-hidden="true">Â·</span>
                  <span>
                    {`à¦®à§‹à¦Ÿ à¦¤à¦¾à¦²à¦¿à¦•à¦¾à¦­à§à¦•à§à¦¤ à¦¬à¦¿à¦·à¦¯à¦¼: ${formatNumber(matchingEntries.length, 'bn')}à¦Ÿà¦¿`}
                  </span>
                </div>
              </div>
            </div>

            {/* Chapter-wise Syllabus Table */}
            {matchingEntries.length === 0 ? (
              <EmptyState
                title={'à¦à¦‡ à¦¶à§à¦°à§‡à¦£à¦¿ à¦“ à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦° à¦¸à¦¿à¦²à§‡à¦¬à¦¾à¦¸ à¦à¦–à¦¨à¦“ à¦¯à§à¦•à§à¦¤ à¦•à¦°à¦¾ à¦¹à¦¯à¦¼à¦¨à¦¿'}
                description={'à¦…à§à¦¯à¦¾à¦¡à¦®à¦¿à¦¨ à¦ªà§à¦¯à¦¾à¦¨à§‡à¦² à¦¥à§‡à¦•à§‡ à¦…à¦§à§à¦¯à¦¾à¦¯à¦¼à¦­à¦¿à¦¤à§à¦¤à¦¿à¦• à¦¸à¦¿à¦²à§‡à¦¬à¦¾à¦¸ à¦…à¦¥à¦¬à¦¾ à¦…à¦«à¦¿à¦¸à¦¿à¦¯à¦¼à¦¾à¦² à¦ªà¦¿à¦¡à¦¿à¦à¦« à¦†à¦ªà¦²à§‹à¦¡ à¦•à¦°à¦¾ à¦¹à¦²à§‡ à¦à¦–à¦¾à¦¨à§‡ à¦ªà§à¦°à¦¦à¦°à§à¦¶à¦¿à¦¤ à¦¹à¦¬à§‡à¥¤'}
              />
            ) : (
              <div className="overflow-x-auto border border-border rounded-[var(--radius)]">
                <table className="w-full text-base border-collapse">
                  <thead className="bg-surface-muted/70 text-muted-foreground border-b border-border">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold whitespace-nowrap">
                        {'à¦¬à§‹à¦°à§à¦¡ à¦•à§‹à¦¡'}
                      </th>
                      <th className="px-4 py-3 text-left font-semibold whitespace-nowrap">
                        {'à¦¬à¦¿à¦·à¦¯à¦¼à§‡à¦° à¦¨à¦¾à¦®'}
                      </th>
                      <th className="px-4 py-3 text-left font-semibold">
                        {'à¦¨à¦¿à¦°à§à¦§à¦¾à¦°à¦¿à¦¤ à¦…à¦§à§à¦¯à¦¾à¦¯à¦¼ à¦“ à¦ªà¦¾à¦ à§à¦¯à¦¸à§€à¦®à¦¾'}
                      </th>
                      <th className="px-4 py-3 text-left font-semibold whitespace-nowrap">
                        {'à¦®à¦¾à¦¨à¦¬à¦£à§à¦Ÿà¦¨ à¦“ à¦®à§‚à¦²à§à¦¯à¦¾à¦¯à¦¼à¦¨'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {matchingEntries.map((entry) => {
                      const sub = db.subjects.find((s) => s.id === entry.subjectId);
                      const grp = entry.groupId
                        ? db.academicGroups.find((g) => g.id === entry.groupId)
                        : null;
                      return (
                        <tr key={entry.id} className="hover:bg-surface-muted/30 align-top">
                          <td className="px-4 py-3.5 font-mono text-sm font-semibold tabular-nums text-primary whitespace-nowrap">
                            {sub?.officialCode ?? 'â€”'}
                          </td>
                          <td className="px-4 py-3.5 min-w-[180px]">
                            <p className="font-semibold text-foreground">
                              {sub?.nameBn ?? sub?.name}
                            </p>
                            <p className="text-sm text-muted-foreground mt-0.5">
                              {grp
                                ? `${grp.nameBn ?? grp.name} à¦¬à¦¿à¦­à¦¾à¦—`
                                : 'à¦†à¦¬à¦¶à§à¦¯à¦¿à¦• à¦¬à¦¿à¦·à¦¯à¦¼'}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-sm text-foreground leading-relaxed min-w-[280px]">
                            {entry.chaptersBn}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-muted-foreground tabular-nums whitespace-nowrap">
                            {entry.marksBreakdownBn}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Footer Authorization Line */}
            <div className="pt-5 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-muted-foreground">
              <span>
                {'à¦…à¦¨à§à¦®à§‹à¦¦à¦¨à¦•à§à¦°à¦®à§‡: à¦ªà§à¦°à¦§à¦¾à¦¨ à¦¶à¦¿à¦•à§à¦·à¦•, à¦­à§‹à¦œà§‡à¦¶à§à¦¬à¦° à¦‰à¦šà§à¦š à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼ Â· à¦à¦¨à¦¸à¦¿à¦Ÿà¦¿à¦¬à¦¿ à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ à¦ªà¦¾à¦ à§à¦¯à¦¸à§‚à¦šà¦¿'}
              </span>
              <div className="flex flex-wrap items-center gap-4 no-print">
                <Link href="/academics/subjects" className="font-semibold text-primary hover:underline whitespace-nowrap">
                  {'à¦¬à¦¿à¦·à¦¯à¦¼ à¦“ à¦¬à§‹à¦°à§à¦¡ à¦•à§‹à¦¡'}
                </Link>
                <Link href="/academics/examination" className="font-semibold text-primary hover:underline whitespace-nowrap">
                  {'à¦ªà¦°à§€à¦•à§à¦·à¦¾à¦° à¦°à§à¦Ÿà¦¿à¦¨ à¦“ à¦—à§à¦°à§‡à¦¡à¦¿à¦‚ â†’'}
                </Link>
              </div>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'guidelines' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Document Selector Rail */}
          <div className="lg:col-span-4 space-y-3 no-print">
            {policyDocs.map((doc) => {
              const isSelected = activeDoc?.id === doc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setPreviewDocId(doc.id)}
                  className={`w-full text-left p-4 rounded-[var(--radius)] border transition-colors cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-primary/5 border-primary'
                      : 'bg-surface border-border hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge enumName="AcademicDocumentType" value={doc.type} />
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />}
                  </div>
                  <h2 className="text-base font-bold text-foreground leading-snug">{doc.title}</h2>
                  <p className="text-sm text-muted-foreground line-clamp-2">{doc.description}</p>
                </button>
              );
            })}
          </div>

          {/* Official Printable Document Viewer */}
          <div className="lg:col-span-8">
            {activeDoc && (
              <Card className="print-sheet p-6 sm:p-8 space-y-6">
                {/* Institutional Letterhead */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
                  <div className="flex items-center gap-3.5">
                    <SchoolEmblem size={48} />
                    <div>
                      <p className="text-base font-bold text-foreground">
                        {db.schoolProfile.name}
                      </p>
                      <p className="text-sm text-muted-foreground tabular-nums">
                        {`à¦¸à§à¦¥à¦¾à¦ªà¦¿à¦¤: ${formatNumber(db.schoolProfile.establishedYear, 'bn')} Â· EIIN: ${db.schoolProfile.eiin} Â· ${db.schoolProfile.address}`}
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={triggerPrint} className="no-print whitespace-nowrap">
                    <Printer className="w-4 h-4" /> {'à¦ªà§à¦°à¦¿à¦¨à§à¦Ÿ / à¦ªà¦¿à¦¡à¦¿à¦à¦« à¦¸à¦‚à¦°à¦•à§à¦·à¦£'}
                  </Button>
                </div>

                {/* Title & Summary */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge enumName="AcademicDocumentType" value={activeDoc.type} />
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {'à¦•à¦¾à¦°à§à¦¯à¦•à¦° à¦¶à¦¿à¦•à§à¦·à¦¾à¦¬à¦°à§à¦·: à§¨à§¦à§¨à§¬'}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-foreground leading-snug">
                    {activeDoc.title}
                  </h2>
                  <p className="text-base text-muted-foreground leading-relaxed">
                    {activeDoc.description}
                  </p>
                </div>

                {/* Structured Institutional Sections */}
                <div className="space-y-5 pt-2">
                  {sections.map((sec) => (
                    <div
                      key={sec.headingEn}
                      className="p-5 rounded-[var(--radius)] bg-surface-muted/40 border border-border space-y-3"
                    >
                      <h3 className="text-base font-bold text-foreground">
                        {sec.headingBn}
                      </h3>
                      <ul className="space-y-2.5">
                        {(sec.pointsBn).map((pt, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-base text-foreground/90 leading-relaxed">
                            <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-1" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {/* Footer Authorization Line */}
                <div className="pt-5 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-muted-foreground">
                  <span>
                    {'à¦…à¦¨à§à¦®à§‹à¦¦à¦¨à¦•à§à¦°à¦®à§‡: à¦ªà§à¦°à¦§à¦¾à¦¨ à¦¶à¦¿à¦•à§à¦·à¦•, à¦­à§‹à¦œà§‡à¦¶à§à¦¬à¦° à¦‰à¦šà§à¦š à¦¬à¦¿à¦¦à§à¦¯à¦¾à¦²à¦¯à¦¼'}
                  </span>
                  <Link href="/academics/classes" className="font-semibold text-primary hover:underline no-print">
                    {'à¦¶à§à¦°à§‡à¦£à¦¿à¦­à¦¿à¦¤à§à¦¤à¦¿à¦• à¦¬à¦¿à¦·à¦¯à¦¼ à¦“ à¦ªà¦¾à¦ à§à¦¯à¦¬à¦‡ à¦¦à§‡à¦–à§à¦¨ â†’'}
                  </Link>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Uploaded Syllabus File Preview Modal */}
      <Modal
        open={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        title={previewFile?.title ?? 'à¦¸à¦¿à¦²à§‡à¦¬à¦¾à¦¸ à¦ªà§à¦°à¦¿à¦­à¦¿à¦‰'}
        maxWidth="max-w-4xl"
      >
        {previewFile && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border text-sm text-muted-foreground">
              <span className="font-mono text-sm">{previewFile.fileName} Â· {previewFile.fileSize}</span>
              {previewFile.fileUrl && (
                <a href={previewFile.fileUrl} download={previewFile.fileName}>
                  <Button variant="primary" size="sm">
                    <Download className="w-4 h-4" />
                    {'à¦¡à¦¾à¦‰à¦¨à¦²à§‹à¦¡ à¦•à¦°à§à¦¨'}
                  </Button>
                </a>
              )}
            </div>
            {previewFile.fileUrl && previewFile.fileType === 'PDF' && (
              <iframe
                src={previewFile.fileUrl}
                title={previewFile.title}
                className="w-full h-[70vh] rounded-[var(--radius)] border border-border bg-surface-muted/30"
              />
            )}
            {previewFile.fileUrl && previewFile.fileType === 'IMAGE' && (
              <img
                src={previewFile.fileUrl}
                alt={previewFile.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[70vh] object-contain mx-auto rounded-[var(--radius)] border border-border"
              />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ *
 * 6. Weekly Class Routines (`/academics/routines`)
 * â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

