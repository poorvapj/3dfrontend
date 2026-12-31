// Shapes returned by the API. Dates arrive as ISO strings.
import type { Block, PageContent } from "@nws/shared/content";
export type { Block, PageContent };
import type { Design, LibraryItem } from "../builder";
export type { Design, LibraryItem };
export type BuilderView = {
  page: { id: string; slug: string; title: string; status: string; version: string };
  review: "NONE" | "IN_REVIEW" | "APPROVED" | "CHANGES_REQUESTED";
  revisions: { id: string; note: string; createdBy: string; createdAt: string }[];
  preview: LiveContent; library: LibraryItem[]; design: Design;
};

export type NavItem = { id: string; label: string; href: string; column: string | null; order: number };
export type Nav = { main: (NavItem & { children: NavItem[] })[]; utility: NavItem[]; footer: NavItem[] };

export type SiteSettings = {
  schoolName: string; tagline: string; address: string; phone: string; email: string; officeHours: string;
  mapQuery: string; footerNote: string; admissionsOpen: boolean; announcementBar: string;
  popupEnabled: boolean; popupTitle: string; popupNote: string; popupImage: string; footerOrder: string;
};
export type Layout = { nav: Nav; settings: SiteSettings; popup: { session: string; classes: string[] } | null; design?: Design };

export type PostCard = { slug: string; title: string; excerpt: string; image: string | null; imageAlt: string | null; kind: string; publishAt: string | null; updatedAt: string };
export type SchoolEvent = { id: string; title: string; startsAt: string; location: string | null; category: string; description?: string | null };

/** A live item inside a feed section; which fields are present depends on the source. */
export type FeedItem = Partial<PostCard> & Partial<Omit<SchoolEvent, "title">> & {
  id?: string; name?: string; role?: string; bio?: string | null; photo?: string | null; year?: string | null;
  quote?: string; author?: string; context?: string | null; url?: string; caption?: string; album?: string;
};
export type LiveBlock = Block & { feed?: FeedItem[] };
export type LiveContent = { summary: string; look?: PageContent["look"]; color?: string; moved?: PageContent["moved"]; blocks: LiveBlock[] };

export type PublicPage = {
  slug: string; title: string; section: string | null; seoTitle: string | null; seoDescription: string | null; ogImage: string | null;
  siblings: { slug: string; title: string }[]; content: LiveContent;
};

export type User = {
  id: string; name: string; email: string; roleNames: string[]; mustChangePassword: boolean; mustEnrolMfa: boolean; mfaEnabled: boolean; permissions: string[];
  unread: number; notifications: { id: string; title: string; body: string; readAt: string | null }[];
};
export type Me = { user: User | null; demo: { key: string; label: string }[] };

export type EditorView = {
  page: {
    id: string; slug: string; title: string; section: string | null; status: string; updatedAt: string; publishAt: string | null;
    ogImage: string | null; seoTitle: string | null; seoDescription: string | null; draft: PageContent;
    revisions: { id: string; note: string; createdBy: string; createdAt: string }[];
  };
  review: "NONE" | "IN_REVIEW" | "APPROVED" | "CHANGES_REQUESTED";
  images: { url: string; alt: string }[];
  preview: LiveContent;
};

export type Field = {
  name: string; label: string; type: "text" | "textarea" | "number" | "money" | "date" | "datetime" | "month" | "select" | "checkbox" | "relation" | "email";
  required?: boolean; list?: boolean; filter?: boolean; help?: string; options?: string[]; readOnly?: boolean;
};
export type ResourceMeta = { key: string; title: string; singular: string; canEdit: boolean; canAssign: boolean; searchable: boolean; dated: boolean; exportable: boolean; canCreate: boolean; canRemove: boolean; fields: Field[] };
export type Options = Record<string, { id: string; label: string }[]>;
export type Row = Record<string, unknown> & { id: string };

// Version timeline and publishing schedule.
export type VersionStatus = "DRAFT" | "IN_REVIEW" | "APPROVED" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED" | "CANCELLED" | "FAILED";
export type VersionRow = {
  pageId: string; page: string; slug: string; version: number; revisionId: string; status: VersionStatus; live: boolean; current: boolean;
  createdAt: string; createdBy: string; modifiedAt: string; modifiedBy: string; scheduledAt: string | null; publishedAt: string | null; releaseId: string | null;
};
export type ReleaseRow = {
  id: string; pageId: string; page: string; revisionId: string; version: number | null; kind: "SCHEDULED" | "NOW"; status: "PENDING" | "PUBLISHED" | "CANCELLED" | "FAILED";
  runAt: string; publishedAt: string | null; attempts: number; lastError: string | null; createdBy: string; updatedBy: string | null;
};
export type VersionOverview = {
  pages: { id: string; title: string; slug: string; live: VersionRow | null; latest: VersionRow | null; next: VersionRow | null }[];
  timeline: VersionRow[]; total: number; pageNumber: number; size: number; authors: string[];
  upcoming: ReleaseRow[]; published: ReleaseRow[]; problems: ReleaseRow[];
  items: { kind: "news" | "events"; id: string; title: string; at: string; willPublish: boolean }[];
};
export type CalendarItem = { at: string; kind: "page" | "news" | "event"; title: string; version: number | null; status: string; revisionId: string | null; itemId: string };
export type VersionDetail = VersionRow & {
  title: string; preview: LiveContent; otherSchedule: { runAt: string; version: number | null } | null;
  entries: { id: string; note: string; createdBy: string; createdAt: string; updatedAt: string | null }[];
  releases: Omit<ReleaseRow, "page" | "version">[];
  versions: { version: number; revisionId: string; status: VersionStatus }[];
  activity: { id: string; action: string; userName: string | null; at: string }[];
};

// Dashboard.
export type Overview = {
  counts: { pages: number; drafts: number; news: number; events: number; enquiries: number };
  waiting: { id: string; title: string; by: string; at: string }[];
  recent: { id: string; createdAt: string; note: string; createdBy: string; page: { title: string } }[];
  upcoming: { id: string; revisionId: string; runAt: string; createdBy: string; page: string }[];
  latest: { id: string; revisionId: string; publishedAt: string; createdBy: string; page: string }[];
};
export type PageCard = { id: string; slug: string; title: string; section: string | null; status: string; updatedAt: string; updatedBy: string | null; thumb: string | null; live: boolean };
