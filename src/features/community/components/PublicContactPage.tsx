'use client';

import React from 'react';
import { Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { useGetPublicWebsiteLayoutQuery } from '@/src/store/api';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { SchoolCampusMap } from '@/src/components/shared/SchoolCampusMap';
import { Card } from '@/src/components/ui/primitives';

export function PublicContactPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteLayoutQuery();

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
        <ErrorState
          message={'যোগাযোগের তথ্য লোড করতে সমস্যা হয়েছে।'}
          onRetry={refetch}
        />
      </div>
    );
  }

  const contact = db.contactInfo;
  const profile = db.schoolProfile;
  const address = contact?.address || profile?.address || '';
  const phone = contact?.phone || profile?.phone || '';
  const email = contact?.email || profile?.email || '';
  const mapUrl = contact?.mapUrl || '';
  const officeHours = (contact as { officeHours?: string | null } | null)?.officeHours || '';

  const hasAnyContact = Boolean(address || phone || email || mapUrl || officeHours);

  if (!hasAnyContact) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6">
        <PageHeader title={'যোগাযোগ'} />
        <EmptyState
          title={'যোগাযোগের তথ্য এখনো দেওয়া হয়নি'}
          description={'বিদ্যালয় কর্তৃপক্ষ অফিসিয়াল যোগাযোগের তথ্য প্রকাশ করলে তা এখানে প্রদর্শিত হবে।'}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <PageHeader title={'যোগাযোগ'} description={address || undefined} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-6 space-y-4">
          <h2 className="text-lg font-bold text-foreground">{'বিদ্যালয় অফিস'}</h2>
          {address && (
            <p className="flex items-start gap-2.5 text-base text-muted-foreground">
              <MapPin className="w-4 h-4 text-primary shrink-0 mt-1" />
              <span>{address}</span>
            </p>
          )}
          {phone && (
            <p className="flex items-center gap-2.5 text-base text-muted-foreground tabular-nums">
              <Phone className="w-4 h-4 text-primary shrink-0" />
              <span>{phone}</span>
            </p>
          )}
          {email && (
            <p className="flex items-center gap-2.5 text-base text-muted-foreground">
              <Mail className="w-4 h-4 text-primary shrink-0" />
              <span>{email}</span>
            </p>
          )}
          {officeHours && (
            <p className="flex items-start gap-2.5 text-sm text-muted-foreground pt-3 border-t border-border">
              <Clock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>{officeHours}</span>
            </p>
          )}
          {mapUrl && (
            <a
              href={mapUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline pt-1"
            >
              {'গুগল ম্যাপে অবস্থান দেখুন'}
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </Card>

        {(address || mapUrl) && (
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-xl font-bold text-foreground">
              {'গুগল ম্যাপে বিদ্যালয়ের অবস্থান'}
            </h2>
            <SchoolCampusMap
              schoolName={profile?.name}
              address={address || undefined}
              phone={phone || undefined}
              fallbackMapUrl={mapUrl || undefined}
              heightClassName="h-[340px] sm:h-[400px]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
