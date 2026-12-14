import { FilterMatchMode } from "@mantle-ui/react/api";
import { DataTable as PrimeDataTable } from "@mantle-ui/react/datatable";
import { IconField } from "@mantle-ui/react/iconfield";
import { InputIcon } from "@mantle-ui/react/inputicon";
import { InputText } from "@mantle-ui/react/inputtext";
import {
  ChangeEvent,
  KeyboardEvent,
  ComponentPropsWithoutRef,
  PropsWithChildren,
  RefObject,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";

import { componentsI18n } from "../i18n";

type PrimeDataTableProps = ComponentPropsWithoutRef<typeof PrimeDataTable>;
type DataTablePassThrough = NonNullable<PrimeDataTableProps["pt"]>;
type BodyRowContext = { index?: number; selectable?: boolean };

interface DataTableTypes {
  withPagination?: boolean;
  caption?: string;
}

const withColumnHeaderScope = (pt: PrimeDataTableProps["pt"]): DataTablePassThrough => {
  const headerCell = pt?.column?.headerCell;
  return {
    ...pt,
    column: {
      ...pt?.column,
      headerCell: (options) => ({
        ...(typeof headerCell === "function" ? headerCell(options) : headerCell),
        scope: "col",
      }),
    },
  };
};

const resetRowFocusOnTab = (event: KeyboardEvent<HTMLTableRowElement>) => {
  if (event.code !== "Tab") return;
  const body = event.currentTarget.parentNode;
  if (!body) return;
  const rows = Array.from(
    body.querySelectorAll<HTMLTableRowElement>('tr[data-p-selectable-row="true"]'),
  );
  const tabbableRow =
    body.querySelector<HTMLTableRowElement>('tr[data-p-highlight="true"]') ?? rows[0];
  rows.forEach((row) => {
    row.tabIndex = row === tabbableRow ? 0 : -1;
  });
};

const withPageRelativeRowFocus = (pt: DataTablePassThrough): DataTablePassThrough => {
  const bodyRow = pt.bodyRow;
  return {
    ...pt,
    bodyRow: (options) => {
      const context = options?.context as BodyRowContext | undefined;
      return {
        ...(typeof bodyRow === "function" ? bodyRow(options) : bodyRow),
        ...(context?.selectable
          ? { tabIndex: context.index === 0 ? 0 : -1, onKeyDownCapture: resetRowFocusOnTab }
          : {}),
      };
    },
  };
};

const useTableCaption = (tableRef: RefObject<PrimeDataTable<any[]> | null>, caption?: string) => {
  useLayoutEffect(() => {
    const table = tableRef.current?.getTable();
    if (!table || !caption) return;
    const element = document.createElement("caption");
    element.className = "sr-only";
    element.textContent = caption;
    table.insertBefore(element, table.firstChild);
    return () => element.remove();
  });
};

export const DataTable = ({
  children,
  withPagination = true,
  caption,
  pt,
  ...props
}: Readonly<PropsWithChildren<DataTableTypes & PrimeDataTableProps>>) => {
  const { t } = useTranslation("translation", { i18n: componentsI18n });

  const tableRef = useRef<PrimeDataTable<any[]>>(null);
  useTableCaption(tableRef, caption);

  const [globalFilterValue, setGlobalFilterValue] = useState("");

  const [filters, setFilters] = useState<{
    global: { value: string | null; matchMode: FilterMatchMode };
  }>({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
  });

  const onGlobalFilterChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const _filters = { ...filters };
    _filters["global"].value = value;
    setFilters(_filters);
    setGlobalFilterValue(value);
  };

  let header = <></>;
  if (props.globalFilterFields) {
    header = (
      <div className="flex flex-wrap gap-2 justify-content-between align-items-center">
        <IconField iconPosition="left">
          <InputIcon className="pi pi-search" />
          <InputText
            value={globalFilterValue}
            onChange={onGlobalFilterChange}
            placeholder={t("datatable.placeholder")}
          />
        </IconField>
      </div>
    );
  }

  return (
    <PrimeDataTable
      header={header}
      filters={filters}
      paginator={withPagination}
      rows={5}
      rowsPerPageOptions={[5, 10, 25, 50]}
      paginatorTemplate={{
        layout:
          "CurrentPageReport FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown",
        CurrentPageReport: ({ totalRecords, className }) => (
          <span aria-live="polite" className={className}>
            {`${totalRecords} ${totalRecords > 1 ? t("results") : t("result")}`}
          </span>
        ),
      }}
      stripedRows
      selectionMode="single"
      {...props}
      ref={tableRef}
      pt={withPageRelativeRowFocus(withColumnHeaderScope(pt))}
    >
      {children}
    </PrimeDataTable>
  );
};
