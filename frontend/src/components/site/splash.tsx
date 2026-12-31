"use client";
import { useEffect } from "react";
import Image from "next/image";
import css from "./splash.module.css";

/** Rendered by the server only when the visit cookie is absent, so it appears once per browser session. */
export function Splash({ name }: { name: string }) {
  useEffect(() => { document.cookie = "nws_splash=1; path=/; SameSite=Lax"; }, []);
  return (
    <div className={css.splash} aria-hidden>
      <Image src="/logo.png" alt="" width={120} height={120} priority className={css.logo} />
      <p className={css.name}>{name}</p>
      <span className={css.rule} />
    </div>
  );
}
