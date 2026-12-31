"use client";
// The parts a visitor plays with: the greeting at the door, what a child loves, and the four houses.
import Image from "next/image";
import { useState } from "react";
import { ArrowRight, Check, GraduationCap, Heart, Users } from "lucide-react";
import Link from "@nws/shared/components/site-link";
import s from "./welcome.module.css";

const VISITORS = [
  { key: "parent", label: "I am a parent", icon: Heart, img: "little-readers", line: "Admissions, fees, transport and a visit, all in one place.", links: [["Admissions", "/admissions"], ["Fee structure", "/fee-structure"], ["Book a school visit", "/school-visit"], ["Transportation", "/transportation"]] },
  { key: "student", label: "I am a student", icon: GraduationCap, img: "basketball-court", line: "See what happens after the last bell.", links: [["Life beyond class", "/beyond-academics"], ["Events", "/events"], ["Gallery", "/gallery"], ["Achievements", "/achievements"]] },
  { key: "guest", label: "I am just exploring", icon: Users, img: "multipurpose-hall", line: "Get to know the school and its campus.", links: [["About the school", "/about"], ["The campus", "/facilities"], ["News", "/news"], ["Contact us", "/contact"]] },
];

/** Three photographs side by side; the one pointed at or tapped opens up and shows where to go. */
export function Greeting() {
  const [open, setOpen] = useState("parent");
  return (
    <div data-still>
      <h2 id="greeting" className="display text-center text-4xl sm:text-6xl">Who is visiting today?</h2>
      <p className="mt-3 text-center text-white/80">Choose yourself and we will show you the way.</p>
      <div className={s.doors}>
        {VISITORS.map(({ key, label, icon: Icon, img, line, links }) => (
          <div key={key} data-open={open === key} className={s.door} onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(key)}>
            <Image src={`/school/${img}.webp`} alt="" fill sizes="(min-width: 768px) 60vw, 100vw" />
            <button type="button" aria-expanded={open === key} onClick={() => setOpen(key)} className={s.knock}>
              <span aria-hidden className={s.badge}><Icon size={26} /></span>
              <span className="display text-2xl sm:text-3xl">{label}</span>
            </button>
            {open === key && (
              <div className={s.inside}>
                <p className={s.fly} style={{ "--i": 0 } as React.CSSProperties}>{line}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {links.map(([name, href], i) => (
                    <li key={href} className={s.fly} style={{ "--i": i + 1 } as React.CSSProperties}>
                      <Link href={href} className={s.way}>{name}<ArrowRight size={16} aria-hidden /></Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const LOVES = [
  { key: "Sports", emoji: "⚽", photos: ["basketball-court", "football-team", "skating", "cricket-nets"] },
  { key: "Dance and music", emoji: "🎵", photos: ["kathak", "music-band", "annual-classical", "stage-choir"] },
  { key: "Science", emoji: "🔬", photos: ["science-lab", "science-practical", "globe-study", "smart-board"] },
  { key: "Books and brain games", emoji: "♟️", photos: ["library-reading", "chess-room", "group-study", "quiz-winners"] },
  { key: "Yoga and fitness", emoji: "🧘", photos: ["yoga-room", "yoga-display", "karate-arnav", "drill"] },
];

export function Loves() {
  const [picked, setPicked] = useState<string[]>(["Sports"]);
  const toggle = (key: string) => setPicked((now) => (now.includes(key) ? now.filter((k) => k !== key) : [...now, key]));
  const chosen = LOVES.filter((l) => picked.includes(l.key));
  // One photo from each choice in turn, eight at most, so that every choice is seen.
  const photos = [0, 1, 2, 3].flatMap((n) => chosen.map((l) => ({ name: l.photos[n], of: l.key }))).slice(0, 8);
  return (
    <div data-still>
      <div role="group" aria-label="What does your child love?" className="flex flex-wrap justify-center gap-3">
        {LOVES.map((l) => (
          <button key={l.key} type="button" aria-pressed={picked.includes(l.key)} onClick={() => toggle(l.key)} className={s.love}>
            <span aria-hidden className="text-2xl">{l.emoji}</span>{l.key}{picked.includes(l.key) && <Check size={18} aria-hidden />}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-6 text-center text-white/80">
        {chosen.length === 0 ? "Choose something your child enjoys." : `${chosen.length} chosen. Here is a glimpse of it at Neoteric.`}
      </p>
      <ul className="mt-6 grid min-h-48 grid-cols-2 gap-4 lg:grid-cols-4">
        {photos.map((photo, i) => (
          <li key={photo.name} className={s.deal} style={{ "--i": i, "--turn": `${i % 2 ? 2.5 : -2.5}deg` } as React.CSSProperties}>
            <Image src={`/school/${photo.name}.webp`} alt={`${photo.of} at school`} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
          </li>
        ))}
      </ul>
    </div>
  );
}

// Names and mottos as they stand on the school's own house flags.
const HOUSES = [
  { name: "Agni", motto: "Brave Never Fall", img: "house-agni", colour: "#d62027" },
  { name: "Jal", motto: "Grace in Glory", img: "house-jal", colour: "#0d74bb" },
  { name: "Prithvi", motto: "Truth is Triumphant", img: "house-prithvi", colour: "#156c3d" },
  { name: "Vaayu", motto: "Character & Dignity", img: "house-vaayu", colour: "#fbb416" },
];

export function Houses() {
  const [picked, setPicked] = useState<number | null>(null);
  const house = picked === null ? null : HOUSES[picked];
  return (
    <div data-still>
      <div role="group" aria-label="Choose a house to cheer for" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {HOUSES.map((h, i) => (
          <button key={h.name} type="button" aria-label={`${h.name} house`} aria-pressed={picked === i} onClick={() => setPicked(i)} className={s.flag} style={{ "--shade": h.colour } as React.CSSProperties}>
            <Image src={`/school/${h.img}.webp`} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
          </button>
        ))}
      </div>
      <div aria-live="polite" className="min-h-40 pt-8 text-center">
        {house ? (
          <div key={house.name} className={s.cheer} style={{ "--shade": house.colour } as React.CSSProperties}>
            <p className="display text-4xl font-bold uppercase sm:text-6xl">Go {house.name}!</p>
            <p className="mt-2 text-lg italic text-white/80">“{house.motto}”</p>
            <span aria-hidden>
              {Array.from({ length: 40 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 10) * 0.09}s`, background: i % 3 ? house.colour : "var(--color-brand)" }} />)}
            </span>
          </div>
        ) : <p className="text-white/80">Tap a flag and cheer for your house.</p>}
      </div>
    </div>
  );
}
