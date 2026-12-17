import { useMutation, useQueryClient } from "@tanstack/react-query";

import { DDIApi } from "@sdk/ddi-api";

interface UpdatePhysicalInstanceParams {
  id: string;
  agencyId: string;
  data: {
    physicalInstanceLabel: string;
    physicalInstanceDescription?: string;
    dataRelationshipLabel: string;
    logicalRecordLabel: string;
    groupId: string;
    groupAgency: string;
    studyUnitId: string;
    studyUnitAgency: string;
  };
}

export function useUpdatePhysicalInstance() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { globalErrorToast: false },
    mutationFn: ({ id, agencyId, data }: UpdatePhysicalInstanceParams) =>
      DDIApi.patchPhysicalInstance(agencyId, id, data),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["physicalInstances"] });
      // La recherche avancée affiche le label et les parents : elle doit aussi être
      // évincée après un renommage ou un re-rattachement.
      void queryClient.invalidateQueries({ queryKey: ["physicalInstancesSearch"] });
      // La fiche d'opération liste les fichiers de ses études (préfixe : toutes les opérations).
      void queryClient.invalidateQueries({ queryKey: ["operationPhysicalInstances"] });
      // Invalider aussi le détail de la PI éditée, sinon le libellé reste
      // périmé quand on revient sur la liste puis qu'on la re-sélectionne.
      void queryClient.invalidateQueries({
        queryKey: ["physicalInstanceById", variables.agencyId, variables.id],
      });
    },
  });
}
