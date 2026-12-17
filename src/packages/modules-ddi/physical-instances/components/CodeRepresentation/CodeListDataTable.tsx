import { useCallback, useRef, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@components/ui/button";
import { DataTable } from "@components/ui/data-table";
import { InputText } from "@components/ui/input-text";
import { OverlayPanel } from "@components/ui/overlay-panel";
import { Column } from "@components/ui/table-column";

import { duplicateGroups } from "../VariableEditForm/uniqueness";
import "./CodeListDataTable.css";

export interface CodeTableRow {
  id: string;
  value: string;
  label: string;
  categoryId: string;
  isNew?: boolean;
  depth?: number;
  parentId?: string;
  hasChildren?: boolean;
}

interface CodeListDataTableProps {
  /**
   * Identité de la liste éditée. Quand elle change (autre variable, autre liste), les sessions
   * d'édition en cours sont closes : la première frappe suivante repasse par la garde.
   */
  codeListId?: string;
  codeListLabel: string;
  codes: CodeTableRow[];
  onCodeListLabelChange: (label: string) => void;
  /** Pendant de {@link onCellCommit} pour le libellé de la liste. */
  onCodeListLabelCommit?: (values: { value: string; previousValue: string }) => Promise<boolean>;
  /** Frappe en cours : l'état local se met à jour immédiatement, sans rien décider. */
  onCellEdit: (rowData: CodeTableRow, field: "value" | "label", newValue: string) => void;
  /**
   * Demande la décision sur une cellule éditée : appelé à la PREMIÈRE frappe d'une session
   * d'édition, la modification étant déjà appliquée. Reçoit la valeur saisie et celle d'avant
   * l'édition, pour pouvoir restaurer cette dernière si l'utilisateur renonce. Résout à `true`
   * quand une popup a interrompu l'utilisateur, auquel cas le focus lui est rendu.
   */
  onCellCommit?: (
    rowData: CodeTableRow,
    field: "value" | "label",
    values: { value: string; previousValue: string },
  ) => Promise<boolean>;
  onDeleteCode: (codeId: string) => void;
  onAddCode: (value: string, label: string) => void;
  onMoveCode?: (codeId: string, direction: "up" | "down") => void;
  onAddChildCode?: (parentId: string) => void;
  onIndentCode?: (codeId: string) => void;
  onOutdentCode?: (codeId: string) => void;
  /** Ouvre les usages de la catégorie du code ; l'entrée de menu est masquée sans ce handler. */
  onShowCategoryUsage?: (rowData: CodeTableRow) => void;
  readOnly?: boolean;
  showAllErrors?: boolean;
}

/** Hauteur d'une ligne (taille « small », champ de saisie compris), requise par le virtual scroller. */
const VIRTUAL_ROW_HEIGHT = 46;
/** Hauteur de l'en-tête des colonnes (25px mesurés), avec une marge contre une barre de défilement. */
const COLUMN_HEADER_HEIGHT = 28;
/** Pause après le dernier `scroll` au-delà de laquelle le défilement est considéré terminé. */
const SCROLL_SETTLE_DELAY = 100;

/**
 * Le virtual scroller prend `scrollHeight` comme hauteur fixe : une hauteur d'écran laisserait un
 * vide sous la dernière ligne d'une liste courte, éloignant le bouton d'ajout. On demande donc la
 * hauteur de l'en-tête et des lignes (au moins une, pour le message de liste vide), plafonnée à
 * 60 % de la fenêtre.
 */
const scrollHeightFor = (rowCount: number) => {
  const rowsHeight = COLUMN_HEADER_HEIGHT + Math.max(rowCount, 1) * VIRTUAL_ROW_HEIGHT;
  return `${Math.min(rowsHeight, Math.floor(window.innerHeight * 0.6))}px`;
};

const visibleRows = (codes: CodeTableRow[], collapsedIds: ReadonlySet<string>) => {
  if (collapsedIds.size === 0) return codes;
  const hidden = new Set<string>();
  return codes.filter((row) => {
    if (
      row.parentId !== undefined &&
      (hidden.has(row.parentId) || collapsedIds.has(row.parentId))
    ) {
      hidden.add(row.id);
      return false;
    }
    return true;
  });
};

export const CodeListDataTable = ({
  codeListId,
  codeListLabel,
  codes,
  onCodeListLabelChange,
  onCodeListLabelCommit,
  onCellEdit,
  onCellCommit,
  onDeleteCode,
  onAddCode,
  onMoveCode,
  onAddChildCode,
  onIndentCode,
  onOutdentCode,
  onShowCategoryUsage,
  readOnly = false,
  showAllErrors = false,
}: Readonly<CodeListDataTableProps>) => {
  const { t } = useTranslation();
  // Grise les champs d'une liste réutilisée (mutualisée) pour signaler qu'ils ne sont pas éditables.
  const readOnlyClassName = readOnly ? "code-list-readonly-input" : "";
  const hasHierarchy = codes.some((code) => code.hasChildren);
  const overlayRefs = useRef<Map<string, OverlayPanel | null>>(new Map());
  const inputRefs = useRef<Map<string, HTMLInputElement | null>>(new Map());
  const labelInputRefs = useRef<Map<string, HTMLInputElement | null>>(new Map());
  /** Cellule à focaliser dès que sa ligne est rendue par le virtual scroller (doublon hors écran). */
  const pendingFocus = useRef<{ rowId: string; field: "value" | "label" } | null>(null);
  const tableRef = useRef<DataTable<CodeTableRow[]>>(null);
  // Le libellé de la liste prend le focus à l'ouverture du tableau.
  const focusOnMount = useCallback((input: HTMLInputElement | null) => input?.focus(), []);
  /** Code ajouté hors de la zone rendue par le virtual scroller : focalisé dès que sa ligne monte. */
  const pendingFocusId = useRef<string | null>(null);
  const [shouldFocusNewCode, setShouldFocusNewCode] = useState(false);
  const previousCodesLength = useRef(codes.length);
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(new Set());
  const visibleCodes = visibleRows(codes, collapsedIds);
  const scrollHeight = scrollHeightFor(visibleCodes.length);
  const toggleCollapsed = (id: string) =>
    setCollapsedIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  useEffect(() => {
    if (shouldFocusNewCode && codes.length > previousCodesLength.current) {
      const lastCode = codes[codes.length - 1];
      if (lastCode) {
        const inputElement = inputRefs.current.get(lastCode.id);
        if (inputElement) {
          inputElement.focus();
        } else {
          pendingFocusId.current = lastCode.id;
          // Défilement natif plutôt que scrollToIndex : ce dernier déplace la plage rendue même
          // quand il n'y a rien à faire défiler (scroller pas encore agrandi pour la nouvelle
          // ligne), sans en recalculer la fin — les lignes précédentes disparaissaient alors.
          // Ici, c'est l'événement `scroll`, s'il a lieu, qui recalcule une plage cohérente.
          const scrollToEnd = () =>
            tableRef.current
              ?.getElement()
              ?.querySelector(".p-virtualscroller")
              ?.scrollTo({ top: codes.length * VIRTUAL_ROW_HEIGHT });
          scrollToEnd();
          // Relancé une fois le scroller rerendu : sa zone de défilement n'inclut peut-être pas
          // encore la nouvelle ligne, qui ne serait alors jamais montée ni focalisée.
          setTimeout(scrollToEnd);
        }
      }
      setShouldFocusNewCode(false);
    }
    previousCodesLength.current = codes.length;
  }, [codes, shouldFocusNewCode]);

  // Sous Firefox, revenir vite en haut de la liste laisse parfois rendue la plage du milieu : le
  // scroller traite la position finale avec un état pas encore rendu par React, la juge inchangée,
  // et le tableau reste blanc tant qu'on ne redéfile pas. Une fois le défilement retombé (rendu
  // appliqué), on lui fait recalculer sa plage depuis la position réelle ; il n'en change pas si
  // elle était déjà la bonne. `scrollend` ne convient pas : il suit le dernier `scroll` de trop près.
  useEffect(() => {
    const scroller = tableRef.current?.getElement()?.querySelector(".p-virtualscroller");
    if (!scroller) {
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let resyncing = false;
    const resyncRange = () => {
      resyncing = true;
      scroller.dispatchEvent(new Event("scroll"));
      resyncing = false;
    };
    const onScroll = () => {
      if (resyncing) {
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(resyncRange, SCROLL_SETTLE_DELAY);
    };
    scroller.addEventListener("scroll", onScroll);
    return () => {
      clearTimeout(timer);
      scroller.removeEventListener("scroll", onScroll);
    };
    // Le tableau est remonté à chaque changement de hauteur (sa clé) : nouveau scroller.
  }, [scrollHeight]);

  const focusCell = (rowId: string, field: "value" | "label") => {
    const index = visibleCodes.findIndex((row) => row.id === rowId);
    const input = (field === "value" ? inputRefs : labelInputRefs).current.get(rowId);
    if (input?.isConnected) {
      input.focus();
      return;
    }
    pendingFocus.current = { rowId, field };
    tableRef.current
      ?.getElement()
      ?.querySelector(".p-virtualscroller")
      ?.scrollTo({ top: Math.max(index, 0) * VIRTUAL_ROW_HEIGHT });
  };

  const handleAddCode = () => {
    setShouldFocusNewCode(true);
    onAddCode("", "");
  };

  /**
   * Champs dont l'édition en cours a déjà été soumise à la garde. Une session d'édition ne pose
   * la question qu'une fois : les frappes suivantes s'appliquent sans repasser par elle.
   */
  const guardedFields = useRef<Set<string>>(new Set());
  /**
   * Champ dont la décision est en cours de résolution. La garde étant asynchrone, la saisie y est
   * gelée le temps de la réponse : sans cela, les caractères tapés entre-temps ne seraient pas
   * couverts par la décision et disparaîtraient à la création d'une variante.
   */
  const [fieldAwaitingDecision, setFieldAwaitingDecision] = useState<string | null>(null);
  // Les clés des champs (libellé de la liste notamment) ne dépendent pas de la liste : sans cette
  // remise à zéro, un champ soumis à la garde sur une liste non partagée le resterait pour la
  // liste suivante, dont les éditions s'appliqueraient sans confirmation (#1608).
  useEffect(() => {
    guardedFields.current.clear();
  }, [codeListId]);

  type CodeField = "value" | "label";
  const groupsOf = (field: CodeField) =>
    duplicateGroups(codes.map((code) => ({ id: code.id, value: code[field] })));
  const groupSignature = (group: { value: string; ids: string[] }) =>
    `${group.value}\u0000${group.ids.join("\u0000")}`;
  /**
   * Doublons constatés à la dernière sortie de cellule, par colonne. Un doublon n'est affiché que
   * s'il l'était déjà à ce moment-là et qu'il existe toujours : une correction le fait disparaître
   * aussitôt, un nouveau doublon attend que la cellule soit quittée.
   */
  const [confirmedDuplicates, setConfirmedDuplicates] = useState<
    Readonly<Record<CodeField, ReadonlySet<string>>>
  >({ value: new Set(), label: new Set() });
  const allConfirmed = () => ({
    value: new Set(groupsOf("value").map(groupSignature)),
    label: new Set(groupsOf("label").map(groupSignature)),
  });
  const [confirmedCodeListId, setConfirmedCodeListId] = useState(codeListId);
  const [confirmedShowAllErrors, setConfirmedShowAllErrors] = useState(false);
  if (codeListId !== confirmedCodeListId || showAllErrors !== confirmedShowAllErrors) {
    setConfirmedCodeListId(codeListId);
    setConfirmedShowAllErrors(showAllErrors);
    setConfirmedDuplicates(showAllErrors ? allConfirmed() : { value: new Set(), label: new Set() });
  }
  const forgetDuplicatesOf = (rowId: string, field: CodeField) =>
    setConfirmedDuplicates((current) => {
      const remaining = [...current[field]].filter(
        (signature) => !signature.split("\u0000").slice(1).includes(rowId),
      );
      return remaining.length === current[field].size
        ? current
        : { ...current, [field]: new Set(remaining) };
    });
  const confirmDuplicates = (field: CodeField) =>
    setConfirmedDuplicates((current) => ({
      ...current,
      [field]: new Set(groupsOf(field).map(groupSignature)),
    }));
  const rowNumberById = new Map(codes.map((code, index) => [code.id, index + 1]));
  const duplicates = (["value", "label"] as const).flatMap((field) =>
    groupsOf(field)
      .filter((group) => confirmedDuplicates[field].has(groupSignature(group)))
      .map((group, index) => ({ ...group, field, key: `duplicate-${field}-${index}` })),
  );
  const duplicateKeyByCell = new Map(
    duplicates.flatMap((group) => group.ids.map((id) => [`${id}:${group.field}`, group.key])),
  );
  const cellKey = (rowId: string, field: "value" | "label") => `${rowId}:${field}`;
  const LABEL_KEY = "code-list-label";

  /**
   * Soumet à la garde la PREMIÈRE frappe d'une session d'édition, la modification étant déjà
   * appliquée. Le focus n'est repris que si la garde signale une interruption (popup) : sinon,
   * déplacer le focus serait gratuit.
   */
  const guardFirstEdit = async (
    key: string,
    element: HTMLInputElement,
    ask: () => Promise<boolean> | undefined,
  ) => {
    if (guardedFields.current.has(key)) {
      return;
    }
    guardedFields.current.add(key);
    const decision = ask();
    // Sans garde câblée, il n'y a aucune décision à attendre : geler la saisie ferait perdre les
    // caractères tapés avant que le gel ne soit levé.
    if (!decision) {
      return;
    }
    setFieldAwaitingDecision(key);
    try {
      if (await decision) {
        element.focus();
        // Décision prise : une prochaine édition de ce champ repart d'une base neuve.
        guardedFields.current.delete(key);
      }
    } finally {
      setFieldAwaitingDecision(null);
    }
  };

  const handleCellChange = (
    rowData: CodeTableRow,
    field: "value" | "label",
    element: HTMLInputElement,
  ) => {
    const previousValue = rowData[field];
    const value = element.value;
    forgetDuplicatesOf(rowData.id, field);
    onCellEdit(rowData, field, value);
    void guardFirstEdit(cellKey(rowData.id, field), element, () =>
      onCellCommit?.(rowData, field, { value, previousValue }),
    );
  };

  const handleCodeListLabelChange = (element: HTMLInputElement) => {
    const previousValue = codeListLabel;
    const value = element.value;
    onCodeListLabelChange(value);
    void guardFirstEdit(LABEL_KEY, element, () =>
      onCodeListLabelCommit?.({ value, previousValue }),
    );
  };

  /** Câblage commun aux deux cellules éditables : frappe appliquée, décision demandée aussitôt. */
  const editorProps = (rowData: CodeTableRow, field: "value" | "label") => {
    const duplicateKey = duplicateKeyByCell.get(`${rowData.id}:${field}`);
    const duplicate = duplicateKey !== undefined;
    return {
      type: "text",
      value: rowData[field],
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        handleCellChange(rowData, field, e.target),
      onBlur: () => confirmDuplicates(field),
      placeholder: t(`physicalInstance.view.code.${field}`),
      className: `w-full ${readOnlyClassName} ${duplicate ? "p-invalid" : ""}`.trim(),
      "aria-label": t(`physicalInstance.view.code.${field}`),
      "aria-invalid": duplicate ? true : undefined,
      "aria-describedby": duplicateKey,
      readOnly: readOnly || fieldAwaitingDecision === cellKey(rowData.id, field),
    };
  };

  const valueEditor = (rowData: CodeTableRow) => (
    <div className="code-list-tree-cell" style={{ paddingLeft: `${(rowData.depth ?? 0) * 20}px` }}>
      {rowData.hasChildren ? (
        <Button
          type="button"
          icon={collapsedIds.has(rowData.id) ? "pi pi-chevron-right" : "pi pi-chevron-down"}
          rounded
          text
          onClick={() => toggleCollapsed(rowData.id)}
          aria-expanded={!collapsedIds.has(rowData.id)}
          aria-label={t(
            collapsedIds.has(rowData.id)
              ? "physicalInstance.view.code.expand"
              : "physicalInstance.view.code.collapse",
          )}
        />
      ) : (
        hasHierarchy && <span className="code-list-tree-spacer" />
      )}
      <InputText
        {...editorProps(rowData, "value")}
        ref={(el) => {
          registerCell(inputRefs, rowData.id, "value")(el);
          if (el && pendingFocusId.current === rowData.id) {
            pendingFocusId.current = null;
            el.focus();
          }
        }}
      />
    </div>
  );

  const registerCell =
    (refs: typeof inputRefs, rowId: string, field: "value" | "label") =>
    (el: HTMLInputElement | null) => {
      if (!el) return;
      refs.current.set(rowId, el);
      if (pendingFocus.current?.rowId === rowId && pendingFocus.current.field === field) {
        pendingFocus.current = null;
        el.focus();
      }
    };

  const labelEditor = (rowData: CodeTableRow) => (
    <InputText
      {...editorProps(rowData, "label")}
      ref={registerCell(labelInputRefs, rowData.id, "label")}
    />
  );

  const actionBodyTemplate = (rowData: CodeTableRow) => {
    const overlayRef = (el: OverlayPanel | null) => {
      overlayRefs.current.set(rowData.id, el);
    };

    const handleMenuToggle = (e: React.MouseEvent) => {
      e.stopPropagation();

      // Fermer tous les autres menus avant d'ouvrir celui-ci
      overlayRefs.current.forEach((overlay, id) => {
        if (id !== rowData.id && overlay) {
          overlay.hide();
        }
      });

      overlayRefs.current.get(rowData.id)?.toggle(e);
    };

    // Always recalculate index from current codes array
    const siblings = codes.filter((c) => c.parentId === rowData.parentId);
    const currentIndex = siblings.findIndex((c) => c.id === rowData.id);
    const canMoveUp = onMoveCode && currentIndex > 0;
    const canMoveDown = onMoveCode && currentIndex < siblings.length - 1;
    const runAndClose = (action: () => void) => () => {
      action();
      overlayRefs.current.get(rowData.id)?.hide();
    };

    return (
      <div className="flex gap-2">
        <OverlayPanel ref={overlayRef}>
          <div className="flex flex-column gap-2" style={{ minWidth: "200px" }}>
            {canMoveUp && (
              <Button
                type="button"
                label={t("physicalInstance.view.code.moveUp")}
                icon="pi pi-arrow-up"
                text
                onClick={() => {
                  onMoveCode(rowData.id, "up");
                  overlayRefs.current.get(rowData.id)?.hide();
                }}
              />
            )}
            {canMoveDown && (
              <Button
                type="button"
                label={t("physicalInstance.view.code.moveDown")}
                icon="pi pi-arrow-down"
                text
                onClick={() => {
                  onMoveCode(rowData.id, "down");
                  overlayRefs.current.get(rowData.id)?.hide();
                }}
              />
            )}
            {onAddChildCode && (
              <Button
                type="button"
                label={t("physicalInstance.view.code.addChildCode")}
                icon="pi pi-plus"
                text
                onClick={runAndClose(() => onAddChildCode(rowData.id))}
              />
            )}
            {onIndentCode && currentIndex > 0 && (
              <Button
                type="button"
                label={t("physicalInstance.view.code.indent")}
                icon="pi pi-angle-double-right"
                text
                onClick={runAndClose(() => onIndentCode(rowData.id))}
              />
            )}
            {onOutdentCode && rowData.parentId !== undefined && (
              <Button
                type="button"
                label={t("physicalInstance.view.code.outdent")}
                icon="pi pi-angle-double-left"
                text
                onClick={runAndClose(() => onOutdentCode(rowData.id))}
              />
            )}
            {onShowCategoryUsage && (
              <Button
                type="button"
                label={t("physicalInstance.view.code.categoryUsage.menuEntry")}
                icon="pi pi-sitemap"
                text
                onClick={() => {
                  onShowCategoryUsage(rowData);
                  overlayRefs.current.get(rowData.id)?.hide();
                }}
              />
            )}
            <Button
              type="button"
              label={t("physicalInstance.view.code.deleteCode")}
              icon="pi pi-trash"
              text
              severity="danger"
              onClick={() => {
                onDeleteCode(rowData.id);
                overlayRefs.current.get(rowData.id)?.hide();
              }}
            />
          </div>
        </OverlayPanel>
        <Button
          type="button"
          icon="pi pi-ellipsis-v"
          rounded
          text
          onClick={handleMenuToggle}
          aria-haspopup="true"
          aria-label={t("physicalInstance.view.code.actionsMenu")}
        />
      </div>
    );
  };

  return (
    <>
      <div className="flex flex-column gap-2">
        <label htmlFor="code-list-label">{t("physicalInstance.view.code.codeListLabel")}</label>
        <InputText
          id="code-list-label"
          name="codeListLabel"
          autoComplete="off"
          ref={focusOnMount}
          value={codeListLabel}
          onChange={(e) => handleCodeListLabelChange(e.target)}
          readOnly={readOnly || fieldAwaitingDecision === LABEL_KEY}
          className={readOnlyClassName || undefined}
        />
      </div>
      {duplicates.length > 0 && (
        <section className="code-list-duplicates" aria-labelledby="code-list-duplicates-title">
          <p id="code-list-duplicates-title" className="code-list-duplicates-title">
            <i className="pi pi-times-circle" aria-hidden="true" />
            {t("physicalInstance.view.code.duplicatesTitle")}
          </p>
          <ul>
            {duplicates.map((group) => (
              <li key={group.key}>
                <button
                  type="button"
                  id={group.key}
                  className="code-list-duplicates-link"
                  onClick={() => focusCell(group.ids[0]!, group.field)}
                >
                  {t(
                    group.field === "value"
                      ? "physicalInstance.view.code.duplicateValueGroup"
                      : "physicalInstance.view.code.duplicateLabelGroup",
                    {
                      value: group.value,
                      rows: group.ids.map((id) => rowNumberById.get(id)).join(", "),
                    },
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <DataTable
        ref={tableRef}
        value={visibleCodes}
        className="code-list-table"
        header={
          codes.length > 0 && (
            <span className="code-list-count">
              {t("physicalInstance.view.code.codesCount", { count: codes.length })}
            </span>
          )
        }
        size="small"
        emptyMessage={t("physicalInstance.view.code.noCodes")}
        dataKey="id"
        // L'autoSize que la DataTable impose au virtual scroller fige sa hauteur à celle de son
        // premier rendu : il faut le remonter pour qu'il suive une liste courte qui grandit. Une
        // fois la hauteur plafonnée, la clé ne bouge plus et le scroller garde sa position.
        key={scrollHeight}
        // Les cellules de PrimeReact sont mémoïsées sur la seule ligne de données : un état du
        // tableau (le gel de la saisie pendant la garde) n'atteindrait pas les champs tant que la
        // ligne ne change pas — la cellule resterait gelée après la décision. Le tableau tient
        // quelques codes : rien à gagner à la mémoïsation.
        cellMemo={false}
        // Tableau virtualisé quelle que soit la liste : seules les lignes visibles sont rendues.
        // Une liste peut compter des dizaines de milliers de codes (45 000 → ~90 000 champs dans le
        // DOM, onglet figé).
        scrollable
        scrollHeight={scrollHeight}
        virtualScrollerOptions={{ itemSize: VIRTUAL_ROW_HEIGHT }}
      >
        <Column
          header={t("physicalInstance.view.code.rowNumber")}
          body={(rowData: CodeTableRow) => rowNumberById.get(rowData.id)}
          className="code-list-row-number"
        />
        <Column
          field="value"
          header={t("physicalInstance.view.code.value")}
          body={(rowData) => valueEditor(rowData)}
        />
        <Column
          field="label"
          header={t("physicalInstance.view.code.label")}
          body={(rowData) => labelEditor(rowData)}
        />
        {!readOnly && (
          <Column body={(rowData) => actionBodyTemplate(rowData)} style={{ width: "5rem" }} />
        )}
      </DataTable>
      {!readOnly && (
        <Button
          type="button"
          icon="pi pi-plus"
          label={t("physicalInstance.view.code.addCode")}
          outlined
          onClick={handleAddCode}
          className="mt-2"
        />
      )}
    </>
  );
};
