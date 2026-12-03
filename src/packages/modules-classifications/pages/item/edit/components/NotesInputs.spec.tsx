import { fireEvent, render, screen, within } from "@testing-library/react";
import { useCallback } from "react";
import { describe, it, expect, vi } from "vitest";

import { expectNoBootstrapClass } from "../../../../../tests/bootstrap-classes.testing";
import { NoteInputs, editableNoteTypes } from "./NotesInputs";

vi.mock("@components/rich-editor/react-md-editor", () => ({
  MDEditor: ({ id, text, handleChange }: any) => {
    const onChange = useCallback((e: any) => handleChange(e.target.value), [handleChange]);
    return <textarea data-testid={`md-editor-${id}`} id={id} value={text} onChange={onChange} />;
  },
}));

vi.mock("@mantle-ui/react/calendar", () => ({
  Calendar: ({ inputId, value, onChange }: any) => {
    const handleChange = useCallback(
      (e: any) => onChange?.({ value: e.target.value ? new Date(e.target.value) : null }),
      [onChange],
    );
    return (
      <input
        id={inputId}
        type="date"
        value={value ? value.toISOString().substring(0, 10) : ""}
        onChange={handleChange}
      />
    );
  },
}));

vi.mock("../../../../i18n", () => ({
  classificationsI18n: {
    t: (key: string, options?: { lng?: string }) => {
      const translations: Record<string, Record<string, string>> = {
        fr: {
          "item.definition": "Definition (FR)",
          "item.scopeNote": "Scope Note (FR)",
          "item.coreContentNote": "Core Content (FR)",
          "item.additionalContentNote": "Additional Content (FR)",
          "item.exclusionNote": "Exclusion Note (FR)",
          "item.changeNoteLabel": "Change Note (FR)",
          "item.validFrom": "Début de validité",
          "item.validUntil": "Fin de validité",
          "item.lg1": "Français",
          "item.lg2": "Anglais",
        },
        en: {
          "item.definition": "Definition (EN)",
          "item.scopeNote": "Scope Note (EN)",
          "item.coreContentNote": "Core Content (EN)",
          "item.additionalContentNote": "Additional Content (EN)",
          "item.exclusionNote": "Exclusion Note (EN)",
          "item.changeNoteLabel": "Change Note (EN)",
        },
      };
      const lng = options?.lng ?? "fr";
      return translations[lng]?.[key] ?? key;
    },
  },
}));

const renderNoteInputs = (
  noteType: string,
  value: Record<string, string | undefined>,
  onChange = vi.fn(),
) => render(<NoteInputs noteType={noteType} value={value} onChange={onChange} />);

describe("editableNoteTypes", () => {
  it("ne garde que les types de note qui existent, dans l'ordre d'affichage", () => {
    expect(
      editableNoteTypes({
        exclusionNoteLg1Uri: "uri-1",
        definitionLg2Uri: "uri-2",
        scopeNoteLg1: "sans IRI",
        version: "2",
      }),
    ).toEqual(["definition", "exclusionNote"]);
  });
});

describe("NoteInputs", () => {
  it("édite les deux langues de la note", () => {
    renderNoteInputs("definition", {
      definitionLg1: "Content Lg1",
      definitionLg2: "Content Lg2",
      definitionLg1Uri: "uri-1",
      definitionLg2Uri: "uri-2",
    });

    expect(screen.getByLabelText("Definition (FR)")).toBeInTheDocument();
    expect(screen.getByLabelText("Definition (EN)")).toBeInTheDocument();
  });

  it("n'affiche que la note demandée", () => {
    renderNoteInputs("scopeNote", {
      definitionLg1: "Définition",
      definitionLg1Uri: "uri-1",
      scopeNoteLg1: "Remarque",
      scopeNoteLg1Uri: "uri-2",
    });

    expect(screen.getByLabelText("Scope Note (FR)")).toBeInTheDocument();
    expect(screen.queryByLabelText("Definition (FR)")).not.toBeInTheDocument();
  });

  it("calls onChange when the user edits Lg1 content", () => {
    const handleChange = vi.fn();

    renderNoteInputs(
      "scopeNote",
      {
        scopeNoteLg1: "Initial FR",
        scopeNoteLg2: "Initial EN",
        scopeNoteLg1Uri: "uri-1",
        scopeNoteLg2Uri: "uri-2",
      },
      handleChange,
    );

    fireEvent.change(screen.getByTestId("md-editor-scopeNoteLg1"), {
      target: { value: "Updated FR" },
    });

    expect(handleChange).toHaveBeenCalledWith({
      scopeNoteLg1: "Updated FR",
      scopeNoteLg2: "Initial EN",
    });
  });

  it("calls onChange when the user edits Lg2 content", () => {
    const handleChange = vi.fn();

    renderNoteInputs(
      "changeNote",
      {
        changeNoteLg1: "FR content",
        changeNoteLg2: "EN content",
        changeNoteLg1Uri: "uri-1",
        changeNoteLg2Uri: "uri-2",
      },
      handleChange,
    );

    fireEvent.change(screen.getByTestId("md-editor-changeNoteLg2"), {
      target: { value: "Updated EN" },
    });

    expect(handleChange).toHaveBeenCalledWith({
      changeNoteLg1: "FR content",
      changeNoteLg2: "Updated EN",
    });
  });

  it("affiche les dates de validité de chaque langue de la note", () => {
    renderNoteInputs("definition", {
      definitionLg1: "FR",
      definitionLg1Uri: "http://bauhaus/codes/naf/01/noteGenerale/v2/fr",
      definitionLg1ValidFrom: "2020-01-01T00:00:00.000Z",
      definitionLg2: "EN",
      definitionLg2Uri: "http://bauhaus/codes/naf/01/noteGenerale/v1/en",
      definitionLg2ValidUntil: "2024-12-31T00:00:00.000Z",
    });

    const fr = screen.getByRole("group", { name: "Français" });
    expect(within(fr).getByLabelText("Début de validité")).toHaveValue("2020-01-01");
    expect(within(fr).getByLabelText("Fin de validité")).toHaveValue("");
    const en = screen.getByRole("group", { name: "Anglais" });
    expect(within(en).getByLabelText("Début de validité")).toHaveValue("");
    expect(within(en).getByLabelText("Fin de validité")).toHaveValue("2024-12-31");
  });

  it("transmet la date de fin de validité saisie pour la langue", () => {
    const handleChange = vi.fn();
    renderNoteInputs(
      "exclusionNote",
      {
        exclusionNoteLg1: "FR",
        exclusionNoteLg1Uri: "http://bauhaus/codes/naf/01/noteExclusion/v1/fr",
        exclusionNoteLg2: "EN",
        exclusionNoteLg2Uri: "http://bauhaus/codes/naf/01/noteExclusion/v1/en",
      },
      handleChange,
    );

    fireEvent.change(
      within(screen.getByRole("group", { name: "Anglais" })).getByLabelText("Fin de validité"),
      { target: { value: "2024-12-31" } },
    );

    expect(handleChange).toHaveBeenCalledWith({
      exclusionNoteLg2ValidUntil: "2024-12-31T00:00:00.000Z",
    });
  });

  it("efface la date de début de validité vidée", () => {
    const handleChange = vi.fn();
    renderNoteInputs(
      "scopeNote",
      {
        scopeNoteLg1: "FR",
        scopeNoteLg1Uri: "uri-1",
        scopeNoteLg1ValidFrom: "2020-01-01T00:00:00.000Z",
      },
      handleChange,
    );

    fireEvent.change(screen.getByLabelText("Début de validité"), { target: { value: "" } });

    expect(handleChange).toHaveBeenCalledWith({ scopeNoteLg1ValidFrom: undefined });
  });

  it("propose de traduire une note dont l'IRI porte sa langue", () => {
    const handleChange = vi.fn();
    renderNoteInputs(
      "additionalContentNote",
      {
        additionalContentNoteLg1: "Contenu limite",
        additionalContentNoteLg1Uri:
          "http://bauhaus/codes/naf2025/sousClasse/99.00Y/noteContenuLimite/v2/fr",
      },
      handleChange,
    );

    fireEvent.change(screen.getByTestId("md-editor-additionalContentNoteLg2"), {
      target: { value: "Additional content" },
    });

    expect(handleChange).toHaveBeenCalledWith({
      additionalContentNoteLg1: "Contenu limite",
      additionalContentNoteLg2: "Additional content",
    });
    expect(
      within(screen.getByRole("group", { name: "Anglais" })).getByLabelText("Début de validité"),
    ).toBeInTheDocument();
  });

  it("ne propose pas de traduire une note publiée sans langue dans son IRI", () => {
    renderNoteInputs("definition", {
      definitionLg1: "Note générale",
      definitionLg1Uri: "http://bauhaus/codes/pcs2020/1/1/noteGenerale/v1",
    });

    expect(screen.getByTestId("md-editor-definitionLg1")).toBeInTheDocument();
    expect(screen.queryByTestId("md-editor-definitionLg2")).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Anglais" })).not.toBeInTheDocument();
  });

  it("met la note en page sans classe Bootstrap", () => {
    renderNoteInputs("scopeNote", {
      scopeNoteLg1: "FR",
      scopeNoteLg2: "EN",
      scopeNoteLg1Uri: "uri-1",
      scopeNoteLg2Uri: "uri-2",
    });
    expectNoBootstrapClass();
  });
});
