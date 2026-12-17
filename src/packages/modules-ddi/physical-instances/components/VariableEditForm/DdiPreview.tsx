import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { Dropdown } from "@components/ui/dropdown";

import { DDIApi } from "@sdk/ddi-api";

import { useAppContext } from "../../../../application/app-context";
import { useDefaultLocale } from "../../../hooks/useDefaultLocale";
import { singletonEntries } from "../../../utils/multilingual";
import type {
  NumericRepresentation,
  DateTimeRepresentation,
  TextRepresentation,
  CodeRepresentation,
  CodeList,
  Category,
  ManagedMissingValuesRepresentation,
  Reference,
  Ddi4Item,
  PhysicalInstanceResponse,
  Variable,
} from "../../types/api";
import { toValueRepresentation } from "../../types/valueRepresentation";
import { DdiCodePreview } from "./DdiCodePreview";
import { ddiPreviewReducer, initialState, type DdiFormat } from "./DdiPreview.reducer";
import { useSelfContainedPreview } from "./useSelfContainedPreview";

interface DdiPreviewProps {
  variableId: string;
  variableName: string;
  variableLabel: string;
  variableDescription?: string;
  variableType: string;
  isGeographic: boolean;
  numericRepresentation?: NumericRepresentation;
  dateRepresentation?: DateTimeRepresentation;
  textRepresentation?: TextRepresentation;
  codeRepresentation?: CodeRepresentation;
  codeList?: CodeList;
  categories?: Category[];
  missingValuesReference?: Reference;
  sentinelMmvr?: ManagedMissingValuesRepresentation;
  sentinelCodeList?: CodeList;
  sentinelCategories?: Category[];
  basedOnObject?: Variable["BasedOnObject"];
  /**
   * VersionDate stockée de la variable. L'aperçu doit refléter la donnée enregistrée : sans elle,
   * il afficherait un horodatage recalculé à chaque montage, différent du XML réellement exporté.
   * Absente uniquement pour une variable jamais enregistrée, dont la date sera stampée à l'écriture.
   */
  variableVersionDate?: string;
}

const FORMAT_LABELS: Record<DdiFormat, string> = {
  DDI3: "DDI 3.3",
  DDI4: "DDI 4.0/JSON",
};

export const DdiPreview = ({
  variableId,
  variableName,
  variableLabel,
  variableDescription,
  variableType,
  isGeographic,
  numericRepresentation,
  dateRepresentation,
  textRepresentation,
  codeRepresentation,
  codeList,
  categories,
  missingValuesReference,
  sentinelMmvr,
  sentinelCodeList,
  sentinelCategories,
  basedOnObject,
  variableVersionDate,
}: Readonly<DdiPreviewProps>) => {
  const { t } = useTranslation();
  const { properties } = useAppContext();
  const defaultAgencyId = properties.defaultAgencyId;
  const defaultLocale = useDefaultLocale();
  const [state, dispatch] = useReducer(ddiPreviewReducer, initialState);
  const requestIdRef = useRef(0);
  // Figée au montage : l'aperçu d'une nouvelle variable garde la même date d'un rendu à l'autre.
  const [newVariableVersionDate] = useState(() => new Date().toISOString());
  const versionDate = variableVersionDate ?? newVariableVersionDate;

  const formatXml = useCallback((xml: string): string => {
    const PADDING = "  ";
    const reg = /(>)(<)(\/*)/g;
    let pad = 0;

    xml = xml.replace(reg, "$1\n$2$3");

    return xml
      .split("\n")
      .map((node) => {
        let indent = 0;
        if (node.match(/.+<\/\w[^>]*>$/)) {
          indent = 0;
        } else if (node.match(/^<\/\w/) && pad > 0) {
          pad -= 1;
        } else if (node.match(/^<\w[^>]*[^/]>.*$/)) {
          indent = 1;
        } else {
          indent = 0;
        }

        const padding = PADDING.repeat(pad);
        pad += indent;

        return padding + node;
      })
      .join("\n");
  }, []);

  const ddi4Data = useMemo(() => {
    const variableDDI: any = {
      // `$type` discrimine l'item dans le tableau `items` de l'enveloppe : sans lui, le back
      // ne sait pas quelle classe désérialiser et répond 400 « Failed to read request ».
      $type: "Variable",
      VersionDate: { DateTime: versionDate },
      URN: `urn:ddi:${defaultAgencyId}:${variableId}:1`,
      Agency: defaultAgencyId,
      ID: variableId,
      Version: "1",
      VariableName: singletonEntries(defaultLocale, variableName),
      Label: singletonEntries(defaultLocale, variableLabel),
    };

    if (basedOnObject) {
      variableDDI.BasedOnObject = basedOnObject;
    }

    if (variableDescription) {
      variableDDI.Description = singletonEntries(defaultLocale, variableDescription);
    }

    if (isGeographic) {
      variableDDI.IsGeographic = true;
    }

    if (variableType === "numeric" && numericRepresentation) {
      variableDDI.VariableRepresentation = {
        VariableRole: "Mesure",
        ValueRepresentation: toValueRepresentation({ numeric: numericRepresentation }),
      };
    } else if (variableType === "date" && dateRepresentation) {
      variableDDI.VariableRepresentation = {
        VariableRole: "Mesure",
        ValueRepresentation: toValueRepresentation({ dateTime: dateRepresentation }),
      };
    } else if (variableType === "text") {
      variableDDI.VariableRepresentation = {
        VariableRole: "Mesure",
        // #1592 : même sans attribut saisi, le type Text doit apparaître dans le DDI.
        ValueRepresentation: toValueRepresentation({ text: textRepresentation ?? {} }),
      };
    } else if (variableType === "code" && codeRepresentation) {
      variableDDI.VariableRepresentation = {
        VariableRole: "Mesure",
        ValueRepresentation: toValueRepresentation({ code: codeRepresentation }),
      };
    }

    // Valeurs sentinelles (#1566) : la référence MMVR est portée par le wrapper
    // VariableRepresentation, quel que soit le type de représentation.
    if (missingValuesReference) {
      variableDDI.VariableRepresentation = {
        ...(variableDDI.VariableRepresentation ?? { VariableRole: "Mesure" }),
        MissingValuesReference: missingValuesReference,
      };
    }

    // Enveloppe DDI 4 : un seul tableau `items`, chaque objet portant son `$type`.
    const items: Ddi4Item[] = [variableDDI];

    if (variableType === "code" && codeList) {
      items.push(codeList);
    }

    if (variableType === "code" && categories) {
      items.push(...categories);
    }

    // MMVR modifiée localement (variable seule utilisatrice) : embarquée avec sa CodeList de
    // sentinelles pour visualiser le XML DDI 3 réellement produit au save.
    if (sentinelMmvr) {
      items.push(sentinelMmvr);
    }
    if (sentinelCodeList) {
      items.push(sentinelCodeList);
    }
    if (sentinelCategories?.length) {
      items.push(...sentinelCategories);
    }

    return { items } satisfies PhysicalInstanceResponse;
  }, [
    defaultAgencyId,
    defaultLocale,
    versionDate,
    variableId,
    variableName,
    variableLabel,
    variableDescription,
    variableType,
    isGeographic,
    numericRepresentation,
    dateRepresentation,
    textRepresentation,
    codeRepresentation,
    codeList,
    categories,
    missingValuesReference,
    sentinelMmvr,
    sentinelCodeList,
    sentinelCategories,
    basedOnObject,
  ]);

  // Items seulement référencés (liste de codes ou MMVR réutilisée) : résolus pour l'affichage,
  // afin que l'aperçu montre les mêmes codes que le panneau de représentation.
  const { envelope: previewData, isResolving } = useSelfContainedPreview(ddi4Data);

  const ddiJson = useMemo(() => JSON.stringify(previewData, null, 2), [previewData]);

  const ddi4DataSerialized = ddiJson;

  useEffect(() => {
    const currentRequestId = ++requestIdRef.current;
    dispatch({ type: "LOADING" });
    if (isResolving) return;

    const parsedData = JSON.parse(ddi4DataSerialized);

    DDIApi.convertToDDI3(parsedData)
      .then((xml: string) => {
        if (requestIdRef.current === currentRequestId) {
          dispatch({ type: "LOAD_SUCCESS", payload: formatXml(xml) });
        }
      })
      .catch((error: unknown) => {
        console.error("Error loading DDI XML:", error);
        if (requestIdRef.current === currentRequestId) {
          dispatch({ type: "LOAD_ERROR" });
        }
      });
  }, [ddi4DataSerialized, isResolving, formatXml]);

  // Même assainissement que l'export de la PI.
  const fileBaseName = (variableName || variableId).replace(/[^a-z0-9]/gi, "_").toLowerCase();

  const formatOptions = [
    { value: "DDI3" as DdiFormat, label: FORMAT_LABELS.DDI3 },
    { value: "DDI4" as DdiFormat, label: FORMAT_LABELS.DDI4 },
  ];

  return (
    <div className="flex flex-column gap-3">
      <Dropdown
        value={state.format}
        options={formatOptions}
        onChange={(e) => dispatch({ type: "SET_FORMAT", payload: e.value })}
        className="w-full"
      />

      {state.format === "DDI3" && state.isLoading && (
        <div className="flex align-items-center gap-2">
          <i className="pi pi-spin pi-spinner" />
          <span>{t("physicalInstance.view.loadingDdi")}</span>
        </div>
      )}

      {state.format === "DDI3" && !state.isLoading && state.ddiXml && (
        <DdiCodePreview code={state.ddiXml} language="xml" fileName={`${fileBaseName}-ddi3.xml`} />
      )}

      {state.format === "DDI3" && !state.isLoading && !state.ddiXml && (
        <div className="text-center text-gray-500">{t("physicalInstance.view.noDdiXml")}</div>
      )}

      {state.format === "DDI4" && (
        <DdiCodePreview code={ddiJson} language="json" fileName={`${fileBaseName}-ddi4.json`} />
      )}
    </div>
  );
};
