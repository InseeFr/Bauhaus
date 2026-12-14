import { render, screen } from "@testing-library/react";

import { EstimatedFileSize } from ".";

describe("EstimatedFileSize", () => {
  it("shows the approximate size and reads it out in full words", () => {
    render(<EstimatedFileSize bytes={123_456} lang="fr" />);

    expect(screen.getByText("~ 123,5 ko")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("environ 123,5 kilooctets")).toHaveClass("sr-only");
  });

  it("speaks English when the application does", () => {
    render(<EstimatedFileSize bytes={2_000_000} lang="en" />);

    screen.getByText("~ 2 MB");
    screen.getByText("about 2 megabytes");
  });
});
