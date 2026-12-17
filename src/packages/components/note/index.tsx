import { ReactNode } from "react";

import { cx } from "@utils/cx";

import { Locale, useLangAttribute } from "../../application/app-context";
import { Panel } from "../panel";

interface NoteTypes {
  text?: string | any;
  title: ReactNode;
  alone?: boolean;
  allowEmpty?: boolean;
  alt?: string;
  lang?: Locale;
}

export const Note = ({
  text = "",
  title,
  alone,
  allowEmpty = false,
  alt = "",
  lang,
}: Readonly<NoteTypes>) => {
  const langAttribute = useLangAttribute(lang);

  if (!text && !allowEmpty) return null;

  const cl = alone ? "col-12" : "col-12 lg:col-6";

  return (
    <div className={cx("note", cl)} title={alt} lang={langAttribute}>
      <Panel title={title}>{text}</Panel>
    </div>
  );
};

export const SecondaryLanguageNote = (props: Readonly<Omit<NoteTypes, "lang">>) => (
  <Note {...props} lang="lg2" />
);
