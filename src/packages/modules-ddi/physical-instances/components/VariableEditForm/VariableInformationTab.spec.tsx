import { render, screen, fireEvent } from "@testing-library/react";
import { type ChangeEvent, useCallback } from "react";
import { describe, it, expect, vi } from "vitest";

import { VariableInformationTab } from "./VariableInformationTab";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, string>) => {
      const translations: Record<string, string> = {
        "physicalInstance.view.columns.name": "Nom",
        "physicalInstance.view.columns.label": "Label",
        "physicalInstance.view.columns.description": "Description",
        "physicalInstance.view.validation.required": "Ce champ est obligatoire",
      };
      if (key === "physicalInstance.view.validation.duplicateOf") {
        return `Déjà utilisé par la variable ${options?.variable}`;
      }
      return translations[key] || key;
    },
  }),
}));

vi.mock("@mantle-ui/react/inputtext", () => ({
  InputText: ({ id, value, onChange, onBlur, required, className, ...aria }: any) => (
    <input
      id={id}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      required={required}
      className={className}
      aria-invalid={aria["aria-invalid"]}
      aria-describedby={aria["aria-describedby"]}
    />
  ),
}));

vi.mock("@components/rich-editor/react-md-editor", () => ({
  MDEditor: ({ text, handleChange }: any) => {
    const onChange = useCallback(
      (e: ChangeEvent<HTMLTextAreaElement>) => handleChange(e.target.value),
      [handleChange],
    );
    return (
      <textarea
        id="variable-description"
        value={text}
        onChange={onChange}
        aria-label="Description"
      />
    );
  },
}));

describe("VariableInformationTab", () => {
  const mockOnNameChange = vi.fn();
  const mockOnLabelChange = vi.fn();
  const mockOnDescriptionChange = vi.fn();

  const defaultProps = {
    name: "testVar",
    label: "Test Variable",
    description: "Test description",
    onNameChange: mockOnNameChange,
    onLabelChange: mockOnLabelChange,
    onDescriptionChange: mockOnDescriptionChange,
  };

  it("should render all fields with correct values", () => {
    render(<VariableInformationTab {...defaultProps} />);

    const nameInput = screen.getByLabelText(/Nom/) as HTMLInputElement;
    const labelInput = screen.getByLabelText(/Label/) as HTMLInputElement;
    const descriptionInput = screen.getByLabelText("Description") as HTMLTextAreaElement;

    expect(nameInput.value).toBe("testVar");
    expect(labelInput.value).toBe("Test Variable");
    expect(descriptionInput.value).toBe("Test description");
  });

  it("should call onNameChange when name input changes", () => {
    render(<VariableInformationTab {...defaultProps} />);

    const nameInput = screen.getByLabelText(/Nom/);
    fireEvent.change(nameInput, { target: { value: "newName" } });

    expect(mockOnNameChange).toHaveBeenCalledWith("newName");
  });

  it("should call onLabelChange when label input changes", () => {
    render(<VariableInformationTab {...defaultProps} />);

    const labelInput = screen.getByLabelText(/Label/);
    fireEvent.change(labelInput, { target: { value: "New Label" } });

    expect(mockOnLabelChange).toHaveBeenCalledWith("New Label");
  });

  it("should call onDescriptionChange when description textarea changes", () => {
    render(<VariableInformationTab {...defaultProps} />);

    const descriptionInput = screen.getByLabelText("Description");
    fireEvent.change(descriptionInput, {
      target: { value: "New description" },
    });

    expect(mockOnDescriptionChange).toHaveBeenCalledWith("New description");
  });

  it("should mark name and label as required", () => {
    render(<VariableInformationTab {...defaultProps} />);

    const nameInput = screen.getByLabelText(/Nom/) as HTMLInputElement;
    const labelInput = screen.getByLabelText(/Label/) as HTMLInputElement;

    expect(nameInput).toHaveAttribute("required");
    expect(labelInput).toHaveAttribute("required");
  });

  it("should display validation error for empty name", () => {
    const propsWithError = {
      ...defaultProps,
      name: "",
      nameError: true,
    };
    render(<VariableInformationTab {...propsWithError} />);
    fireEvent.blur(screen.getByLabelText(/Nom/));

    expect(screen.getByText("Ce champ est obligatoire")).toBeInTheDocument();
  });

  it("should display validation error for empty label", () => {
    const propsWithError = {
      ...defaultProps,
      label: "",
      labelError: true,
    };
    render(<VariableInformationTab {...propsWithError} />);
    fireEvent.blur(screen.getByLabelText(/Label/));

    expect(screen.getByText("Ce champ est obligatoire")).toBeInTheDocument();
  });

  it("should add p-invalid class to name input when nameError is true", () => {
    const propsWithError = {
      ...defaultProps,
      name: "",
      nameError: true,
    };
    render(<VariableInformationTab {...propsWithError} />);
    fireEvent.blur(screen.getByLabelText(/Nom/));

    const nameInput = screen.getByLabelText(/Nom/);
    expect(nameInput).toHaveClass("p-invalid");
  });

  it("should add p-invalid class to label input when labelError is true", () => {
    const propsWithError = {
      ...defaultProps,
      label: "",
      labelError: true,
    };
    render(<VariableInformationTab {...propsWithError} />);
    fireEvent.blur(screen.getByLabelText(/Label/));

    const labelInput = screen.getByLabelText(/Label/);
    expect(labelInput).toHaveClass("p-invalid");
  });

  it("should not flag an empty name before the user leaves the field", () => {
    render(<VariableInformationTab {...defaultProps} name="" nameError />);

    expect(screen.queryByText("Ce champ est obligatoire")).not.toBeInTheDocument();
  });

  it("should not display validation errors when no errors", () => {
    render(<VariableInformationTab {...defaultProps} />);

    expect(screen.queryByText("Ce champ est obligatoire")).not.toBeInTheDocument();
  });

  describe("doublon de nom ou de libellé dans la PI", () => {
    it("should not flag a duplicate name while the user is still typing", () => {
      render(<VariableInformationTab {...defaultProps} name="AGE" nameDuplicateOf="AGE_REV" />);

      fireEvent.change(screen.getByLabelText(/Nom/), { target: { value: "AGE" } });

      expect(screen.queryByText("Déjà utilisé par la variable AGE_REV")).not.toBeInTheDocument();
      expect(screen.getByLabelText(/Nom/)).not.toHaveClass("p-invalid");
    });

    it("should flag a duplicate name once the user leaves the field", () => {
      render(<VariableInformationTab {...defaultProps} name="AGE" nameDuplicateOf="AGE_REV" />);

      fireEvent.blur(screen.getByLabelText(/Nom/));

      expect(screen.getByText("Déjà utilisé par la variable AGE_REV")).toBeInTheDocument();
      const nameInput = screen.getByLabelText(/Nom/);
      expect(nameInput).toHaveClass("p-invalid");
      expect(nameInput).toHaveAttribute("aria-invalid", "true");
      expect(nameInput).toHaveAttribute("aria-describedby", "variable-name-error");
    });

    it("should clear the duplicate error as soon as the value is fixed, without leaving the field", () => {
      const { rerender } = render(
        <VariableInformationTab {...defaultProps} name="AGE" nameDuplicateOf="AGE_REV" />,
      );
      fireEvent.blur(screen.getByLabelText(/Nom/));

      rerender(<VariableInformationTab {...defaultProps} name="AGE_2" />);

      expect(screen.queryByText("Déjà utilisé par la variable AGE_REV")).not.toBeInTheDocument();
    });

    it("should flag a duplicate label once the user leaves the field", () => {
      render(<VariableInformationTab {...defaultProps} label="Âge" labelDuplicateOf="AGE_REV" />);

      fireEvent.blur(screen.getByLabelText(/Label/));

      expect(screen.getByText("Déjà utilisé par la variable AGE_REV")).toBeInTheDocument();
      expect(screen.getByLabelText(/Label/)).toHaveClass("p-invalid");
    });

    it("should flag a duplicate without blur when errors are forced by the global save", () => {
      render(
        <VariableInformationTab
          {...defaultProps}
          name="AGE"
          nameDuplicateOf="AGE_REV"
          showAllErrors
        />,
      );

      expect(screen.getByText("Déjà utilisé par la variable AGE_REV")).toBeInTheDocument();
    });
  });
});
