import { render, screen } from "@testing-library/react";

import { locales } from "../../../../../tests/default-values";
import { ClassificationNotes as ItemNotesVisualization } from "./ClassificationNotes";

const NO_NOTES = {};

describe("classification-visualization-notes", () => {
  it("renders without crashing", () => {
    render(<ItemNotesVisualization notes={NO_NOTES} langs={locales} secondLang={true} />);
  });
});

describe("ClassificationNotes - période de validité", () => {
  const NOTES = {
    definitionLg1: "Définition",
    definitionLg2: "Definition",
    definitionLg1ValidFrom: "2020-01-01T00:00:00",
    definitionLg1ValidUntil: "2024-12-31T00:00:00",
    definitionLg2ValidFrom: "2021-06-01T00:00:00",
    scopeNoteLg1: "Remarque sans dates",
  };

  it("affiche la période de validité à côté du titre de la note", () => {
    render(<ItemNotesVisualization notes={NOTES} secondLang={true} />);

    expect(screen.getByText(/Valide du 01\/01\/2020 au 31\/12\/2024/)).toBeInTheDocument();
    expect(screen.getByText(/Valid from 06\/01\/2021/)).toBeInTheDocument();
  });

  it("n'ajoute rien au titre d'une note sans dates", () => {
    render(<ItemNotesVisualization notes={NOTES} secondLang={false} />);

    expect(screen.getAllByText(/Valide/)).toHaveLength(1);
  });
});

describe("ClassificationNotes - langue manquante", () => {
  const headings = () => screen.getAllByRole("heading").map((heading) => heading.textContent);

  it("affiche un bloc vide pour la langue manquante d'une note dont l'IRI porte sa langue", () => {
    render(
      <ItemNotesVisualization
        notes={{
          coreContentNoteLg1: "Contenu central",
          coreContentNoteLg1Uri: "http://bauhaus/codes/pcs2020/1/9/noteContenuCentral/v1/fr",
        }}
        secondLang={true}
      />,
    );

    expect(headings()).toEqual(["Contenu central", "Main content"]);
  });

  it("affiche une note qui n'existe qu'en seconde langue avec un bloc vide en première langue", () => {
    render(
      <ItemNotesVisualization
        notes={{
          exclusionNoteLg2: "Excludes",
          exclusionNoteLg2Uri: "http://bauhaus/codes/naf2025/sousClasse/99.00Y/noteExclusion/v1/en",
        }}
        secondLang={false}
      />,
    );

    expect(headings()).toEqual(["Note d'exclusions"]);
  });

  it("n'affiche pas de bloc vide pour une note publiée sans langue dans son IRI", () => {
    render(
      <ItemNotesVisualization
        notes={{
          additionalContentNoteLg1: "Contenu limite",
          additionalContentNoteLg1Uri: "http://bauhaus/codes/pcs2020/1/9/noteContenuLimite/v1",
        }}
        secondLang={true}
      />,
    );

    expect(headings()).toEqual(["Contenu limite"]);
  });
});
