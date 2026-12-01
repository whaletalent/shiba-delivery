import type { ReactNode } from "react";
import { imageUrl } from "@/lib/image";
import "./states.css";

type StateProps = {
  title: string;
  body: string;
  /** Usually a Link styled with buttonVariants. */
  action: ReactNode;
};

/** Red "404" box (canvas States.dc.html `.box--404`); the page's h1. */
export function NotFoundState({ title, body, action }: StateProps) {
  return (
    <section className="state state--404" aria-labelledby="state-404">
      <span className="state__big" aria-hidden="true">
        404
      </span>
      <h1 id="state-404">{title}</h1>
      <p>{body}</p>
      {action}
    </section>
  );
}

/** Peach box with the shiba (canvas States.dc.html `.box--empty`). */
export function EmptyState({ title, body, action }: StateProps) {
  return (
    <section className="state state--empty" aria-labelledby="state-empty">
      <img src={imageUrl("brand/shiba.webp")} alt="" />
      <h2 id="state-empty">{title}</h2>
      <p>{body}</p>
      {action}
    </section>
  );
}

/** Three hopping dots; still under reduced motion (global rule). */
export function HoppingDots() {
  return (
    <span className="dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}
