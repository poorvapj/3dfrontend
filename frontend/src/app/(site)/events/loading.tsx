import { Skeleton } from "@nws/shared/components/skeleton";
// Only on routes without a 404 case: a loading boundary would turn their 404 status into 200.
export default function Loading() {
  return <div className="shell py-12"><Skeleton /></div>;
}
