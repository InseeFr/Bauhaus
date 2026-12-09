import { render, screen } from "@testing-library/react";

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
});
