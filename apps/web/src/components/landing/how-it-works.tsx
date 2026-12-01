import { useTranslation } from "react-i18next";
import { Stamp } from "@/components/common/stamp";
import { formatBRL } from "@/lib/format";

/** "Three taps to dinner": the three steps, each with a small sample card. */
export function HowItWorks() {
  const { t, i18n } = useTranslation();
  const brl = (cents: number) => formatBRL(cents, i18n.language);

  return (
    <section id="how" className="sec how" aria-labelledby="how-title">
      <div className="wrap">
        <div className="sec__head">
          <h2 id="how-title">{t("home.how.title")}</h2>
          <p>{t("home.how.lead")}</p>
        </div>
        <ol className="steps">
          <li className="step">
            <Stamp className="step__stamp">
              <span aria-hidden="true">一</span>
            </Stamp>
            <h3>{t("home.how.city.title")}</h3>
            <p>{t("home.how.city.text")}</p>
            <div className="step__pic" aria-hidden="true">
              <div className="mini">
                <span className="mini__pill mini__pill--on">São Paulo</span>
                <span className="mini__pill">Rio de Janeiro</span>
                <div className="mini__row">
                  <span>Brás, Rua dos Pinheiros 100</span>
                  <span className="text-ink-muted">
                    {t("restaurants.change")}
                  </span>
                </div>
              </div>
            </div>
          </li>
          <li className="step">
            <Stamp tone="violet" className="step__stamp">
              <span aria-hidden="true">二</span>
            </Stamp>
            <h3>{t("home.how.cart.title")}</h3>
            <p>{t("home.how.cart.text")}</p>
            <div className="step__pic" aria-hidden="true">
              <div className="mini">
                <div className="mini__row">
                  <b>2× Nacho Guacamole</b>
                  <span className="num">{brl(3800)}</span>
                </div>
                <div className="mini__row">
                  <span className="text-ink-muted">{t("home.how.note")}</span>
                </div>
                <div className="mini__row">
                  <b>1× Nacho</b>
                  <span className="num">{brl(1900)}</span>
                </div>
                <div className="mini__row mini__row--total">
                  <b>{t("order.total")}</b>
                  <b className="num">{brl(6250)}</b>
                </div>
              </div>
            </div>
          </li>
          <li className="step">
            <Stamp tone="ramune" className="step__stamp">
              <span aria-hidden="true">三</span>
            </Stamp>
            <h3>{t("home.how.runs.title")}</h3>
            <p>{t("home.how.runs.text")}</p>
            <div className="step__pic" aria-hidden="true">
              <div className="mini">
                <div className="mini__row">
                  <b>{t("order.status.out_for_delivery")}</b>
                  <span className="num text-ink-muted">19:21</span>
                </div>
                <div className="bar">
                  <i />
                </div>
                <div className="mini__row">
                  <span className="text-ink-muted">
                    Los Sombreros → Pinheiros
                  </span>
                </div>
              </div>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}
