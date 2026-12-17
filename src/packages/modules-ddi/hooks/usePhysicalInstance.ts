import { queryOptions, useQuery } from "@tanstack/react-query";

import { DDIApi } from "@sdk/ddi-api";

import { toVariableTableData } from "../physical-instances/pages/view/toVariableTableData";
import type {
  PhysicalInstanceResponse,
  VariableTableData,
  Variable,
} from "../physical-instances/types/api";
import { itemsOfType, singleItemOfType } from "../physical-instances/types/ddi4Items";
import { pickFirstLang } from "../utils/multilingual";
import { useColecticaLangs } from "./useColecticaLangs";

function transformVariablesToTableData(
  data: PhysicalInstanceResponse,
  langs: readonly string[],
): VariableTableData[] {
  return itemsOfType(data, "Variable").map((variable: Variable) =>
    toVariableTableData(variable, langs),
  );
}

/** Lecture d'une PhysicalInstance, partagée par le hook et les préchargements (même cache). */
export const physicalInstanceQuery = (agencyId: string, id: string) =>
  queryOptions({
    queryKey: ["physicalInstanceById", agencyId, id],
    // Lecture lourde de Colectica : en cache jusqu'à son éviction après une sauvegarde.
    staleTime: Infinity,
    queryFn: () => DDIApi.getPhysicalInstance(agencyId, id),
  });

export function usePhysicalInstancesData(agencyId: string, id: string) {
  const query = useQuery(physicalInstanceQuery(agencyId, id));
  const langs = useColecticaLangs();

  const variables: VariableTableData[] = query.data
    ? transformVariablesToTableData(query.data, langs)
    : [];

  const citation = query.data
    ? singleItemOfType(query.data, "PhysicalInstance")?.Citation
    : undefined;
  const title = query.data ? (pickFirstLang(citation?.Title, langs) ?? "") : "";
  const description = pickFirstLang(citation?.DublinCoreDescription, langs) ?? "";
  const dataRelationshipName = query.data
    ? (pickFirstLang(singleItemOfType(query.data, "DataRelationship")?.Label, langs) ?? "")
    : "";

  return {
    ...query,
    variables,
    title,
    description,
    dataRelationshipName,
  };
}
