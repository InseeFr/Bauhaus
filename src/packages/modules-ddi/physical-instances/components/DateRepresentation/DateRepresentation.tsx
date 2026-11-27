import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";

import { Dropdown } from "@components/ui/dropdown";
import { InputText } from "@components/ui/input-text";

import { DATE_TYPE_VOCABULARY_URI } from "../../constants";
import type { DateTimeRepresentation } from "../../types/api";

interface DateRepresentationProps {
  representation?: DateTimeRepresentation;
  onChange: (representation: DateTimeRepresentation | undefined) => void;
}

const DATE_TYPE_OPTIONS = [
  { value: "DateTime", label: "DateTime" },
  { value: "Date", label: "Date" },
  { value: "Time", label: "Time" },
  { value: "Year", label: "Year" },
  { value: "Month", label: "Month" },
  { value: "Day", label: "Day" },
  { value: "MonthDay", label: "MonthDay" },
  { value: "YearMonth", label: "YearMonth" },
  { value: "Duration", label: "Duration" },
  { value: "Timespan", label: "Timespan" },
  { value: "Other", label: "Other" },
];

export const DateRepresentation = ({
  representation,
  onChange,
}: Readonly<DateRepresentationProps>) => {
  const { t } = useTranslation();
  const incomingDateTypeCode = representation?.DateTypeCode?.StringValue || "Date";
  const [dateTypeCode, setDateTypeCode] = useState(incomingDateTypeCode);
  const [previousIncomingDateTypeCode, setPreviousIncomingDateTypeCode] =
    useState(incomingDateTypeCode);
  const incomingDateFieldFormat = representation?.DateFieldFormat ?? "";
  const [dateFieldFormat, setDateFieldFormat] = useState(incomingDateFieldFormat);
  const [previousIncomingDateFieldFormat, setPreviousIncomingDateFieldFormat] =
    useState(incomingDateFieldFormat);

  if (incomingDateTypeCode !== previousIncomingDateTypeCode) {
    setPreviousIncomingDateTypeCode(incomingDateTypeCode);
    setDateTypeCode(incomingDateTypeCode);
  }

  if (incomingDateFieldFormat !== previousIncomingDateFieldFormat) {
    setPreviousIncomingDateFieldFormat(incomingDateFieldFormat);
    setDateFieldFormat(incomingDateFieldFormat);
  }

  useEffect(() => {
    const newRepresentation: DateTimeRepresentation = {
      $type: "DateTimeRepresentationBaseType",
      DateTypeCode: {
        StringValue: dateTypeCode,
        ControlledVocabularyURI: DATE_TYPE_VOCABULARY_URI,
      },
      ...(dateFieldFormat !== "" && { DateFieldFormat: dateFieldFormat }),
    };

    onChange(newRepresentation);
  }, [dateTypeCode, dateFieldFormat, onChange]);

  return (
    <>
      <div className="flex flex-column gap-2">
        <label htmlFor="date-type">{t("physicalInstance.view.date.type")}</label>
        <Dropdown
          id="date-type"
          name="dateType"
          value={dateTypeCode}
          onChange={(e) => setDateTypeCode(e.value)}
          options={DATE_TYPE_OPTIONS}
          placeholder={t("physicalInstance.view.date.selectType")}
        />
      </div>

      <div className="flex flex-column gap-2">
        <label htmlFor="date-field-format">{t("physicalInstance.view.date.format")}</label>
        <InputText
          id="date-field-format"
          name="dateFieldFormat"
          autoComplete="off"
          value={dateFieldFormat}
          onChange={(e) => setDateFieldFormat(e.target.value)}
        />
      </div>
    </>
  );
};
