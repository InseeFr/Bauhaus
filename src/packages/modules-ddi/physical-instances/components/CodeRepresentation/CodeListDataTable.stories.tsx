import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { I18nextProvider } from "react-i18next";

import { ddiI18n } from "../../../i18n";
import { CodeListDataTable, type CodeTableRow } from "./CodeListDataTable";

const rowsWithDuplicates: CodeTableRow[] = [
  { id: "c1", value: "1", label: "Oui", categoryId: "cat-1" },
  { id: "c2", value: "2", label: "Non", categoryId: "cat-2" },
  { id: "c3", value: "1", label: "Ne sait pas", categoryId: "cat-3" },
  { id: "c4", value: "4", label: "Oui", categoryId: "cat-4" },
  { id: "c5", value: "5", label: "Refus", categoryId: "cat-5" },
];

const EditableTable = ({
  initialCodes,
  showAllErrors,
}: {
  initialCodes: CodeTableRow[];
  showAllErrors?: boolean;
}) => {
  const [codes, setCodes] = useState(initialCodes);
  return (
    <I18nextProvider i18n={ddiI18n}>
      <div style={{ maxWidth: 640, padding: "1rem" }}>
        <CodeListDataTable
          codeListId="cl-1"
          codeListLabel="Réponse"
          codes={codes}
          showAllErrors={showAllErrors}
          onCodeListLabelChange={() => {}}
          onCellEdit={(row, field, value) =>
            setCodes((current) =>
              current.map((code) => (code.id === row.id ? { ...code, [field]: value } : code)),
            )
          }
          onDeleteCode={(id) => setCodes((current) => current.filter((code) => code.id !== id))}
          onAddCode={() =>
            setCodes((current) => [
              ...current,
              { id: crypto.randomUUID(), value: "", label: "", categoryId: crypto.randomUUID() },
            ])
          }
        />
      </div>
    </I18nextProvider>
  );
};

const meta = {
  title: "DDI/CodeListDataTable",
  component: EditableTable,
} satisfies Meta<typeof EditableTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DuplicatesAfterSaveAll: Story = {
  args: { initialCodes: rowsWithDuplicates, showAllErrors: true },
};

export const DuplicatesWhileEditing: Story = {
  args: { initialCodes: rowsWithDuplicates },
};
