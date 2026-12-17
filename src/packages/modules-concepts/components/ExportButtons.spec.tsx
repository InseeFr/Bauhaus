import { render, screen, fireEvent } from "@testing-library/react";
import { vi } from "vitest";

import { ExportButtons } from "./ExportButtons";

const translations: Record<string, string> = {
  "common.btnOdsExporter": "Exporter en ODS",
  "common.btnOdtLg1Exporter": "Exporter en ODT (Première langue)",
  "common.btnOdtLg2Exporter": "Exporter en ODT (Seconde langue)",
  "common.btnCollectionConceptExporter": "Exporter les fiches des concepts de la sélection",
};

vi.mock("react-i18next", async (importOriginal) => {
  const { withMockedTranslation } = await import("../testing/i18n.testing");
  return withMockedTranslation(await importOriginal(), {
    t: (key: string) => translations[key] ?? key,
  });
});

describe("ExportButtons Component", () => {
  it("should render all buttons with the correct labels", () => {
    render(<ExportButtons exportHandler={vi.fn()} disabled={false} />);

    screen.getByText(translations["common.btnOdsExporter"]);
    screen.getByText(translations["common.btnOdtLg1Exporter"]);
    screen.getByText(translations["common.btnOdtLg2Exporter"]);
    screen.getByText(translations["common.btnCollectionConceptExporter"]);
  });

  it("should call exportHandler with correct arguments when buttons are clicked", () => {
    const mockExportHandler = vi.fn();

    render(<ExportButtons exportHandler={mockExportHandler} disabled={false} />);

    fireEvent.click(screen.getByText(translations["common.btnOdsExporter"]));
    expect(mockExportHandler).toHaveBeenCalledWith("ods", false);

    fireEvent.click(screen.getByText(translations["common.btnOdtLg1Exporter"]));
    expect(mockExportHandler).toHaveBeenCalledWith("odt", false);

    fireEvent.click(screen.getByText(translations["common.btnOdtLg2Exporter"]));
    expect(mockExportHandler).toHaveBeenCalledWith("odt", false, "lg2");

    fireEvent.click(screen.getByText(translations["common.btnCollectionConceptExporter"]));
    expect(mockExportHandler).toHaveBeenCalledWith("odt", true);
  });

  it("should disable buttons when disabled is true", () => {
    render(<ExportButtons exportHandler={vi.fn()} disabled={true} />);

    const button = screen.getByText("Export") as HTMLButtonElement;
    expect(button.getAttribute("disabled")).toBeDefined();
  });

  it("should enable buttons when disabled is false", () => {
    render(<ExportButtons exportHandler={vi.fn()} disabled={false} />);

    const button = screen.getByText("Export") as HTMLButtonElement;
    expect(button.getAttribute("disabled")).toBeNull();
  });

  it("shows the estimated size of each export when known", () => {
    render(
      <ExportButtons
        exportHandler={vi.fn()}
        sizes={{ ods: 19_000, odtLg1: 25_000, odtLg2: 26_000, odtWithConcepts: 1_500_000 }}
      />,
    );

    expect(
      screen.getByText(translations["common.btnOdsExporter"]).closest("button"),
    ).toHaveTextContent(/~ 19 (kB|ko)/);
    expect(
      screen.getByText(translations["common.btnOdtLg1Exporter"]).closest("button"),
    ).toHaveTextContent(/~ 25 (kB|ko)/);
    expect(
      screen.getByText(translations["common.btnOdtLg2Exporter"]).closest("button"),
    ).toHaveTextContent(/~ 26 (kB|ko)/);
    expect(
      screen.getByText(translations["common.btnCollectionConceptExporter"]).closest("button"),
    ).toHaveTextContent(/~ 1,?\.?5 (MB|Mo)/);
  });

  it("shows no size while the estimate is unknown", () => {
    render(<ExportButtons exportHandler={vi.fn()} />);

    expect(screen.queryByText(/~/)).toBeNull();
  });
});
