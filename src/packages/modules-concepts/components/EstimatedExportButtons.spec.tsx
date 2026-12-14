import { screen } from "@testing-library/react";
import { vi } from "vitest";

import { CollectionApi } from "@sdk/collection-api";
import { ConceptsApi } from "@sdk/concepts-api";

import { renderWithQueryClient } from "../testing/query-client.testing";
import { CollectionExportButtons, ConceptExportButtons } from "./EstimatedExportButtons";

vi.mock("@sdk/concepts-api", () => ({ ConceptsApi: { getConceptExportSizes: vi.fn() } }));
vi.mock("@sdk/collection-api", () => ({ CollectionApi: { getCollectionExportSizes: vi.fn() } }));

const SIZES = { ods: 19_000, odtLg1: 25_000, odtLg2: 26_000, odtWithConcepts: 1_500_000 };

describe("export buttons with estimated sizes", () => {
  it("show the estimated sizes of the export of the given concepts", async () => {
    vi.mocked(ConceptsApi.getConceptExportSizes).mockResolvedValue(SIZES);

    renderWithQueryClient(<ConceptExportButtons ids={["c1"]} exportHandler={vi.fn()} />);

    expect(await screen.findAllByText(/^~ /)).toHaveLength(4);
    expect(ConceptsApi.getConceptExportSizes).toHaveBeenCalledWith(["c1"]);
  });

  it("show the estimated sizes of the export of the given collections", async () => {
    vi.mocked(CollectionApi.getCollectionExportSizes).mockResolvedValue(SIZES);

    renderWithQueryClient(<CollectionExportButtons ids={["a"]} exportHandler={vi.fn()} />);

    expect(await screen.findAllByText(/^~ /)).toHaveLength(4);
    expect(CollectionApi.getCollectionExportSizes).toHaveBeenCalledWith(["a"]);
  });
});
