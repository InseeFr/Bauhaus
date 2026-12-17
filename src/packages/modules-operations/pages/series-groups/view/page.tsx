import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";

import { CheckSecondLang } from "@components/check-second-lang";
import { ErrorBloc, LoadingErrorBloc } from "@components/errors-bloc";
import { Loading, Publishing } from "@components/loading";
import { PageTitleBlock } from "@components/page-title-block";

import { OperationsApi } from "@sdk/operations-api";

import { useSecondLang } from "@utils/hooks/second-lang";
import { useTitle } from "@utils/hooks/useTitle";

import { useInvalidateSeriesGroups, useSeriesGroup } from "../../../hooks/useSeriesGroups";
import { SeriesGroupVisualization } from "./components/SeriesGroupVisualization";
import { Menu } from "./menu";

export const Component = () => {
  const { t } = useTranslation();

  const { id } = useParams<{ id: string }>();

  const [secondLang] = useSecondLang();

  const { data: group, error: loadError } = useSeriesGroup(id);

  const invalidateSeriesGroups = useInvalidateSeriesGroups();

  const [serverSideError, setServerSideError] = useState<unknown>();

  const [publishing, setPublishing] = useState(false);

  useTitle(
    t("common.seriesGroupsTitle") + " - " + t("common.operationsTitle"),
    group?.prefLabelLg1,
  );

  const publish = useCallback(() => {
    setPublishing(true);
    OperationsApi.publishSeriesGroup(group)
      .then(() => invalidateSeriesGroups())
      .catch((error: unknown) => setServerSideError(error))
      .finally(() => setPublishing(false));
  }, [group, invalidateSeriesGroups]);

  if (loadError) return <LoadingErrorBloc error={loadError} />;

  if (!group) return <Loading />;

  if (publishing) return <Publishing />;

  return (
    <div className="container">
      <PageTitleBlock titleLg1={group.prefLabelLg1} titleLg2={group.prefLabelLg2} />
      <Menu group={group} publish={publish} />
      <ErrorBloc error={serverSideError} />
      <CheckSecondLang />
      <SeriesGroupVisualization group={group} secondLang={secondLang} />
    </div>
  );
};
