import Editor from "@uiw/react-md-editor/nohighlight";

import { sanitizeHtml } from "../../utils/sanitize-html";
import { Note } from "../note";

interface ExplanatoryNoteTypes {
  text?: string | any;
  title: string;
  alone?: boolean;
  md?: boolean;
  allowEmpty?: boolean;
}

export const ExplanatoryNote = ({
  text,
  title,
  alone,
  md,
  allowEmpty,
}: Readonly<ExplanatoryNoteTypes>) => {
  const cl = alone ? "col-12" : "col-12 lg:col-6";

  if (!text) {
    if (allowEmpty) return <Note title={title} alone={alone} allowEmpty />;
    return <div className={cl} />;
  }

  const newText = text.replace(
    /href="http:\/\/.+?\/codes\/(.+?)\/.+?\/(.+?)"/g,
    `href="${window.location.origin}/classifications/classification/$1/item/$2"`,
  );

  if (md) {
    return <Note title={title} alone={alone} text={<Editor.Markdown source={newText} />}></Note>;
  }

  return (
    <Note
      title={title}
      alone={alone}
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
