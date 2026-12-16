import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import FileSaver from "file-saver";
import { describe, expect, it, vi } from "vitest";

import { GeneralApi } from "@sdk/general-api";

import { createQueryWrapper } from "../hooks/queryClientWrapper.testing";
import { DocumentDownloadButton } from "./DocumentDownloadButton";

vi.mock("@sdk/general-api", () => ({ GeneralApi: { getDocumentFile: vi.fn() } }));
vi.mock("file-saver", () => ({ default: { saveAs: vi.fn() } }));

const fileResponse = () =>
  new Response(new Blob(["%PDF"]), {
    headers: { "Content-Disposition": 'attachment; filename="Note.pdf"' },
  });

const renderButton = () =>
  render(<DocumentDownloadButton id="12" label="Note technique" />, {
    wrapper: createQueryWrapper().wrapper,
  });

describe("DocumentDownloadButton", () => {
  it("is a button, not a link opening a new tab", () => {
    renderButton();

    expect(screen.getByRole("button", { name: "Note technique" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("saves the file of the document under the name given by the server", async () => {
    vi.mocked(GeneralApi.getDocumentFile).mockResolvedValue(fileResponse());
    renderButton();

    fireEvent.click(screen.getByRole("button", { name: "Note technique" }));

    await waitFor(() =>
      expect(FileSaver.saveAs).toHaveBeenCalledWith(expect.any(Blob), "Note.pdf"),
    );
    expect(GeneralApi.getDocumentFile).toHaveBeenCalledWith("12");
  });

  it("covers the whole page with a spinner while the file is downloading", async () => {
    let answer: (response: Response) => void = () => {};
    vi.mocked(GeneralApi.getDocumentFile).mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    const { container } = renderButton();

    fireEvent.click(screen.getByRole("button", { name: "Note technique" }));

    await waitFor(() => expect(container.querySelector(".loading-overlay")).not.toBeNull());

    answer(fileResponse());

    await waitFor(() => expect(container.querySelector(".loading-overlay")).toBeNull());
  });
});
