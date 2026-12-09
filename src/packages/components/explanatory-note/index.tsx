import Editor from "@uiw/react-md-editor/nohighlight";

import { Locale, useLangAttribute } from "../../application/app-context";
import { sanitizeHtml } from "../../utils/sanitize-html";
import { Note } from "../note";

interface ExplanatoryNoteTypes {
  text?: string | any;
  title: string;
  alone?: boolean;
  md?: boolean;
  allowEmpty?: boolean;
  lang?: Locale;
}

export const ExplanatoryNote = ({
  text,
  title,
  alone,
  md,
  allowEmpty,
  lang,
}: Readonly<ExplanatoryNoteTypes>) => {
  const langAttribute = useLangAttribute(lang);
  const cl = alone ? "col-12" : "col-12 lg:col-6";

  if (!text) {
    if (allowEmpty) return <Note title={title} alone={alone} allowEmpty lang={lang} />;
    return <div className={cl} lang={langAttribute} />;
  }

  const newText = text.replace(
    /href="http:\/\/.+?\/codes\/(.+?)\/.+?\/(.+?)"/g,
    `href="${window.location.origin}/classifications/classification/$1/item/$2"`,
  );

  if (md) {
    return (
      <Note
        title={title}
        alone={alone}
        lang={lang}
        text={<Editor.Markdown source={newText} />}
      ></Note>
    );
  }

  return (
    <Note
      title={title}
      alone={alone}
      lang={lang}
      text={
        <div
          dangerouslySetInnerHTML={{
            __html: sanitizeHtml(newText),
          }}
        />
      }
    ></Note>
  );
};

export const SecondaryLanguageExplanatoryNote = (
  props: Readonly<Omit<ExplanatoryNoteTypes, "lang">>,
) => <ExplanatoryNote {...props} lang="lg2" />;
