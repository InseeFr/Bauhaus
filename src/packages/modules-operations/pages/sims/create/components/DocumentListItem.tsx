import { ExternalLink } from "@components/link";

import { Document } from "@model/operations/document";

import { getLang } from "@utils/dictionary";

import { DocumentDownloadButton } from "../../../../components/DocumentDownloadButton";
import { isDocument } from "../../../../utils/isDocument";

export const DocumentAsideInformation = ({ document }: Readonly<{ document: Document }>) => {
  let updatedDate;
  if (document.updatedDate) {
    updatedDate = new Intl.DateTimeFormat(getLang()).format(new Date(document.updatedDate));
  }
  return <i>({[document.lang, updatedDate].filter((val) => !!val).join("-")})</i>;
};

const validateUri = (uri: string): string => {
  try {
    const url = new URL(uri, window.location.origin);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.href;
    }
    throw new Error("Invalid protocol");
  } catch {
    throw new Error("Invalid baseURI" + uri);
  }
};

export const DocumentLink = ({
  document,
  localPrefix,
  baseURI,
}: Readonly<{
  document: Document;
  localPrefix: "Lg1" | "Lg2";
  baseURI: string;
}>) => {
  if (!document.uri) {
    return null;
  }

  const label = document[`label${localPrefix}`] || document.labelLg1 || document.labelLg2;

  if (isDocument(document)) {
    const id = document.uri.substring(document.uri.lastIndexOf("/") + 1);
    return (
      <DocumentDownloadButton id={id} label={label} title={document[`description${localPrefix}`]} />
    );
  }

  validateUri(baseURI);

  return (
    <ExternalLink href={document.url} title={document[`description${localPrefix}`]}>
      {label}
    </ExternalLink>
  );
};
