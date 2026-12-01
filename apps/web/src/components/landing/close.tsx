import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/components/ui/button";
import { imageUrl } from "@/lib/image";

/** Red closing call to action with the shiba. */
export function Close() {
  const { t } = useTranslation();
  return (
    <section className="sec close" aria-labelledby="close-title">
      <svg
        className="arcs"
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <g fill="none" stroke="#FFF5F0" strokeWidth="40">
          {[260, 380, 500, 620].map((r) => (
            <circle key={r} cx="1440" cy="700" r={r} />
          ))}
        </g>
      </svg>
      <div className="wrap close__grid">
        <div>
          <h2 id="close-title">{t("home.close.title")}</h2>
          <p>{t("home.close.lead")}</p>
          <Link
            to="/restaurants"
            className={buttonVariants({ variant: "peach", size: "lg" })}
          >
            {t("home.close.cta")}
          </Link>
        </div>
        <img src={imageUrl("illustrations/shiba-delivery.webp")} alt="" />
      </div>
    </section>
  );
}
