import { Fragment } from "react";

/** A heading whose words can arrive one after another. The text itself reads exactly as written. */
export const Words = ({ text }: { text: string }) => (
  <>{text.split(" ").map((word, i) => <Fragment key={i}>{i > 0 && " "}<span className="word" style={{ "--i": i } as React.CSSProperties}>{word}</span></Fragment>)}</>
);
