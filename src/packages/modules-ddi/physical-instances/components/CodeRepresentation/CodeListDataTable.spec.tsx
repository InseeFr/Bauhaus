import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { useCallback, useState } from "react";
import type { ComponentProps } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";

import { CodeListDataTable, CodeTableRow } from "./CodeListDataTable";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number; value?: string; rows?: string }) => {
      if (key === "physicalInstance.view.code.duplicateValueGroup") {
        return `La valeur « ${options?.value} » est utilisée sur les lignes ${options?.rows}`;
      }
      if (key === "physicalInstance.view.code.duplicateLabelGroup") {
        return `Le libellé « ${options?.value} » est utilisé sur les lignes ${options?.rows}`;
      }
      if (key === "physicalInstance.view.code.codesCount") {
        return `${options?.count} codes`;
      }
      const translations: Record<string, string> = {
        "physicalInstance.view.code.codeListLabel": "Libellé de la liste de codes",
        "physicalInstance.view.code.value": "Valeur",
        "physicalInstance.view.code.label": "Libellé",
        "physicalInstance.view.code.addCode": "Ajouter un code",
        "physicalInstance.view.code.noCodes": "Aucun code",
        "physicalInstance.view.code.actionsMenu": "Menu des actions",
        "physicalInstance.view.code.moveUp": "Monter",
        "physicalInstance.view.code.moveDown": "Descendre",
        "physicalInstance.view.code.deleteCode": "Supprimer",
        "physicalInstance.view.code.categoryUsage.menuEntry": "Utilisation",
        "physicalInstance.view.code.duplicatesTitle": "Doublons dans la liste",
      };
      return translations[key] || key;
    },
  }),
}));

vi.mock("@mantle-ui/react/inputtext", () => import("./primereact.testing"));

vi.mock("@mantle-ui/react/button", () => ({
  Button: ({ icon, onClick, label, ...props }: any) => (
    <button type="button" onClick={onClick} {...props}>
      {label || icon}
    </button>
  ),
}));

vi.mock("@mantle-ui/react/overlaypanel", () => import("./primereact.testing"));

vi.mock("@mantle-ui/react/datatable", () => ({
  DataTable: ({ value, children, emptyMessage, header }: any) => (
    <>
      {header && <div data-testid="datatable-header">{header}</div>}
      <MockTable
        value={value}
        columns={Array.isArray(children) ? children : [children]}
        emptyMessage={emptyMessage}
      />
    </>
  ),
}));

const MockTable = ({ value, columns, emptyMessage }: any) => {
  if (!value || value.length === 0) {
    return (
      <table>
        <thead>
          <tr>
            {columns.map((column: any, colIndex: number) => (
              <th key={colIndex}>{column?.props?.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colSpan={columns.length}>{emptyMessage}</td>
          </tr>
        </tbody>
      </table>
    );
  }

  return (
    <table>
      <thead>
        <tr>
          {columns.map((column: any, colIndex: number) => (
            <th key={colIndex}>{column?.props?.header}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {value?.map((row: any, index: number) => (
          <tr key={index} data-testid={`row-${index}`}>
            {columns.map((column: any, colIndex: number) => {
              if (column?.props?.body) {
                return <td key={colIndex}>{column.props.body(row, { rowIndex: index })}</td>;
              }
              return <td key={colIndex}>{row[column?.props?.field]}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

vi.mock("@mantle-ui/react/column", () => import("./primereact.testing"));

const mockCodes: CodeTableRow[] = [
  { id: "code-1", value: "1", label: "Label 1", categoryId: "category-1" },
  { id: "code-2", value: "2", label: "Label 2", categoryId: "category-2" },
];

describe("CodeListDataTable", () => {
  const mockOnCodeListLabelChange = vi.fn();
  const mockOnCellEdit = vi.fn();
  const mockOnDeleteCode = vi.fn();
  const mockOnAddCode = vi.fn();
  const mockOnMoveCode = vi.fn();

  const renderDataTable = (props: Partial<ComponentProps<typeof CodeListDataTable>> = {}) =>
    render(
      <CodeListDataTable
        codeListLabel="Test Label"
        codes={mockCodes}
        onCodeListLabelChange={mockOnCodeListLabelChange}
        onCellEdit={mockOnCellEdit}
        onDeleteCode={mockOnDeleteCode}
        onAddCode={mockOnAddCode}
        onMoveCode={mockOnMoveCode}
        {...props}
      />,
    );

  /** Tous les champs texte du tableau (libellé de la liste puis valeur/libellé de chaque code). */
  const allTextboxes = () => {
    const inputs = screen.getAllByRole("textbox");
    expect(inputs.length).toBeGreaterThan(0);
    return inputs;
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows the total number of codes before the list", () => {
    render(
      <CodeListDataTable
        codeListLabel="Test Label"
        codes={mockCodes}
        onCodeListLabelChange={mockOnCodeListLabelChange}
        onCellEdit={mockOnCellEdit}
        onDeleteCode={mockOnDeleteCode}
        onAddCode={mockOnAddCode}
        onMoveCode={mockOnMoveCode}
      />,
    );

    const count = screen.getByText("2 codes");
    expect(
      count.compareDocumentPosition(screen.getByRole("table")) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("does not show a count for an empty list, which already says it has no code", () => {
    render(
      <CodeListDataTable
        codeListLabel=""
        codes={[]}
        onCodeListLabelChange={mockOnCodeListLabelChange}
        onCellEdit={mockOnCellEdit}
        onDeleteCode={mockOnDeleteCode}
        onAddCode={mockOnAddCode}
        onMoveCode={mockOnMoveCode}
      />,
    );

    expect(screen.queryByText(/\d+ codes/)).not.toBeInTheDocument();
  });

  it("should render code list label input", () => {
    renderDataTable();

    expect(screen.getByLabelText("Libellé de la liste de codes")).toBeInTheDocument();
  });

  it("should display initial code list label", () => {
    renderDataTable();

    const labelInput = screen.getByLabelText("Libellé de la liste de codes") as HTMLInputElement;
    expect(labelInput.value).toBe("Test Label");
  });

  it("should call onCodeListLabelChange when label changes", () => {
    renderDataTable();

    const labelInput = screen.getByLabelText("Libellé de la liste de codes");
    fireEvent.change(labelInput, { target: { value: "New Label" } });

    expect(mockOnCodeListLabelChange).toHaveBeenCalledWith("New Label");
  });

  it("should render table with codes", () => {
    renderDataTable();

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getAllByTestId(/^row-/)).toHaveLength(2);
  });

  it("should render Add a code button", () => {
    renderDataTable();

    expect(screen.getByText("Ajouter un code")).toBeInTheDocument();
  });

  it("should call onAddCode when Add a code button is clicked", () => {
    renderDataTable();

    const addButton = screen.getByText("Ajouter un code");
    fireEvent.click(addButton);

    expect(mockOnAddCode).toHaveBeenCalledWith("", "");
  });

  it("should show empty message when no codes", () => {
    renderDataTable({ codes: [] });

    expect(screen.getByText("Aucun code")).toBeInTheDocument();
  });

  it("should render action menu button for each code", () => {
    renderDataTable();

    const menuButtons = screen.getAllByText("pi pi-ellipsis-v");
    expect(menuButtons).toHaveLength(2);
  });

  describe("entrée de menu « Utilisation »", () => {
    it("should call onShowCategoryUsage with the row when the entry is clicked", () => {
      const mockOnShowCategoryUsage = vi.fn();
      renderDataTable({ onShowCategoryUsage: mockOnShowCategoryUsage });

      fireEvent.click(screen.getAllByText("Utilisation")[1]);

      expect(mockOnShowCategoryUsage).toHaveBeenCalledWith(mockCodes[1]);
    });

    it("should not render the entry when no handler is provided", () => {
      renderDataTable();

      expect(screen.queryByText("Utilisation")).not.toBeInTheDocument();
    });
  });

  it.each([
    { field: "value", inputIndex: 1, initialValue: "1", newValue: "updated-value" },
    { field: "label", inputIndex: 2, initialValue: "Label 1", newValue: "Updated Label" },
  ] as const)(
    "should call onCellEdit when code $field is edited",
    ({ field, inputIndex, initialValue, newValue }) => {
      renderDataTable();

      const inputs = screen.getAllByRole("textbox");
      // First input is code list label, then value/label pairs for each code
      const codeInput = inputs[inputIndex] as HTMLInputElement;

      expect(codeInput.value).toBe(initialValue);

      fireEvent.change(codeInput, { target: { value: newValue } });

      expect(mockOnCellEdit).toHaveBeenCalledWith(mockCodes[0], field, newValue);
    },
  );

  it("should render with empty codes array", () => {
    renderDataTable({ codeListLabel: "", codes: [] });

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Ajouter un code")).toBeInTheDocument();
  });

  describe("readOnly mode", () => {
    it("should hide the Add a code button when readOnly", () => {
      renderDataTable({ readOnly: true });

      expect(screen.queryByText("Ajouter un code")).not.toBeInTheDocument();
    });

    it("should hide the action menu when readOnly", () => {
      renderDataTable({ readOnly: true });

      expect(screen.queryByText("pi pi-ellipsis-v")).not.toBeInTheDocument();
    });

    it("should disable code list label and code inputs when readOnly", () => {
      renderDataTable({ readOnly: true });

      allTextboxes().forEach((input) => {
        expect(input).toHaveAttribute("readOnly");
      });
    });

    it("should grey out the code list label and code inputs when readOnly", () => {
      renderDataTable({ readOnly: true });

      allTextboxes().forEach((input) => {
        expect(input).toHaveClass("code-list-readonly-input");
      });
    });

    it("should not grey out the inputs when editable", () => {
      renderDataTable();

      allTextboxes().forEach((input) => {
        expect(input).not.toHaveClass("code-list-readonly-input");
      });
    });
  });

  describe("guarding an edited cell", () => {
    const mockOnCellCommit = vi.fn(() => Promise.resolve(false));
    const mockOnCodeListLabelCommit = vi.fn(() => Promise.resolve(false));

    /**
     * Reproduit ce que fait le vrai parent : chaque frappe met à jour l'état local, donc la
     * ligne est re-rendue avec la valeur saisie — c'est précisément ce qui rend l'édition fluide.
     */
    const Harness = ({ initialLabel = "Test Label" }: { initialLabel?: string }) => {
      const [codes, setCodes] = useState(mockCodes);
      const [label, setLabel] = useState(initialLabel);
      const onCodeListLabelChange = useCallback((newLabel: string) => {
        mockOnCodeListLabelChange(newLabel);
        setLabel(newLabel);
      }, []);
      const onCellEdit = useCallback(
        (rowData: CodeTableRow, field: "value" | "label", newValue: string) => {
          mockOnCellEdit(rowData, field, newValue);
          setCodes((current) =>
            current.map((code) => (code.id === rowData.id ? { ...code, [field]: newValue } : code)),
          );
        },
        [],
      );
      return (
        <CodeListDataTable
          codeListLabel={label}
          codes={codes}
          onCodeListLabelChange={onCodeListLabelChange}
          onCodeListLabelCommit={mockOnCodeListLabelCommit}
          onCellEdit={onCellEdit}
          onCellCommit={mockOnCellCommit}
          onDeleteCode={mockOnDeleteCode}
          onAddCode={mockOnAddCode}
          onMoveCode={mockOnMoveCode}
        />
      );
    };

    const renderTable = () => render(<Harness />);

    /** Rend le tableau et renvoie le champ du libellé du premier code. */
    const renderFirstLabelInput = () => {
      renderTable();
      return screen.getAllByPlaceholderText("Libellé")[0];
    };

    it("asks for a decision as soon as the user types, on the very first keystroke", async () => {
      const input = renderFirstLabelInput();

      fireEvent.change(input, { target: { value: "E" } });

      // La frappe est appliquée telle quelle — le caractère saisi ne disparaît pas…
      expect(mockOnCellEdit).toHaveBeenCalledWith(expect.anything(), "label", "E");
      // …et la décision est demandée dans la foulée, sans attendre la sortie du champ.
      await vi.waitFor(() =>
        expect(mockOnCellCommit).toHaveBeenCalledWith(
          expect.objectContaining({ id: "code-1" }),
          "label",
          {
            value: "E",
            previousValue: "Label 1",
          },
        ),
      );
    });

    it("asks only once per editing session, whatever the number of keystrokes", async () => {
      const input = renderFirstLabelInput();

      fireEvent.change(input, { target: { value: "E" } });
      await vi.waitFor(() => expect(mockOnCellCommit).toHaveBeenCalledTimes(1));
      fireEvent.change(input, { target: { value: "Eu" } });
      fireEvent.change(input, { target: { value: "Eur" } });

      // La suite de la saisie passe sans repasser par la garde.
      expect(mockOnCellEdit).toHaveBeenCalledTimes(3);
      expect(mockOnCellCommit).toHaveBeenCalledTimes(1);
    });

    it("does not ask anything when the field is merely traversed", () => {
      const input = renderFirstLabelInput();

      fireEvent.focus(input);
      fireEvent.blur(input);

      expect(mockOnCellCommit).not.toHaveBeenCalled();
    });

    it("does not take an incoming value for a user edit", () => {
      // Régression : le champ du libellé porte `autoFocus`, il prend le focus avant que l'état
      // ne soit initialisé. Le libellé arrivant ensuite ne doit pas passer pour une saisie.
      render(<Harness initialLabel="" />);
      const labelInput = screen.getByLabelText("Libellé de la liste de codes");
      fireEvent.focus(labelInput);
      fireEvent.blur(labelInput);

      expect(mockOnCodeListLabelCommit).not.toHaveBeenCalled();
    });

    it("freezes the field while the decision is being resolved", async () => {
      // La garde est asynchrone. Sans ce gel, les caractères tapés pendant sa résolution ne
      // seraient pas couverts par la décision — et disparaîtraient à la création d'une variante.
      let decide: (interrupted: boolean) => void = () => {};
      mockOnCellCommit.mockReturnValueOnce(
        new Promise<boolean>((resolve) => {
          decide = resolve;
        }),
      );
      const input = renderFirstLabelInput();

      fireEvent.change(input, { target: { value: "E" } });

      await vi.waitFor(() => expect(input).toHaveAttribute("readonly"));

      decide(true);
      await vi.waitFor(() => expect(input).not.toHaveAttribute("readonly"));
    });

    it("gives the focus back to the edited cell when a dialog interrupted the edit", async () => {
      // Sans cela, l'utilisateur au clavier est éjecté du tableau après chaque confirmation.
      mockOnCellCommit.mockResolvedValueOnce(true);
      const input = renderFirstLabelInput();

      fireEvent.change(input, { target: { value: "E" } });

      await vi.waitFor(() => expect(input).toHaveFocus());
    });

    it("leaves the focus alone when nothing interrupted the edit", async () => {
      // L'utilisateur n'a pas été dérangé : lui déplacer le focus serait gratuit.
      mockOnCellCommit.mockResolvedValueOnce(false);
      const input = renderFirstLabelInput();

      fireEvent.change(input, { target: { value: "E" } });

      await vi.waitFor(() => expect(mockOnCellCommit).toHaveBeenCalled());
      expect(input).not.toHaveFocus();
    });

    it("guards the code list label the same way", async () => {
      renderTable();
      const labelInput = screen.getByLabelText("Libellé de la liste de codes");

      fireEvent.change(labelInput, { target: { value: "Nouveau" } });

      await vi.waitFor(() =>
        expect(mockOnCodeListLabelCommit).toHaveBeenCalledWith({
          value: "Nouveau",
          previousValue: "Test Label",
        }),
      );
    });
  });

  describe("doublons dans la liste", () => {
    const duplicateCodes: CodeTableRow[] = [
      { id: "code-1", value: "1", label: "Oui", categoryId: "category-1" },
      { id: "code-2", value: "2", label: "Non", categoryId: "category-2" },
      { id: "code-3", value: "1", label: "Ne sait pas", categoryId: "category-3" },
      { id: "code-4", value: "4", label: "Oui", categoryId: "category-4" },
    ];
    const VALUE_GROUP = "La valeur « 1 » est utilisée sur les lignes 1, 3";
    const LABEL_GROUP = "Le libellé « Oui » est utilisé sur les lignes 1, 4";
    const valueCells = () => screen.getAllByLabelText("Valeur");
    const labelCells = () => screen.getAllByLabelText("Libellé");
    const duplicatesPanel = () => screen.queryByRole("region", { name: "Doublons dans la liste" });

    it("should not show anything before a cell is left", () => {
      renderDataTable({ codes: duplicateCodes });

      expect(duplicatesPanel()).not.toBeInTheDocument();
      expect(valueCells()[2]).not.toHaveClass("p-invalid");
    });

    it("should explain each duplicate value with the rows involved once a value cell is left", () => {
      renderDataTable({ codes: duplicateCodes });

      fireEvent.blur(valueCells()[1]);

      const panel = duplicatesPanel()!;
      expect(within(panel).getByRole("button", { name: VALUE_GROUP })).toBeInTheDocument();
      expect(within(panel).queryByText(LABEL_GROUP)).not.toBeInTheDocument();
    });

    it("should flag both cells of the duplicate and link them to the explanation", () => {
      renderDataTable({ codes: duplicateCodes });

      fireEvent.blur(valueCells()[1]);

      const explanationId = screen.getByRole("button", { name: VALUE_GROUP }).id;
      for (const cell of [valueCells()[0], valueCells()[2]]) {
        expect(cell).toHaveClass("p-invalid");
        expect(cell).toHaveAttribute("aria-invalid", "true");
        expect(cell).toHaveAttribute("aria-describedby", explanationId);
      }
      expect(valueCells()[1]).not.toHaveClass("p-invalid");
    });

    it("should explain each duplicate category label once a label cell is left", () => {
      renderDataTable({ codes: duplicateCodes });

      fireEvent.blur(labelCells()[0]);

      expect(screen.getByRole("button", { name: LABEL_GROUP })).toBeInTheDocument();
      expect(labelCells()[0]).toHaveClass("p-invalid");
      expect(labelCells()[3]).toHaveClass("p-invalid");
    });

    it("should number the rows so that the explanation can be matched with the table", () => {
      renderDataTable({ codes: duplicateCodes });

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows.map((row) => row.querySelector("td")?.textContent)).toEqual(["1", "2", "3", "4"]);
    });

    it("should move the focus to the first cell of a duplicate when its explanation is clicked", async () => {
      renderDataTable({ codes: duplicateCodes, showAllErrors: true });

      fireEvent.click(screen.getByRole("button", { name: LABEL_GROUP }));

      await waitFor(() => expect(labelCells()[0]).toHaveFocus());
    });

    it("should remove the explanation as soon as the duplicate is fixed", () => {
      const { rerender } = renderDataTable({ codes: duplicateCodes });
      fireEvent.blur(valueCells()[1]);

      rerender(
        <CodeListDataTable
          codeListLabel="Test Label"
          codes={duplicateCodes.map((code) =>
            code.id === "code-3" ? { ...code, value: "3" } : code,
          )}
          onCodeListLabelChange={mockOnCodeListLabelChange}
          onCellEdit={mockOnCellEdit}
          onDeleteCode={mockOnDeleteCode}
          onAddCode={mockOnAddCode}
        />,
      );

      expect(duplicatesPanel()).not.toBeInTheDocument();
      expect(valueCells()[0]).not.toHaveClass("p-invalid");
    });

    const EditableTable = ({
      initialCodes,
      showAllErrors,
    }: {
      initialCodes: CodeTableRow[];
      showAllErrors?: boolean;
    }) => {
      const [codes, setCodes] = useState(initialCodes);
      return (
        <CodeListDataTable
          codeListLabel="Test Label"
          codes={codes}
          showAllErrors={showAllErrors}
          onCodeListLabelChange={mockOnCodeListLabelChange}
          onCellEdit={(row, field, value) =>
            setCodes((current) =>
              current.map((code) => (code.id === row.id ? { ...code, [field]: value } : code)),
            )
          }
          onDeleteCode={mockOnDeleteCode}
          onAddCode={mockOnAddCode}
        />
      );
    };
    const uniqueCodes: CodeTableRow[] = [
      { id: "code-1", value: "1", label: "Oui", categoryId: "category-1" },
      { id: "code-2", value: "2", label: "Non", categoryId: "category-2" },
    ];

    it("should not flag a new duplicate while it is being typed, even after a cell was left", () => {
      render(<EditableTable initialCodes={uniqueCodes} />);
      fireEvent.blur(valueCells()[0]);

      fireEvent.change(valueCells()[1], { target: { value: "1" } });

      expect(duplicatesPanel()).not.toBeInTheDocument();
      expect(valueCells()[0]).not.toHaveClass("p-invalid");
    });

    it("should flag the new duplicate once the edited cell is left", () => {
      render(<EditableTable initialCodes={uniqueCodes} />);

      fireEvent.change(valueCells()[1], { target: { value: "1" } });
      fireEvent.blur(valueCells()[1]);

      expect(
        screen.getByRole("button", { name: "La valeur « 1 » est utilisée sur les lignes 1, 2" }),
      ).toBeInTheDocument();
    });

    it("should clear a duplicate as soon as one of its cells is being fixed", () => {
      render(<EditableTable initialCodes={duplicateCodes} />);
      fireEvent.blur(valueCells()[0]);
      expect(screen.getByRole("button", { name: VALUE_GROUP })).toBeInTheDocument();

      fireEvent.change(valueCells()[2], { target: { value: "3" } });

      expect(screen.queryByRole("button", { name: VALUE_GROUP })).not.toBeInTheDocument();
      expect(valueCells()[0]).not.toHaveClass("p-invalid");
    });

    it("should keep a duplicate hidden while its cell is edited back to the same value", () => {
      render(<EditableTable initialCodes={duplicateCodes} />);
      fireEvent.blur(valueCells()[0]);

      fireEvent.change(valueCells()[2], { target: { value: "" } });
      fireEvent.change(valueCells()[2], { target: { value: "1" } });

      expect(screen.queryByRole("button", { name: VALUE_GROUP })).not.toBeInTheDocument();
    });

    it("should still wait for the cell to be left after a refused global save", () => {
      render(<EditableTable initialCodes={uniqueCodes} showAllErrors />);

      fireEvent.change(valueCells()[1], { target: { value: "1" } });

      expect(duplicatesPanel()).not.toBeInTheDocument();
    });

    it("should not flag empty rows as duplicates", () => {
      renderDataTable({
        codes: [
          { id: "code-1", value: "", label: "", categoryId: "category-1" },
          { id: "code-2", value: "", label: "", categoryId: "category-2" },
        ],
      });

      fireEvent.blur(valueCells()[1]);
      fireEvent.blur(labelCells()[1]);

      expect(duplicatesPanel()).not.toBeInTheDocument();
    });

    it("should list every duplicate without blur when errors are forced by the global save", () => {
      renderDataTable({ codes: duplicateCodes, showAllErrors: true });

      expect(screen.getByRole("button", { name: VALUE_GROUP })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: LABEL_GROUP })).toBeInTheDocument();
    });
  });
});
