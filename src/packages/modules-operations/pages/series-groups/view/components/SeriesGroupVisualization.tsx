import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { InseeOrganizationNotes } from "@components/business/creators-view";
import { CreationUpdateItems } from "@components/creation-update-items";
import { Row } from "@components/layout";
import { Note, SecondaryLanguageNote } from "@components/note";
import { PublicationStatusItem } from "@components/status/PublicationStatusItem";

import { SeriesGroup } from "@model/operations/series-group";

interface SeriesGroupVisualizationTypes {
  group: SeriesGroup;
  secondLang: boolean;
}

export const SeriesGroupVisualization = ({
  group,
  secondLang,
}: Readonly<SeriesGroupVisualizationTypes>) => {
  const { t } = useTranslation();

  return (
    <>
      <Row>
        <Note
          text={
            <ul>
              <CreationUpdateItems creation={group.created} update={group.modified} />
              <PublicationStatusItem
                label={t("seriesGroups.status", { lng: "fr" })}
                object={group}
                gender="male"
              />
            </ul>
          }
          title={t("app.globalInformationsTitle", { lng: "fr" })}
          alone={true}
        />
      </Row>
      <Row>
        <Note
          text={group.descriptionLg1}
          title={t("seriesGroups.description", { lng: "fr" })}
          alone={!secondLang}
          allowEmpty={true}
        />
        {secondLang && (
          <SecondaryLanguageNote
            text={group.descriptionLg2}
            title={t("seriesGroups.description", { lng: "en" })}
            alone={false}
            allowEmpty={true}
          />
        )}
      </Row>
      <Row id="creator">
        <InseeOrganizationNotes organizations={group.creator ? [group.creator] : []} />
      </Row>
      {group.contributor && group.contributor.length > 0 && (
        <Row id="contributors">
          <InseeOrganizationNotes
            organizations={group.contributor}
            title={t("common.stakeholders", { lng: "fr" })}
          />
        </Row>
      )}
      <Row id="members">
        <Note
          text={
            <ul>
              {group.series.map((series) => (
                <li key={series.id}>
                  <Link to={`/operations/series/${series.id}`}>
                    {secondLang ? (series.labelLg2 ?? series.labelLg1) : series.labelLg1}
                  </Link>
                </li>
              ))}
            </ul>
          }
          title={t("seriesGroups.members", { lng: "fr" })}
          alone={true}
          allowEmpty={true}
        />
      </Row>
    </>
  );
};
