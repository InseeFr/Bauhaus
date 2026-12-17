import { pickFirstLang } from "../../../utils/multilingual";
import type { Variable, VariableTableData } from "../../types/api";

/** Ligne du tableau des variables pour un item Variable DDI 4. */
export function toVariableTableData(
  variable: Variable,
  langs: readonly string[],
): VariableTableData {
  return {
    id: variable.ID,
    name: pickFirstLang(variable.VariableName, langs) ?? "",
    label: pickFirstLang(variable.Label, langs) ?? "",
    type: getVariableType(variable),
    lastModified: variable.VersionDate?.DateTime || "",
  };
}

function getVariableType(variable: Variable): string {
  switch (variable.VariableRepresentation?.ValueRepresentation?.$type) {
    case "CodeRepresentationBaseType":
      return "code";
    case "NumericRepresentationBaseType":
      return "numeric";
    case "DateTimeRepresentationBaseType":
      return "date";
    default:
      return "text";
  }
}
