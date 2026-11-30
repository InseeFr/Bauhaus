import type { Code, MutualizedCodeListEntry } from "../../types/api";
import type { CodeTableRow } from "./CodeListDataTable";

export interface FlatCode {
  code: Code;
  depth: number;
  parentId?: string;
  hasChildren: boolean;
}

const withChildren = (code: Code, children: Code[]): Code => {
  if (children.length > 0) return { ...code, Code: children };
  const { Code: _removed, ...rest } = code;
  return rest as Code;
};

export const flattenCodes = (
  codes: Code[] | undefined,
  collapsed: ReadonlySet<string> = new Set(),
): FlatCode[] => {
  const result: FlatCode[] = [];
  const visit = (level: Code[], depth: number, parentId?: string) => {
    for (const code of level) {
      const hasChildren = (code.Code?.length ?? 0) > 0;
      result.push({ code, depth, parentId, hasChildren });
      if (hasChildren && !collapsed.has(code.ID)) visit(code.Code!, depth + 1, code.ID);
    }
  };
  visit(codes ?? [], 0);
  return result;
};

export const allCodes = (codes: Code[] | undefined): Code[] =>
  flattenCodes(codes).map((entry) => entry.code);

export const mapCodes = (codes: Code[] | undefined, fn: (code: Code) => Code): Code[] =>
  (codes ?? []).map((code) => {
    const mapped = fn(code);
    return code.Code ? { ...mapped, Code: mapCodes(code.Code, fn) } : mapped;
  });

const editLevelOf = (
  codes: Code[] | undefined,
  id: string,
  edit: (level: Code[], index: number) => Code[],
): Code[] => {
  const level = codes ?? [];
  const index = level.findIndex((code) => code.ID === id);
  if (index !== -1) return edit(level, index);
  return level.map((code) =>
    code.Code ? withChildren(code, editLevelOf(code.Code, id, edit)) : code,
  );
};

export const removeCode = (codes: Code[] | undefined, id: string): Code[] =>
  editLevelOf(codes, id, (level, index) => level.filter((_, i) => i !== index));

export const addChildCode = (codes: Code[] | undefined, parentId: string, child: Code): Code[] =>
  editLevelOf(codes, parentId, (level, index) =>
    level.map((code, i) => (i === index ? { ...code, Code: [...(code.Code ?? []), child] } : code)),
  );

export const indentCode = (codes: Code[] | undefined, id: string): Code[] =>
  editLevelOf(codes, id, (level, index) => {
    if (index === 0) return level;
    const previous = level[index - 1];
    const adopted = { ...previous, Code: [...(previous.Code ?? []), level[index]] };
    return [...level.slice(0, index - 1), adopted, ...level.slice(index + 1)];
  });

export const outdentCode = (codes: Code[] | undefined, id: string): Code[] => {
  const level = codes ?? [];
  if (level.some((code) => code.ID === id)) return level;
  return level.flatMap((code) => {
    const children = code.Code ?? [];
    const moved = children.find((child) => child.ID === id);
    if (moved) {
      return [
        withChildren(
          code,
          children.filter((child) => child !== moved),
        ),
        moved,
      ];
    }
    return code.Code ? [withChildren(code, outdentCode(code.Code, id))] : [code];
  });
};

export const moveCode = (codes: Code[] | undefined, id: string, direction: "up" | "down"): Code[] =>
  editLevelOf(codes, id, (level, index) => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= level.length) return level;
    const next = [...level];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  });

export const filterCodes = (codes: Code[] | undefined, keep: (code: Code) => boolean): Code[] =>
  (codes ?? []).flatMap((code) => {
    const children = filterCodes(code.Code, keep);
    if (children.length === 0 && !keep(code)) return [];
    return [code.Code ? withChildren(code, children) : code];
  });

export const codeRows = (
  codes: Code[] | undefined,
  labelOf: (code: Code) => string,
): CodeTableRow[] =>
  flattenCodes(codes).map(({ code, depth, parentId, hasChildren }) => ({
    id: code.ID,
    value: code.Value?.StringValue ?? "",
    label: labelOf(code),
    categoryId: code.CategoryReference?.ID ?? "",
    depth,
    parentId,
    hasChildren,
  }));

export const mutualizedCodeRows = (
  entries: MutualizedCodeListEntry[],
  depth = 0,
  parentId?: string,
): CodeTableRow[] =>
  entries.flatMap((entry) => [
    {
      id: entry.id,
      value: entry.value,
      label: entry.label,
      categoryId: "",
      depth,
      parentId,
      hasChildren: (entry.codes?.length ?? 0) > 0,
    },
    ...mutualizedCodeRows(entry.codes ?? [], depth + 1, entry.id),
  ]);
