import { render, screen } from "@testing-library/react";

import { CollectionsSummary } from "./CollectionsSummary";

const NO_COLLECTIONS: never[] = [];

describe("dashboard-collections-summary", () => {
  it("renders without crashing", () => {
    render(<CollectionsSummary collectionsData={NO_COLLECTIONS} />);
  });

  it("names both summary tables with a caption", () => {
    render(<CollectionsSummary collectionsData={NO_COLLECTIONS} />);

    expect(
      screen.getByRole("table", { name: /^State of the collections repository at/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("table", { name: "Number of collections by owner" }),
    ).toBeInTheDocument();
  });
});
