import { useState } from "react";
import { useTranslation } from "react-i18next";

import { InputText } from "@components/ui/input-text";

export interface LevelNameRow {
  levelNumber: number;
  name: string;
}

interface CodeListLevelNamesProps {
  levels: LevelNameRow[];
  onCommit: (levelNumber: number, name: string) => void;
  readOnly?: boolean;
}

export const CodeListLevelNames = ({
  levels,
  onCommit,
  readOnly = false,
}: Readonly<CodeListLevelNamesProps>) => {
  const { t } = useTranslation();
  const [drafts, setDrafts] = useState<ReadonlyMap<number, string>>(new Map());

  const setDraft = (levelNumber: number, value: string | undefined) =>
    setDrafts((current) => {
      const next = new Map(current);
      if (value === undefined) next.delete(levelNumber);
      else next.set(levelNumber, value);
      return next;
    });

  const commit = ({ levelNumber, name }: LevelNameRow) => {
    const draft = drafts.get(levelNumber);
    setDraft(levelNumber, undefined);
    if (draft !== undefined && draft !== name) onCommit(levelNumber, draft);
  };

  return (
    <fieldset className="flex flex-column gap-2 border-none p-0 m-0">
      <legend className="mb-2">{t("physicalInstance.view.code.levels")}</legend>
      {levels.map((level) => {
        const id = `code-list-level-${level.levelNumber}`;
        return (
          <div key={level.levelNumber} className="flex align-items-center gap-2">
            <label htmlFor={id}>
              {t("physicalInstance.view.code.levelName", { number: level.levelNumber })}
            </label>
            <InputText
              id={id}
              autoComplete="off"
              value={drafts.get(level.levelNumber) ?? level.name}
              onChange={(e) => setDraft(level.levelNumber, e.target.value)}
              onBlur={() => commit(level)}
              readOnly={readOnly}
              className={readOnly ? "code-list-readonly-input" : undefined}
            />
          </div>
        );
      })}
    </fieldset>
  );
};
