import type { Category, CodeList, ManagedMissingValuesRepresentation } from "../../types/api";
import { allCodes } from "../CodeRepresentation/codeTree";
import { duplicateKeys } from "./uniqueness";

export type VariableValidationError =
  | "nameRequired"
  | "labelRequired"
  | "sentinelLabelRequired"
  | "nameDuplicate"
  | "labelDuplicate"
  | "codeValueDuplicate"
  | "categoryLabelDuplicate";

/**
 * Règles bloquantes d'une variable, vérifiées sur toutes les variables modifiées au
 * « Sauvegarder » global (#1608) et signalées en direct par l'onglet Informations du formulaire.
 */
export function getVariableValidationErrors({
  name,
  label,
  sentinelMmvr,
  codeList,
  categories = [],
}: {
  name: string;
  label: string;
  sentinelMmvr?: ManagedMissingValuesRepresentation;
  codeList?: CodeList;
  categories?: Category[];
}): VariableValidationError[] {
  const errors: VariableValidationError[] = [];
  if (!name.trim()) errors.push("nameRequired");
  if (!label.trim()) errors.push("labelRequired");
  // Valeurs sentinelles (#1566) : le back rejette en 400 une MMVR sans libellé.
  if (sentinelMmvr && !sentinelMmvr.Label?.some((entry) => entry["@value"]?.trim())) {
    errors.push("sentinelLabelRequired");
  }
  if (codeList) {
    const codes = allCodes(codeList.Code);
    if (
      duplicateKeys(codes.map((code) => ({ id: code.ID, value: code.Value?.StringValue ?? "" })))
        .size > 0
    ) {
      errors.push("codeValueDuplicate");
    }
    const categoryById = new Map(categories.map((category) => [category.ID, category]));
    const localizedLabels = codes.flatMap((code) =>
      (categoryById.get(code.CategoryReference?.ID ?? "")?.Label ?? []).map((entry) => ({
        language: entry["@language"] ?? "",
        id: code.ID,
        value: entry["@value"] ?? "",
      })),
    );
    const languages = new Set(localizedLabels.map((entry) => entry.language));
    if (
      [...languages].some(
        (language) =>
          duplicateKeys(localizedLabels.filter((entry) => entry.language === language)).size > 0,
      )
    ) {
      errors.push("categoryLabelDuplicate");
    }
  }
  return errors;
}
