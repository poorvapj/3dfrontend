import { Reveal } from "@/components/site/reveal";

// Re-mounted on every navigation, which gives each page a short fade-in and restarts the scroll effect.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}<Reveal /></div>;
}
