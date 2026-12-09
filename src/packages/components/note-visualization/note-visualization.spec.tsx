import { render, screen } from "@testing-library/react";
import type { PropsWithChildren } from "react";

import { AppContextProvider, AppProperties } from "../../application/app-context";
import { NoteVisualization } from "./";

const NO_PARAMS: never[] = [];

const SpanishSecondLang = ({ children }: PropsWithChildren) => (
  <AppContextProvider lg1="fr" lg2="es" properties={{} as AppProperties}>
    {children}
  </AppContextProvider>
);

describe("note-visualization", () => {
  it("renders without crashing", () => {
    render(<NoteVisualization params={NO_PARAMS} secondLang={false} />);
  });

  it("declares the second language notes in the configured second language", () => {
    render(
      <NoteVisualization
        params={[{ title: "note", lg1: "Texte français", lg2: "English text" }]}
        secondLang={true}
      />,
      { wrapper: SpanishSecondLang },
    );

    expect(screen.getByText("English text").closest("[lang]")).toHaveAttribute("lang", "es");
    expect(screen.getByText("Texte français").closest("[lang]")).toBeNull();
  });
});
