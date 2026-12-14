import { render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { vi } from "vitest";

import type { Sims } from "@model/Sims";

import { OperationsApi } from "@sdk/operations-api";

import { createQueryWrapper } from "../../../../hooks/queryClientWrapper.testing";
import { operationsI18n } from "../../../../i18n";
import { SimsExportSize } from "./SimsExportSize";

vi.mock("@sdk/operations-api", () => ({ OperationsApi: { getSimsExportSize: vi.fn() } }));

const SIMS = { id: "42", rubrics: {} } as unknown as Sims;
const CONFIG = { emptyMas: true, lg1: true, lg2: false, document: true };

const renderSize = () => {
  const { wrapper: QueryWrapper } = createQueryWrapper();
  return render(
    <QueryWrapper>
      <I18nextProvider i18n={operationsI18n}>
        <SimsExportSize sims={SIMS} config={CONFIG} />
      </I18nextProvider>
    </QueryWrapper>,
  );
};

describe("SimsExportSize", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await operationsI18n.changeLanguage("fr");
  });

  it("shows the estimated size of the export with the chosen options", async () => {
    vi.mocked(OperationsApi.getSimsExportSize).mockResolvedValue({
      bytes: 120_000,
      documentsOfUnknownSize: 0,
    });

    renderSize();

    expect(await screen.findByText("~ 120 ko")).toBeInTheDocument();
    expect(OperationsApi.getSimsExportSize).toHaveBeenCalledWith("42", CONFIG, SIMS);
    expect(screen.queryByText(/taille inconnue/)).toBeNull();
  });

  it("warns that the size of some documents is estimated", async () => {
    vi.mocked(OperationsApi.getSimsExportSize).mockResolvedValue({
      bytes: 120_000,
      documentsOfUnknownSize: 2,
    });

    renderSize();

    expect(
      await screen.findByText(
        /2 documents de taille inconnue sont estimés à la taille moyenne des autres/,
      ),
    ).toBeInTheDocument();
  });

  it("shows nothing when the estimate fails", async () => {
    vi.mocked(OperationsApi.getSimsExportSize).mockRejectedValue(new Error("boom"));

    const { container } = renderSize();

    await vi.waitFor(() => expect(OperationsApi.getSimsExportSize).toHaveBeenCalled());
    expect(container).toHaveTextContent(/^$/);
  });
});
