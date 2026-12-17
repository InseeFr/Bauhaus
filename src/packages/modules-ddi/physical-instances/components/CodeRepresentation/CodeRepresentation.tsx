import { useCallback, useEffect, useEffectEvent, useReducer, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";

import { Button } from "@components/ui/button";
import { Message } from "@components/ui/message";
import { ProgressSpinner } from "@components/ui/spinner";

import { useAppContext } from "../../../../application/app-context";
import { useAllCodeLists } from "../../../hooks/useAllCodeLists";
import { useCodeListUsers } from "../../../hooks/useCodeListUsers";
import { useColecticaLangs } from "../../../hooks/useColecticaLangs";
import { useMutualizedCodeList } from "../../../hooks/useMutualizedCodeList";
import { useMutualizedCodeListCodes } from "../../../hooks/useMutualizedCodeListCodes";
import type {
  CodeRepresentation as CodeRepresentationType,
  Code,
  CodeList,
  Category,
  CategoryUsage,
  CodeListUsage,
} from "../../types/api";
import { itemsOfType, singleItemOfType } from "../../types/ddi4Items";
import { CategoryUsageDialog } from "./CategoryUsageDialog";
import type { CsvCodeRow } from "./codeListCsv";
import { CodeListCsvImport } from "./CodeListCsvImport";
import { CodeListDataTable, CodeTableRow } from "./CodeListDataTable";
import { CodeListLevelNames, type LevelNameRow } from "./CodeListLevelNames";
import { CodeListUsersPanel } from "./CodeListUsersPanel";
import { codeRepresentationReducer, initialState } from "./CodeRepresentation.reducer";
import {
  createDefaultRepresentation,
  createDefaultCodeList,
  createCode,
  createCategory,
  createLabel,
  parseSelectedCodeListId,
  getLocalizedText,
  otherVariableNames,
} from "./CodeRepresentation.utils";
import {
  addChildCode,
  allCodes,
  codeRows,
  indentCode,
  levelCount,
  mapCodes,
  moveCode,
  mutualizedCodeRows,
  outdentCode,
  removeCode,
  withLevelName,
} from "./codeTree";
import { OverrideDialog } from "./OverrideDialog";
import { ReuseCodeListSelect } from "./ReuseCodeListSelect";
import { SharedCodeListNotice } from "./SharedCodeListNotice";
import { useSharedEditGuard, type ApplyEdit } from "./useSharedEditGuard";
import "./CodeRepresentation.css";

interface CodeRepresentationProps {
  representation?: CodeRepresentationType;
  codeList?: CodeList;
  categories?: Category[];
  currentVariableId?: string;
  /** Nom de la variable en cours d'édition, cité dans la popup de confirmation de surcharge. */
  currentVariableName?: string;
  showAllErrors?: boolean;
  onChange: (
    representation: CodeRepresentationType | undefined,
    codeList?: CodeList,
    categories?: Category[],
  ) => void;
}

// Références stables : une valeur par défaut recréée à chaque rendu invaliderait les handlers
// mémoïsés qui en dépendent.
const NO_CATEGORIES: Category[] = [];
const NO_LIST_USAGES: CodeListUsage[] = [];
const NO_CATEGORY_USAGES: CategoryUsage[] = [];
const SPINNER_STYLE = { width: "20px", height: "20px", margin: "0" };

const rowsOf = (
  codes: Code[] | undefined,
  categories: Category[],
  langs: readonly string[],
): CodeTableRow[] => {
  const labelById = new Map(
    categories.map((cat) => [cat.ID, getLocalizedText(cat.Label, langs) ?? ""]),
  );
  return codeRows(codes, (code) => labelById.get(code.CategoryReference?.ID ?? "") ?? "");
};

const csvCodeTree = (rows: { code: Code; parent?: string; key: string }[]): Code[] => {
  const childrenOf = new Map<string | undefined, Code[]>();
  for (const { code, parent } of rows) {
    const key = parent?.toLowerCase();
    childrenOf.set(key, [...(childrenOf.get(key) ?? []), code]);
  }
  const build = (key: string | undefined): Code[] =>
    (childrenOf.get(key) ?? []).map((code) => {
      const children = build(rows.find((row) => row.code === code)!.key);
      return children.length > 0 ? { ...code, Code: children } : code;
    });
  return build(undefined);
};

export const CodeRepresentation = ({
  representation,
  codeList,
  categories = NO_CATEGORIES,
  currentVariableId,
  currentVariableName,
  onChange,
  showAllErrors = false,
}: Readonly<CodeRepresentationProps>) => {
  const { t } = useTranslation();
  const { properties } = useAppContext();
  const defaultAgencyId = properties.defaultAgencyId;
  const colecticaLangs = useColecticaLangs();
  const defaultLocale = colecticaLangs[0];
  const { id: physicalInstanceId = "", agencyId = "" } = useParams<{
    id: string;
    agencyId: string;
  }>();
  const {
    data: allCodeLists = [],
    groupLabel,
    isLoading: isLoadingCodeLists,
    error: codeListsError,
  } = useAllCodeLists(agencyId, physicalInstanceId);
  const [state, dispatch] = useReducer(codeRepresentationReducer, {
    ...initialState,
    codeListLabel: getLocalizedText(codeList?.Label, colecticaLangs) ?? "",
  });

  const {
    codeListLabel,
    codes,
    showDataTable,
    showReuseSelect,
    showCsvImport,
    selectedCodeListId,
    importedCodesCount,
  } = state;

  const referencedCodeListAgency = codeList?.Agency ?? representation?.CodeListReference?.Agency;
  const referencedCodeListId = codeList?.ID ?? representation?.CodeListReference?.ID;
  const isReferencedListMutualized = Boolean(
    referencedCodeListAgency &&
    referencedCodeListId &&
    allCodeLists.some(
      (cl) =>
        cl.agencyId === referencedCodeListAgency && cl.id === referencedCodeListId && cl.mutualized,
    ),
  );

  const [selectedAgency, selectedListId] = parseSelectedCodeListId(selectedCodeListId);
  const isSelectedListMutualized = Boolean(
    selectedAgency &&
    selectedListId &&
    allCodeLists.some(
      (cl) => cl.agencyId === selectedAgency && cl.id === selectedListId && cl.mutualized,
    ),
  );

  // Liste de codes actuellement attachée à la variable (référencée ou en cours de sélection).
  // Le panneau des utilisations s'affiche dès qu'une liste est identifiable, y compris pour les
  // listes mutualisées.
  const codeListUsersAgency = referencedCodeListAgency ?? selectedAgency;
  const codeListUsersId = referencedCodeListId ?? selectedListId;
  const showUsersPanel = Boolean(codeListUsersAgency && codeListUsersId);

  // Les listes mutualisées sont en lecture seule : aucune édition (donc aucune surcharge) possible.
  const readOnly = isReferencedListMutualized || isSelectedListMutualized;

  // Variables (autres que celle en cours d'édition) qui réutilisent cette même liste de codes.
  // On réutilise la même queryKey que CodeListUsersPanel : la requête est mutualisée en cache.
  const { data: codeListUsages = [] } = useCodeListUsers(
    codeListUsersAgency ?? "",
    codeListUsersId ?? "",
    showUsersPanel,
  );

  // Décision et application des éditions portant sur des éléments partagés (liste et/ou
  // catégorie) : voir useSharedEditGuard.
  const { withOverrideGuard, withCategoryOverrideGuard, resetAcknowledgements, dialog } =
    useSharedEditGuard({
      readOnly,
      codeListUsersAgency,
      codeListUsersId,
      referencedCodeListId,
      currentVariableId,
      categories,
      defaultAgencyId,
      renderedCodeListUsages: codeListUsages,
      onChange,
      onCategoryReplaced: (rowId, categoryId) =>
        dispatch({ type: "REPLACE_CODE_CATEGORY", payload: { id: rowId, categoryId } }),
    });

  // Contenu (codes + catégories) de la liste sélectionnée, récupéré par agency/id.
  // L'endpoint `mutualized-codes-list/{agency}/{id}` est générique côté back : il sert aux listes
  // du groupe, éditables, qui ont besoin du DDI4 complet. Une liste mutualisée, en lecture seule,
  // n'a besoin que de la valeur et du libellé de chaque code : elle passe par la vue allégée
  // (`.../codes`), ~15 fois plus légère pour une grosse nomenclature.
  // Rien n'est demandé avant de savoir si la liste est mutualisée : sans le catalogue, une liste
  // mutualisée passerait pour éditable et on téléchargerait son DDI4 complet (27 Mo, ~1 min pour
  // 45 000 codes) au lieu de sa vue allégée.
  const loadSelectedList = !isLoadingCodeLists && !isSelectedListMutualized;
  const loadSelectedMutualizedList = !isLoadingCodeLists && isSelectedListMutualized;
  const { data: selectedListCodes, isLoading: isLoadingSelectedListCodes } = useMutualizedCodeList(
    loadSelectedList ? selectedAgency : "",
    loadSelectedList ? selectedListId : "",
  );
  const { data: selectedMutualizedCodes, isLoading: isLoadingSelectedMutualizedCodes } =
    useMutualizedCodeListCodes(
      loadSelectedMutualizedList ? selectedAgency : "",
      loadSelectedMutualizedList ? selectedListId : "",
    );
  // Un seul indicateur pour l'onglet : catalogue des listes réutilisables ET codes de la liste
  // choisie. Tant qu'il tourne, ni sélecteur ni tableau (son caractère éditable dépend du catalogue).
  const isLoadingCodes =
    isLoadingCodeLists || isLoadingSelectedListCodes || isLoadingSelectedMutualizedCodes;

  // Ligne dont le menu « Utilisation » est ouvert : la popup reste montée après fermeture pour
  // laisser jouer l'animation, mais ne charge plus rien (le hook est désactivé avec `visible`).
  const [categoryUsageRow, setCategoryUsageRow] = useState<CodeTableRow | null>(null);
  const [categoryUsageVisible, setCategoryUsageVisible] = useState(false);
  const categoryUsageAgency = categoryUsageRow
    ? (categories.find((cat) => cat.ID === categoryUsageRow.categoryId)?.Agency ?? defaultAgencyId)
    : "";

  // Track the codeList ID to avoid reinitializing on every codeList change
  const codeListIdRef = useRef<string | undefined>(codeList?.ID);
  const hasInitializedRef = useRef(false);

  // Lit les props à jour sans en dépendre : seul un changement d'ID (effet ci-dessous) doit
  // réinitialiser le tableau, pas une simple édition du contenu.
  const initFromProps = useEffectEvent(() => {
    // Only reinitialize if the codeList ID actually changed (not just the content)
    const hasCodeListIdChanged = codeListIdRef.current !== codeList?.ID;
    const hasRepresentationChanged =
      representation?.CodeListReference?.ID !== undefined &&
      representation?.CodeListReference?.ID !== codeListIdRef.current;

    if (hasCodeListIdChanged || hasRepresentationChanged) {
      // Reset initialization flag when ID changes
      hasInitializedRef.current = false;
      codeListIdRef.current = codeList?.ID;
      resetAcknowledgements();
    }

    if (!hasCodeListIdChanged && !hasRepresentationChanged && hasInitializedRef.current) {
      // Already initialized this codeList, don't reinitialize
      return;
    }

    hasInitializedRef.current = true;

    if (codeList) {
      // Cas où on a une codeList complète (création ou liste existante chargée)
      // Index par ID : un find() par code serait quadratique (45 000 codes → ~2 milliards de
      // comparaisons, onglet figé).
      const categoryById = new Map(categories.map((cat) => [cat.ID, cat]));
      const tableData: CodeTableRow[] = codeRows(
        codeList.Code,
        (code) =>
          getLocalizedText(
            categoryById.get(code.CategoryReference?.ID ?? "")?.Label,
            colecticaLangs,
          ) ?? "",
      ).map((row) => (categoryById.has(row.categoryId) ? row : { ...row, categoryId: "" }));
      dispatch({
        type: "INIT_FROM_CODE_LIST",
        payload: {
          label: getLocalizedText(codeList.Label, colecticaLangs) ?? "",
          codes: tableData,
          showDataTable: true,
        },
      });
    } else if (representation?.CodeListReference) {
      // Cas où on a une representation qui référence une codeList réutilisée
      // (pas de codeList car elle n'est pas dupliquée, juste référencée)
      const ref = representation.CodeListReference;
      const selectedId = `${ref.Agency}-${ref.ID}`;
      dispatch({
        type: "INIT_REUSED_CODE_LIST",
        payload: { selectedCodeListId: selectedId },
      });
    } else {
      dispatch({
        type: "INIT_FROM_CODE_LIST",
        payload: {
          label: "",
          codes: [],
          showDataTable: false,
        },
      });
    }
  });

  useEffect(() => {
    initFromProps();
  }, [codeList?.ID, representation?.CodeListReference?.ID]);

  // Charge le contenu d'une liste réutilisée sélectionnée.
  // IMPORTANT : cet effet doit être déclaré APRÈS l'effet d'initialisation ci-dessus.
  // Lors d'une re-sélection d'une liste déjà en cache, les données reviennent en synchrone :
  // les deux effets se déclenchent dans le même commit et React les exécute dans l'ordre de
  // déclaration. L'initialisation (qui repart de l'état vide) doit donc s'exécuter d'abord,
  // puis ce chargement, sinon il écraserait les codes tout juste affichés.
  // Ne se rejoue qu'à l'arrivée de nouveaux codes ; les props (readOnly, onChange…) sont lues à jour.
  const loadReusedCodeList = useEffectEvent(() => {
    if (!selectedListCodes) return;
    const fetchedCodeList = singleItemOfType(selectedListCodes, "CodeList");
    if (!fetchedCodeList) return;
    const categoryLabelById = new Map(
      itemsOfType(selectedListCodes, "Category").map((cat) => [
        cat.ID,
        getLocalizedText(cat.Label, colecticaLangs) ?? "",
      ]),
    );
    const rows: CodeTableRow[] = codeRows(
      fetchedCodeList.Code,
      (code) => categoryLabelById.get(code.CategoryReference?.ID ?? "") ?? "",
    );
    dispatch({
      type: "LOAD_REUSED_CODES",
      payload: {
        label: getLocalizedText(fetchedCodeList.Label, colecticaLangs) ?? "",
        codes: rows,
      },
    });

    // Liste de groupe (éditable) réutilisée : on matérialise le codeList complet dans la variable,
    // SOUS L'ID DE LA LISTE PARTAGÉE. Sans cela, le codeList parent reste `undefined` et la première
    // édition repartirait d'un nouvel ID aléatoire (liste forkée) en perdant les codes existants :
    // la surcharge ne s'appliquerait alors pas aux autres variables référençant cette liste.
    // Les listes mutualisées (lecture seule) restent de simples références, non matérialisées.
    if (!readOnly && codeList?.ID !== fetchedCodeList.ID) {
      const materializedRepresentation =
        representation ??
        createDefaultRepresentation(fetchedCodeList.ID, fetchedCodeList.Agency ?? defaultAgencyId);
      onChange(
        materializedRepresentation,
        fetchedCodeList,
        itemsOfType(selectedListCodes, "Category"),
      );
    }
  });

  useEffect(() => {
    loadReusedCodeList();
  }, [selectedListCodes]);

  // Même chargement pour une liste mutualisée, depuis sa vue allégée : lecture seule, donc rien à
  // matérialiser dans la variable.
  useEffect(() => {
    if (!selectedMutualizedCodes) return;
    dispatch({
      type: "LOAD_REUSED_CODES",
      payload: {
        label: selectedMutualizedCodes.label,
        codes: mutualizedCodeRows(selectedMutualizedCodes.codes),
      },
    });
  }, [selectedMutualizedCodes]);

  /**
   * Frappe dans le libellé de la liste : appliquée telle quelle. La décision est demandée dans la
   * foulée ({@link handleCodeListLabelCommit}), sur une modification DÉJÀ appliquée — d'où le
   * caractère qui s'affiche normalement et le focus rendu au champ après le choix.
   */
  const applyCodeListLabel = useCallback(
    (newLabel: string): ApplyEdit =>
      (commit) => {
        dispatch({ type: "SET_CODE_LIST_LABEL", payload: newLabel });

        const newCodeListId = codeList?.ID || crypto.randomUUID();
        const currentRepresentation =
          representation ?? createDefaultRepresentation(newCodeListId, defaultAgencyId);
        const updatedCodeList: CodeList = {
          ...(codeList ??
            createDefaultCodeList(newCodeListId, newLabel, defaultAgencyId, defaultLocale)),
          Label: createLabel(newLabel, defaultLocale),
        };

        commit(currentRepresentation, updatedCodeList, categories);
      },
    [codeList, representation, defaultAgencyId, defaultLocale, categories],
  );

  const handleCodeListLabelChange = useCallback(
    (newLabel: string) => applyCodeListLabel(newLabel)(onChange),
    [applyCodeListLabel, onChange],
  );

  const handleCodeListLabelCommit = useCallback(
    ({ value, previousValue }: { value: string; previousValue: string }) =>
      withOverrideGuard(applyCodeListLabel(value), {
        undo: () => applyCodeListLabel(previousValue)(onChange),
      }),
    [withOverrideGuard, applyCodeListLabel, onChange],
  );

  const levelNameRows: LevelNameRow[] = Array.from(
    { length: levelCount(codeList?.Code) },
    (_, depth) => ({
      levelNumber: depth + 1,
      name:
        getLocalizedText(
          codeList?.Level?.find((level) => level.LevelNumber === depth + 1)?.LevelName,
          colecticaLangs,
        ) ?? "",
    }),
  );

  const handleLevelNameCommit = useCallback(
    (levelNumber: number, name: string) => {
      if (!codeList) return;
      void withOverrideGuard((commit) =>
        commit(
          representation,
          withLevelName(codeList, levelNumber, name ? createLabel(name, defaultLocale) : undefined),
          categories,
        ),
      );
    },
    [codeList, representation, categories, defaultLocale, withOverrideGuard],
  );

  const handleDeleteCode = useCallback(
    (codeId: string) =>
      withOverrideGuard((commit) => {
        const deletedCode = codes.find((c) => c.id === codeId);
        const deletedCategoryIds = new Set(
          allCodes(allCodes(codeList?.Code).filter((code) => code.ID === codeId)).map(
            (code) => code.CategoryReference?.ID,
          ),
        );
        if (deletedCode) deletedCategoryIds.add(deletedCode.categoryId);
        const remainingCodes = removeCode(codeList?.Code, codeId);

        const newCodeListId = codeList?.ID || crypto.randomUUID();
        const currentRepresentation =
          representation ?? createDefaultRepresentation(newCodeListId, defaultAgencyId);
        const updatedCodeList: CodeList = {
          ...(codeList ??
            createDefaultCodeList(newCodeListId, codeListLabel, defaultAgencyId, defaultLocale)),
          Label: createLabel(codeListLabel, defaultLocale),
          Code: codeList ? remainingCodes : undefined,
        };

        const updatedCategories = categories.filter((cat) => !deletedCategoryIds.has(cat.ID));
        dispatch({
          type: "SET_CODES",
          payload: codeList
            ? rowsOf(remainingCodes, updatedCategories, colecticaLangs)
            : codes.filter((c) => c.id !== codeId),
        });

        commit(currentRepresentation, updatedCodeList, updatedCategories);
      }),
    [
      withOverrideGuard,
      codes,
      codeList,
      representation,
      defaultAgencyId,
      defaultLocale,
      colecticaLangs,
      codeListLabel,
      categories,
    ],
  );

  const applyCellEdit = useCallback(
    (rowData: CodeTableRow, field: "value" | "label", newValue: string): ApplyEdit =>
      (commit) => {
        dispatch({
          type: "UPDATE_CODE",
          payload: { id: rowData.id, field, value: newValue },
        });

        const updatedCode = {
          ...rowData,
          [field]: newValue,
        };

        const newCodeListId = codeList?.ID || crypto.randomUUID();
        const currentRepresentation =
          representation ?? createDefaultRepresentation(newCodeListId, defaultAgencyId);
        // On repart de la catégorie existante quand il y en a une, pour ne pas perdre les champs
        // qu'elle porte au-delà du libellé — notamment le BasedOnObject d'une variante fraîchement
        // créée, qui serait effacé par une reconstruction de zéro.
        const existingCategory = categories.find((cat) => cat.ID === updatedCode.categoryId);
        const newCategory: Category = existingCategory
          ? { ...existingCategory, Label: createLabel(updatedCode.label, defaultLocale) }
          : createCategory(
              updatedCode.categoryId,
              updatedCode.label,
              defaultAgencyId,
              defaultLocale,
            );
        const newCode = createCode(
          updatedCode.id,
          updatedCode.categoryId,
          updatedCode.value,
          defaultAgencyId,
        );

        const existingCode = allCodes(codeList?.Code).find((c) => c.ID === rowData.id);
        let updatedCodeListCodes;
        let updatedCategories: Category[];

        if (existingCode) {
          updatedCodeListCodes = mapCodes(codeList?.Code, (code) =>
            code.ID === rowData.id ? newCode : code,
          );
          updatedCategories = categories.map((cat) =>
            cat.ID === rowData.categoryId ? newCategory : cat,
          );
        } else {
          updatedCodeListCodes = [...(codeList?.Code ?? []), newCode];
          updatedCategories = [...categories, newCategory];
        }

        const updatedCodeList: CodeList = {
          ...(codeList ??
            createDefaultCodeList(newCodeListId, codeListLabel, defaultAgencyId, defaultLocale)),
          Label: createLabel(codeListLabel, defaultLocale),
          Code: updatedCodeListCodes,
        };

        commit(currentRepresentation, updatedCodeList, updatedCategories);
      },
    [codeList, representation, defaultAgencyId, defaultLocale, codeListLabel, categories],
  );

  /** Frappe dans une cellule : appliquée immédiatement (cf. la garde, déclenchée dans la foulée). */
  const handleCellEdit = useCallback(
    (rowData: CodeTableRow, field: "value" | "label", newValue: string) =>
      applyCellEdit(rowData, field, newValue)(onChange),
    [applyCellEdit, onChange],
  );

  /**
   * Garde d'une cellule éditée, sur une modification déjà appliquée. « Modifier » la confirme,
   * « Créer » la reporte sur une variante, « Annuler » réapplique la valeur d'avant l'édition.
   */
  const handleCellCommit = useCallback(
    (
      rowData: CodeTableRow,
      field: "value" | "label",
      { value, previousValue }: { value: string; previousValue: string },
    ) => {
      const apply = applyCellEdit(rowData, field, value);
      const undo = () => applyCellEdit(rowData, field, previousValue)(onChange);
      return field === "label"
        ? // Éditer le libellé d'un code, c'est éditer sa catégorie : garde spécifique (cas 2 et 3).
          // La popup cite la catégorie sous son ancien nom, celui que les autres listes connaissent.
          withCategoryOverrideGuard(rowData, apply, { undo, categoryLabel: previousValue })
        : withOverrideGuard(apply, { undo });
    },
    [applyCellEdit, onChange, withCategoryOverrideGuard, withOverrideGuard],
  );

  const handleAddCode = useCallback(
    (value: string, label: string) =>
      withOverrideGuard((commit) => {
        const newRow: CodeTableRow = {
          id: crypto.randomUUID(),
          value,
          label,
          categoryId: crypto.randomUUID(),
          isNew: true,
        };

        dispatch({ type: "ADD_CODE", payload: newRow });

        const newCodeListId = codeList?.ID || crypto.randomUUID();
        const currentRepresentation =
          representation ?? createDefaultRepresentation(newCodeListId, defaultAgencyId);
        const newCategory = createCategory(
          newRow.categoryId,
          newRow.label,
          defaultAgencyId,
          defaultLocale,
        );
        const newCode = createCode(newRow.id, newRow.categoryId, newRow.value, defaultAgencyId);

        const updatedCodeList: CodeList = {
          ...(codeList ??
            createDefaultCodeList(newCodeListId, codeListLabel, defaultAgencyId, defaultLocale)),
          Label: createLabel(codeListLabel, defaultLocale),
          Code: [...(codeList?.Code ?? []), newCode],
        };

        commit(currentRepresentation, updatedCodeList, [...categories, newCategory]);
      }),
    [
      withOverrideGuard,
      codeList,
      representation,
      defaultAgencyId,
      defaultLocale,
      codeListLabel,
      categories,
    ],
  );

  const handleCreateNewList = useCallback(() => {
    // Réinitialise complètement la liste de codes de la variable en cours d'édition :
    // on repart d'une liste neuve (nouvel ID) avec une seule ligne vide, en oubliant
    // toute liste réutilisée ou en cours de création.
    const newCodeListId = crypto.randomUUID();
    const newRow: CodeTableRow = {
      id: crypto.randomUUID(),
      value: "",
      label: "",
      categoryId: crypto.randomUUID(),
      isNew: true,
    };

    dispatch({ type: "RESET_NEW_CODE_LIST", payload: { codes: [newRow] } });

    const newRepresentation = createDefaultRepresentation(newCodeListId, defaultAgencyId);
    const newCode = createCode(newRow.id, newRow.categoryId, newRow.value, defaultAgencyId);
    const newCategory = createCategory(
      newRow.categoryId,
      newRow.label,
      defaultAgencyId,
      defaultLocale,
    );
    const newCodeList: CodeList = {
      ...createDefaultCodeList(newCodeListId, "", defaultAgencyId, defaultLocale),
      Code: [newCode],
    };

    onChange(newRepresentation, newCodeList, [newCategory]);
  }, [defaultAgencyId, defaultLocale, onChange]);

  /**
   * Import CSV validé : comme « Créer une nouvelle liste », la variable reçoit une liste neuve
   * (nouvel ID), avec un code et une catégorie neufs par ligne. Rien n'est rapproché de l'existant.
   */
  const handleImportCsv = useCallback(
    (rows: CsvCodeRow[], fileName: string) => {
      const newCodeListId = crypto.randomUUID();
      const imported = rows.map(({ code, value, parent }) => ({
        key: code.toLowerCase(),
        parent,
        label: value,
        code: createCode(crypto.randomUUID(), crypto.randomUUID(), code, defaultAgencyId),
      }));
      const newCategories = imported.map(({ code, label }) =>
        createCategory(code.CategoryReference!.ID, label, defaultAgencyId, defaultLocale),
      );
      const codeTree = csvCodeTree(imported);

      dispatch({
        type: "IMPORT_CODES",
        payload: { label: fileName, codes: rowsOf(codeTree, newCategories, colecticaLangs) },
      });
      // L'état local vient d'être initialisé avec la liste importée : l'effet d'initialisation ne
      // doit pas le réinitialiser (et effacer le message de succès) quand le parent la renverra.
      codeListIdRef.current = newCodeListId;
      hasInitializedRef.current = true;
      resetAcknowledgements();

      const newCodeList: CodeList = {
        ...createDefaultCodeList(newCodeListId, fileName, defaultAgencyId, defaultLocale),
        Code: codeTree,
      };

      onChange(
        createDefaultRepresentation(newCodeListId, defaultAgencyId),
        newCodeList,
        newCategories,
      );
    },
    [defaultAgencyId, defaultLocale, colecticaLangs, onChange, resetAcknowledgements],
  );

  const handleMoveCode = useCallback(
    (codeId: string, direction: "up" | "down") =>
      withOverrideGuard((commit) => {
        if (!codeList?.Code) return;
        // Réorganiser les codes dans la codeList
        const currentCodes = moveCode(codeList.Code, codeId, direction);
        if (currentCodes === codeList.Code) return;

        dispatch({ type: "SET_CODES", payload: rowsOf(currentCodes, categories, colecticaLangs) });

        const newCodeListId = codeList?.ID || crypto.randomUUID();
        const currentRepresentation =
          representation ?? createDefaultRepresentation(newCodeListId, defaultAgencyId);

        const updatedCodeList: CodeList = {
          ...(codeList ??
            createDefaultCodeList(newCodeListId, codeListLabel, defaultAgencyId, defaultLocale)),
          Label: createLabel(codeListLabel, defaultLocale),
          Code: currentCodes,
        };

        commit(currentRepresentation, updatedCodeList, categories);
      }),
    [
      withOverrideGuard,
      codeList,
      representation,
      defaultAgencyId,
      defaultLocale,
      colecticaLangs,
      codeListLabel,
      categories,
    ],
  );

  const applyStructureChange = useCallback(
    (restructure: (codes: Code[]) => Code[], newCategory?: Category) =>
      withOverrideGuard((commit) => {
        if (!codeList) return;
        const updatedCodes = restructure(codeList.Code ?? []);
        const updatedCategories = newCategory ? [...categories, newCategory] : categories;

        dispatch({
          type: "SET_CODES",
          payload: rowsOf(updatedCodes, updatedCategories, colecticaLangs),
        });

        commit(
          representation ?? createDefaultRepresentation(codeList.ID, defaultAgencyId),
          {
            ...codeList,
            Label: createLabel(codeListLabel, defaultLocale),
            Code: updatedCodes,
          },
          updatedCategories,
        );
      }),
    [
      withOverrideGuard,
      codeList,
      representation,
      defaultAgencyId,
      defaultLocale,
      colecticaLangs,
      codeListLabel,
      categories,
    ],
  );

  const handleAddChildCode = useCallback(
    (parentId: string) => {
      const categoryId = crypto.randomUUID();
      const child = createCode(crypto.randomUUID(), categoryId, "", defaultAgencyId);
      return applyStructureChange(
        (tree) => addChildCode(tree, parentId, child),
        createCategory(categoryId, "", defaultAgencyId, defaultLocale),
      );
    },
    [applyStructureChange, defaultAgencyId, defaultLocale],
  );

  const handleIndentCode = useCallback(
    (codeId: string) => applyStructureChange((tree) => indentCode(tree, codeId)),
    [applyStructureChange],
  );

  const handleOutdentCode = useCallback(
    (codeId: string) => applyStructureChange((tree) => outdentCode(tree, codeId)),
    [applyStructureChange],
  );

  const handleShowReuseSelect = useCallback(() => dispatch({ type: "SHOW_REUSE_SELECT" }), []);
  const handleShowCsvImport = useCallback(() => dispatch({ type: "SHOW_CSV_IMPORT" }), []);

  const handleCodeListSelect = useCallback(
    (id: string) => {
      dispatch({ type: "SET_SELECTED_CODE_LIST_ID", payload: id });

      // Extraire l'agency et l'ID de la liste de codes depuis la valeur combinée "agency-id"
      const [agency, ...idParts] = id.split("-");
      const codeListId = idParts.join("-");

      // Créer la CodeRepresentation qui référence la liste de codes réutilisée
      const codeRepresentation = createDefaultRepresentation(codeListId, agency);

      // Appeler onChange avec uniquement la CodeRepresentation (pas de codeList ni categories
      // car on réutilise une liste existante)
      onChange(codeRepresentation, undefined, undefined);
    },
    [onChange],
  );

  const handleShowCategoryUsage = useCallback((row: CodeTableRow) => {
    setCategoryUsageRow(row);
    setCategoryUsageVisible(true);
  }, []);
  const handleHideCategoryUsage = useCallback(() => setCategoryUsageVisible(false), []);

  const handleDialogCancel = useCallback(() => dialog?.onCancel(), [dialog]);
  const handleDialogVariant = useCallback(() => dialog?.onVariant(), [dialog]);
  const handleDialogConfirm = useCallback(() => dialog?.onConfirm(), [dialog]);

  return (
    <div className="flex flex-column gap-2">
      <div className="flex gap-2">
        <Button
          type="button"
          icon="pi pi-plus"
          label={t("physicalInstance.view.code.createNewList")}
          outlined
          onClick={handleCreateNewList}
        />
        <Button
          type="button"
          icon="pi pi-sync"
          label={t("physicalInstance.view.code.reuseList")}
          outlined
          onClick={handleShowReuseSelect}
        />
        <Button
          type="button"
          icon="pi pi-file-import"
          label={t("physicalInstance.view.code.csvImport.button")}
          outlined
          onClick={handleShowCsvImport}
        />
      </div>
      {showCsvImport && <CodeListCsvImport onImport={handleImportCsv} />}
      {importedCodesCount !== null && (
        <Message
          severity="success"
          text={t("physicalInstance.view.code.csvImport.success", { count: importedCodesCount })}
        />
      )}
      {showReuseSelect && !isLoadingCodes && (
        <ReuseCodeListSelect
          codeLists={allCodeLists}
          groupLabel={groupLabel}
          error={codeListsError}
          selectedCodeListId={selectedCodeListId}
          onCodeListSelect={handleCodeListSelect}
        />
      )}
      {isLoadingCodes && (
        <div className="flex gap-2 align-items-center">
          {/* Décoratif : le texte qui suit porte le message. */}
          <ProgressSpinner aria-hidden style={SPINNER_STYLE} strokeWidth="4" />
          <span>{t("physicalInstance.view.code.loadingCodes")}</span>
        </div>
      )}
      {showDataTable && !isLoadingCodes && !readOnly && (
        <SharedCodeListNotice
          otherVariableNames={otherVariableNames(codeListUsages, currentVariableId)}
        />
      )}
      {showDataTable && !isLoadingCodes && levelNameRows.length > 1 && (
        <CodeListLevelNames
          key={referencedCodeListId}
          levels={levelNameRows}
          onCommit={handleLevelNameCommit}
          readOnly={readOnly}
        />
      )}
      {showDataTable && !isLoadingCodes && (
        <CodeListDataTable
          codeListId={referencedCodeListId}
          codeListLabel={codeListLabel}
          codes={codes}
          onCodeListLabelChange={handleCodeListLabelChange}
          onCodeListLabelCommit={handleCodeListLabelCommit}
          onCellEdit={handleCellEdit}
          onCellCommit={handleCellCommit}
          onDeleteCode={handleDeleteCode}
          onAddCode={handleAddCode}
          onMoveCode={handleMoveCode}
          onAddChildCode={handleAddChildCode}
          onIndentCode={handleIndentCode}
          onOutdentCode={handleOutdentCode}
          onShowCategoryUsage={handleShowCategoryUsage}
          readOnly={readOnly}
          showAllErrors={showAllErrors}
        />
      )}
      <OverrideDialog
        dialogCase={dialog?.dialogCase ?? null}
        listUsages={dialog?.listUsages ?? NO_LIST_USAGES}
        categoryUsages={dialog?.categoryUsages ?? NO_CATEGORY_USAGES}
        codeListLabel={codeListLabel}
        categoryLabel={dialog?.categoryLabel}
        currentVariableId={currentVariableId}
        currentVariableName={currentVariableName}
        currentCodeListId={referencedCodeListId}
        onCancel={handleDialogCancel}
        onVariant={handleDialogVariant}
        onConfirm={handleDialogConfirm}
      />
      <CategoryUsageDialog
        visible={categoryUsageVisible}
        onHide={handleHideCategoryUsage}
        agencyId={categoryUsageAgency}
        categoryId={categoryUsageRow?.categoryId ?? ""}
        categoryLabel={categoryUsageRow?.label ?? ""}
      />
      {showUsersPanel && (
        <CodeListUsersPanel
          agencyId={codeListUsersAgency!}
          id={codeListUsersId!}
          currentVariableId={currentVariableId}
        />
      )}
    </div>
  );
};
