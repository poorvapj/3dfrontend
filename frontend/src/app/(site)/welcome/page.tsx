import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, Phone } from "lucide-react";
import Link from "@nws/shared/components/site-link";
import { Counter } from "@nws/shared/components/counter";
import { getLayout, publicApi } from "@nws/shared/lib/server-api";
import type { PublicPage } from "@nws/shared/lib/types";
import { Pointer } from "./pointer";
import { Globe, Ring } from "./three-d";
import { ClassFinder, Sparks } from "./extras";
import { Greeting, Houses, Loves } from "./welcome-play";
import s from "./welcome.module.css";

export const metadata: Metadata = {
  title: "Welcome",
  description: "Neoteric World School, Gwalior: where curious minds grow into strong character.",
  alternates: { canonical: "/welcome" },
};

// The opening screen shows the school's own stage at night, three performances in turn.
const SLIDES = ["annual-classical", "annual-finale", "annual-ensemble"];
const ORBIT = [
  { label: "About", href: "/about" }, { label: "Academics", href: "/academics" }, { label: "Campus", href: "/facilities" },
  { label: "Beyond Academics", href: "/beyond-academics" }, { label: "Admissions", href: "/admissions" }, { label: "Gallery", href: "/gallery" },
  { label: "Events", href: "/events" }, { label: "Transportation", href: "/transportation" },
];
const RING = [
  { img: "science-lab", label: "Science lab" }, { img: "library-reading", label: "Library" }, { img: "smart-classroom", label: "Smart classroom" },
  { img: "multipurpose-hall", label: "Multipurpose hall" }, { img: "football-team", label: "Football" }, { img: "sports-day-parade", label: "Sports day" },
  { img: "stage-dance", label: "On stage" }, { img: "morning-song", label: "Morning song" }, { img: "cricket-nets", label: "Cricket" },
  { img: "sensory-play", label: "Sensory play" },
];
const STAGES = [
  { title: "Early years", text: "Play, learn, grow: Montessori, conceptual, skills and senses.", img: "kindergarten-room", href: "/curriculum", tone: "bg-brand-dark" },
  { title: "Grades III to VIII", text: "The joy of learning and a deep understanding of concepts.", img: "classroom-writing", href: "/curriculum", tone: "bg-ink" },
  { title: "Grades IX and X · ICSE", text: "A firm academic base for every option that follows.", img: "writing-focus", href: "/icse-board", tone: "bg-ink-soft" },
  { title: "Grades XI and XII · ISC", text: "Science, Commerce and Humanities streams.", img: "group-study", href: "/curriculum", tone: "bg-brand-dark" },
];

export default async function Welcome() {
  const [home, { settings, popup }] = await Promise.all([publicApi<PublicPage>("/public/pages/home"), getLayout()]);
  // The numbers are the ones the school keeps on its homepage, so they are edited in one place.
  const stats = home.content.blocks.find((b) => b.type === "stats")?.items ?? [];
  // Results come from the "Academic excellence" section of the homepage, in the school's own words.
  const results = home.content.blocks.find((b) => b.type === "mosaic" && b.href === "/achievements");
  const phone = settings.phone.split("·")[0].trim();

  return (
    <div className={s.page}>
      <Pointer />
      <div aria-hidden className={s.progress} />

      <section data-hero data-light className={s.hero}>
        {SLIDES.map((name, i) => (
          <div key={name} className={s.slide} aria-hidden>
            <Image src={`/school/${name}.webp`} alt="" fill sizes="100vw" priority={i === 0} />
          </div>
        ))}
        <div className={s.shade} />
        <div className={s.spot} />
        <div aria-hidden className={s.floor} />
        <Sparks />
        <div className={`shell pb-20 ${s.lean}`}>
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.3em] text-white/80">ICSE &amp; ISC · Gwalior · Playgroup to Grade XII</p>
          <h1 className={`display ${s.title}`}>
            <span className={s.line}><span>Curious minds.</span></span>{" "}
            <span className={s.line}><span className={s.glow}>Strong character.</span></span>{" "}
            <span className={s.line}><span className={s.outline}>Neoteric.</span></span>
          </h1>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/apply" className="btn-primary rounded-full! px-8 py-4 text-base">Apply now<ArrowRight size={18} aria-hidden /></Link>
            <Link href="/school-visit" className="btn rounded-full! border-white/50 px-8 py-4 text-base text-white backdrop-blur hover:bg-white hover:text-ink">Visit the campus</Link>
          </div>
        </div>
      </section>

      <section aria-label="Welcome" className="shell pt-20">
        <Greeting />
      </section>

      <section aria-labelledby="explore" className="shell grid items-center gap-10 pt-24 lg:grid-cols-[2fr_3fr]">
        <div>
          <h2 id="explore" className="display text-4xl sm:text-6xl">Spin our <span className="text-brand">world.</span></h2>
          <p className="mt-5 max-w-sm text-white/80">Drag the globe to turn it, then pick where you want to go.</p>
        </div>
        <Globe links={ORBIT} />
      </section>

      {stats.length > 0 && (
        <section aria-label="The school in numbers" className="shell py-24">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-4">
            {stats.map((item) => (
              <div key={item.text} className="flex flex-col-reverse border-t border-white/20 pt-5">
                <dt className="mt-3 max-w-48 text-sm text-white/80">{item.text}</dt>
                <dd className={`display ${s.number}`}><Counter value={item.title} /></dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section aria-labelledby="finder" className="shell pb-24 text-center">
        <h2 id="finder" className="display text-4xl sm:text-6xl">Which class is your <span className="text-brand">child in?</span></h2>
        <p className="mb-10 mt-4 text-white/80">Tap a class and see what is waiting for them.</p>
        <div className="text-left">
          <ClassFinder stages={STAGES} open={settings.admissionsOpen ? popup?.classes ?? [] : []} session={popup?.session ?? ""} />
        </div>
      </section>

      <section aria-labelledby="campus" className="pb-24">
        <h2 id="campus" className="display shell mb-10 text-center text-4xl sm:text-6xl">Step inside the <span className="text-brand">campus.</span></h2>
        <Ring photos={RING} />
      </section>

      <section aria-labelledby="houses" className="shell pb-8">
        <h2 id="houses" className="display mb-10 text-center text-4xl sm:text-6xl">Four houses. <span className="text-brand">Pick yours.</span></h2>
        <Houses />
      </section>

      {results && (
        <section aria-labelledby="results" className="shell py-24 text-center">
          <p aria-hidden className={`${s.glow} ${s.big} display font-bold`}>100%</p>
          <h2 id="results" className="display mt-4 text-4xl sm:text-6xl">{results.heading}</h2>
          <p className="mx-auto mt-5 max-w-2xl text-white/80">{results.body}</p>
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {results.items.filter((item) => item.image).map((item) => (
              <li key={item.image} data-still data-tilt className={`${s.tile} ${s.prize} aspect-square bg-white`}>
                <Image src={item.image} alt={item.title} fill sizes="(min-width: 1024px) 25vw, 100vw" className="object-contain!" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="loves" className="shell pb-24">
        <h2 id="loves" className="display mb-10 text-center text-4xl sm:text-6xl">What does your child <span className="text-brand">love?</span></h2>
        <Loves />
      </section>

      <div className={s.dock}>
        {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className={`${s.ringing} flex min-h-12 items-center gap-2 rounded-full bg-brand-dark px-5 text-sm font-semibold text-white`}><Phone size={18} aria-hidden />Call us</a>}
      </div>

      <section data-light className="relative isolate overflow-hidden py-32 text-center">
        <Image src="/school/students-panda.webp" alt="" fill sizes="100vw" className="-z-30 object-cover" />
        <div className={s.veil} />
        <div className={s.spot} />
        <div className="shell">
          <h2 className="display mx-auto max-w-4xl text-4xl font-bold uppercase sm:text-7xl">{settings.admissionsOpen ? settings.announcementBar || "Admissions are open" : "Come and see Neoteric"}</h2>
          <p className="mx-auto mt-5 max-w-xl text-white/80">Visit the campus, meet our admissions team, or apply online.</p>
          <Link href={settings.admissionsOpen ? "/apply" : "/contact"} className="btn-primary mt-9 rounded-full! px-10 py-4 text-base">{settings.admissionsOpen ? "Apply online" : "Contact us"}<ArrowRight size={18} aria-hidden /></Link>
        </div>
      </section>
    </div>
  );
}
