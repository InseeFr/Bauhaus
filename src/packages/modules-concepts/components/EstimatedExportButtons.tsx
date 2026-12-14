import { ComponentProps } from "react";

import { useCollectionExportSizes, useConceptExportSizes } from "../hooks/useExportSizes";
import { ExportButtons } from "./ExportButtons";

type Props = Omit<ComponentProps<typeof ExportButtons>, "sizes"> & { ids: string[] };

export const ConceptExportButtons = ({ ids, ...props }: Readonly<Props>) => (
  <ExportButtons {...props} sizes={useConceptExportSizes(ids)} />
);

export const CollectionExportButtons = ({ ids, ...props }: Readonly<Props>) => (
  <ExportButtons {...props} sizes={useCollectionExportSizes(ids)} />
);
