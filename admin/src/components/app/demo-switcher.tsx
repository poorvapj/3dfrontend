import { UserRound } from "lucide-react";
import { ApiButton } from "@nws/shared/components/form";

/** Shown only when the API says demo switching is on (development with DEMO_SWITCHER=1). */
export function DemoSwitcher({ accounts }: { accounts: { key: string; label: string }[] }) {
  if (!accounts.length) return null;
  return (
    <div className="border-b border-line py-2">
      <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted">Switch account</p>
      {accounts.map((a) => <ApiButton key={a.key} path="/auth/switch" body={{ account: a.key }} reload="home" label={<><UserRound size={15} aria-hidden />{a.label}</>} className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm hover:bg-paper" />)}
    </div>
  );
}
