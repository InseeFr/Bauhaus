import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Column } from "@components/ui/table-column";

import { DataTable } from ".";

const rows = [{ id: "1", label: "Premier" }];

describe("DataTable", () => {
  it("exposes the caption as the accessible name of the table", () => {
    render(
      <DataTable value={rows} caption="Liste des éléments">
        <Column field="label" header="Libellé" />
      </DataTable>,
    );

    expect(screen.getByRole("table", { name: "Liste des éléments" })).toBeInTheDocument();
  });

  it("renders the caption as the first child of the table", () => {
    render(
      <DataTable value={rows} caption="Liste des éléments">
        <Column field="label" header="Libellé" />
      </DataTable>,
    );

    const table = screen.getByRole("table");
    expect(table.firstElementChild?.tagName).toBe("CAPTION");
    expect(table.firstElementChild).toHaveTextContent("Liste des éléments");
  });

  it("marks every column header with scope col", () => {
    render(
      <DataTable value={rows}>
        <Column field="id" header="Identifiant" />
        <Column field="label" header="Libellé" />
      </DataTable>,
    );

    const headers = screen.getAllByRole("columnheader");
    expect(headers).toHaveLength(2);
    headers.forEach((header) => expect(header).toHaveAttribute("scope", "col"));
  });

  it("keeps the column header passthrough given by the caller", () => {
    render(
      <DataTable value={rows} pt={{ column: { headerCell: { className: "custom-header" } } }}>
        <Column field="label" header="Libellé" />
      </DataTable>,
    );

    const header = screen.getByRole("columnheader");
    expect(header).toHaveAttribute("scope", "col");
    expect(header).toHaveClass("custom-header");
  });

  describe("number of results of the table search", () => {
    const searchableRows = [
      { id: "1", label: "Agriculture" },
      { id: "2", label: "Sylviculture" },
      { id: "3", label: "Pêche" },
    ];

    it("announces the total number of rows before any search", () => {
      render(
        <DataTable value={searchableRows} globalFilterFields={["label"]}>
          <Column field="label" header="Libellé" />
        </DataTable>,
      );

      expect(screen.getByText("3 results")).toHaveAttribute("aria-live", "polite");
    });

    it("announces the number of rows matching the search", async () => {
      const user = userEvent.setup();
      render(
        <DataTable value={searchableRows} globalFilterFields={["label"]}>
          <Column field="label" header="Libellé" />
        </DataTable>,
      );

      await user.type(screen.getByPlaceholderText("Search in the table..."), "culture");

      expect(screen.getByText("2 results")).toHaveAttribute("aria-live", "polite");
    });

    it("uses the singular when a single row matches the search", async () => {
      const user = userEvent.setup();
      render(
        <DataTable value={searchableRows} globalFilterFields={["label"]}>
          <Column field="label" header="Libellé" />
        </DataTable>,
      );

      await user.type(screen.getByPlaceholderText("Search in the table..."), "pêche");

      expect(screen.getByText("1 result")).toHaveAttribute("aria-live", "polite");
    });

    it("does not display a number of results when the table has no pagination", () => {
      render(
        <DataTable value={searchableRows} globalFilterFields={["label"]} withPagination={false}>
          <Column field="label" header="Libellé" />
        </DataTable>,
      );

      expect(screen.queryByText("3 results")).not.toBeInTheDocument();
    });
  });

  describe("keyboard access with pagination", () => {
    const manyRows = Array.from({ length: 7 }, (_, i) => ({
      id: `${i + 1}`,
      label: `Ligne ${i + 1}`,
    }));

    it("lets the keyboard reach the first row of the second page", async () => {
      const user = userEvent.setup();
      render(
        <>
          <button type="button">Avant</button>
          <DataTable value={manyRows}>
            <Column field="label" header="Libellé" />
          </DataTable>
        </>,
      );

      await user.click(screen.getByRole("button", { name: "Page 2" }));
      screen.getByRole("button", { name: "Avant" }).focus();
      await user.tab();

      expect(screen.getByRole("row", { name: "Ligne 6" })).toHaveFocus();
    });

    it("brings the keyboard back to the first row of the second page after leaving the table", async () => {
      const user = userEvent.setup();
      render(
        <>
          <button type="button">Avant</button>
          <DataTable value={manyRows} paginatorTemplate="PageLinks">
            <Column field="label" header="Libellé" />
          </DataTable>
        </>,
      );

      await user.click(screen.getByRole("button", { name: "Page 2" }));
      screen.getByRole("button", { name: "Avant" }).focus();
      await user.tab();
      await user.keyboard("{ArrowDown}");
      await user.tab();
      screen.getByRole("button", { name: "Page 1" }).focus();
      await user.tab({ shift: true });

      expect(screen.getByRole("row", { name: "Ligne 6" })).toHaveFocus();
    });
  });
});
