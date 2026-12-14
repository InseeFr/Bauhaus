import { vi } from "vitest";

import { CollectionApi } from "./collection-api";
import { ConceptsApi } from "./concepts-api";

vi.mock("../auth/create-oidc", () => ({
  getOidc: vi.fn(() => Promise.resolve(null)),
}));

const SIZES = { ods: 1, odtLg1: 2, odtLg2: 3, odtWithConcepts: 4 };

describe("export size estimates", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_BASE_HOST", "http://back");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("asks the estimated sizes of an export of concepts", async () => {
    using fetch = vi.spyOn(window, "fetch").mockResolvedValue(Response.json(SIZES));

    await expect(ConceptsApi.getConceptExportSizes(["c1", "c2"])).resolves.toEqual(SIZES);

    expect(fetch).toHaveBeenCalledWith(
      "http://back/concepts/concept/export-sizes/c1_AND_c2",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("asks the estimated sizes of an export of collections", async () => {
    using fetch = vi.spyOn(window, "fetch").mockResolvedValue(Response.json(SIZES));

    await expect(CollectionApi.getCollectionExportSizes(["a", "b"])).resolves.toEqual(SIZES);

    expect(fetch).toHaveBeenCalledWith(
      "http://back/concepts/collections/export-sizes/a_AND_b",
      expect.objectContaining({ method: "GET" }),
    );
  });
});
