import { render, screen } from "@testing-library/react";

import { ApplicationTitle } from ".";

describe("ApplicationTitle", () => {
  it("names the heading after the application only, the logo being decorative", () => {
    render(<ApplicationTitle />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName(
      /^(Application de gestion des métadonnées de référence|Metadata management application)$/,
    );
  });
});
