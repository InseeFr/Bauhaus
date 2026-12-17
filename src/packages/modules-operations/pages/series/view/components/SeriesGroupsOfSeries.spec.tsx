import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OperationsApi } from "@sdk/operations-api";

import { renderWithQuery } from "../../../../../tests/render-with-query.testing";
import { SeriesGroupsOfSeries } from "./SeriesGroupsOfSeries";

vi.mock("@sdk/operations-api", () => ({
  OperationsApi: {
    getGroupsOfSeries: vi.fn(),
  },
}));

describe("SeriesGroupsOfSeries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("liste les groupes de la série avec un lien vers chacun", async () => {
    vi.mocked(OperationsApi.getGroupsOfSeries).mockResolvedValue([
      { id: "g1", label: "Enquêtes ménages" },
      { id: "g2", label: "Enquêtes entreprises" },
    ]);

    renderWithQuery(<SeriesGroupsOfSeries seriesId="s1" />);

    const link = await screen.findByRole("link", { name: "Enquêtes ménages" });
    expect(link).toHaveAttribute("href", "/operations/series-group/g1");
    expect(screen.getByRole("link", { name: "Enquêtes entreprises" })).toBeInTheDocument();
    expect(OperationsApi.getGroupsOfSeries).toHaveBeenCalledWith("s1");
  });

  it("n'affiche rien quand la série n'appartient à aucun groupe", async () => {
    vi.mocked(OperationsApi.getGroupsOfSeries).mockResolvedValue([]);

    const { container } = renderWithQuery(<SeriesGroupsOfSeries seriesId="s1" />);

    await vi.waitFor(() => expect(OperationsApi.getGroupsOfSeries).toHaveBeenCalled());
    expect(container.querySelector(".note")).toBeNull();
  });
});
