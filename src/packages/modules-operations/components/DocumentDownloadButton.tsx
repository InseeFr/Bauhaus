import { useMutation } from "@tanstack/react-query";
import { ComponentPropsWithoutRef } from "react";

import { LoadingOverlay } from "@components/loading-overlay";

import { GeneralApi } from "@sdk/general-api";

import { saveFileFromHttpResponse } from "@utils/files";

import "./DocumentDownloadButton.css";

type DocumentDownloadButtonProps = {
  id: string;
  label: string;
} & Omit<ComponentPropsWithoutRef<"button">, "onClick" | "type">;

export const DocumentDownloadButton = ({
  id,
  label,
  className,
  ...rest
}: Readonly<DocumentDownloadButtonProps>) => {
  const download = useMutation({
    mutationFn: (documentId: string) =>
      GeneralApi.getDocumentFile(documentId).then(saveFileFromHttpResponse),
  });

  return (
    <>
      <button
        type="button"
        className={["document-download-button", className].filter(Boolean).join(" ")}
        onClick={() => download.mutate(id)}
        disabled={download.isPending}
        {...rest}
      >
        {label}
      </button>
      {download.isPending && <LoadingOverlay textType="loading" />}
    </>
  );
};
