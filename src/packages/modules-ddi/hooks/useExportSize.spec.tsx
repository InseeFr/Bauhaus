import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";

import { enrichDataWithCodeLists } from "../physical-instances/pages/view/enrichDataWithCodeLists";
import type { PhysicalInstanceResponse } from "../physical-instances/types/api";
import { useExportSize } from "./useExportSize";

const enriched = { PhysicalInstance: [{ ID: "pi-1", Label: "Électricité" }] };

vi.mock("../physical-instances/pages/view/enrichDataWithCodeLists", () => ({
  enrichDataWithCodeLists: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(enrichDataWithCodeLists).mockResolvedValue(
    enriched as unknown as PhysicalInstanceResponse,
  );
});

const data = { PhysicalInstance: [{ ID: "pi-1" }] } as unknown as PhysicalInstanceResponse;

const renderSize = () => {
  const queryClient = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useExportSize(data), { wrapper }).result;
};

describe("useExportSize", () => {
  it("knows no size before being asked to measure", () => {
    expect(renderSize().current.size).toBeUndefined();
  });

  it("measures in bytes the DDI4 file the export would write, code lists included", async () => {
    const result = renderSize();

    await act(() => result.current.measure());

    expect(result.current.size).toBe(
      new TextEncoder().encode(JSON.stringify(enriched, null, 2)).length,
    );
  });

  it("leaves the size unknown when the code lists cannot be loaded", async () => {
    vi.mocked(enrichDataWithCodeLists).mockRejectedValue(new Error("boom"));
    const result = renderSize();

    await act(() => result.current.measure());

    expect(result.current.size).toBeUndefined();
  });
});
