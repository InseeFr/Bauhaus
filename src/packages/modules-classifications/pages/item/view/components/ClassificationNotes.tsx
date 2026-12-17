import { NoteVisualization } from "@components/note-visualization";

import { stringToDate } from "@utils/date-utils";
import { delPTags } from "@utils/html-utils";

import { classificationsI18n } from "../../../../i18n";
import { buildNotes } from "../../../../utils/buildNotes";
import { hasLanguage } from "../../../../utils/noteLanguages";
import { validityLabel } from "../../../../utils/validityLabel";

const NOTE_TYPES = [
  "definition",
  "scopeNote",
  "coreContentNote",
  "additionalContentNote",
  "exclusionNote",
  "changeNote",
];

export function ClassificationNotes({ secondLang, notes }: any) {
  const noteValues = buildNotes(notes).map((note: any, index: number) => {
    const noteType = NOTE_TYPES[index];
    if (note.title === "classificationsChangeNote") {
      return classificationsI18n.t("item.changeNote", {
        lng: secondLang ? "en" : "fr",
        date: stringToDate(delPTags(notes.changeNoteDate)),
      });
    }
    return {
      ...note,
      titleSuffixLg1: validityLabel(note.lg1ValidFrom, note.lg1ValidUntil, "fr"),
      titleSuffixLg2: validityLabel(note.lg2ValidFrom, note.lg2ValidUntil, "en"),
      showEmptyLg1: hasLanguage(notes, noteType, "Lg1"),
      showEmptyLg2: hasLanguage(notes, noteType, "Lg2"),
    };
  });

  return <NoteVisualization params={noteValues} secondLang={secondLang} md />;
}
