import { renderHook, waitFor } from "@testing-library/react";
import { vi } from "vitest";

import { CollectionApi } from "@sdk/collection-api";
import { ConceptsApi } from "@sdk/concepts-api";

import { createQueryClientWrapper } from "../testing/query-client.testing";
import { useCollectionExportSizes, useConceptExportSizes } from "./useExportSizes";

vi.mock("@sdk/concepts-api", () => ({ ConceptsApi: { getConceptExportSizes: vi.fn() } }));
vi.mock("@sdk/collection-api", () => ({ CollectionApi: { getCollectionExportSizes: vi.fn() } }));

const SIZES = { ods: 1, odtLg1: 2, odtLg2: 3, odtWithConcepts: 4 };

describe("export size estimates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("estimates the export of the selected concepts", async () => {
    vi.mocked(ConceptsApi.getConceptExportSizes).mockResolvedValue(SIZES);

    const { result } = renderHook(() => useConceptExportSizes(["c1"]), {
      wrapper: createQueryClientWrapper(),
    });

    await waitFor(() => expect(result.current).toEqual(SIZES));
    expect(ConceptsApi.getConceptExportSizes).toHaveBeenCalledWith(["c1"]);
  });

  it("estimates the export of the selected collections", async () => {
    vi.mocked(CollectionApi.getCollectionExportSizes).mockResolvedValue(SIZES);

    const { result } = renderHook(() => useCollectionExportSizes(["a", "b"]), {
      wrapper: createQueryClientWrapper(),
    });

    await waitFor(() => expect(result.current).toEqual(SIZES));
    expect(CollectionApi.getCollectionExportSizes).toHaveBeenCalledWith(["a", "b"]);
  });

  it("asks nothing while nothing is selected", () => {
    const { result } = renderHook(() => useConceptExportSizes([]), {
      wrapper: createQueryClientWrapper(),
    });

    expect(result.current).toBeUndefined();
    expect(ConceptsApi.getConceptExportSizes).not.toHaveBeenCalled();
  });

  it("leaves the size unknown when the estimate fails", async () => {
    vi.mocked(ConceptsApi.getConceptExportSizes).mockRejectedValue(new Error("boom"));

    const { result } = renderHook(() => useConceptExportSizes(["c1"]), {
      wrapper: createQueryClientWrapper(),
    });

    await waitFor(() => expect(ConceptsApi.getConceptExportSizes).toHaveBeenCalled());
    expect(result.current).toBeUndefined();
  });
});
