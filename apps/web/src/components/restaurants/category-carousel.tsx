import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { categoriesQuery } from "@/api/queries";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import { Skeleton } from "@/components/ui/skeleton";
import { imageUrl } from "@/lib/image";
import { cn } from "@/lib/utils";

type Props = {
  active?: string;
  onSelect: (slug: string | undefined) => void;
};

export function CategoryCarousel({ active, onSelect }: Props) {
  const { t } = useTranslation();
  const { data, isPending } = useQuery(categoriesQuery());

  if (isPending) {
    return <Skeleton className="h-24 w-full" />;
  }
  if (!data) return null;

  return (
    <Carousel opts={{ dragFree: true, align: "start" }} className="w-full">
      <CarouselContent aria-label={t("restaurants.categories")}>
        {data.map((c) => {
          const isActive = c.slug === active;
          return (
            <CarouselItem key={c.id} className="basis-auto">
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelect(isActive ? undefined : c.slug)}
                className={cn(
                  "flex w-24 flex-col items-center gap-1 rounded-lg border p-2 text-sm transition-colors",
                  isActive
                    ? "border-brand bg-brand/10 text-brand font-semibold"
                    : "hover:bg-muted",
                )}
              >
                <img
                  src={imageUrl(c.image)}
                  alt=""
                  className="size-14 rounded-full object-cover"
                />
                {c.title}
              </button>
            </CarouselItem>
          );
        })}
      </CarouselContent>
    </Carousel>
  );
}
