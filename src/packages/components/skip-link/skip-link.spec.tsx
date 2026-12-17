import { render, screen } from "@testing-library/react";

import { componentsI18n } from "../i18n";

import { MAIN_CONTENT_ID, SkipLink } from ".";

describe("SkipLink", () => {
  it("mène au contenu principal", () => {
    render(<SkipLink />);
    expect(
      screen.getByRole("link", { name: componentsI18n.t("skipLink") }).getAttribute("href"),
    ).toBe(`#${MAIN_CONTENT_ID}`);
  });
});
