import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { Row } from "@components/layout";
import { Note } from "@components/note";

import { useGroupsOfSeries } from "../../../../hooks/useSeriesGroups";

export const SeriesGroupsOfSeries = ({ seriesId }: Readonly<{ seriesId: string }>) => {
  const { t } = useTranslation();

  const { data: groups = [] } = useGroupsOfSeries(seriesId);

  if (groups.length === 0) return null;

  return (
    <Row id="seriesGroups">
      <Note
        text={
          <ul>
            {groups.map((group) => (
              <li key={group.id}>
                <Link to={`/operations/series-group/${group.id}`}>{group.label}</Link>
              </li>
            ))}
          </ul>
        }
        title={t("common.seriesGroupsTitle", { lng: "fr" })}
        alone={true}
      />
    </Row>
  );
};
