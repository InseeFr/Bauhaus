// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { describe, expect, it } from "vitest";

import { AppContextProvider, AppProperties } from "../../application/app-context";
import { ExplanatoryNote, SecondaryLanguageExplanatoryNote } from "./";

const SpanishSecondLang = ({ children }: PropsWithChildren) => (
  <AppContextProvider lg1="fr" lg2="es" properties={{} as AppProperties}>
    {children}
  </AppContextProvider>
);

describe("ExplanatoryNote", () => {
  it("renders nothing when text is undefined", () => {
    const { container } = render(<ExplanatoryNote title="My Title" />);
    expect(container.querySelector(".lg\\:col-6")).toBeInTheDocument();
    expect(container.textContent).toBe("");
  });

  it("renders markdown content when md is true", () => {
    const { container } = render(<ExplanatoryNote title="MD Title" text={"**bold**"} md />);

    expect(container.querySelector(".wmde-markdown strong")).toHaveTextContent("bold");
  });

  it("renders the HTML content without scripts nor event handlers", () => {
    const { container } = render(
      <ExplanatoryNote
        title="HTML"
        text={
          '<p>Note <b>explicative</b></p><script>alert(1)</script><img src="x" onerror="alert(1)">'
        }
      />,
    );

    expect(container.querySelector("b")).toHaveTextContent("explicative");
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).not.toHaveAttribute("onerror");
  });

  it("uses the full-width column when alone is true", () => {
    const { container } = render(<ExplanatoryNote title="Alone" text="Hello" alone />);
    expect(container.querySelector(".col-12")).toBeInTheDocument();
    expect(container.querySelector(".lg\\:col-6")).toBeNull();
  });

  it("uses the half-width column when alone is false", () => {
    const { container } = render(<ExplanatoryNote title="Not Alone" text="Hello" />);
    expect(container.querySelector(".lg\\:col-6")).toBeInTheDocument();
  });

  it("declares the configured second language on a secondary language note", () => {
    render(<SecondaryLanguageExplanatoryNote title="Resumen" text="Un resumen" />, {
      wrapper: SpanishSecondLang,
    });

    expect(screen.getByText("Un resumen").closest("[lang]")).toHaveAttribute("lang", "es");
  });
});
