import { apiError } from "../errors";

export const validationHook = (
  result: { success: boolean; error?: { message: string } },
  c: Parameters<typeof apiError>[0],
) => {
  if (!result.success) {
    return apiError(c, 400, "validation_error", result.error!.message);
  }
};
