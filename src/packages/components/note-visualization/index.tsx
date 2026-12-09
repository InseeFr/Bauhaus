import { useTranslation } from "react-i18next";

import { ExplanatoryNote, SecondaryLanguageExplanatoryNote } from "@components/explanatory-note";
import { Row } from "@components/layout";

import { componentsI18n } from "../i18n";

interface NoteVizualizationTypes {
  params: any[];
  secondLang: boolean;
  md?: boolean;
}

const withSuffix = (title: string, suffix?: string) => (suffix ? `${title} (${suffix})` : title);

export const NoteVisualization = ({ params, secondLang, md }: Readonly<NoteVizualizationTypes>) => {
  const { t } = useTranslation("translation", { i18n: componentsI18n });

  return params
    .filter((note) => !!note.lg1 || note.showEmptyLg1)
    .map((note: any, i) => (
      <Row key={`note-visualization-${i}`}>
        <ExplanatoryNote
          text={note.lg1}
          title={withSuffix(t(note.title, { lng: "fr" }), note.titleSuffixLg1)}
          alone={!secondLang}
          md={md}
          allowEmpty={note.showEmptyLg1}
        />
        {secondLang && (
          <SecondaryLanguageExplanatoryNote
            text={note.lg2}
            title={withSuffix(t(note.title, { lng: "en" }), note.titleSuffixLg2)}
            alone={false}
            md={md}
            allowEmpty={note.showEmptyLg2}
          />
        )}
      </Row>
    ));
};
