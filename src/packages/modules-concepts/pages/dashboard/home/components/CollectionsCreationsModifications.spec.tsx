import { screen } from "@testing-library/react";

import { renderWithRouter } from "../../../../../tests/render";
import { CollectionsCreationsModifications } from "./CollectionsCreationsModifications";

const NO_COLLECTIONS: never[] = [];

describe("dashboard-collections-edition", () => {
  it("renders without crashing for creations", () => {
    renderWithRouter(
      <CollectionsCreationsModifications collectionsData={NO_COLLECTIONS} type="creations" />,
    );
  });

  it("renders without crashing for modifications", () => {
    renderWithRouter(
      <CollectionsCreationsModifications collectionsData={NO_COLLECTIONS} type="modifications" />,
    );
  });

  it("names the table after the kind of list", () => {
    renderWithRouter(
      <CollectionsCreationsModifications collectionsData={NO_COLLECTIONS} type="creations" />,
    );

    expect(screen.getByRole("table", { name: "Collections creations list" })).toBeInTheDocument();
  });
});
