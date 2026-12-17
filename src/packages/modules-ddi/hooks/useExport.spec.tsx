import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode, RefObject } from "react";

import type { Toast } from "@components/ui/toast";

import { DDIApi } from "@sdk/ddi-api";

import { sdkRejection } from "../../tests/sdk-rejection.testing";
import type { PhysicalInstanceResponse } from "../physical-instances/types/api";
import { useExport } from "./useExport";

vi.mock("@sdk/ddi-api", () => ({
  DDIApi: { convertToDDI3: vi.fn() },
}));

vi.mock("react-i18next", () => import("../i18n.testing"));

vi.mock("../physical-instances/pages/view/enrichDataWithCodeLists", () => ({
  enrichDataWithCodeLists: (_client: unknown, data: unknown) => Promise.resolve(data),
}));

describe("useExport", () => {
  const data = {
    PhysicalInstance: [{ Agency: "fr.insee", ID: "pi-1" }],
  } as unknown as PhysicalInstanceResponse;

  const renderExport = () => {
    const show = vi.fn();
    const toast = { current: { show } } as unknown as RefObject<Toast | null>;
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useExport(data, "Titre", toast), { wrapper });
    return { handleExport: result.current.handleExport, result, show };
  };

  it("ignore un second export DDI3 tant que le premier n'est pas terminé", async () => {
    let finishConversion: (xml: string) => void = () => {};
    vi.mocked(DDIApi.convertToDDI3)
      .mockReset()
      .mockReturnValue(
        new Promise<string>((resolve) => {
          finishConversion = resolve;
        }),
      );
    using _createObjectURL = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:export");
    using _revokeObjectURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    const { result } = renderExport();
    let firstExport: Promise<void> = Promise.resolve();
    act(() => {
      firstExport = result.current.handleExport("DDI3");
    });
    await waitFor(() => expect(DDIApi.convertToDDI3).toHaveBeenCalledTimes(1));
    await act(() => result.current.handleExport("DDI3"));

    expect(DDIApi.convertToDDI3).toHaveBeenCalledTimes(1);

    await act(async () => {
      finishConversion("<xml/>");
      await firstExport;
    });
  });

  it("signale l'export en cours jusqu'à la fin de la conversion", async () => {
    let finishConversion: (xml: string) => void = () => {};
    vi.mocked(DDIApi.convertToDDI3)
      .mockReset()
      .mockReturnValue(
        new Promise<string>((resolve) => {
          finishConversion = resolve;
        }),
      );
    using _createObjectURL = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:export");
    using _revokeObjectURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    const { result } = renderExport();
    expect(result.current.isExporting).toBe(false);

    let exportDone: Promise<void> = Promise.resolve();
    act(() => {
      exportDone = result.current.handleExport("DDI3");
    });
    await waitFor(() => expect(result.current.isExporting).toBe(true));

    await act(async () => {
      finishConversion("<xml/>");
      await exportDone;
    });
    expect(result.current.isExporting).toBe(false);
  });

  it("affiche le message du back quand la conversion DDI3 échoue", async () => {
    // Le SDK rejette un objet nu { message, status }, jamais une Error.
    vi.mocked(DDIApi.convertToDDI3).mockRejectedValue({
      message: "Conversion impossible",
      status: 400,
    });

    const { handleExport, show } = renderExport();
    await handleExport("DDI3");

    expect(show).toHaveBeenCalledWith(
      expect.objectContaining({ severity: "error", detail: "Conversion impossible" }),
    );
  });

  it("garde le toast d'erreur affiché jusqu'à sa fermeture", async () => {
    vi.mocked(DDIApi.convertToDDI3).mockRejectedValue(
      sdkRejection.text(500, "Conversion impossible"),
    );

    const { handleExport, show } = renderExport();
    await handleExport("DDI3");

    const [errorToast] = show.mock.calls[0];
    expect(errorToast).toMatchObject({ severity: "error", sticky: true });
    expect(errorToast).not.toHaveProperty("life");
  });

  it("retombe sur le message générique quand le rejet ne porte pas de message", async () => {
    vi.mocked(DDIApi.convertToDDI3).mockRejectedValue({ status: 500 });

    const { handleExport, show } = renderExport();
    await handleExport("DDI3");

    expect(show).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: "error",
        detail: "physicalInstance.view.exportErrorDetail",
      }),
    );
  });

  it("garde l'erreur affichée jusqu'à ce que l'utilisateur la ferme", async () => {
    vi.mocked(DDIApi.convertToDDI3).mockRejectedValue({ message: "Conversion impossible" });

    const { handleExport, show } = renderExport();
    await handleExport("DDI3");

    const [message] = show.mock.calls[0];
    expect(message).toMatchObject({ severity: "error", sticky: true });
    expect(message).not.toHaveProperty("life");
  });
});
