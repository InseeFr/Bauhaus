import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import { OperationsApi } from "@sdk/operations-api";

import { expectItemLoadFailed } from "../../../../tests/loading-error.testing";
import { sdkRejection } from "../../../../tests/sdk-rejection.testing";
import { renderAtRoute } from "../../page.testing";
import { Component } from "./page";

vi.mock("react-i18next", async () => ({
  ...(await vi.importActual("react-i18next")),
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@sdk/operations-api", () => ({
  OperationsApi: {
    getSerie: vi.fn(),
    getAllFamilies: vi.fn(),
    getAllIndicators: vi.fn(),
    getSeriesList: vi.fn(),
    getAllSeriesGroups: vi.fn(),
    getGroupsOfSeries: vi.fn(),
  },
}));

vi.mock("@utils/hooks/codelist", () => ({
  useCodelist: (id: string) => ({ codes: [{ code: id }] }),
}));
vi.mock("@utils/hooks/organizations", () => ({
  useOrganizations: () => ({ data: [{ id: "org-1" }] }),
}));
vi.mock("@utils/hooks/useGoBack", () => ({ useGoBack: () => vi.fn() }));
vi.mock("@utils/hooks/useTitle", () => ({ useTitle: vi.fn() }));

vi.mock("./components/OperationsSerieEdition", () => ({
  OperationsSerieEdition: ({
    serie,
    families,
    indicators,
    series,
    seriesGroups,
    initialSeriesGroups,
    extraMandatoryFields,
  }: any) => (
    <form>
      <span>série:{serie.prefLabelLg1 ?? "(nouvelle)"}</span>
      <span>familles:{families.length}</span>
      <span>indicateurs:{indicators.length}</span>
      <span>séries:{series.length}</span>
      <span>groupes:{seriesGroups.length}</span>
      <span>groupesDeLaSérie:{initialSeriesGroups.join(",") || "(aucun)"}</span>
      <span>champsObligatoires:{extraMandatoryFields?.join(",") ?? "(aucun)"}</span>
    </form>
  ),
}));

const renderPage = (extraMandatoryFields = ["creator"], url = "/series/s-1/modify") =>
  renderAtRoute(<Component />, ["/series/:id/modify", "/series/create"], url, {
    extraMandatoryFields,
  });

describe("Series edit page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(OperationsApi.getSerie).mockResolvedValue({ id: "s-1", prefLabelLg1: "Série FR" });
    vi.mocked(OperationsApi.getAllFamilies).mockResolvedValue([{ id: "f-1" }]);
    vi.mocked(OperationsApi.getAllIndicators).mockResolvedValue([{ id: "i-1" }, { id: "i-2" }]);
    vi.mocked(OperationsApi.getSeriesList).mockResolvedValue([{ id: "s-1" }]);
    vi.mocked(OperationsApi.getAllSeriesGroups).mockResolvedValue([
      { id: "g-1", label: "Groupe 1" },
      { id: "g-2", label: "Groupe 2" },
    ]);
    vi.mocked(OperationsApi.getGroupsOfSeries).mockResolvedValue([
      { id: "g-2", label: "Groupe 2" },
    ]);
  });

  it("charge la série et ses référentiels avant d'ouvrir le formulaire", async () => {
    renderPage();

    expect(screen.getByText(/Loading/i)).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("série:Série FR")).toBeInTheDocument());
    expect(screen.getByText("familles:1")).toBeInTheDocument();
    expect(screen.getByText("indicateurs:2")).toBeInTheDocument();
    expect(screen.getByText("séries:1")).toBeInTheDocument();
    expect(OperationsApi.getSerie).toHaveBeenCalledWith("s-1");
  });

  it("transmet tous les groupes de séries et ceux auxquels la série appartient déjà", async () => {
    renderPage();

    await waitFor(() => expect(screen.getByText("groupesDeLaSérie:g-2")).toBeInTheDocument());
    expect(screen.getByText("groupes:2")).toBeInTheDocument();
    expect(OperationsApi.getGroupsOfSeries).toHaveBeenCalledWith("s-1");
  });

  it("ne cherche pas les groupes d'une série en création", async () => {
    renderPage(undefined, "/series/create");

    await waitFor(() => expect(screen.getByText("groupesDeLaSérie:(aucun)")).toBeInTheDocument());
    expect(OperationsApi.getGroupsOfSeries).not.toHaveBeenCalled();
  });

  it("ouvre directement un formulaire vide en création", async () => {
    renderPage(undefined, "/series/create");

    await waitFor(() => expect(screen.getByText("série:(nouvelle)")).toBeInTheDocument());
    expect(OperationsApi.getSerie).not.toHaveBeenCalled();
    expect(OperationsApi.getAllFamilies).toHaveBeenCalled();
  });

  it("transmet les champs obligatoires supplémentaires de la configuration", async () => {
    renderPage(["creator", "contributor"]);

    await waitFor(() =>
      expect(screen.getByText("champsObligatoires:creator,contributor")).toBeInTheDocument(),
    );
  });

  it("affiche l'échec de chargement de la série au lieu d'un chargement infini", async () => {
    vi.mocked(OperationsApi.getSerie).mockRejectedValue(sdkRejection.emptyBody(500));

    renderPage();

    await expectItemLoadFailed();
    expect(screen.queryByText(/Loading/i)).not.toBeInTheDocument();
  });

  it.each([
    ["des familles", () => OperationsApi.getAllFamilies],
    ["des indicateurs", () => OperationsApi.getAllIndicators],
    ["des séries", () => OperationsApi.getSeriesList],
    ["des groupes de séries", () => OperationsApi.getAllSeriesGroups],
  ])(
    "affiche l'échec de chargement %s au lieu d'un formulaire sans rattachement",
    async (_, load) => {
      vi.mocked(load()).mockRejectedValue(sdkRejection.emptyBody(500));

      renderPage(undefined, "/series/create");

      await expectItemLoadFailed();
      expect(screen.queryByText("série:(nouvelle)")).not.toBeInTheDocument();
    },
  );
});
