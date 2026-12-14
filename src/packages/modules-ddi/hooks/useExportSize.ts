import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import { enrichDataWithCodeLists } from "../physical-instances/pages/view/enrichDataWithCodeLists";
import type { PhysicalInstanceResponse } from "../physical-instances/types/api";

export const useExportSize = (data: PhysicalInstanceResponse) => {
  const queryClient = useQueryClient();
  const [size, setSize] = useState<number>();

  const measure = useCallback(async () => {
    try {
      const enrichedData = await enrichDataWithCodeLists(queryClient, data);
      setSize(new Blob([JSON.stringify(enrichedData, null, 2)]).size);
    } catch {
      setSize(undefined);
    }
  }, [queryClient, data]);

  return { size, measure };
};
