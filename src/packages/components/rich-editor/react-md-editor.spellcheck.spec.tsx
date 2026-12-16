import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MDEditor } from "./react-md-editor";

describe("MDEditor spellcheck", () => {
  it("enables the browser spellcheck on the textarea", () => {
    render(<MDEditor text="Texte" handleChange={vi.fn()} />);

    expect(screen.getByRole("textbox")).toHaveAttribute("spellcheck", "true");
  });

  it("keeps the textarea props given by the caller", () => {
    render(<MDEditor text="Texte" handleChange={vi.fn()} textareaProps={{ id: "abstractLg1" }} />);

    const textarea = screen.getByRole("textbox");
    expect(textarea).toHaveAttribute("id", "abstractLg1");
    expect(textarea).toHaveAttribute("spellcheck", "true");
  });
});
