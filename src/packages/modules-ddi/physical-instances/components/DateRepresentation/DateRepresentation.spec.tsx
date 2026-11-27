import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

import type { DateTimeRepresentation } from "../../types/api";
import { DateRepresentation } from "./DateRepresentation";

const DATE_TYPE_VOCABULARY_URI = "http://rdf-vocabulary.ddialliance.org/cv/DateType/1.1.2/";

const dateTypeCode = (value: string) => ({
  StringValue: value,
  ControlledVocabularyURI: DATE_TYPE_VOCABULARY_URI,
});

vi.mock("react-i18next", async () =>
  (await import("../representation.testing")).mockTranslations({
    "physicalInstance.view.date.type": "Type de date",
    "physicalInstance.view.date.selectType": "Sélectionnez un type de date",
    "physicalInstance.view.date.format": "Format de date",
  }),
);

vi.mock("@mantle-ui/react/inputtext", () => import("../representation.testing"));

vi.mock("@mantle-ui/react/dropdown", async () => {
  const { OptionsSelect } = await import("../representation.testing");
  return {
    Dropdown: ({ id, value, onChange, options, placeholder }: any) => (
      <OptionsSelect
        id={id}
        value={value}
        onChange={onChange}
        options={options}
        aria-label={placeholder}
      />
    ),
  };
});

const DATE_TIME_REPRESENTATION: DateTimeRepresentation = {
  DateTypeCode: dateTypeCode("DateTime"),
};

const TIME_REPRESENTATION: DateTimeRepresentation = {
  DateTypeCode: dateTypeCode("Time"),
};

describe("DateRepresentation", () => {
  const mockOnChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render date type dropdown", () => {
    render(<DateRepresentation representation={undefined} onChange={mockOnChange} />);

    expect(screen.getByLabelText("Type de date")).toBeInTheDocument();
  });

  it('should display default value "Date" when representation is undefined', () => {
    render(<DateRepresentation representation={undefined} onChange={mockOnChange} />);

    const dropdown = screen.getByLabelText("Sélectionnez un type de date") as HTMLSelectElement;
    expect(dropdown.value).toBe("Date");
  });

  it("should display initial value from representation", () => {
    render(
      <DateRepresentation representation={DATE_TIME_REPRESENTATION} onChange={mockOnChange} />,
    );

    const dropdown = screen.getByLabelText("Sélectionnez un type de date") as HTMLSelectElement;
    expect(dropdown.value).toBe("DateTime");
  });

  it("should render all date type options", () => {
    render(<DateRepresentation representation={undefined} onChange={mockOnChange} />);

    const expectedOptions = [
      "DateTime",
      "Date",
      "Time",
      "Year",
      "Month",
      "Day",
      "MonthDay",
      "YearMonth",
      "Duration",
      "Timespan",
      "Other",
    ];

    expectedOptions.forEach((option) => {
      expect(screen.getByText(option)).toBeInTheDocument();
    });
  });

  it("should call onChange when date type changes", () => {
    render(<DateRepresentation representation={undefined} onChange={mockOnChange} />);

    const dropdown = screen.getByLabelText("Sélectionnez un type de date");
    fireEvent.change(dropdown, { target: { value: "Year" } });

    expect(mockOnChange).toHaveBeenCalledWith({
      $type: "DateTimeRepresentationBaseType",
      DateTypeCode: dateTypeCode("Year"),
    });
  });

  it("should call onChange immediately on mount with default value", () => {
    render(<DateRepresentation representation={undefined} onChange={mockOnChange} />);

    expect(mockOnChange).toHaveBeenCalledWith({
      $type: "DateTimeRepresentationBaseType",
      DateTypeCode: dateTypeCode("Date"),
    });
  });

  it("should update when representation prop changes", () => {
    const { rerender } = render(
      <DateRepresentation representation={undefined} onChange={mockOnChange} />,
    );

    rerender(<DateRepresentation representation={TIME_REPRESENTATION} onChange={mockOnChange} />);

    const dropdown = screen.getByLabelText("Sélectionnez un type de date") as HTMLSelectElement;
    expect(dropdown.value).toBe("Time");
  });

  it("should handle change to each date type correctly", () => {
    render(<DateRepresentation representation={undefined} onChange={mockOnChange} />);

    const dropdown = screen.getByLabelText("Sélectionnez un type de date");

    const dateTypes = [
      "DateTime",
      "Date",
      "Time",
      "Year",
      "Month",
      "Day",
      "MonthDay",
      "YearMonth",
      "Duration",
      "Timespan",
      "Other",
    ];

    dateTypes.forEach((type) => {
      fireEvent.change(dropdown, { target: { value: type } });
      expect(mockOnChange).toHaveBeenCalledWith({
        $type: "DateTimeRepresentationBaseType",
        DateTypeCode: dateTypeCode(type),
      });
    });
  });

  it("should display the date field format from representation", () => {
    render(
      <DateRepresentation
        representation={{ DateTypeCode: dateTypeCode("Other"), DateFieldFormat: "DD/MM/YYYY" }}
        onChange={mockOnChange}
      />,
    );

    expect(screen.getByLabelText("Format de date")).toHaveValue("DD/MM/YYYY");
  });

  it("should keep the date field format from representation in onChange", () => {
    render(
      <DateRepresentation
        representation={{ DateTypeCode: dateTypeCode("Date"), DateFieldFormat: "YYYY-MM-DD" }}
        onChange={mockOnChange}
      />,
    );

    expect(mockOnChange).toHaveBeenLastCalledWith({
      $type: "DateTimeRepresentationBaseType",
      DateTypeCode: dateTypeCode("Date"),
      DateFieldFormat: "YYYY-MM-DD",
    });
  });

  it("should call onChange with the typed date field format", () => {
    render(<DateRepresentation representation={undefined} onChange={mockOnChange} />);

    fireEvent.change(screen.getByLabelText("Format de date"), {
      target: { value: "DD/MM/YYYY" },
    });

    expect(mockOnChange).toHaveBeenLastCalledWith({
      $type: "DateTimeRepresentationBaseType",
      DateTypeCode: dateTypeCode("Date"),
      DateFieldFormat: "DD/MM/YYYY",
    });
  });

  it("should omit the date field format when it is cleared", () => {
    render(
      <DateRepresentation
        representation={{ DateTypeCode: dateTypeCode("Date"), DateFieldFormat: "YYYY-MM-DD" }}
        onChange={mockOnChange}
      />,
    );

    fireEvent.change(screen.getByLabelText("Format de date"), { target: { value: "" } });

    expect(mockOnChange).toHaveBeenLastCalledWith({
      $type: "DateTimeRepresentationBaseType",
      DateTypeCode: dateTypeCode("Date"),
    });
  });

  it("should update the date field format when representation prop changes", () => {
    const { rerender } = render(
      <DateRepresentation representation={undefined} onChange={mockOnChange} />,
    );

    rerender(
      <DateRepresentation
        representation={{ DateTypeCode: dateTypeCode("Date"), DateFieldFormat: "YYYY" }}
        onChange={mockOnChange}
      />,
    );

    expect(screen.getByLabelText("Format de date")).toHaveValue("YYYY");
  });
});
