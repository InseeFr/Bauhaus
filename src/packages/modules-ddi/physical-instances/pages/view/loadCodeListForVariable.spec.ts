import { describe, it, expect, vi, beforeEach } from "vitest";

import { DDIApi } from "@sdk/ddi-api";

import { envelope } from "../../types/ddi4Items.testing";
import { loadCodeListForVariable } from "./loadCodeListForVariable";
import { newQueryClient } from "./queryClient.testing";

vi.mock("@sdk/ddi-api", () => ({
  DDIApi: {
    getMutualizedCodeList: vi.fn(),
    getMutualizedCodeLists: vi.fn(),
  },
}));

describe("loadCodeListForVariable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches the CodeList by its CodeListReference and returns matching codeList + categories", async () => {
    vi.mocked(DDIApi.getMutualizedCodeList).mockResolvedValue(
      envelope({
        CodeList: [
          {
            $type: "CodeList",
            Agency: "fr.insee",
            ID: "cl-1",
            Label: [{ "@language": "fr-FR", "@value": "Ma CL" }],
            Code: [
              { ID: "c-1", CategoryReference: { ID: "cat-1" } },
              { ID: "c-2", CategoryReference: { ID: "cat-2" } },
            ],
          },
        ],
        Category: [
          { $type: "Category", ID: "cat-1", Label: [{ "@language": "fr-FR", "@value": "A" }] },
          { $type: "Category", ID: "cat-2", Label: [{ "@language": "fr-FR", "@value": "B" }] },
          {
            $type: "Category",
            ID: "cat-orphan",
            Label: [{ "@language": "fr-FR", "@value": "Orph" }],
          },
        ],
      } as any) as any,
    );

    const result = await loadCodeListForVariable(newQueryClient(), {
      CodeListReference: { Agency: "fr.insee", ID: "cl-1", Version: "1" },
    } as any);

    expect(DDIApi.getMutualizedCodeList).toHaveBeenCalledWith("fr.insee", "cl-1");
    expect(result.codeList?.ID).toBe("cl-1");
    const catIds = (result.categories ?? []).map((c) => c.ID).sort();
    expect(catIds).toEqual(["cat-1", "cat-2"]);
  });

  it("keeps the categories of the sub-codes of a hierarchical list", async () => {
    vi.mocked(DDIApi.getMutualizedCodeList).mockResolvedValue(
      envelope({
        CodeList: [
          {
            $type: "CodeList",
            Agency: "fr.insee",
            ID: "cl-1",
            Code: [
              {
                ID: "c-A",
                CategoryReference: { ID: "cat-A" },
                Code: [{ ID: "c-01", CategoryReference: { ID: "cat-01" } }],
              },
            ],
          },
        ],
        Category: [
          { $type: "Category", ID: "cat-A" },
          { $type: "Category", ID: "cat-01" },
        ],
      } as any) as any,
    );

    const result = await loadCodeListForVariable(newQueryClient(), {
      CodeListReference: { Agency: "fr.insee", ID: "cl-1", Version: "1" },
    } as any);

    expect((result.categories ?? []).map((c) => c.ID).sort()).toEqual(["cat-01", "cat-A"]);
  });

  it("returns an empty result and does not call the API when the reference lacks Agency or ID", async () => {
    const result = await loadCodeListForVariable(newQueryClient(), {
      CodeListReference: {},
    } as any);

    expect(result).toEqual({});
    expect(DDIApi.getMutualizedCodeList).not.toHaveBeenCalled();
  });

  it("flags `missing` when the referenced CodeList does not exist", async () => {
    // Le back renvoie 200 + corps null (ou une réponse sans la CL demandée)
    // quand la liste de codes référencée n'existe pas.
    vi.mocked(DDIApi.getMutualizedCodeList).mockResolvedValue(null as any);

    const result = await loadCodeListForVariable(newQueryClient(), {
      CodeListReference: { Agency: "fr.insee", ID: "cl-absente", Version: "1" },
    } as any);

    expect(DDIApi.getMutualizedCodeList).toHaveBeenCalledWith("fr.insee", "cl-absente");
    expect(result.codeList).toBeUndefined();
    expect(result.missing).toBe(true);
  });

  describe("with skipMutualized (opening a variable)", () => {
    it("does not load the content of a mutualized list: the editor reuses it like a new variable", async () => {
      vi.mocked(DDIApi.getMutualizedCodeLists).mockResolvedValue([
        { id: "mut-1", agencyId: "fr.insee", label: "Liste mutualisée" },
      ]);

      const result = await loadCodeListForVariable(
        newQueryClient(),
        { CodeListReference: { Agency: "fr.insee", ID: "mut-1", Version: "1" } } as any,
        { skipMutualized: true },
      );

      expect(result).toEqual({});
      expect(DDIApi.getMutualizedCodeList).not.toHaveBeenCalled();
    });

    it("falls back to the full content when the mutualized catalog cannot be fetched", async () => {
      vi.mocked(DDIApi.getMutualizedCodeLists).mockRejectedValue({ message: "", status: 500 });
      vi.mocked(DDIApi.getMutualizedCodeList).mockResolvedValue(
        envelope({
          CodeList: [{ $type: "CodeList", Agency: "fr.insee", ID: "mut-1" }],
        } as any) as any,
      );

      const result = await loadCodeListForVariable(
        newQueryClient(),
        { CodeListReference: { Agency: "fr.insee", ID: "mut-1", Version: "1" } } as any,
        { skipMutualized: true },
      );

      expect(result.codeList?.ID).toBe("mut-1");
    });

    it("reports the catalog failure instead of falling back silently", async () => {
      using warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const failure = { message: "", status: 500 };
      vi.mocked(DDIApi.getMutualizedCodeLists).mockRejectedValue(failure);
      vi.mocked(DDIApi.getMutualizedCodeList).mockResolvedValue(
        envelope({
          CodeList: [{ $type: "CodeList", Agency: "fr.insee", ID: "mut-1" }],
        } as any) as any,
      );

      await loadCodeListForVariable(
        newQueryClient(),
        { CodeListReference: { Agency: "fr.insee", ID: "mut-1", Version: "1" } } as any,
        { skipMutualized: true },
      );

      expect(warn).toHaveBeenCalledWith(expect.stringContaining("fr.insee/mut-1"), failure);
    });

    it("still loads the full content of a list that is not mutualized", async () => {
      vi.mocked(DDIApi.getMutualizedCodeLists).mockResolvedValue([
        { id: "mut-1", agencyId: "fr.insee", label: "Liste mutualisée" },
      ]);
      vi.mocked(DDIApi.getMutualizedCodeList).mockResolvedValue(
        envelope({
          CodeList: [{ $type: "CodeList", Agency: "fr.insee", ID: "grp-1" }],
        } as any) as any,
      );

      const result = await loadCodeListForVariable(
        newQueryClient(),
        { CodeListReference: { Agency: "fr.insee", ID: "grp-1", Version: "1" } } as any,
        { skipMutualized: true },
      );

      expect(result.codeList?.ID).toBe("grp-1");
    });
  });
});
