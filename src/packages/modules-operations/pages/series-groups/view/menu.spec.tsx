import { screen } from "@testing-library/react";

import { SeriesGroup } from "@model/operations/series-group";

import { MODULES, PRIVILEGE, PRIVILEGES, STRATEGIES, STRATEGY } from "@utils/hooks/rbac-constants";

import { rbacFor, renderWithRbac, resetRbacMocks } from "../../menu-rbac.testing";

const GROUP = {
  id: "g-1",
  series: [],
  contributor: ["http://bauhaus/organisations/insee/DG75-L201"],
} as unknown as SeriesGroup;

const renderMenu = (
  privileges: PRIVILEGE[],
  strategy: STRATEGY = STRATEGIES.ALL,
  stamp = "stamp",
) =>
  renderWithRbac(
    [rbacFor(MODULES.OPERATION_SERIES_GROUP, privileges, strategy)],
    () => import("./menu"),
    ({ Menu }) => <Menu group={GROUP} publish={vi.fn()} />,
    [{ stamp }],
  );

describe("Series group view menu", () => {
  afterEach(resetRbacMocks);

  it("un administrateur peut modifier et publier le groupe", async () => {
    await renderMenu([PRIVILEGES.UPDATE, PRIVILEGES.PUBLISH]);

    screen.getByText("Update");
    screen.getByText("Publish");
    screen.getByText("Back");
  });

  it("un utilisateur sans droit ne peut ni modifier ni publier", async () => {
    await renderMenu([]);

    expect(screen.queryByText("Update")).toBeNull();
    expect(screen.queryByText("Publish")).toBeNull();
  });

  it("en stratégie STAMP, un gestionnaire du groupe peut le modifier", async () => {
    await renderMenu([PRIVILEGES.UPDATE], STRATEGIES.STAMP, "DG75-L201");

    screen.getByText("Update");
  });

  it("en stratégie STAMP, un autre timbre ne peut pas le modifier", async () => {
    await renderMenu([PRIVILEGES.UPDATE], STRATEGIES.STAMP, "DG75-X999");

    expect(screen.queryByText("Update")).toBeNull();
  });
});
