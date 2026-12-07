import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { screen } from "@testing-library/dom";
import { useLocation } from "react-router";
import { describe, expect, it, Mock, vi } from "vitest";

vi.mock("react-i18next", async () => {
  const originalModule = await vi.importActual("react-i18next");
  return {
    ...originalModule,
    useTranslation: () => ({
      t: (key: string) => {
        const translations: Record<string, string> = {
          "common.familiesTitle": "Families",
          "common.seriesTitle": "Series",
          "common.seriesGroupsTitle": "Series groups",
          "common.operationsTitle": "Operations",
          "common.indicatorsTitle": "Indicators",
          "app.help": "Help",
          "documents.document": "Document",
          "documents.titleLink": "Link",
        };
        return translations[key] ?? key;
      },
    }),
  };
});

import { renderWithRouter } from "../../tests/render";
import { Menu } from "./menu";

vi.mock("react-router", async () => {
  const originalModule = await vi.importActual("react-router");
  return {
    ...originalModule,
    useLocation: vi.fn(),
    useParams: vi.fn().mockReturnValue({}),
  };
});

vi.mock("../hooks/useSims", () => ({
  useSims: vi.fn().mockReturnValue({
    isLoading: false,
    sims: {
      idOperation: null,
      idSeries: null,
      idIndicator: null,
    },
  }),
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

describe("MenuOperations Component", () => {
  const renderComponent = () =>
    renderWithRouter(
      <QueryClientProvider client={queryClient}>
        <Menu />
      </QueryClientProvider>,
    );

  it("renders correctly with default state", () => {
    (useLocation as Mock).mockReturnValue({ pathname: "/operations/series" });

    renderComponent();

    screen.getByRole("link", { name: "Families" });
    screen.getByRole("link", { name: "Series" });
    screen.getByRole("link", { name: "Series groups" });
    screen.getByRole("link", { name: "Operations" });
    screen.getByRole("link", { name: "Indicators" });
    screen.getByRole("link", { name: "Document / Link" });
    screen.getByRole("link", { name: "Help" });
  });

  [
    {
      url: "/operations/families",
      title: "Families",
    },
    {
      url: "/operations/family/1",
      title: "Families",
    },
    {
      url: "/operations/series",
      title: "Series",
    },
    {
      url: "/operations/series/1",
      title: "Series",
    },
    {
      url: "/operations/series/1/sims/create",
      title: "Series",
    },
    {
      url: "/operations/series-groups",
      title: "Series groups",
    },
    {
      url: "/operations/series-group/g1",
      title: "Series groups",
    },
    {
      url: "/operations/operations",
      title: "Operations",
    },
    {
      url: "/operations/operation/1",
      title: "Operations",
    },
    {
      url: "/operations/operation/1/sims/create",
      title: "Operations",
    },
    {
      url: "/operations/indicators",
      title: "Indicators",
    },
    {
      url: "/operations/indicator/1",
      title: "Indicators",
    },
    {
      url: "/operations/indicator/1/sims/create",
      title: "Indicators",
    },
  ].forEach(({ url, title }) => {
    it(`applies active class to the ${title} item when url is ${url}`, () => {
      (useLocation as Mock).mockReturnValue({ pathname: url });
      renderComponent();
      const seriesMenuItem = screen.getByRole("link", { name: title });
      expect(seriesMenuItem.parentElement?.classList).toContain("active");
    });
  });

  it("renders external link with target attribute", () => {
    (useLocation as Mock).mockReturnValue({ pathname: "/operations/series" });
    renderComponent();

    const helpMenuItem = screen.getByRole("link", { name: "Help" });
    expect(helpMenuItem.getAttribute("target")).toBe("_blank");
  });
});

describe("MenuOperations — groupes de séries", () => {
  it("n'active pas les séries sur une page de groupe de séries", () => {
    (useLocation as Mock).mockReturnValue({ pathname: "/operations/series-groups" });
    renderWithRouter(
      <QueryClientProvider client={queryClient}>
        <Menu />
      </QueryClientProvider>,
    );

    expect(screen.getByRole("link", { name: "Series" }).parentElement?.classList).not.toContain(
      "active",
    );
  });
});
