import { DatePicker } from "@components/date-picker";
import { Row } from "@components/layout";
import { MDEditor } from "@components/rich-editor/react-md-editor";

import { classificationsI18n } from "../../../../i18n";
import { hasLanguage } from "../../../../utils/noteLanguages";

type Notes = Record<string, string | undefined>;

type Lang = "Lg1" | "Lg2";

const LANGUAGES: Record<Lang, string> = { Lg1: "fr", Lg2: "en" };

export const noteTitles: Record<string, string> = {
  definition: "item.definition",
  scopeNote: "item.scopeNote",
  coreContentNote: "item.coreContentNote",
  additionalContentNote: "item.additionalContentNote",
  exclusionNote: "item.exclusionNote",
  changeNote: "item.changeNoteLabel",
};

export const editableNoteTypes = (notes: Notes) =>
  Object.keys(noteTitles).filter(
    (noteType) => !!notes[`${noteType}Lg1Uri`] || !!notes[`${noteType}Lg2Uri`],
  );

const otherLang = (lang: Lang): Lang => (lang === "Lg1" ? "Lg2" : "Lg1");

const DateInput = ({
  label,
  id,
  value,
  onChange,
}: Readonly<{
  label: string;
  id: string;
  value?: string;
  onChange: (value?: string) => void;
}>) => (
  <div className="col-12 lg:col-6 bauhaus-form-group flex flex-column gap-1">
    <label htmlFor={id}>{label}</label>
    <DatePicker inputId={id} value={value} onChange={onChange} />
  </div>
);

const NoteLangInputs = ({
  noteType,
  lang,
  value,
  onChange,
}: Readonly<{
  noteType: string;
  lang: Lang;
  value: Notes;
  onChange: (value: Notes) => void;
}>) => {
  const key = `${noteType}${lang}`;
  const otherKey = `${noteType}${otherLang(lang)}`;
  const validFromKey = `${key}ValidFrom`;
  const validUntilKey = `${key}ValidUntil`;
  const lng = LANGUAGES[lang];

  return (
    <fieldset className="col-12 lg:col-6 item-edition__note-lang">
      <legend>{classificationsI18n.t(`item.${lang.toLowerCase()}`)}</legend>
      <div className="bauhaus-form-group">
        <label htmlFor={key}>{classificationsI18n.t(noteTitles[noteType], { lng })}</label>
        <MDEditor
          id={key}
          text={value[key] ?? ""}
          handleChange={(text?: string) => onChange({ [key]: text, [otherKey]: value[otherKey] })}
        />
      </div>
      <Row>
        <DateInput
          label={classificationsI18n.t("item.validFrom")}
          id={validFromKey}
          value={value[validFromKey]}
          onChange={(date) => onChange({ [validFromKey]: date })}
        />
        <DateInput
          label={classificationsI18n.t("item.validUntil")}
          id={validUntilKey}
          value={value[validUntilKey]}
          onChange={(date) => onChange({ [validUntilKey]: date })}
        />
      </Row>
    </fieldset>
  );
};

export const NoteInputs = ({
  noteType,
  value,
  onChange,
}: Readonly<{
  noteType: string;
  value: Notes;
  onChange: (value: Notes) => void;
}>) => (
  <Row>
    {(["Lg1", "Lg2"] as const)
      .filter((lang) => hasLanguage(value, noteType, lang))
      .map((lang) => (
        <NoteLangInputs
          key={lang}
          noteType={noteType}
          lang={lang}
          value={value}
          onChange={onChange}
        />
      ))}
  </Row>
);
