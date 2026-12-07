import { screen, waitFor } from "@testing-library/react";

import { OperationsApi } from "@sdk/operations-api";

import { expectItemNotFound } from "../../../../tests/loading-error.testing";
import { sdkRejection } from "../../../../tests/sdk-rejection.testing";
import { itPublishesThenReloads, itShowsPublicationError, renderAtRoute } from "../../page.testing";
import { Component } from "./page";

vi.mock("@sdk/operations-api", () => ({
  OperationsApi: { getSeriesGroupById: vi.fn(), publishSeriesGroup: vi.fn() },
}));

vi.mock("./components/SeriesGroupVisualization", () => ({
  SeriesGroupVisualization: ({ group }: any) => <div>groupe:{group.prefLabelLg1}</div>,
}));
vi.mock("./menu", async () => (await import("../../page.testing")).publishMenuModule("publish"));

const group = { id: "g-1", prefLabelLg1: "Groupe FR", prefLabelLg2: "Group EN", series: [] };

const renderPage = () => renderAtRoute(<Component />, "/series-group/:id", "/series-group/g-1");

const publication = {
  renderPage,
  publish: OperationsApi.publishSeriesGroup,
  load: OperationsApi.getSeriesGroupById,
  entity: group,
};

describe("Series group view page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(OperationsApi.getSeriesGroupById).mockResolvedValue(group);
    vi.mocked(OperationsApi.publishSeriesGroup).mockResolvedValue({});
  });

  it("charge le groupe et l'affiche", async () => {
    renderPage();

    await waitFor(() => expect(screen.getByText("groupe:Groupe FR")).toBeInTheDocument());
    expect(OperationsApi.getSeriesGroupById).toHaveBeenCalledWith("g-1");
  });

  itPublishesThenReloads("publie le groupe puis le recharge", publication);

  itShowsPublicationError("affiche l'erreur serveur quand la publication échoue", publication, () =>
    expect(screen.getByText("groupe:Groupe FR")).toBeInTheDocument(),
  );

  it("dit que le groupe est introuvable sur un 404", async () => {
    vi.mocked(OperationsApi.getSeriesGroupById).mockRejectedValue(
      sdkRejection.json(404, { message: "not found" }),
    );

    renderPage();

    await expectItemNotFound();
  });
});
