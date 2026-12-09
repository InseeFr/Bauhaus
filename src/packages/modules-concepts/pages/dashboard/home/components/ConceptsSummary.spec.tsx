import { render, screen } from "@testing-library/react";

import { ConceptsSummary } from "./ConceptsSummary";

const NO_CONCEPTS: never[] = [];

describe("dashboard-concepts-summary", () => {
  it("renders without crashing", () => {
    render(<ConceptsSummary conceptsData={NO_CONCEPTS} />);
  });

  it("names both summary tables with a caption", () => {
    render(<ConceptsSummary conceptsData={NO_CONCEPTS} />);

    expect(
      screen.getByRole("table", { name: /^State of the concepts repository at/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Number of concepts by owner" })).toBeInTheDocument();
  });
});
