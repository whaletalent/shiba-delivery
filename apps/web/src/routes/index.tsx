import { createFileRoute } from "@tanstack/react-router";
import { Close } from "@/components/landing/close";
import { Featured } from "@/components/landing/featured";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Kitchens } from "@/components/landing/kitchens";
import { LiveOrder } from "@/components/landing/live-order";
import { PanelTeaser } from "@/components/landing/panel-teaser";
import { Ribbon } from "@/components/landing/ribbon";
import "@/components/landing/landing.css";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  return (
    <div className="landing">
      <Hero />
      <Ribbon />
      <HowItWorks />
      <Kitchens />
      <Featured />
      <LiveOrder />
      <PanelTeaser />
      <Close />
    </div>
  );
}
