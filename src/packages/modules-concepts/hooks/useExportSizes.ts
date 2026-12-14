import { useQuery } from "@tanstack/react-query";

import { ExportSizes } from "@model/concepts/export-sizes";

import { CollectionApi } from "@sdk/collection-api";
import { ConceptsApi } from "@sdk/concepts-api";

const useExportSizes = (
  kind: string,
  ids: string[],
  fetchSizes: (ids: string[]) => Promise<ExportSizes>,
) =>
  useQuery({
    queryKey: ["exportSizes", kind, ids],
    queryFn: () => fetchSizes(ids),
    enabled: ids.length > 0,
    retry: false,
  }).data;

export const useConceptExportSizes = (ids: string[]) =>
  useExportSizes("concepts", ids, ConceptsApi.getConceptExportSizes);

export const useCollectionExportSizes = (ids: string[]) =>
  useExportSizes("collections", ids, CollectionApi.getCollectionExportSizes);
