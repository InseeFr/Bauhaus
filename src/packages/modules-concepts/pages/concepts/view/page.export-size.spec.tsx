import { screen } from "@testing-library/react";
import { Mock, vi } from "vitest";

import { UNPUBLISHED } from "@model/ValidationState";

import { ConceptsApi } from "@sdk/concepts-api";

import { renderWithQuery } from "../../../../tests/render-with-query.testing";
import { useConcept } from "../../../hooks/useConcept";
import { emptyConceptNotes } from "../../../utils/emptyConceptNotes";
import { Component } from "./page";

vi.mock("@sdk/concepts-api", () => ({
  ConceptsApi: { getConceptExport: vi.fn(), getConceptExportSizes: vi.fn() },
}));

vi.mock("../../../hooks/useConcept", () => ({
  useConcept: vi.fn(),
}));

vi.mock("../../../../auth/components/auth", () => ({
  HasAccess: () => null,
}));

vi.mock("@components/check-second-lang", () => ({ CheckSecondLang: () => null }));
vi.mock("./components/ConceptGeneral", () => ({ ConceptGeneral: () => null }));
vi.mock("./components/ConceptLinks", () => ({ ConceptLinks: () => null }));

describe("Export d'un concept depuis sa fiche", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useConcept as Mock).mockReturnValue({
      data: {
        general: {
          id: "c1",
          prefLabelLg1: "Concept A",
          creator: "DG75-L201",
          validationState: UNPUBLISHED,
          conceptVersion: "1",
        },
        notes: emptyConceptNotes,
        links: [],
      },
      isLoading: false,
      refetch: vi.fn(),
    });
    (ConceptsApi.getConceptExportSizes as Mock).mockResolvedValue({
      ods: 1,
      odtLg1: 2,
      odtLg2: 3,
      odtWithConcepts: 52_000,
    });
  });

  it("annonce la taille estimée du document du concept sur le bouton d'export", async () => {
    renderWithQuery(<Component />, { path: "/concepts/:id", route: "/concepts/c1" });

    expect(
      await screen.findByRole("button", { name: /^Export about 52 kilobytes$/ }),
    ).toBeInTheDocument();
    expect(ConceptsApi.getConceptExportSizes).toHaveBeenCalledWith(["c1"]);
  });
});
