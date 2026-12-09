import { screen } from "@testing-library/react";

import { renderWithRouter } from "../../../../../tests/render";
import { HomeAssociations } from "./HomeAssociations";

const associations = [
  {
    id: "A-A",
    sourceLabelLg1: "Source label",
    sourceId: "A",
    targetLabelLg1: "Target label",
    targetId: "A",
  },
];

const correspondence = {
  id: "id",
  labelLg1: "labelLg1",
  idFirstClass: "idFirstClass",
  firstClassLabelLg1: "firstClassLabelLg1",
  idSecondClass: "idSecondClass",
  secondClassLabelLg1: "secondClassLabelLg1",
};

describe("correspondence-home-associations", () => {
  it("renders without crashing", () => {
    renderWithRouter(
      <HomeAssociations
        associations={associations}
        correspondence={correspondence}
        secondLang={false}
      />,
    );
  });

  it("names the associations table with a caption", () => {
    renderWithRouter(
      <HomeAssociations
        associations={associations}
        correspondence={correspondence}
        secondLang={false}
      />,
    );

    expect(screen.getByRole("table", { name: "Association list" })).toBeInTheDocument();
  });
});
