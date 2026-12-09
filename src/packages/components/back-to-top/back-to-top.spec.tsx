import { fireEvent, render, screen } from "@testing-library/react";

import { BackToTop } from "./";

const scrollTo = (y: number) => {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  fireEvent.scroll(document);
};

describe("BackToTop", () => {
  afterEach(() => scrollTo(0));

  it("shows the button once the page is scrolled down, even when rendered after the page load", () => {
    render(<BackToTop />);

    scrollTo(200);

    expect(screen.getByRole("button")).toHaveClass("block");
  });

  it("hides the button again when the page is back near the top", () => {
    render(<BackToTop />);

    scrollTo(200);
    scrollTo(50);

    expect(screen.getByRole("button", { hidden: true })).not.toHaveClass("block");
  });
});
