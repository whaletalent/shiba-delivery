import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const searchSchema = z.object({
  city: z.string().optional(),
  category: z.string().optional(),
  q: z.string().optional(),
});

// Placeholder: the restaurant list arrives in a later task.
export const Route = createFileRoute("/restaurants/")({
  validateSearch: searchSchema,
  component: () => null,
});
