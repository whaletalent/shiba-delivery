import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Slot } from "radix-ui";

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-transparent text-sm font-bold transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-3 focus-visible:outline-focus active:scale-[.97] active:duration-[140ms] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        shu: "bg-shu text-on-shu shadow-[var(--shadow-stamp)] hover:bg-shu-pressed",
        ink: "border-ink bg-transparent text-ink hover:bg-ink hover:text-surface",
        peach: "bg-peach text-wine hover:bg-white",
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40",
        outline:
          "border-border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost:
          "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 whitespace-nowrap py-2 has-[>svg]:px-3",
        xs: "h-6 whitespace-nowrap gap-1 px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 whitespace-nowrap gap-1.5 px-3 has-[>svg]:px-2.5",
        // Long pt-BR labels wrap on narrow phones instead of clipping.
        lg: "min-h-13 max-w-full px-8 py-2 text-center text-[17px] leading-tight whitespace-normal has-[>svg]:px-6",
        icon: "size-9 whitespace-nowrap",
        "icon-xs":
          "size-6 whitespace-nowrap [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 whitespace-nowrap",
        "icon-lg": "size-10 whitespace-nowrap",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
