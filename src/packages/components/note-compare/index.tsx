import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Select } from "@components/select-rmes";

import { ExplanatoryNote } from "../explanatory-note";
import { componentsI18n } from "../i18n";
import { Row } from "../layout";

interface CompareNotesTypes {
  version: number;
  secondLang: boolean;
  notes: any;
  buildNotes: any;
}

export const CompareNotes = ({
  secondLang,
  notes,
  version,
  buildNotes,
}: Readonly<CompareNotesTypes>) => {
  const { t } = useTranslation("translation", { i18n: componentsI18n });

  const safeVersion = Math.max(1, version);

  const [select1, setSelect1] = useState(Math.max(1, safeVersion - 1));

  const [select2, setSelect2] = useState(safeVersion);

  const options = Array.from({ length: version }, (_, index) => ({
    value: `${index + 1}`,
    label: `${index + 1}`,
  }));

  const notesVersion1 = buildNotes(notes[select1] ?? {});
  const notesVersion2 = buildNotes(notes[select2] ?? {});
  const lang = secondLang ? "lg2" : undefined;

  return (
    <div>
      <Row>
        <div className="col-12 lg:col-6 text-center">
          <Select
            options={options}
            placeholder={t("version")}
            value={select1}
            onChange={(value) => setSelect1(Number(value))}
          />
        </div>
        <div className="col-12 lg:col-6 text-center">
          <Select
            options={options}
            placeholder={t("version")}
            value={select2}
            onChange={(value) => setSelect2(Number(value))}
          />
        </div>
      </Row>
      {notesVersion2.map((n: any, i: number) => (
        <Row key={`notes-compare-${i}`}>
          <ExplanatoryNote
            text={secondLang ? notesVersion1[i]["lg2"] : notesVersion1[i]["lg1"]}
            title={t(notesVersion1[i].title)}
            alone={false}
            lang={lang}
          />
          <ExplanatoryNote
            text={secondLang ? n.lg2 : n.lg1}
            title={t(n.title)}
            alone={false}
            lang={lang}
          />
        </Row>
      ))}
    </div>
  );
};
