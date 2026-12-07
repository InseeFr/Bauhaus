import { useTranslation } from "react-i18next";
import { useParams } from "react-router";

import { LoadingErrorBloc } from "@components/errors-bloc";
import { Loading } from "@components/loading";

import { useSeries } from "@utils/hooks/series";
import { useGoBack } from "@utils/hooks/useGoBack";
import { useTitle } from "@utils/hooks/useTitle";

import { useSeriesGroup } from "../../../hooks/useSeriesGroups";
import { SeriesGroupEdition } from "./components/SeriesGroupEdition";

export const Component = () => {
  const { t } = useTranslation();

  const { id } = useParams();

  const goBack = useGoBack();

  const { data: group, error: groupError } = useSeriesGroup(id);

  const { data: series, error: seriesError } = useSeries();

  useTitle(
    t("common.seriesGroupsTitle") + " - " + t("common.operationsTitle"),
    group?.prefLabelLg1,
  );

  const loadError = groupError ?? seriesError;

  if (loadError) return <LoadingErrorBloc error={loadError} />;

  if ((id && !group) || !series) return <Loading />;

  return <SeriesGroupEdition key={id} group={group} series={series} goBack={goBack} />;
};
