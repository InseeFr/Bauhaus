type Lang = "Lg1" | "Lg2";

const LANGUAGES: Record<Lang, string> = { Lg1: "fr", Lg2: "en" };

const otherLang = (lang: Lang): Lang => (lang === "Lg1" ? "Lg2" : "Lg1");

export const hasLanguage = (notes: Record<string, unknown>, noteType: string, lang: Lang) => {
  if (notes[`${noteType}${lang}Uri`]) return true;
  const siblingUri = notes[`${noteType}${otherLang(lang)}Uri`];
  return (
    typeof siblingUri === "string" &&
    new RegExp(`/v\\d+/${LANGUAGES[otherLang(lang)]}$`).test(siblingUri)
  );
};
