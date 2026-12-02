import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { baseApi } from '@/src/lib/api/base-api';
import type { ApiError } from '@/src/lib/api/hybrid-base-query';
import type { MockDatabase } from '@/src/mocks/seed';
import type {
  Achievement,
  Administrator,
  AdmissionContent,
  AttendancePublicSummary,
  Career,
  ContactInformation,
  Department,
  EventCategory,
  Gallery,
  GalleryMedia,
  InstitutionContent,
  LeadershipMessage,
  ManagingCommitteeMember,
  News,
  Notice,
  Publication,
  QuickLink,
  Event as SchoolEvent,
  SchoolFacility,
  SchoolProfile,
  WebsiteBanner,
} from '@/src/types/entities';

export interface PublicStaffSummary {
  id: string;
  employeeId?: string | null;
  name: string;
  nameBn?: string | null;
  photo?: string | null;
  designation: string;
  qualification?: string | null;
  staffType: string;
  departmentId?: string | null;
  displayOrder?: number | null;
  department?: { id: string; name: string } | null;
  bio?: string | null;
  gender?: string | null;
  joiningDate?: string | null;
  email?: string | null;
  phone?: string | null;
  teacherAssignments?: Array<{
    id: string;
    section?: { name?: string | null } | null;
    classSubject?: {
      schoolClass?: { id: string; name: string; nameBn?: string | null } | null;
      subject?: { id: string; name: string; nameBn?: string | null } | null;
    } | null;
  }>;
}

export interface PublicWebsiteLayoutData {
  schoolProfile: SchoolProfile | null;
  contactInfo: ContactInformation | null;
  quickLinks: QuickLink[];
}

export interface PublicWebsiteHomeStats {
  totalStudents: number;
  totalTeachers: number;
  totalStaff: number;
  totalClasses: number;
  totalSections: number;
  latestAttendanceSummary: AttendancePublicSummary | null;
}

export interface PublicWebsiteHomeData {
  schoolProfile: SchoolProfile | null;
  contactInfo: ContactInformation | null;
  quickLinks: QuickLink[];
  banners: WebsiteBanner[];
  leadershipMessages: LeadershipMessage[];
  managingCommittee: ManagingCommitteeMember[];
  administrators: Administrator[];
  facilities: SchoolFacility[];
  institutionContents: InstitutionContent[];
  galleries: Gallery[];
  galleryMedia: GalleryMedia[];
  admissionContent: AdmissionContent | null;
  publications: Publication[];
  achievements: Achievement[];
  news: News[];
  eventCategories: EventCategory[];
  events: SchoolEvent[];
  careers: Career[];
  notices: Notice[];
  staff: PublicStaffSummary[];
  departments: Department[];
  stats: PublicWebsiteHomeStats;
}

export interface AdminCmsBundle {
  schoolProfile: SchoolProfile | null;
  contactInfo: ContactInformation | null;
  quickLinks: QuickLink[];
  banners: WebsiteBanner[];
  leadershipMessages: LeadershipMessage[];
  managingCommittee: ManagingCommitteeMember[];
  administrators: Administrator[];
  facilities: SchoolFacility[];
  institutionContents: InstitutionContent[];
  galleries: Gallery[];
  galleryMedia: GalleryMedia[];
  admissionContent: AdmissionContent | null;
  publications: Publication[];
  achievements: Achievement[];
  news: News[];
  eventCategories: EventCategory[];
  events: SchoolEvent[];
  careers: Career[];
}

export interface PublicWebsiteTeachersData {
  teachers: PublicStaffSummary[];
  departments: Department[];
}

export interface CmsMediaUploadResult {
  key: string;
  url: string;
  mimeType: string;
  size: number;
  fileName: string;
}

type LiveCollection =
  | 'banners'
  | 'quickLinks'
  | 'leadershipMessages'
  | 'managingCommittee'
  | 'administrators'
  | 'facilities'
  | 'institutionContents'
  | 'galleries'
  | 'galleryMedia'
  | 'publications'
  | 'achievements'
  | 'news'
  | 'eventCategories'
  | 'events'
  | 'careers';

interface CollectionRouteSpec {
  basePath: string;
  reorderPath?: string;
  hasToggle?: boolean;
  allowedFields: readonly string[];
}

const LIVE_COLLECTION_ROUTES: Record<LiveCollection, CollectionRouteSpec> = {
  banners: {
    basePath: '/cms/banners',
    reorderPath: '/cms/banners/reorder',
    hasToggle: true,
    allowedFields: ['title', 'subtitle', 'image', 'link', 'sortOrder', 'isActive'],
  },
  quickLinks: {
    basePath: '/quick-links',
    reorderPath: '/quick-links/reorder',
    hasToggle: true,
    allowedFields: ['title', 'url', 'icon', 'isButton', 'sortOrder', 'isActive'],
  },
  leadershipMessages: {
    basePath: '/cms/leadership',
    hasToggle: true,
    allowedFields: ['personName', 'designation', 'photo', 'message', 'type', 'isPublished'],
  },
  managingCommittee: {
    basePath: '/cms/committee',
    hasToggle: false,
    allowedFields: ['name', 'designation', 'photo', 'phone', 'startDate', 'endDate'],
  },
  administrators: {
    basePath: '/cms/administrators',
    hasToggle: true,
    allowedFields: ['name', 'designation', 'photo', 'phone', 'email', 'isActive'],
  },
  facilities: {
    basePath: '/cms/facilities',
    hasToggle: true,
    allowedFields: ['name', 'type', 'description', 'capacity', 'image', 'isActive'],
  },
  institutionContents: {
    basePath: '/cms/institution-contents',
    hasToggle: true,
    allowedFields: ['type', 'title', 'description', 'isPublished'],
  },
  galleries: {
    basePath: '/cms/galleries',
    hasToggle: true,
    allowedFields: ['title', 'description', 'category', 'isPublished'],
  },
  galleryMedia: {
    basePath: '/cms/galleries/media',
    reorderPath: '/cms/galleries/media/reorder',
    hasToggle: false,
    allowedFields: ['galleryId', 'mediaUrl', 'mediaType', 'caption', 'sortOrder'],
  },
  publications: {
    basePath: '/cms/publications',
    hasToggle: true,
    allowedFields: ['title', 'type', 'description', 'coverImage', 'fileUrl', 'publishYear', 'isPublished'],
  },
  achievements: {
    basePath: '/cms/achievements',
    hasToggle: true,
    allowedFields: ['title', 'type', 'personName', 'batch', 'description', 'image', 'achievedAt', 'isPublished'],
  },
  news: {
    basePath: '/cms/news',
    hasToggle: true,
    allowedFields: ['title', 'description', 'image', 'publishedAt', 'isPublished'],
  },
  eventCategories: {
    basePath: '/cms/events/categories',
    hasToggle: false,
    allowedFields: ['name', 'type', 'description'],
  },
  events: {
    basePath: '/cms/events',
    hasToggle: true,
    allowedFields: ['categoryId', 'title', 'description', 'venue', 'image', 'startDate', 'endDate', 'isPublished'],
  },
  careers: {
    basePath: '/cms/careers',
    hasToggle: true,
    allowedFields: ['title', 'description', 'circularFile', 'deadline', 'isPublished'],
  },
};

function isLiveCollection(collection: string): collection is LiveCollection {
  return Object.prototype.hasOwnProperty.call(LIVE_COLLECTION_ROUTES, collection);
}

function unwrapResponse<T>(raw: unknown): T {
  if (raw && typeof raw === 'object' && 'data' in raw && 'success' in raw) {
    return (raw as { data: T }).data;
  }
  return raw as T;
}

function pickAllowedFields(
  item: Record<string, unknown>,
  allowedFields: readonly string[]
): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const key of allowedFields) {
    if (key in item && item[key] !== undefined) {
      clean[key] = item[key];
    }
  }
  return clean;
}

const ADMISSION_CAMPAIGN_ALLOWED_FIELDS = [
  'title',
  'academicSession',
  'admissionStatus',
  'showOnHomepage',
  'bannerTitle',
  'bannerSubtitle',
  'eligibleClasses',
  'startDate',
  'endDate',
  'admissionTestDate',
  'applicationFee',
  'helplinePhone',
  'formPdfUrl',
  'requiredDocuments',
  'publicOpenClassIds',
  'isPublished',
] as const;

const PROFILE_ALLOWED_FIELDS = [
  'motto',
  'description',
  'website',
  'phone',
  'email',
  'address',
  'mission',
  'vision',
  'socialLinks',
] as const;

export const contentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicWebsiteLayout: builder.query<PublicWebsiteLayoutData, void>({
      query: () => ({ url: '/public/website/layout', method: 'GET' }),
      transformResponse: (res: unknown) => unwrapResponse<PublicWebsiteLayoutData>(res),
      providesTags: ['Institution'],
    }),

    getPublicWebsiteHome: builder.query<PublicWebsiteHomeData, void>({
      query: () => ({ url: '/public/website/home', method: 'GET' }),
      transformResponse: (res: unknown) => unwrapResponse<PublicWebsiteHomeData>(res),
      providesTags: ['Institution', 'Admissions', 'Notices', 'Staff'],
    }),

    getPublicWebsiteTeachers: builder.query<PublicWebsiteTeachersData, void>({
      query: () => ({ url: '/public/website/teachers', method: 'GET' }),
      transformResponse: (res: unknown) => unwrapResponse<PublicWebsiteTeachersData>(res),
      providesTags: ['Staff', 'Institution'],
    }),

    getPublicNewsDetail: builder.query<News, string>({
      query: (id) => ({ url: `/public/website/news/${id}`, method: 'GET' }),
      transformResponse: (res: unknown) => unwrapResponse<News>(res),
      providesTags: ['Institution'],
    }),

    getPublicEventDetail: builder.query<SchoolEvent, string>({
      query: (id) => ({ url: `/public/website/events/${id}`, method: 'GET' }),
      transformResponse: (res: unknown) => unwrapResponse<SchoolEvent>(res),
      providesTags: ['Institution'],
    }),

    getPublicGalleryDetail: builder.query<Gallery & { media: GalleryMedia[] }, string>({
      query: (id) => ({ url: `/public/website/galleries/${id}`, method: 'GET' }),
      transformResponse: (res: unknown) =>
        unwrapResponse<Gallery & { media: GalleryMedia[] }>(res),
      providesTags: ['Institution'],
    }),

    getPublicCareerDetail: builder.query<Career, string>({
      query: (id) => ({ url: `/public/website/careers/${id}`, method: 'GET' }),
      transformResponse: (res: unknown) => unwrapResponse<Career>(res),
      providesTags: ['Institution'],
    }),

    getPublicTeacherDetail: builder.query<PublicStaffSummary, string>({
      query: (id) => ({ url: `/public/website/teachers/${id}`, method: 'GET' }),
      transformResponse: (res: unknown) => unwrapResponse<PublicStaffSummary>(res),
      providesTags: ['Staff', 'Institution'],
    }),

    getPublicWebsiteAcademics: builder.query<MockDatabase, void>({
      query: () => ({ url: '/public/website/academics', method: 'GET' }),
      transformResponse: (res: unknown) => unwrapResponse<MockDatabase>(res),
      providesTags: ['Academic', 'Institution'],
    }),

    getPublicWebsiteManpower: builder.query<any, string | void>({
      query: (type) => ({
        url: '/public/website/manpower',
        method: 'GET',
        params: type ? { type } : undefined,
      }),
      transformResponse: (res: unknown) => unwrapResponse<any>(res),
      providesTags: ['Staff', 'Institution'],
    }),

    getPublicWebsiteVideos: builder.query<any, void>({
      query: () => ({ url: '/public/website/videos', method: 'GET' }),
      transformResponse: (res: unknown) => unwrapResponse<any>(res),
      providesTags: ['Institution'],
    }),

    getPublicWebsiteCoCurricular: builder.query<any, void>({
      query: () => ({ url: '/public/website/co-curricular', method: 'GET' }),
      transformResponse: (res: unknown) => unwrapResponse<any>(res),
      providesTags: ['Institution'],
    }),

    getAdminCmsBundle: builder.query<AdminCmsBundle, void>({
      async queryFn(_arg, _api, _extra, baseQuery) {
        const requests = [
          { url: '/cms/profile', method: 'GET' as const },
          { url: '/cms/contact', method: 'GET' as const },
          { url: '/quick-links/admin', method: 'GET' as const },
          { url: '/cms/banners', method: 'GET' as const },
          { url: '/cms/leadership', method: 'GET' as const },
          { url: '/cms/committee', method: 'GET' as const },
          { url: '/cms/administrators', method: 'GET' as const },
          { url: '/cms/facilities', method: 'GET' as const },
          { url: '/cms/institution-contents', method: 'GET' as const },
          { url: '/cms/galleries', method: 'GET' as const },
          { url: '/cms/admission-content', method: 'GET' as const },
          { url: '/cms/publications', method: 'GET' as const },
          { url: '/cms/achievements', method: 'GET' as const },
          { url: '/cms/news', method: 'GET' as const },
          { url: '/cms/events', method: 'GET' as const },
          { url: '/cms/careers', method: 'GET' as const },
        ];

        const results = await Promise.all(requests.map((req) => baseQuery(req)));
        const firstErr = results.find((r) => r.error)?.error;
        if (firstErr) {
          return { error: firstErr as FetchBaseQueryError & ApiError };
        }

        const galleryPayload = unwrapResponse<{ galleries: Gallery[]; media: GalleryMedia[] }>(
          results[9].data
        );
        const eventPayload = unwrapResponse<{ categories: EventCategory[]; events: SchoolEvent[] }>(
          results[14].data
        );

        return {
          data: {
            schoolProfile: unwrapResponse<SchoolProfile | null>(results[0].data) ?? null,
            contactInfo: unwrapResponse<ContactInformation | null>(results[1].data) ?? null,
            quickLinks: unwrapResponse<QuickLink[]>(results[2].data) ?? [],
            banners: unwrapResponse<WebsiteBanner[]>(results[3].data) ?? [],
            leadershipMessages: unwrapResponse<LeadershipMessage[]>(results[4].data) ?? [],
            managingCommittee: unwrapResponse<ManagingCommitteeMember[]>(results[5].data) ?? [],
            administrators: unwrapResponse<Administrator[]>(results[6].data) ?? [],
            facilities: unwrapResponse<SchoolFacility[]>(results[7].data) ?? [],
            institutionContents: unwrapResponse<InstitutionContent[]>(results[8].data) ?? [],
            galleries: galleryPayload?.galleries ?? [],
            galleryMedia: galleryPayload?.media ?? [],
            admissionContent: unwrapResponse<AdmissionContent | null>(results[10].data) ?? null,
            publications: unwrapResponse<Publication[]>(results[11].data) ?? [],
            achievements: unwrapResponse<Achievement[]>(results[12].data) ?? [],
            news: unwrapResponse<News[]>(results[13].data) ?? [],
            eventCategories: eventPayload?.categories ?? [],
            events: eventPayload?.events ?? [],
            careers: unwrapResponse<Career[]>(results[15].data) ?? [],
          },
        };
      },
      providesTags: ['Institution', 'Admissions'],
    }),

    uploadCmsMedia: builder.mutation<
      CmsMediaUploadResult,
      { file: File; folder?: string }
    >({
      query: ({ file, folder = 'general' }) => {
        const body = new FormData();
        body.append('file', file);
        return {
          url: `/cms/media/upload?folder=${encodeURIComponent(folder)}`,
          method: 'POST',
          body,
        };
      },
      transformResponse: (res: unknown) => unwrapResponse<CmsMediaUploadResult>(res),
    }),

    updateCmsProfile: builder.mutation<SchoolProfile, Partial<SchoolProfile>>({
      query: (body) => ({
        url: '/cms/profile',
        method: 'PATCH',
        body: pickAllowedFields(body as Record<string, unknown>, PROFILE_ALLOWED_FIELDS),
      }),
      transformResponse: (res: unknown) => unwrapResponse<SchoolProfile>(res),
      invalidatesTags: ['Bootstrap', 'Institution', 'Audit'],
    }),

    toggleCmsItem: builder.mutation<
      unknown,
      {
        collection:
          | 'banners'
          | 'quickLinks'
          | 'notices'
          | 'news'
          | 'events'
          | 'careers'
          | 'publications'
          | 'achievements'
          | 'digitalResources'
          | 'digitalClassrooms'
          | 'libraryDistributions'
          | 'leadershipMessages'
          | 'administrators'
          | 'institutionContents'
          | 'facilities'
          | 'galleryCategories'
          | 'galleries';
        id: string;
        field: 'isActive' | 'isPublished';
      }
    >({
      async queryFn(body, _api, _extra, baseQuery) {
        if (isLiveCollection(body.collection)) {
          const spec = LIVE_COLLECTION_ROUTES[body.collection];
          const res = await baseQuery({
            url: `${spec.basePath}/${body.id}/toggle`,
            method: 'PATCH',
          });
          return res.error ? { error: res.error } : { data: unwrapResponse(res.data) };
        }
        const res = await baseQuery({ url: '/cms/toggle', method: 'POST', body });
        return res.error ? { error: res.error } : { data: res.data };
      },
      invalidatesTags: ['Bootstrap', 'Institution', 'Notices', 'Audit'],
    }),

    upsertCmsItem: builder.mutation<
      unknown,
      {
        collection:
          | 'banners'
          | 'quickLinks'
          | 'institutionContents'
          | 'facilities'
          | 'leadershipMessages'
          | 'managingCommittee'
          | 'administrators'
          | 'news'
          | 'eventCategories'
          | 'events'
          | 'careers'
          | 'galleryCategories'
          | 'galleries'
          | 'galleryMedia'
          | 'publications'
          | 'achievements'
          | 'libraryBooks'
          | 'libraryDistributions'
          | 'digitalClassrooms'
          | 'digitalResources'
          | 'examRoutines';
        item: Record<string, unknown>;
      }
    >({
      async queryFn(body, _api, _extra, baseQuery) {
        if (isLiveCollection(body.collection)) {
          const spec = LIVE_COLLECTION_ROUTES[body.collection];
          const rawId = typeof body.item.id === 'string' ? body.item.id.trim() : '';
          const payload = pickAllowedFields(body.item, spec.allowedFields);
          const res = await baseQuery(
            rawId && body.collection !== 'eventCategories'
              ? { url: `${spec.basePath}/${rawId}`, method: 'PATCH', body: payload }
              : { url: spec.basePath, method: 'POST', body: payload }
          );
          return res.error ? { error: res.error } : { data: unwrapResponse(res.data) };
        }
        const res = await baseQuery({ url: '/cms/upsert', method: 'POST', body });
        return res.error ? { error: res.error } : { data: res.data };
      },
      invalidatesTags: ['Bootstrap', 'Institution', 'Notices', 'Exams', 'Results', 'Audit'],
    }),

    deleteCmsItem: builder.mutation<
      { deletedId: string },
      {
        collection:
          | 'banners'
          | 'quickLinks'
          | 'institutionContents'
          | 'facilities'
          | 'leadershipMessages'
          | 'managingCommittee'
          | 'administrators'
          | 'news'
          | 'events'
          | 'careers'
          | 'galleryCategories'
          | 'galleries'
          | 'galleryMedia'
          | 'publications'
          | 'achievements'
          | 'libraryBooks'
          | 'libraryDistributions'
          | 'digitalClassrooms'
          | 'digitalResources'
          | 'examRoutines';
        id: string;
      }
    >({
      async queryFn(body, _api, _extra, baseQuery) {
        if (isLiveCollection(body.collection)) {
          const spec = LIVE_COLLECTION_ROUTES[body.collection];
          const res = await baseQuery({
            url: `${spec.basePath}/${body.id}`,
            method: 'DELETE',
          });
          return res.error ? { error: res.error } : { data: { deletedId: body.id } };
        }
        const res = await baseQuery({ url: '/cms/delete', method: 'POST', body });
        return res.error ? { error: res.error } : { data: res.data as { deletedId: string } };
      },
      invalidatesTags: ['Bootstrap', 'Institution', 'Notices', 'Exams', 'Results', 'Audit'],
    }),

    updateContactInfo: builder.mutation<
      ContactInformation,
      { address: string; phone?: string | null; email?: string | null; mapUrl?: string | null }
    >({
      query: (body) => ({ url: '/cms/contact', method: 'PUT', body }),
      transformResponse: (res: unknown) => unwrapResponse<ContactInformation>(res),
      invalidatesTags: ['Bootstrap', 'Institution', 'Audit'],
    }),

    updateAdmissionContent: builder.mutation<AdmissionContent, Partial<AdmissionContent>>({
      query: (body) => ({
        url: '/cms/admission-content',
        method: 'PUT',
        body: pickAllowedFields(body as Record<string, unknown>, ADMISSION_CAMPAIGN_ALLOWED_FIELDS),
      }),
      transformResponse: (res: unknown) => unwrapResponse<AdmissionContent>(res),
      invalidatesTags: ['Bootstrap', 'Admissions', 'Institution', 'Audit'],
    }),

    reorderCmsItems: builder.mutation<
      unknown,
      { collection: 'banners' | 'quickLinks' | 'galleryMedia' | 'galleryCategories'; orderedIds: string[] }
    >({
      async queryFn(body, _api, _extra, baseQuery) {
        if (isLiveCollection(body.collection)) {
          const spec = LIVE_COLLECTION_ROUTES[body.collection];
          if (spec.reorderPath) {
            const res = await baseQuery({
              url: spec.reorderPath,
              method: 'POST',
              body: { orderedIds: body.orderedIds },
            });
            return res.error ? { error: res.error } : { data: unwrapResponse(res.data) };
          }
        }
        const res = await baseQuery({ url: '/cms/reorder', method: 'POST', body });
        return res.error ? { error: res.error } : { data: res.data };
      },
      invalidatesTags: ['Bootstrap', 'Institution', 'Audit'],
    }),
  }),
});

export const {
  useGetPublicWebsiteLayoutQuery,
  useGetPublicWebsiteHomeQuery,
  useGetPublicWebsiteTeachersQuery,
  useGetPublicNewsDetailQuery,
  useGetPublicEventDetailQuery,
  useGetPublicGalleryDetailQuery,
  useGetPublicCareerDetailQuery,
  useGetPublicTeacherDetailQuery,
  useGetPublicWebsiteAcademicsQuery,
  useGetPublicWebsiteManpowerQuery,
  useGetPublicWebsiteVideosQuery,
  useGetPublicWebsiteCoCurricularQuery,
  useGetAdminCmsBundleQuery,
  useUploadCmsMediaMutation,
  useUpdateCmsProfileMutation,
  useToggleCmsItemMutation,
  useUpsertCmsItemMutation,
  useDeleteCmsItemMutation,
  useUpdateContactInfoMutation,
  useUpdateAdmissionContentMutation,
  useReorderCmsItemsMutation,
} = contentApi;
