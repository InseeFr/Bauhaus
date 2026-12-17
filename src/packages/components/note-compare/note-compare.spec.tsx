import { render, screen } from "@testing-library/react";
import type { PropsWithChildren } from "react";

import { AppContextProvider, AppProperties } from "../../application/app-context";
import { CompareNotes } from "./";

const NOTES = { 1: {}, 2: {} };

const builder = () => [{ lg1: "noteLg1", lg2: "noteLg2", title: "title" }];

const SpanishSecondLang = ({ children }: PropsWithChildren) => (
  <AppContextProvider lg1="fr" lg2="es" properties={{} as AppProperties}>
    {children}
  </AppContextProvider>
);

describe("visualization-compare-notes", () => {
  it("renders without crashing", () => {
    render(<CompareNotes notes={NOTES} secondLang={false} version={2} buildNotes={builder} />);
  });

  it("declares the compared notes in the configured second language when the second language is displayed", () => {
    render(<CompareNotes notes={NOTES} secondLang={true} version={2} buildNotes={builder} />, {
      wrapper: SpanishSecondLang,
    });

    for (const note of screen.getAllByText("noteLg2")) {
      expect(note.closest("[lang]")).toHaveAttribute("lang", "es");
    }
  });

  it("does not declare a language for the first language notes", () => {
    render(<CompareNotes notes={NOTES} secondLang={false} version={2} buildNotes={builder} />);

    for (const note of screen.getAllByText("noteLg1")) {
      expect(note.closest("[lang]")).toBeNull();
    }
  });
});
