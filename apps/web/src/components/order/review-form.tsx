import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { reviewInputSchema, type ReviewInput } from "@shiba/shared";
import { orderQuery, restaurantQuery } from "@/api/queries";
import { Stars } from "@/components/common/stars";
import type { OrderView } from "@/components/order/types";
import { Button } from "@/components/ui/button";
import { api, ApiError, unwrap } from "@/lib/api";
import { imageUrl } from "@/lib/image";

/** Thanks state after reviewing: icon, stars, comment and date. */
export function YourReview({
  review,
}: {
  review: NonNullable<OrderView["review"]>;
}) {
  const { t, i18n } = useTranslation();
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" });
  return (
    <section className="review" aria-labelledby="review-thanks">
      <div className="done">
        <img src={imageUrl("brand/shiba-icon.svg")} alt="" />
        <div className="min-w-0">
          <h2 id="review-thanks">{t("review.thanks")}</h2>
          <Stars value={review.rating} className="done__stars" />
          {review.comment && <p className="done__comment">{review.comment}</p>}
          <time dateTime={review.createdAt}>
            {date.format(new Date(review.createdAt))}
          </time>
        </div>
      </div>
    </section>
  );
}

/** Wine card with the star radiogroup and an optional comment. */
export function ReviewForm({
  publicId,
  restaurant,
}: {
  publicId: string;
  restaurant: OrderView["restaurant"];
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
          queryKey: restaurantQuery(restaurant.id).queryKey,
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
      className="review"
      aria-labelledby="review-title"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <h2 id="review-title">{t("review.title", { name: restaurant.name })}</h2>
      <p>{t("review.hint")}</p>
      <form.Field name="rating">
        {(field) => {
          const ratingMissing = field.state.meta.errors.length > 0;
          return (
            <fieldset
              aria-describedby={
                ratingMissing ? "review-rating-error" : undefined
              }
            >
              <legend id="review-rating-label">{t("review.rating")}</legend>
              <div
                role="radiogroup"
                aria-labelledby="review-rating-label"
                className="stars"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <label
                    key={n}
                    className="star"
                    data-on={n <= field.state.value}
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
                    <StarIcon />
                  </label>
                ))}
              </div>
              {ratingMissing && (
                <p
                  id="review-rating-error"
                  role="alert"
                  className="review__msg"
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
          <div className="review__field">
            <label htmlFor="review-comment">{t("review.comment")}</label>
            <textarea
              id="review-comment"
              maxLength={500}
              placeholder={t("review.commentPlaceholder")}
              value={field.state.value ?? ""}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>
      {alreadyReviewed && (
        <p role="status" className="review__msg">
          {t("review.alreadyReviewed")}
        </p>
      )}
      {submit.isError && !alreadyReviewed && (
        <p role="alert" className="review__msg">
          {t("review.error")}
        </p>
      )}
      <Button
        type="submit"
        variant="shu"
        size="lg"
        className="review__go"
        disabled={submit.isPending}
      >
        {submit.isPending ? t("review.submitting") : t("review.submit")}
      </Button>
    </form>
  );
}

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
    </svg>
  );
}
