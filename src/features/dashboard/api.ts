import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { dashboardSummaryResponseSchema, type DashboardRange } from "@/features/dashboard/schemas";
import { apiClient } from "@/lib/api-client";

export const dashboardApi = {
  summary: async (range: DashboardRange, signal?: AbortSignal) =>
    (
      await apiClient.get("/dashboard/summary", {
        query: { range },
        schema: dashboardSummaryResponseSchema,
        signal,
      })
    ).data,
};

export const dashboardKeys = {
  all: ["dashboard"] as const,
  summary: (range: DashboardRange) => [...dashboardKeys.all, "summary", range] as const,
};

export const dashboardQueries = {
  summary: (range: DashboardRange) =>
    queryOptions({
      queryKey: dashboardKeys.summary(range),
      queryFn: ({ signal }) => dashboardApi.summary(range, signal),
      // Switching the range keeps the old figures on screen (dimmed) instead of flashing skeletons.
      placeholderData: keepPreviousData,
    }),
};
