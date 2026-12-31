import { cookies } from "next/headers";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { AdmissionPopup } from "@/components/site/admission-popup";
import { Splash } from "@/components/site/splash";
import { getLayout } from "@nws/shared/lib/server-api";
import { designCss } from "@nws/shared/builder";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { nav, settings: s, popup, design } = await getLayout();
  const theme = designCss(design);
  const splash = !(await cookies()).has("nws_splash");
  return (
    <>
      {theme && <style dangerouslySetInnerHTML={{ __html: theme }} />}
      {splash && <Splash name={s.schoolName} />}
      <Header nav={nav} s={s} />
      <main id="main">{children}</main>
      <Footer nav={nav} s={s} />
      {popup && <AdmissionPopup s={s} session={popup.session} classes={popup.classes} delay={splash ? 1800 : 800} />}
    </>
  );
}
