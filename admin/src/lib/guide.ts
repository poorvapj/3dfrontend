/** One plain sentence for each kind of content: what it is, and where visitors see it. */
export const GUIDE: Record<string, { about: string; view: string }> = {
  news: { about: "Listed in the same order as the website: newest first. The News page shows 12 at a time and the homepage the latest 3. Drafts are at the bottom and stay hidden.", view: "/news" },
  events: { about: "Dates for the school calendar. Upcoming ones appear on the homepage and the Events page.", view: "/events" },
  gallery: { about: "Photos and videos shown in the website's gallery.", view: "/gallery" },
  faculty: { about: "Teachers and school leaders shown on the Faculty page.", view: "/faculty" },
  achievements: { about: "Prizes and honours. Those marked “Visible on website” appear on the Achievements page; the homepage shows the first four.", view: "/achievements" },
  testimonials: { about: "What parents and students say about the school.", view: "/" },
  navigation: { about: "The links in the website's top menu and footer. Change these with care.", view: "/" },
  enquiries: { about: "Messages sent by visitors. Open one, call them, then change its status.", view: "/contact" },
};
