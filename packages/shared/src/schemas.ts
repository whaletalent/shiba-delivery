import { z } from "zod";

export const ERROR_CODES = [
  "validation_error",
  "not_found",
  "restaurant_closed",
  "product_not_in_restaurant",
  "order_not_delivered",
  "already_reviewed",
  "invalid_transition",
  "rate_limited",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export const addressSchema = z.object({
  state: z.string().regex(/^[A-Z]{2}$/),
  city: z.string().min(1).max(80),
  neighborhood: z.string().min(1).max(80),
  street: z.string().min(1).max(120),
  number: z.string().min(1).max(10),
  cep: z.string().regex(/^\d{5}-?\d{3}$/),
  complement: z.string().max(80).optional(),
  reference: z.string().max(120).optional(),
});

export const orderInputSchema = z.object({
  restaurantId: z.number().int().positive(),
  customerName: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .pipe(z.string().min(10).max(11)),
  address: addressSchema,
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(30),
        comment: z.string().max(140).optional(),
      }),
    )
    .min(1)
    .max(50),
});

export const reviewInputSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(500).optional(),
});

export type Address = z.infer<typeof addressSchema>;
export type OrderInput = z.infer<typeof orderInputSchema>;
export type ReviewInput = z.infer<typeof reviewInputSchema>;
