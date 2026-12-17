import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { type ChangeEvent, forwardRef, useCallback, useEffect, useRef } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";

import { PhysicalInstanceDialog } from "./PhysicalInstanceCreationDialog";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        "physicalInstance.creation.title": "Create a new physical instance",
        "physicalInstance.creation.label": "Label",
        "physicalInstance.creation.description": "Description",
        "physicalInstance.creation.group": "Group",
        "physicalInstance.creation.studyUnit": "Study Unit",
        "physicalInstance.creation.selectGroup": "Select a group",
        "physicalInstance.creation.selectStudyUnit": "Select a study unit",
        "physicalInstance.creation.cancel": "Cancel",
        "physicalInstance.creation.create": "Create",
        "physicalInstance.view.editModal.title": "Edit",
        "physicalInstance.view.editModal.cancel": "Cancel",
        "physicalInstance.view.editModal.save": "Save",
        "physicalInstance.view.duplicateModal.title": "Duplicate the physical instance",
        "physicalInstance.view.duplicateModal.cancel": "Cancel",
        "physicalInstance.view.duplicateModal.confirm": "Duplicate",
      };
      return translations[key] || key;
    },
  }),
}));

const mockUseGroups = vi.fn();
const mockUseGroupDetails = vi.fn();

const appProperties = vi.hoisted(() => ({
  colecticaLangs: undefined as string[] | undefined,
  hiddenFields: undefined as Record<string, string[]> | undefined,
}));
vi.mock("../../../../application/app-context", () => ({
  useAppContext: () => ({ properties: appProperties }),
}));

vi.mock("../../../hooks/useGroups", () => ({
  useGroups: (...args: unknown[]) => {
    mockUseGroups(...args);
    return {
      data: [
        {
          id: "group-1",
          label: "Group 1",
          agency: "agency-1",
          versionDate: "2024-01-01",
        },
        {
          id: "group-2",
          label: "Group 2",
          agency: "agency-2",
          versionDate: "2024-01-02",
        },
      ],
      isLoading: false,
    };
  },
}));

vi.mock("../../../hooks/useGroupDetails", () => ({
  useGroupDetails: (agencyId: string | null, groupId: string | null) => {
    mockUseGroupDetails(agencyId, groupId);
    if (agencyId === "agency-1" && groupId === "group-1") {
      return {
        data: {
          items: [
            { $type: "Group", ID: "group-1", Agency: "agency-1", StudyUnitReference: [] },
            {
              $type: "StudyUnit",
              ID: "study-1",
              Agency: "agency-1",
              Version: "1.0",
              Citation: {
                Title: [
                  { "@language": "fr-FR", "@value": "Study Unit 1" },
                  { "@language": "en-GB", "@value": "Study Unit 1 (en)" },
                ],
              },
            },
            {
              $type: "StudyUnit",
              ID: "study-2",
              Agency: "agency-1",
              Version: "1.0",
              Citation: {
                Title: [{ "@language": "fr-FR", "@value": "Study Unit 2" }],
              },
            },
            {
              $type: "StudyUnit",
              ID: "study-en",
              Agency: "agency-1",
              Version: "1.0",
              Citation: {
                Title: [{ "@language": "en-GB", "@value": "English Study Unit" }],
              },
            },
          ],
        },
        isLoading: false,
      };
    }
    return { data: null, isLoading: false };
  },
}));

vi.mock("@mantle-ui/react/inputtext", () => ({
  InputText: forwardRef<HTMLInputElement, any>(({ id, value, onChange, ...props }, ref) => (
    <input ref={ref} id={id} value={value} onChange={onChange} {...props} />
  )),
}));

vi.mock("@mantle-ui/react/dropdown", async () => {
  const { NativeOptions } = await import("../../pages/pages.testing");
  return {
    Dropdown: ({ id, value, options, onChange, placeholder, disabled, className }: any) => {
      const handleChange = useCallback(
        (e: ChangeEvent<HTMLSelectElement>) => onChange({ value: e.target.value || null }),
        [onChange],
      );
      return (
        <select
          id={id}
          value={value || ""}
          onChange={handleChange}
          disabled={disabled}
          className={className}
          data-testid={`dropdown-${id}`}
        >
          <option value="">{placeholder}</option>
          <NativeOptions options={options} />
        </select>
      );
    },
  };
});

vi.mock("@mantle-ui/react/button", () => ({
  Button: ({ label, onClick, type = "button", className, disabled, loading }: any) => (
    <button type={type} onClick={onClick} className={className} disabled={disabled || loading}>
      {label}
    </button>
  ),
}));

// Mock fidèle au comportement de focus de PrimeReact : à l'ouverture (onEntered),
// la Dialog appelle d'abord onShow() puis, si le focus n'est PAS déjà à l'intérieur
// de la modale, le pose sur le bouton de fermeture (cf. dialog.esm.js `focus()`).
vi.mock("@mantle-ui/react/dialog", () => ({
  Dialog: ({ header, visible, children, onHide, onShow, className }: any) => {
    const dialogRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const onShowRef = useRef(onShow);

    useEffect(() => {
      onShowRef.current = onShow;
    });

    useEffect(() => {
      if (!visible) return;
      onShowRef.current?.();
      if (!dialogRef.current?.contains(document.activeElement)) {
        closeRef.current?.focus();
      }
    }, [visible]);

    if (!visible) return null;
    return (
      <div ref={dialogRef} className={className} data-testid="dialog">
        <h2>{header}</h2>
        <button ref={closeRef} type="button" onClick={onHide} data-testid="close-button">
          Close
        </button>
        {children}
      </div>
    );
  },
}));

const existingInstanceData = {
  label: "Existing Label",
  group: { id: "group-1", agency: "agency-1" },
  studyUnit: { id: "study-1", agency: "agency-1" },
};

const currentGroupAndStudyUnitData = {
  label: "Existing Label",
  group: { id: "group-9", agency: "agency-9", label: "Groupe courant" },
  studyUnit: { id: "study-9", agency: "agency-9", label: "Étude courante" },
};

const duplicateInitialData = {
  label: "Existing Label (copy)",
  group: { id: "group-1", agency: "agency-1" },
  studyUnit: { id: "study-1", agency: "agency-1" },
};

const duplicateWithLockedGroupLabel = {
  ...duplicateInitialData,
  group: { id: "group-1", agency: "agency-1", label: "Groupe courant" },
};

describe("PhysicalInstanceDialog", () => {
  const mockOnHide = vi.fn();
  const mockOnSubmitCreate = vi.fn();
  const mockOnSubmitEdit = vi.fn();

  // Remplit libellé, groupe puis étude (celle-ci n'est active qu'une fois le groupe choisi).
  const fillCreateForm = async () => {
    fireEvent.change(screen.getByLabelText("Label"), { target: { value: "Test Label" } });
    fireEvent.change(screen.getByTestId("dropdown-group"), { target: { value: "group-1" } });

    await waitFor(() => {
      expect(screen.getByTestId("dropdown-studyUnit")).not.toBeDisabled();
    });

    fireEvent.change(screen.getByTestId("dropdown-studyUnit"), { target: { value: "study-1" } });
  };

  const clickSaveOnceEnabled = async () => {
    const saveButton = screen.getByText("Save");
    await waitFor(() => {
      expect(saveButton).not.toBeDisabled();
    });
    fireEvent.click(saveButton);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    appProperties.colecticaLangs = undefined;
    appProperties.hiddenFields = undefined;
  });

  describe("Create mode", () => {
    const defaultCreateProps = {
      visible: true,
      onHide: mockOnHide,
      mode: "create" as const,
      onSubmitCreate: mockOnSubmitCreate,
    };

    it("should render the dialog in create mode when visible is true", () => {
      render(<PhysicalInstanceDialog {...defaultCreateProps} />);

      expect(screen.getByText("Create a new physical instance")).toBeInTheDocument();
      expect(screen.getByLabelText("Label")).toBeInTheDocument();
      expect(screen.getByLabelText("Group")).toBeInTheDocument();
      expect(screen.getByLabelText("Study Unit")).toBeInTheDocument();
    });

    it("should label study units in the configured Colectica language", async () => {
      appProperties.colecticaLangs = ["en-GB"];
      render(<PhysicalInstanceDialog {...defaultCreateProps} />);

      fireEvent.change(screen.getByTestId("dropdown-group"), { target: { value: "group-1" } });

      expect(await screen.findByRole("option", { name: "English Study Unit" })).toBeInTheDocument();
    });

    it("should not render the dialog when visible is false", () => {
      render(<PhysicalInstanceDialog {...defaultCreateProps} visible={false} />);

      expect(screen.queryByText("Create a new physical instance")).not.toBeInTheDocument();
    });

    it("should have create button disabled when form is incomplete", () => {
      render(<PhysicalInstanceDialog {...defaultCreateProps} />);

      const createButton = screen.getByText("Create");
      expect(createButton).toBeDisabled();
    });

    it("should enable create button when all fields are filled", async () => {
      render(<PhysicalInstanceDialog {...defaultCreateProps} />);

      await fillCreateForm();

      await waitFor(() => {
        const createButton = screen.getByText("Create");
        expect(createButton).not.toBeDisabled();
      });
    });

    it("should call onSubmitCreate with correct data when form is submitted", async () => {
      mockOnSubmitCreate.mockResolvedValue(undefined);
      render(<PhysicalInstanceDialog {...defaultCreateProps} />);

      await fillCreateForm();

      const createButton = screen.getByText("Create");
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(mockOnSubmitCreate).toHaveBeenCalledWith({
          label: "Test Label",
          description: "",
          dataRelationshipLabel: "Structure : Test Label",
          logicalRecordLabel: "Enregistrement logique : Test Label",
          group: { id: "group-1", agency: "agency-1" },
          studyUnit: { id: "study-1", agency: "agency-1" },
        });
      });
    });

    it("sends the description typed in the form", async () => {
      mockOnSubmitCreate.mockResolvedValue(undefined);
      render(<PhysicalInstanceDialog {...defaultCreateProps} />);

      await fillCreateForm();
      fireEvent.change(screen.getByLabelText("Description"), {
        target: { value: "Fichier de septembre" },
      });
      fireEvent.click(screen.getByText("Create"));

      await waitFor(() => {
        expect(mockOnSubmitCreate).toHaveBeenCalledWith(
          expect.objectContaining({ description: "Fichier de septembre" }),
        );
      });
    });

    it("hides the description and leaves it out of the submitted data when the configuration hides it", async () => {
      appProperties.hiddenFields = { "physical-instance": ["description"] };
      mockOnSubmitCreate.mockResolvedValue(undefined);
      render(<PhysicalInstanceDialog {...defaultCreateProps} />);

      expect(screen.queryByLabelText("Description")).not.toBeInTheDocument();

      await fillCreateForm();
      fireEvent.click(screen.getByText("Create"));

      await waitFor(() => {
        expect(mockOnSubmitCreate).toHaveBeenCalled();
      });
      expect(mockOnSubmitCreate.mock.calls[0][0]).not.toHaveProperty("description");
    });

    it("should call onHide when cancel button is clicked", () => {
      render(<PhysicalInstanceDialog {...defaultCreateProps} />);

      const cancelButton = screen.getByText("Cancel");
      fireEvent.click(cancelButton);

      expect(mockOnHide).toHaveBeenCalledTimes(1);
    });

    it("labels the study units in the default Colectica language", () => {
      appProperties.colecticaLangs = ["en-GB"];
      render(<PhysicalInstanceDialog {...defaultCreateProps} />);

      fireEvent.change(screen.getByTestId("dropdown-group"), { target: { value: "group-1" } });

      expect(screen.getByRole("option", { name: "Study Unit 1 (en)" })).toBeInTheDocument();
    });

    it("should disable study unit dropdown when no group is selected", () => {
      render(<PhysicalInstanceDialog {...defaultCreateProps} />);

      const studyUnitDropdown = screen.getByTestId("dropdown-studyUnit");
      expect(studyUnitDropdown).toBeDisabled();
    });

    it("should have correct CSS classes", () => {
      render(<PhysicalInstanceDialog {...defaultCreateProps} />);

      const dialog = screen.getByTestId("dialog");
      expect(dialog).toHaveClass("ddi");
      expect(dialog).toHaveClass("physical-instance-creation-dialog");
    });

    it("should focus the label input when the dialog is shown, not the close button", () => {
      render(<PhysicalInstanceDialog {...defaultCreateProps} />);

      expect(screen.getByLabelText("Label")).toHaveFocus();
      expect(screen.getByTestId("close-button")).not.toHaveFocus();
    });
  });

  describe("Edit mode", () => {
    const defaultEditProps = {
      visible: true,
      onHide: mockOnHide,
      mode: "edit" as const,
      initialData: {
        label: "Existing Label",
        group: { id: "group-1", agency: "agency-1" },
        studyUnit: { id: "study-1", agency: "agency-1" },
      },
      onSubmitEdit: mockOnSubmitEdit,
    };

    it("should render the dialog in edit mode with correct title", () => {
      render(<PhysicalInstanceDialog {...defaultEditProps} />);

      expect(screen.getByText("Edit")).toBeInTheDocument();
    });

    it("should display initial label data", () => {
      render(<PhysicalInstanceDialog {...defaultEditProps} />);

      const labelInput = screen.getByLabelText("Label") as HTMLInputElement;
      expect(labelInput.value).toBe("Existing Label");
    });

    it("should show save button in edit mode", () => {
      render(<PhysicalInstanceDialog {...defaultEditProps} />);

      expect(screen.getByText("Save")).toBeInTheDocument();
    });

    it("should disable group and studyUnit dropdowns in edit mode", () => {
      render(<PhysicalInstanceDialog {...defaultEditProps} />);

      expect(screen.getByTestId("dropdown-group")).toBeDisabled();
      expect(screen.getByTestId("dropdown-studyUnit")).toBeDisabled();
    });

    it("shows the current group and study unit labels without loading them", () => {
      render(
        <PhysicalInstanceDialog {...defaultEditProps} initialData={currentGroupAndStudyUnitData} />,
      );

      expect(screen.getByTestId("dropdown-group")).toHaveDisplayValue("Groupe courant");
      expect(screen.getByTestId("dropdown-studyUnit")).toHaveDisplayValue("Étude courante");
    });

    it("does not fetch the groups nor the group details, both selects being read-only", () => {
      render(<PhysicalInstanceDialog {...defaultEditProps} />);

      expect(mockUseGroups).toHaveBeenCalled();
      for (const [options] of mockUseGroups.mock.calls) {
        expect(options).toEqual({ enabled: false });
      }
      expect(mockUseGroupDetails).toHaveBeenCalled();
      for (const args of mockUseGroupDetails.mock.calls) {
        expect(args).toEqual([null, null]);
      }
    });

    it("should call onSubmitEdit when form is submitted in edit mode", async () => {
      mockOnSubmitEdit.mockResolvedValue(undefined);
      render(<PhysicalInstanceDialog {...defaultEditProps} />);

      await clickSaveOnceEnabled();

      await waitFor(() => {
        expect(mockOnSubmitEdit).toHaveBeenCalledWith({
          label: "Existing Label",
          description: "",
          dataRelationshipLabel: "Structure : Existing Label",
          logicalRecordLabel: "Enregistrement logique : Existing Label",
          group: { id: "group-1", agency: "agency-1" },
          studyUnit: { id: "study-1", agency: "agency-1" },
        });
      });
    });

    it("pre-fills the current description and sends it once changed", async () => {
      mockOnSubmitEdit.mockResolvedValue(undefined);
      render(
        <PhysicalInstanceDialog
          {...defaultEditProps}
          initialData={{ ...defaultEditProps.initialData, description: "Ancienne description" }}
        />,
      );

      const description = screen.getByLabelText("Description");
      expect(description).toHaveValue("Ancienne description");

      fireEvent.change(description, { target: { value: "Nouvelle description" } });
      await clickSaveOnceEnabled();

      await waitFor(() => {
        expect(mockOnSubmitEdit).toHaveBeenCalledWith(
          expect.objectContaining({ description: "Nouvelle description" }),
        );
      });
    });
  });

  describe("Edit mode with a hidden description", () => {
    it("hides the description and leaves the current one out of the submitted data", async () => {
      appProperties.hiddenFields = { "physical-instance": ["description"] };
      mockOnSubmitEdit.mockResolvedValue(undefined);
      render(
        <PhysicalInstanceDialog
          visible
          onHide={mockOnHide}
          mode="edit"
          initialData={{
            label: "Existing Label",
            description: "Ancienne description",
            group: { id: "group-1", agency: "agency-1" },
            studyUnit: { id: "study-1", agency: "agency-1" },
          }}
          onSubmitEdit={mockOnSubmitEdit}
        />,
      );

      expect(screen.queryByLabelText("Description")).not.toBeInTheDocument();

      await clickSaveOnceEnabled();

      await waitFor(() => {
        expect(mockOnSubmitEdit).toHaveBeenCalled();
      });
      expect(mockOnSubmitEdit.mock.calls[0][0]).not.toHaveProperty("description");
    });
  });

  describe("Duplicate mode", () => {
    const mockOnSubmitDuplicate = vi.fn();
    const defaultDuplicateProps = {
      visible: true,
      onHide: mockOnHide,
      mode: "duplicate" as const,
      initialData: duplicateInitialData,
      onSubmitDuplicate: mockOnSubmitDuplicate,
    };

    it("shows the locked group label without fetching the groups list", () => {
      render(
        <PhysicalInstanceDialog
          {...defaultDuplicateProps}
          initialData={duplicateWithLockedGroupLabel}
        />,
      );

      expect(screen.getByTestId("dropdown-group")).toHaveDisplayValue("Groupe courant");
      expect(mockUseGroups).toHaveBeenCalled();
      for (const [options] of mockUseGroups.mock.calls) {
        expect(options).toEqual({ enabled: false });
      }
    });

    it("still loads the group details to list the study units to choose from", () => {
      render(<PhysicalInstanceDialog {...defaultDuplicateProps} />);

      expect(mockUseGroupDetails).toHaveBeenCalledWith("agency-1", "group-1");
      expect(screen.getByRole("option", { name: "Study Unit 2" })).toBeInTheDocument();
    });

    it("should render the dialog in duplicate mode with correct title and confirm button", () => {
      render(<PhysicalInstanceDialog {...defaultDuplicateProps} />);

      expect(screen.getByText("Duplicate the physical instance")).toBeInTheDocument();
      expect(screen.getByText("Duplicate")).toBeInTheDocument();
    });

    it("should pre-fill the label with the provided initial label", () => {
      render(<PhysicalInstanceDialog {...defaultDuplicateProps} />);

      const labelInput = screen.getByLabelText("Label") as HTMLInputElement;
      expect(labelInput.value).toBe("Existing Label (copy)");
    });

    it("should disable the group dropdown but keep the study unit dropdown enabled", () => {
      render(<PhysicalInstanceDialog {...defaultDuplicateProps} />);

      expect(screen.getByTestId("dropdown-group")).toBeDisabled();
      expect(screen.getByTestId("dropdown-studyUnit")).not.toBeDisabled();
    });

    it("should allow changing the study unit before duplicating", async () => {
      render(<PhysicalInstanceDialog {...defaultDuplicateProps} />);

      const studyUnitDropdown = screen.getByTestId("dropdown-studyUnit");
      fireEvent.change(studyUnitDropdown, { target: { value: "study-2" } });

      expect((studyUnitDropdown as HTMLSelectElement).value).toBe("study-2");
    });

    it("should call onSubmitDuplicate with the entered label and chosen study unit", async () => {
      mockOnSubmitDuplicate.mockResolvedValue(undefined);
      render(<PhysicalInstanceDialog {...defaultDuplicateProps} />);

      const labelInput = screen.getByLabelText("Label");
      fireEvent.change(labelInput, { target: { value: "My Duplicate" } });

      const studyUnitDropdown = screen.getByTestId("dropdown-studyUnit");
      fireEvent.change(studyUnitDropdown, { target: { value: "study-2" } });

      const confirmButton = screen.getByText("Duplicate");
      fireEvent.click(confirmButton);

      await waitFor(() => {
        expect(mockOnSubmitDuplicate).toHaveBeenCalledWith({
          label: "My Duplicate",
          dataRelationshipLabel: "Structure : My Duplicate",
          logicalRecordLabel: "Enregistrement logique : My Duplicate",
          group: { id: "group-1", agency: "agency-1" },
          studyUnit: { id: "study-2", agency: "agency-1" },
        });
      });
    });
  });

  describe("Form reset behavior", () => {
    it("should not reset form after successful creation (to avoid flash of empty form before redirect)", async () => {
      const mockOnSubmitCreate = vi.fn().mockResolvedValue(undefined);
      render(
        <PhysicalInstanceDialog
          visible={true}
          onHide={mockOnHide}
          mode="create"
          onSubmitCreate={mockOnSubmitCreate}
        />,
      );

      // Fill the form
      await fillCreateForm();

      // Submit the form
      const createButton = screen.getByText("Create");
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(mockOnSubmitCreate).toHaveBeenCalled();
      });

      // After successful creation, the form should still have its values
      // (not reset) to avoid flash of empty form before redirect
      const labelInputAfter = screen.getByLabelText("Label") as HTMLInputElement;
      expect(labelInputAfter.value).toBe("Test Label");
    });

    it("should not reset form after edit submission (parent handles closing)", async () => {
      const mockOnSubmitEdit = vi.fn().mockResolvedValue(undefined);
      render(
        <PhysicalInstanceDialog
          visible={true}
          onHide={mockOnHide}
          mode="edit"
          initialData={existingInstanceData}
          onSubmitEdit={mockOnSubmitEdit}
        />,
      );

      // Modify the label
      const labelInput = screen.getByLabelText("Label");
      fireEvent.change(labelInput, { target: { value: "Modified Label" } });

      // Submit the form
      await clickSaveOnceEnabled();

      await waitFor(() => {
        expect(mockOnSubmitEdit).toHaveBeenCalled();
      });

      // The dialog does not reset the form itself in edit mode;
      // the parent closes the modal which triggers handleHide → resetForm
      const labelInputAfter = screen.getByLabelText("Label") as HTMLInputElement;
      expect(labelInputAfter.value).toBe("Modified Label");
    });
  });
});
