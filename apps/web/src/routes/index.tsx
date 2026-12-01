import { createFileRoute } from "@tanstack/react-router";
import { Close } from "@/components/landing/close";
import { Hero } from "@/components/landing/hero";
import { Kitchens } from "@/components/landing/kitchens";
import { LiveOrder } from "@/components/landing/live-order";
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
      <Kitchens />
      <LiveOrder />
      <Close />
    </div>
  );
}
