import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SeriesGroup } from "@model/operations/series-group";

import { OperationsApi } from "@sdk/operations-api";

import { chooseIn, editionProvidersWith } from "../../../edition-form.testing";
import { SeriesGroupEdition } from "./SeriesGroupEdition";

vi.mock("@utils/hooks/organizations", () => ({
  useOrganizations: () => ({
    data: [{ iri: "http://org/insee", label: "Insee" }],
  }),
}));

vi.mock("@sdk/operations-api", () => ({
  OperationsApi: {
    createSeriesGroup: vi.fn(),
    updateSeriesGroup: vi.fn(),
  },
}));

const series = [
  { id: "s1", label: "Série 1" },
  { id: "s2", label: "Série 2" },
];

const existingGroup: SeriesGroup = {
  id: "g-1",
  prefLabelLg1: "Groupe 1",
  prefLabelLg2: "Group 1",
  creator: "http://org/insee",
  contributor: ["http://org/insee"],
  created: "2026-01-01T10:00:00",
  validationState: "Unpublished",
  series: [{ id: "s1", labelLg1: "Série 1" }],
};

const goBack = vi.fn();

const renderEdition = (group?: SeriesGroup) =>
  render(<SeriesGroupEdition group={group} series={series} goBack={goBack} />, {
    wrapper: editionProvidersWith(),
  });

const save = () => fireEvent.click(screen.getByRole("button", { name: /save|sauvegarder/i }));

describe("SeriesGroupEdition", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(OperationsApi.createSeriesGroup).mockResolvedValue("nouveau-groupe");
    vi.mocked(OperationsApi.updateSeriesGroup).mockResolvedValue("g-1");
  });

  it("crée un groupe avec l'identifiant saisi puis ouvre sa fiche", async () => {
    renderEdition();

    fireEvent.change(screen.getByLabelText(/Identifiant/), {
      target: { value: "nouveau-groupe" },
    });
    fireEvent.change(screen.getByLabelText(/Libellé/), { target: { value: "Nouveau groupe" } });
    chooseIn(/Owner|Propriétaire/, "Insee");
    save();

    await waitFor(() =>
      expect(goBack).toHaveBeenCalledWith("/operations/series-group/nouveau-groupe", true),
    );
    expect(OperationsApi.createSeriesGroup).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "nouveau-groupe",
        prefLabelLg1: "Nouveau groupe",
        creator: "http://org/insee",
        series: [],
      }),
    );
  });

  it("refuse un identifiant contenant des caractères interdits sans appeler le serveur", async () => {
    renderEdition();

    fireEvent.change(screen.getByLabelText(/Identifiant/), { target: { value: "pas valide" } });
    fireEvent.change(screen.getByLabelText(/Libellé/), { target: { value: "Groupe" } });
    save();

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(OperationsApi.createSeriesGroup).not.toHaveBeenCalled();
  });

  it("exige un propriétaire avant d'appeler le serveur", async () => {
    renderEdition();

    fireEvent.change(screen.getByLabelText(/Identifiant/), { target: { value: "groupe" } });
    fireEvent.change(screen.getByLabelText(/Libellé/), { target: { value: "Groupe" } });
    save();

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(OperationsApi.createSeriesGroup).not.toHaveBeenCalled();
  });

  it("affiche l'identifiant en lecture seule en modification", () => {
    renderEdition(existingGroup);

    expect(screen.getByLabelText(/Identifiant/)).toBeDisabled();
    expect(screen.getByLabelText(/Identifiant/)).toHaveValue("g-1");
  });

  it("enregistre les séries membres sous forme d'identifiants, avec la date de création", async () => {
    renderEdition(existingGroup);

    const [sourceList] = screen.getAllByRole("listbox");
    fireEvent.click(within(sourceList).getByRole("option", { name: "Série 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Move to Target" }));
    save();

    await waitFor(() =>
      expect(OperationsApi.updateSeriesGroup).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "g-1",
          series: ["s1", "s2"],
          created: "2026-01-01T10:00:00",
        }),
      ),
    );
    expect(goBack).toHaveBeenCalledWith("/operations/series-group/g-1", false);
  });

  it("revient à la liste quand on annule", () => {
    renderEdition();

    fireEvent.click(screen.getByRole("button", { name: /cancel|annuler/i }));

    expect(goBack).toHaveBeenCalledWith("/operations/series-groups");
  });
});
