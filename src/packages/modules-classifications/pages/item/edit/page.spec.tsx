import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { expectNoBootstrapClass } from "../../../../tests/bootstrap-classes.testing";
import { expectItemNotFound } from "../../../../tests/loading-error.testing";
import { sdkRejection } from "../../../../tests/sdk-rejection.testing";
import * as classificationHook from "../../../hooks/useClassificationItem";
import * as clientModule from "../../../hooks/useClassificationItemClient";
import { renderOnRoute } from "../../../testing/render.testing";
import { Component } from "./page";

// Mocks for APIs and SDK
vi.mock("@sdk/classification", () => ({
  ClassificationsApi: {
    putClassificationItemGeneral: vi.fn(),
  },
}));

// Mocks for UI components
vi.mock("@components/select-rmes", () => ({
  Select: () => <select aria-label="Select" data-testid="Select" />,
}));
vi.mock("@components/form/input", () => ({
  TextInput: (props: any) => (
    <input data-testid={props.id} value={props.value} onChange={props.onChange} />
  ),
}));
vi.mock("@components/label-required", () => ({
  LabelRequired: (props: any) => <label>{props.children}</label>,
}));
vi.mock("@components/layout", () => import("../../../testing/component-mocks.testing"));
vi.mock("@components/loading", () => import("../../../testing/component-mocks.testing"));
vi.mock("@components/page-title-block", () => import("../../../testing/component-mocks.testing"));
vi.mock("./menu", () => ({
  Menu: () => <div>Menu</div>,
}));
vi.mock("./validation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./validation")>()),
  validate: () => ({}),
}));

const renderComponent = (params = { classificationId: "class1", itemId: "item1" }) =>
  renderOnRoute(
    <Component />,
    "/classifications/classification/:classificationId/item/:itemId",
    `/classifications/classification/${params.classificationId}/item/${params.itemId}`,
  );

describe("<Component />", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("displays loading state when data is loading", () => {
    using _classificationHookSpy = vi
      .spyOn(classificationHook, "useClassificationItem")
      .mockReturnValue({
        isLoading: true,
      } as any);
    using _fetchSpy = vi.spyOn(clientModule, "fetchingPreviousLevels").mockResolvedValue([]);

    renderComponent();

    expect(screen.getByText("Loading")).toBeInTheDocument();
  });

  it("displays form", () => {
    using _classificationHookSpy = vi
      .spyOn(classificationHook, "useClassificationItem")
      .mockReturnValue({
        isLoading: false,
        item: {
          general: {},
          notes: [],
        },
      } as any);

    using _parentLevelsSpy = vi
      .spyOn(classificationHook, "useClassificationParentLevels")
      .mockReturnValue({
        isLoading: false,
      } as any);

    using _fetchSpy = vi.spyOn(clientModule, "fetchingPreviousLevels").mockResolvedValue([]);

    renderComponent();

    expect(screen.getAllByRole("textbox")).toHaveLength(4);
    expect(screen.getAllByRole("combobox")).toHaveLength(1);
  });

  it("indique que le poste est introuvable au lieu de charger indéfiniment", async () => {
    using _classificationHookSpy = vi
      .spyOn(classificationHook, "useClassificationItem")
      .mockReturnValue({
        isLoading: false,
        item: { notes: {} },
        status: "error",
        error: sdkRejection.emptyBody(404),
      } as any);
    using _parentLevelsSpy = vi
      .spyOn(classificationHook, "useClassificationParentLevels")
      .mockReturnValue({ isPending: true } as any);

    renderComponent();

    await expectItemNotFound();
    expect(screen.queryByText("Loading")).not.toBeInTheDocument();
  });

  it("met le formulaire en page sans classe Bootstrap", () => {
    using _classificationHookSpy = vi
      .spyOn(classificationHook, "useClassificationItem")
      .mockReturnValue({
        isLoading: false,
        item: {
          general: { altLabels: [{ length: 30, shortLabelLg1: "court", shortLabelLg2: "short" }] },
          notes: {
            scopeNoteLg1: "FR",
            scopeNoteLg2: "EN",
            scopeNoteLg1Uri: "u1",
            scopeNoteLg2Uri: "u2",
          },
        },
      } as any);
    using _parentLevelsSpy = vi
      .spyOn(classificationHook, "useClassificationParentLevels")
      .mockReturnValue({ isLoading: false } as any);
    using _fetchSpy = vi.spyOn(clientModule, "fetchingPreviousLevels").mockResolvedValue([]);

    renderComponent();

    expect(screen.getByDisplayValue("court")).toBeInTheDocument();
    expectNoBootstrapClass();
  });

  describe("sommaire latéral", () => {
    const givenItemWithNotes = () => {
      const spies = [
        vi.spyOn(classificationHook, "useClassificationItem").mockReturnValue({
          isLoading: false,
          status: "success",
          item: {
            general: { prefLabelLg1: "Poste", prefLabelLg2: "Item" },
            notes: {
              definitionLg1: "Définition",
              definitionLg1Uri: "u1",
              definitionLg1ValidFrom: "2020-01-01T00:00:00.000Z",
              exclusionNoteLg1: "Exclusion",
              exclusionNoteLg1Uri: "u2",
              scopeNoteLg1: "",
            },
          },
        } as any),
        vi
          .spyOn(classificationHook, "useClassificationParentLevels")
          .mockReturnValue({ isLoading: false } as any),
        vi.spyOn(clientModule, "fetchingPreviousLevels").mockResolvedValue([]),
      ];
      return { [Symbol.dispose]: () => spies.forEach((spy) => spy.mockRestore()) };
    };

    const summary = () => screen.getByRole("navigation");

    it("liste les informations générales puis chaque note existante", () => {
      using _item = givenItemWithNotes();
      renderComponent();

      const entries = within(summary())
        .getAllByRole("button")
        .map((button) => button.textContent);
      expect(entries).toEqual(["General information", "Notes", "General note", "Exclusion note"]);
    });

    it("affiche d'abord les informations générales, sans note", () => {
      using _item = givenItemWithNotes();
      renderComponent();

      expect(screen.getByTestId("prefLabelLg1")).toBeInTheDocument();
      expect(screen.queryByLabelText("Start of validity")).not.toBeInTheDocument();
    });

    it("ouvre la note choisie avec son texte et ses dates de validité", () => {
      using _item = givenItemWithNotes();
      renderComponent();

      fireEvent.click(within(summary()).getByRole("button", { name: "General note" }));

      expect(screen.queryByTestId("prefLabelLg1")).not.toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "General note" })).toBeInTheDocument();
      expect(screen.getByLabelText("Start of validity")).toBeInTheDocument();
      expect(screen.getByLabelText("End of validity")).toBeInTheDocument();
      expect(within(summary()).getByRole("button", { name: "General note" })).toHaveAttribute(
        "aria-current",
        "true",
      );
    });
  });
});
