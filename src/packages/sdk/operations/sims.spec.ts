import { vi } from "vitest";

import type { Sims } from "@model/Sims";

import { buildCall } from "../build-api";
import { simsApi } from "./sims";

vi.mock("../../auth/create-oidc", () => ({
  getOidc: vi.fn(() => Promise.resolve(null)),
}));

const stubNoContentFetch = () => {
  const fetchMock = vi.fn(() =>
    Promise.resolve({
      ok: true,
      status: 204,
      text: () => Promise.resolve(""),
      json: () => Promise.reject(new SyntaxError("Unexpected end of JSON input")),
    }),
  );
  window.fetch = fetchMock as any;
  return fetchMock;
};

const callDeleteSims = () => buildCall("operations", "deleteSims", simsApi.deleteSims);

describe("deleteSims", () => {
  it("resolves when the backend returns 204 with an empty body", () => {
    stubNoContentFetch();

    return expect(callDeleteSims()({ id: "42" } as Sims)).resolves.not.toThrow();
  });

  it("targets metadataReport/:id", async () => {
    const fetchMock = stubNoContentFetch();

    await callDeleteSims()({ id: "42" } as Sims);

    const [url] = fetchMock.mock.calls[0] as any;
    expect(url).toMatch(/\/operations\/metadataReport\/42$/);
  });

  it("issues a DELETE request and does not send a JSON body", async () => {
    const fetchMock = stubNoContentFetch();

    await callDeleteSims()({ id: "42" } as Sims);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, options] = fetchMock.mock.calls[0] as any;
    expect(options.method).toBe("DELETE");
    expect(options.body).toBeUndefined();
  });
});

const callGetSimsExportSize = () =>
  buildCall("operations", "getSimsExportSize", simsApi.getSimsExportSize);

const simsWithDocument = (url: string) =>
  ({ id: "42", rubrics: { "I.1": { documentsLg1: [{ url }] } } }) as unknown as Sims;

describe("getSimsExportSize", () => {
  it("asks the estimate for the chosen export options", async () => {
    using fetch = vi
      .spyOn(window, "fetch")
      .mockResolvedValue(Response.json({ bytes: 1, documentsOfUnknownSize: 0 }));

    await expect(
      callGetSimsExportSize()(
        "42",
        { emptyMas: false, lg1: true, lg2: false, document: true },
        simsWithDocument("file:///doc.pdf"),
      ),
    ).resolves.toEqual({ bytes: 1, documentsOfUnknownSize: 0 });

    const [url] = fetch.mock.calls[0];
    expect(url).toMatch(
      /\/operations\/metadataReport\/export-size\/42\?emptyMas=false&lg1=true&lg2=false&document=true$/,
    );
  });

  it("leaves the documents out when none of them is a file, as the export does", async () => {
    using fetch = vi
      .spyOn(window, "fetch")
      .mockResolvedValue(Response.json({ bytes: 1, documentsOfUnknownSize: 0 }));

    await callGetSimsExportSize()(
      "42",
      { emptyMas: true, lg1: true, lg2: true, document: true },
      simsWithDocument("https://insee.fr"),
    );

    const [url] = fetch.mock.calls[0];
    expect(url).toMatch(/document=false$/);
  });
});
