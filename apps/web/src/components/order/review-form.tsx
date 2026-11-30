import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { reviewInputSchema, type ReviewInput } from "@shiba/shared";
import { orderQuery, restaurantQuery } from "@/api/queries";
import { Stars } from "@/components/common/stars";
import type { OrderView } from "@/components/order/types";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError, unwrap } from "@/lib/api";

export function YourReview({
  review,
}: {
  review: NonNullable<OrderView["review"]>;
}) {
  const { t, i18n } = useTranslation();
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" });
  return (
    <section className="bg-card flex flex-col gap-1 rounded-xl border p-4">
      <h2 className="text-lg font-bold">{t("review.yourReview")}</h2>
      <Stars value={review.rating} />
      {review.comment && <p className="text-sm">{review.comment}</p>}
      <time
        dateTime={review.createdAt}
        className="text-muted-foreground text-sm"
      >
        {date.format(new Date(review.createdAt))}
      </time>
    </section>
  );
}

export function ReviewForm({
  publicId,
  restaurantId,
}: {
  publicId: string;
  restaurantId: number;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const submit = useMutation({
    mutationFn: (body: ReviewInput) =>
      unwrap(
        api.orders[":publicId"].review.$post({
          param: { publicId },
          json: body,
        }),
      ),
    onSettled: (_data, error) => {
      if (
        !error ||
        (error instanceof ApiError && error.code === "already_reviewed")
      ) {
        void queryClient.invalidateQueries({
          queryKey: orderQuery(publicId).queryKey,
        });
        void queryClient.invalidateQueries({
          queryKey: restaurantQuery(restaurantId).queryKey,
        });
      }
    },
  });

  const form = useForm({
    defaultValues: { rating: 0, comment: "" } as ReviewInput,
    validationLogic: revalidateLogic({
      mode: "submit",
      modeAfterSubmission: "change",
    }),
    validators: { onDynamic: reviewInputSchema },
    onSubmit: ({ value }) => {
      const comment = value.comment?.trim();
      submit.mutate({ rating: value.rating, ...(comment && { comment }) });
    },
  });

  const alreadyReviewed =
    submit.error instanceof ApiError &&
    submit.error.code === "already_reviewed";

  return (
    <form
      noValidate
      className="bg-card flex flex-col gap-4 rounded-xl border p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <h2 className="text-lg font-bold">{t("review.title")}</h2>
      <form.Field name="rating">
        {(field) => {
          const ratingMissing = field.state.meta.errors.length > 0;
          return (
            <fieldset
              className="flex flex-col gap-2"
              aria-describedby={
                ratingMissing ? "review-rating-error" : undefined
              }
            >
              <legend
                className="mb-1 text-sm font-medium"
                id="review-rating-label"
              >
                {t("review.rating")}
              </legend>
              <div
                role="radiogroup"
                aria-labelledby="review-rating-label"
                className="flex gap-1"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <label
                    key={n}
                    className={`cursor-pointer text-3xl leading-none has-[:focus-visible]:ring-ring/50 has-[:focus-visible]:ring-[3px] rounded ${
                      n <= field.state.value
                        ? "text-brand"
                        : "text-muted-foreground/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="rating"
                      value={n}
                      checked={field.state.value === n}
                      onChange={() => field.handleChange(n)}
                      aria-label={t("review.stars", { count: n })}
                      className="sr-only"
                    />
                    <span aria-hidden="true">★</span>
                  </label>
                ))}
              </div>
              {ratingMissing && (
                <p
                  id="review-rating-error"
                  role="alert"
                  className="text-destructive text-sm"
                >
                  {t("review.ratingRequired")}
                </p>
              )}
            </fieldset>
          );
        }}
      </form.Field>
      <form.Field name="comment">
        {(field) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor="review-comment">{t("review.comment")}</Label>
            <Textarea
              id="review-comment"
              maxLength={500}
              value={field.state.value ?? ""}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>
      {alreadyReviewed && (
        <p role="status" className="text-sm">
          {t("review.alreadyReviewed")}
        </p>
      )}
      {submit.isError && !alreadyReviewed && (
        <p role="alert" className="text-destructive text-sm">
          {t("review.error")}
        </p>
      )}
      <Button type="submit" disabled={submit.isPending}>
        {submit.isPending ? t("review.submitting") : t("review.submit")}
      </Button>
    </form>
  );
}
