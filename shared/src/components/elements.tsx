// How each builder element looks. The editor canvas and the public website both use this file.
import Link from "./site-link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { nodeCss, type ElementType, type Node } from "../builder";
import { youtubeId } from "../lib/youtube";
import { Counter } from "./counter";
import { Gallery } from "./gallery";
import { Img } from "./img";
import { VideoFrame } from "./media";
import { PublicForm } from "./public-form";
import { Carousel } from "./showcase";

/** Bold, italic, links and lists written as plain text. Nothing is ever treated as HTML. */
function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\((?:\/(?!\/)|https:\/\/|mailto:|tel:)[^)\s]*\))/).map((part, n) => {
    const linked = part.match(/^\[([^\]]+)\]\((.+)\)$/);
    if (linked) return <Link key={n} href={linked[2]} className="underline">{linked[1]}</Link>;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={n}>{part.slice(2, -2)}</strong>;
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) return <em key={n}>{part.slice(1, -1)}</em>;
    return part;
  });
}
export function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n{2,}/).filter(Boolean).map((para, n) => {
        const lines = para.split("\n");
        return lines.every((l) => l.startsWith("- "))
          ? <ul key={n} className="my-3 list-disc pl-6">{lines.map((l, m) => <li key={m}>{inline(l.slice(2))}</li>)}</ul>
          : <p key={n} className="my-3 whitespace-pre-line leading-[1.8] first:mt-0 last:mb-0">{inline(para)}</p>;
      })}
    </>
  );
}

const CLASS: Record<ElementType, string> = {
  Section: "py-14 sm:py-20", Container: "flex min-w-0 flex-col gap-6", Heading: "display text-4xl leading-tight", Text: "min-w-0",
  Image: "min-w-0", Video: "min-w-0", Button: "", Card: "min-w-0 overflow-hidden", Slider: "min-w-0", Testimonial: "min-w-0 border-t-2 border-brand pt-5",
  Counter: "text-center", Gallery: "min-w-0", Accordion: "min-w-0 border-t border-current/15", Form: "min-w-0", Nav: "min-w-0", Divider: "py-3", Spacer: "h-12", Component: "",
};

type Props = {
  node: Node;
  /** The element's own children, already rendered. */
  children?: React.ReactNode;
  /** Extra attributes and overlays used only by the editor canvas. */
  root?: React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> };
  overlay?: React.ReactNode;
  editing?: boolean;
};

export function ElementView({ node, children, root, overlay, editing }: Props) {
  const p = node.props;
  const css = nodeCss(node, editing);
  const Tag = (node.type === "Section" ? "section" : node.type === "Heading" ? (p.level ?? "h2") : node.type === "Nav" ? "nav" : "div") as "div";
  const items = p.items ?? [];
  const empty = (what: string) => editing && <p className="rounded border border-dashed border-current/30 p-4 text-center text-sm opacity-60">{what}</p>;
  let body: React.ReactNode = null;
  switch (node.type) {
    // The editor's drop area is itself the element's box (see the canvas), so it passes through here.
    case "Section": body = editing ? children : <div className="shell">{children}</div>; break;
    case "Container": body = children; break;
    case "Heading": body = p.text || empty("Heading"); break;
    case "Text": body = p.text ? <RichText text={p.text} /> : empty("Write some text"); break;
    case "Image": body = p.image ? <Img src={p.image} alt={p.alt ?? ""} sizes="(min-width: 1024px) 60vw, 100vw" className="h-auto w-full" /> : empty("Choose a photo"); break;
    case "Video": body = p.href && youtubeId(p.href) ? <VideoFrame url={p.href} title={p.title ?? "Video"} poster={p.image || undefined} /> : empty("Paste a YouTube link"); break;
    case "Button": {
      const look = p.sub === "outline" ? "btn border-current px-6 py-3" : p.sub === "link" ? "link-more" : "btn-primary px-7 py-3.5";
      body = <Link href={p.href || "#"} className={look}>{p.text || "Button"}<ArrowRight size={16} aria-hidden /></Link>;
      break;
    }
    case "Card": body = (
      <article className="h-full">
        {p.image && <Img src={p.image} alt={p.alt ?? ""} sizes="(min-width: 1024px) 33vw, 100vw" className="aspect-[4/3] w-full object-cover" />}
        <h3 className="display mt-4 text-2xl leading-snug">{p.href ? <Link href={p.href} className="underline-grow">{p.title}</Link> : p.title}</h3>
        {p.text && <div className="mt-2 text-sm opacity-80"><RichText text={p.text} /></div>}
      </article>
    ); break;
    case "Slider": body = items.length ? <Carousel items={items} label={p.title || "Photos"} /> : empty("Add slides"); break;
    case "Testimonial": body = (
      <figure>
        <blockquote className="display text-2xl leading-snug">“{p.text}”</blockquote>
        <figcaption className="mt-4 flex items-center gap-3 text-sm opacity-75">
          {p.image && <Img src={p.image} alt="" sizes="3rem" className="size-12 rounded-full object-cover" />}
          <span>{p.title}{p.sub && `, ${p.sub}`}</span>
        </figcaption>
      </figure>
    ); break;
    case "Counter": body = <><p className="display text-6xl font-light">{editing ? p.title : <Counter value={p.title ?? ""} />}</p><p className="mt-2 opacity-80">{p.text}</p></>; break;
    case "Gallery": body = items.some((i) => i.image)
      ? <Gallery layout="grid" items={items.filter((i) => i.image).map((i, n) => ({ id: `${p.id}-${n}`, url: i.image, caption: i.title, album: "" }))} />
      : empty("Add photos"); break;
    case "Accordion": body = items.length ? items.map((i, n) => (
      <details key={n} className="group border-b border-current/15">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold">{i.title}<ChevronDown size={18} aria-hidden className="shrink-0 transition-transform group-open:rotate-180" /></summary>
        <div className="pb-4 text-sm opacity-80"><RichText text={i.text} /></div>
      </details>
    )) : empty("Add questions"); break;
    case "Form": body = <PublicForm kind={p.form ?? "contact"} />; break;
    case "Nav": body = <ul className="flex flex-wrap justify-center gap-x-8 gap-y-2">{items.map((i, n) => <li key={n}><Link href={i.href || "#"} className="text-xs font-semibold uppercase tracking-[0.16em] hover:text-brand">{i.title}</Link></li>)}</ul>; break;
    case "Divider": body = <hr className="border-current/20" />; break;
    case "Component": body = empty("Saved component"); break;
  }
  return (
    <>
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
      <Tag {...(root as object)} className={`n-${p.id} ${CLASS[node.type]} ${overlay || editing ? "relative" : ""} ${root?.className ?? ""}`}>
        {body}
        {overlay}
      </Tag>
    </>
  );
}

/** The saved tree, as visitors receive it. */
export function ElementTree({ nodes }: { nodes: Node[] }) {
  return nodes.map((node) => (
    <ElementView key={node.props.id} node={node}>{node.props.content && <ElementTree nodes={node.props.content} />}</ElementView>
  ));
}
