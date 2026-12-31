import Link from "next/link";
import { Badge } from "@/components/ui";

const LABELS: Record<string, string> = { DRAFT: "Draft", IN_REVIEW: "In review", APPROVED: "Approved", SCHEDULED: "Scheduled", PUBLISHED: "Published", ARCHIVED: "Archived", CANCELLED: "Cancelled", FAILED: "Failed" };
export const STATUS_OPTIONS = Object.entries(LABELS);
export const Status = ({ value }: { value: string }) => <Badge value={value} text={LABELS[value]} />;

/** Times are shown and typed in India time, whatever the computer is set to. */
export const indiaInput = (d: string | number | Date) => new Date(new Date(d).getTime() + 330 * 60_000).toISOString().slice(0, 16);
export const indiaFromNow = (ms = 0) => indiaInput(Date.now() + ms);
export const indiaDay = (d: string | number | Date) => indiaInput(d).slice(0, 10);

export function Tabs({ active }: { active: "pages" | "timeline" | "schedules" | "calendar" }) {
  const tabs = [["pages", "All pages", "/admin/versions"], ["timeline", "Version timeline", "/admin/versions?tab=timeline"], ["schedules", "Schedules", "/admin/versions?tab=schedules"], ["calendar", "Calendar", "/admin/versions/calendar"]] as const;
  return (
    <nav aria-label="Version views" className="mb-4 flex flex-wrap gap-2">
      {tabs.map(([key, label, href]) => <Link key={key} href={href} aria-current={active === key ? "page" : undefined} className={active === key ? "btn-primary" : "btn-outline"}>{label}</Link>)}
    </nav>
  );
}
