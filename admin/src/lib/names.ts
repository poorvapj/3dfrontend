/** "FOLLOW_UP" as a person would write it. */
export const statusName = (key: string) => key.charAt(0) + key.slice(1).toLowerCase().replaceAll("_", " ");
export function greeting(now = new Date()) {
  const hour = Number(now.toLocaleString("en-IN", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}
export const bytes = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
