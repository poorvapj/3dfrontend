/** The first admin screen a person can open, if they can open any. */
export function adminHome(permissions: string[]) {
  const has = (p: string) => permissions.includes(p);
  if (has("dashboard.view")) return "/admin";
  const screens: [string, string][] = [
    ["pages.view", "/admin/pages"], ["builder.view", "/admin/builder"], ["news.view", "/admin/r/news"], ["events.view", "/admin/r/events"], ["gallery.view", "/admin/r/gallery"],
    ["faculty.view", "/admin/r/faculty"], ["testimonials.view", "/admin/r/testimonials"], ["achievements.view", "/admin/r/achievements"], ["navigation.view", "/admin/r/navigation"],
    ["media.view", "/admin/media"], ["enquiries.view", "/admin/r/enquiries"], ["contact.view", "/admin/r/enquiries?type=CONTACT"], ["careers.view", "/admin/r/enquiries?type=CAREER"],
    ["applications.view", "/admin/applications"], ["users.view", "/admin/users"], ["roles.view", "/admin/users?tab=roles"], ["audit.view", "/admin/audit"],
  ];
  return screens.find(([p]) => has(p))?.[1];
}

/** Where a person lands after signing in. */
export function homeFor(user: { permissions: string[]; mustChangePassword?: boolean; mustEnrolMfa?: boolean }) {
  if (user.mustChangePassword) return "/account/password";
  if (user.mustEnrolMfa) return "/account/security";
  return adminHome(user.permissions) ?? "/forbidden";
}
