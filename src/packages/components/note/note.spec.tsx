import { render, screen } from "@testing-library/react";
import type { PropsWithChildren } from "react";

import { AppContextProvider, AppProperties } from "../../application/app-context";
import { Note, SecondaryLanguageNote } from "./";

const SpanishSecondLang = ({ children }: PropsWithChildren) => (
  <AppContextProvider lg1="fr" lg2="es" properties={{} as AppProperties}>
    {children}
  </AppContextProvider>
);

describe("Note", () => {
  it("declares the configured second language on its title and content", () => {
    render(<Note title="Resumen" text="Un resumen" lang="lg2" />, { wrapper: SpanishSecondLang });

    expect(screen.getByText("Resumen").closest("[lang]")).toHaveAttribute("lang", "es");
    expect(screen.getByText("Un resumen").closest("[lang]")).toHaveAttribute("lang", "es");
  });

  it("does not declare a language by default", () => {
    render(<Note title="Résumé" text="Un résumé" />);

    expect(screen.getByText("Un résumé").closest("[lang]")).toBeNull();
  });

  it("declares the configured second language on a secondary language note", () => {
    render(<SecondaryLanguageNote title="Resumen" text="Un resumen" />, {
      wrapper: SpanishSecondLang,
    });

    expect(screen.getByText("Un resumen").closest("[lang]")).toHaveAttribute("lang", "es");
  });
});
