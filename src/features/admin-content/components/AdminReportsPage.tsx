'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  ArrowDown,
  ArrowUp,
  Bold,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GripVertical,
  Heading2,
  Image as ImageIcon,
  Italic,
  List,
  Pencil,
  Plus,
  Printer,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useGetExamsQuery } from '@/src/store/api';
import { useGetStudentsQuery } from '@/src/features/students/api/students.api';
import { useGetStaffQuery } from '@/src/features/staff/api/staff.api';
import {
  useGetAttendanceAcademicYearsQuery,
  useGetAttendanceReportsQuery,
} from '@/src/features/attendance/api/attendance.api';
import { formatDateShort, formatNumber } from '@/src/lib/formatters';
import { exportToCsv, triggerPrint } from '@/src/lib/utils/cn';
import { ErrorState, LoadingSkeleton, PageHeader } from '@/src/components/shared/Feedback';
import { CommonProfilePanel } from '@/src/components/shared/CommonProfilePanel';
import {
  NoticeDocumentModal,
  NoticeFormatBadge,
} from '@/src/components/shared/NoticeDocumentViewer';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import {
  Button,
  Card,
  FormField,
  Input,
  Modal,
  SegmentedTabs,
  Select,
  Switch,
  Textarea,
} from '@/src/components/ui/primitives';
import { LibraryDistributionType, NoticeStatus, ResourceType } from '@/src/types/enums';
import type { Notice, NoticeAttachmentType } from '@/src/types/entities';

// 7.11 Library
export function AdminReportsPage() {
  const {
    data: studentsRes,
    isLoading: loadingStudents,
    isError: errorStudents,
    refetch: refetchStudents,
  } = useGetStudentsQuery({ page: 1, limit: 200 });
  const {
    data: staffList,
    isLoading: loadingStaff,
    isError: errorStaff,
    refetch: refetchStaff,
  } = useGetStaffQuery();
  const {
    data: examsList,
    isLoading: loadingExams,
    isError: errorExams,
    refetch: refetchExams,
  } = useGetExamsQuery();
  const { data: years } = useGetAttendanceAcademicYearsQuery();
  const activeYearId = years?.find((y) => y.isActive)?.id ?? years?.[0]?.id ?? '';
  const currentMonth = new Date().toISOString().slice(0, 7);
  const { data: attendanceReport } = useGetAttendanceReportsQuery(
    { academicYearId: activeYearId, month: currentMonth, view: 'summary' },
    { skip: !activeYearId }
  );

  if (loadingStudents || loadingStaff || loadingExams) return <LoadingSkeleton />;
  if (errorStudents || errorStaff || errorExams) {
    return (
      <ErrorState
        onRetry={() => {
          refetchStudents();
          refetchStaff();
          refetchExams();
        }}
      />
    );
  }

  const students = studentsRes?.items ?? [];
  const staff = staffList ?? [];
  const exams = Array.isArray(examsList) ? examsList : (examsList?.items ?? []);
  const attendances = attendanceReport?.view === 'summary' ? attendanceReport.summaryRows : [];

  const reportCards = [
    { titleBn: 'শিক্ষার্থী পরিসংখ্যান ও তালিকা', titleEn: 'Student Enrollment Report', rows: students, file: 'students-report.csv' },
    { titleBn: 'হাজিরা সারসংক্ষেপ রিপোর্ট', titleEn: 'Attendance Summary Report', rows: attendances.slice(0, 60), file: 'attendance-report.csv' },
    { titleBn: 'পরীক্ষা ও ফলাফল সারসংক্ষেপ', titleEn: 'Examination Results Summary', rows: exams, file: 'results-report.csv' },
    { titleBn: 'শিক্ষক ও কর্মচারী ডিরেক্টরি', titleEn: 'Staff & Faculty Report', rows: staff, file: 'staff-report.csv' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={'রিপোর্ট ও বিশ্লেষণ কেন্দ্র'}
        actions={
          <Button variant="outline" size="sm" onClick={triggerPrint}>
            <Printer className="w-4 h-4" /> {'প্রিন্ট রিপোর্ট'}
          </Button>
        }
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {reportCards.map((r) => (
          <Card key={r.file} className="p-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-foreground">{r.titleBn}</h3>
              <p className="text-sm text-muted-foreground tabular-nums mt-1">
                {r.rows.length} {'টি রেকর্ড প্রস্তুত'}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportToCsv(r.rows as unknown as Record<string, unknown>[], r.file)}
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}

// 7.16 Settings & Profile

