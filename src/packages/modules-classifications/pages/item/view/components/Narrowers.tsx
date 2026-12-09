import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { Row } from "@components/layout";
import { Note, SecondaryLanguageNote } from "@components/note";

interface Narrower {
  id: string;
  labelLg1: string;
  labelLg2?: string;
}

type Props = Readonly<{
  narrowers?: Narrower[];
  classificationId: string;
  secondLang: boolean;
}>;

export const Narrowers = ({ narrowers, classificationId, secondLang }: Props) => {
  const { t } = useTranslation();

  if (!narrowers || narrowers?.length === 0) {
    return null;
  }

  const narrowersLg1 = narrowers?.map((n) => (
    <li key={n.id}>
      <Link to={`/classifications/classification/${classificationId}/item/${n.id}`}>
        {`${n.id} - ${n.labelLg1}`}
      </Link>
    </li>
  ));

  let narrowersLg2: (React.JSX.Element | null)[] = [];
  if (secondLang)
    narrowersLg2 = narrowers?.map((n) =>
      n.labelLg2 ? (
        <li key={n.id}>
          <Link to={`/classifications/classification/${classificationId}/item/${n.id}`}>
            {`${n.id} - ${n.labelLg2}`}
          </Link>
        </li>
      ) : null,
    );

  const isMembersLg2 = narrowersLg2.filter((m) => m !== null).length !== 0;

  return (
    <Row>
      <Note
        text={<ul>{narrowersLg1}</ul>}
        title={t("item.narrowerItems", { lng: "fr" })}
        alone={!(secondLang && isMembersLg2)}
        allowEmpty={true}
      />
      {secondLang && isMembersLg2 && (
        <SecondaryLanguageNote
          text={<ul>{narrowersLg2}</ul>}
          title={t("item.narrowerItems", { lng: "en" })}
          alone={false}
          allowEmpty={true}
        />
      )}
    </Row>
  );
};
