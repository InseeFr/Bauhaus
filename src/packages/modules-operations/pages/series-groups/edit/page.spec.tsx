import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OperationsApi } from "@sdk/operations-api";

import { expectItemLoadFailed } from "../../../../tests/loading-error.testing";
import { sdkRejection } from "../../../../tests/sdk-rejection.testing";
import { renderAtRoute } from "../../page.testing";
import { Component } from "./page";

vi.mock("@utils/hooks/useGoBack", () => ({ useGoBack: () => vi.fn() }));
vi.mock("@utils/hooks/useTitle", () => ({ useTitle: vi.fn() }));

vi.mock("@sdk/operations-api", () => ({
  OperationsApi: {
    getSeriesGroupById: vi.fn(),
    getSeriesList: vi.fn(),
  },
}));

vi.mock("./components/SeriesGroupEdition", () => ({
  SeriesGroupEdition: ({ group, series }: any) => (
    <form>
      <span>groupe:{group?.prefLabelLg1 ?? "(nouveau)"}</span>
      <span>séries:{series.length}</span>
    </form>
  ),
}));

const renderPage = (url = "/series-group/g-1/modify") =>
  renderAtRoute(<Component />, ["/series-group/:id/modify", "/series-groups/create"], url);

describe("Series group edit page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(OperationsApi.getSeriesGroupById).mockResolvedValue({
      id: "g-1",
      prefLabelLg1: "Groupe FR",
      series: [],
    });
    vi.mocked(OperationsApi.getSeriesList).mockResolvedValue([
      { id: "s-1", label: "Série 1" },
      { id: "s-2", label: "Série 2" },
    ]);
  });

  it("charge le groupe et toutes les séries avant d'ouvrir le formulaire", async () => {
    renderPage();

    await waitFor(() => expect(screen.getByText("groupe:Groupe FR")).toBeInTheDocument());
    expect(screen.getByText("séries:2")).toBeInTheDocument();
    expect(OperationsApi.getSeriesGroupById).toHaveBeenCalledWith("g-1");
  });

  it("ouvre un formulaire vide en création", async () => {
    renderPage("/series-groups/create");

    await waitFor(() => expect(screen.getByText("groupe:(nouveau)")).toBeInTheDocument());
    expect(OperationsApi.getSeriesGroupById).not.toHaveBeenCalled();
  });

  it("affiche l'échec de chargement des séries au lieu d'un formulaire sans membres", async () => {
    vi.mocked(OperationsApi.getSeriesList).mockRejectedValue(sdkRejection.emptyBody(500));

    renderPage("/series-groups/create");

    await expectItemLoadFailed();
  });
});
