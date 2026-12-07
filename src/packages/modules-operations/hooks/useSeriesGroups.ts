import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { SeriesGroup, SeriesGroupHome } from "@model/operations/series-group";

import { OperationsApi } from "@sdk/operations-api";

const SERIES_GROUPS_KEY = ["series-groups"];

export const useSeriesGroups = () =>
  useQuery<SeriesGroupHome[]>({
    queryKey: SERIES_GROUPS_KEY,
    queryFn: () => OperationsApi.getAllSeriesGroups(),
  });

export const useSeriesGroup = (id: string | undefined) =>
  useQuery<SeriesGroup>({
    queryKey: [...SERIES_GROUPS_KEY, id],
    queryFn: () => OperationsApi.getSeriesGroupById(id),
    enabled: !!id,
  });

export const useGroupsOfSeries = (seriesId: string | undefined) =>
  useQuery<SeriesGroupHome[]>({
    queryKey: [...SERIES_GROUPS_KEY, "of-series", seriesId],
    queryFn: () => OperationsApi.getGroupsOfSeries(seriesId),
    enabled: !!seriesId,
  });

export const useInvalidateSeriesGroups = () => {
  const queryClient = useQueryClient();
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: SERIES_GROUPS_KEY }),
    [queryClient],
  );
};
