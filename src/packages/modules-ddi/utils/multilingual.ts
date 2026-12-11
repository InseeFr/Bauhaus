import type { components } from "../physical-instances/types/generated/ddi";

export type LangString = components["schemas"]["langString"];

const primaryTag = (lang: string | undefined) => lang?.split("-")[0];

export const pickLang = (entries: LangString[] | undefined, lang: string): string | undefined => {
  if (!entries || entries.length === 0) return undefined;
  const exact = entries.find((e) => e["@language"] === lang);
  if (exact) return exact["@value"];
  const target = primaryTag(lang);
  const fallback = entries.find((e) => primaryTag(e["@language"]) === target);
  return (fallback ?? entries[0])["@value"];
};

export const pickFirstLang = (
  entries: LangString[] | undefined,
  langs: readonly string[],
): string | undefined => {
  if (!entries || entries.length === 0) return undefined;
  for (const lang of langs) {
    const match =
      entries.find((e) => e["@language"] === lang) ??
      entries.find((e) => primaryTag(e["@language"]) === primaryTag(lang));
    if (match) return match["@value"];
  }
  return entries[0]["@value"];
};

export const pickLangEntry = (
  entries: LangString[] | undefined,
  lang: string,
): LangString | undefined => {
  if (!entries || entries.length === 0) return undefined;
  const exact = entries.find((e) => e["@language"] === lang);
  if (exact) return exact;
  const target = primaryTag(lang);
  return entries.find((e) => primaryTag(e["@language"]) === target);
};

export const makeEntry = (lang: string, value: string): LangString => ({
  "@language": lang,
  "@value": value,
});

export const singletonEntries = (lang: string, value: string): LangString[] => [
  makeEntry(lang, value),
];
