import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, fireEvent, waitFor, act, within } from "@testing-library/react";
import { useCallback, type ChangeEvent, type MouseEvent, type ReactNode } from "react";
import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";

import { DDIApi } from "@sdk/ddi-api";

import { appI18n } from "../../../../i18n";
import { sdkRejection } from "../../../../tests/sdk-rejection.testing";
import { withScreenLayout } from "../../components/CodeRepresentation/virtualScrollerLayout.testing";
import { itemsOfType } from "../../types/ddi4Items";
import { envelope } from "../../types/ddi4Items.testing";
import { representationsOf } from "../../types/valueRepresentation";
import { Component } from "./view";

const mockUsePhysicalInstancesData = vi.fn();
const mockUsePhysicalInstanceParents = vi.fn();
const mockUpdatePhysicalInstance = vi.fn();
const mockPublishPhysicalInstance = vi.fn();
const mockValidateDdi4 = vi.fn();
const mockConvertToDDI3 = vi.fn().mockResolvedValue("<ddi3-xml-content></ddi3-xml-content>");
const mockNavigate = vi.fn();
const mockToastShow = vi.fn();
let mockSearchParams = new URLSearchParams();
const mockSetSearchParams = vi.fn((updater: any, _options?: any) => {
  if (typeof updater === "function") {
    mockSearchParams = new URLSearchParams(updater(mockSearchParams));
  } else if (updater instanceof URLSearchParams) {
    mockSearchParams = new URLSearchParams(updater);
  } else if (typeof updater === "object") {
    mockSearchParams = new URLSearchParams(updater);
  }
});

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "fr-FR" },
  }),
}));

vi.mock("../../../../auth/components/auth", () => ({
  HasAccess: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock("../../../../application/visible-modules", () => ({
  useVisibleModules: () => [],
}));

const appProperties = vi.hoisted(() => ({
  defaultAgencyId: "fr.insee",
  colecticaLangs: undefined as string[] | undefined,
}));

vi.mock("../../../../application/app-context", () => ({
  useAppContext: () => ({
    properties: appProperties,
  }),
}));

const mockBlocker = {
  state: "unblocked" as "unblocked" | "blocked" | "proceeding",
  proceed: vi.fn(),
  reset: vi.fn(),
};

vi.mock("react-router", () => ({
  useParams: () => ({ id: "test-id-123", agencyId: "test-agency-123" }),
  useNavigate: () => mockNavigate,
  useSearchParams: () => [mockSearchParams, mockSetSearchParams],
  useBlocker: () => mockBlocker,
  Link: ({ to, children, ...props }: any) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("../../../hooks/usePhysicalInstance", () => ({
  usePhysicalInstancesData: () => mockUsePhysicalInstancesData(),
}));

// Réutilisation de variables (#1387) : vivier de la StudyUnit et usages par PI.
const mockUseStudyUnitVariables = vi.fn();
const mockUseStudyUnitVariableUsages = vi.fn();
vi.mock("../../../hooks/useStudyUnitVariables", () => ({
  useStudyUnitVariables: (...args: unknown[]) => mockUseStudyUnitVariables(...args),
  useStudyUnitVariableUsages: (...args: unknown[]) => mockUseStudyUnitVariableUsages(...args),
}));

vi.mock("../../../hooks/useUpdatePhysicalInstance", () => ({
  useUpdatePhysicalInstance: () => mockUpdatePhysicalInstance(),
}));

vi.mock("../../../hooks/usePublishPhysicalInstance", () => ({
  usePublishPhysicalInstance: () => mockPublishPhysicalInstance(),
}));

vi.mock("../../../hooks/useValidateDdi4", () => ({
  useValidateDdi4: () => mockValidateDdi4(),
}));

vi.mock("../../../hooks/useGroups", () => ({
  useGroups: () => ({
    data: [
      {
        id: "group-1",
        label: "Group 1",
        agency: "agency-1",
        versionDate: "2024-01-01",
      },
    ],
    isLoading: false,
  }),
}));

vi.mock("../../../hooks/usePhysicalInstanceParents", () => ({
  usePhysicalInstanceParents: (...args: unknown[]) => mockUsePhysicalInstanceParents(...args),
}));

// Hooks de la section « Valeurs sentinelles » (#1566) : pas de fetch réel dans ces tests.
vi.mock("../../../hooks/useAllMissingValuesRepresentations", () => ({
  useAllMissingValuesRepresentations: () => ({
    data: [],
    groupLabel: "Groupe",
    isLoading: false,
    error: undefined,
  }),
}));
vi.mock("../../../hooks/useMmvrUsers", () => ({
  useMmvrUsers: () => ({ data: [], isLoading: false }),
}));
vi.mock("../../../hooks/useMutualizedCodeList", () => ({
  useMutualizedCodeList: () => ({ data: undefined, isLoading: false }),
}));

vi.mock("../../../hooks/useGroupDetails", () => ({
  useGroupDetails: (agencyId: string | null, groupId: string | null) => {
    if (agencyId && groupId) {
      return {
        data: {
          items: [
            { $type: "Group", ID: groupId, Agency: agencyId, StudyUnitReference: [] },
            {
              $type: "StudyUnit",
              ID: "study-1",
              Agency: agencyId,
              Version: "1.0",
              Citation: {
                Title: [{ "@language": "fr-FR", "@value": "Study Unit 1" }],
              },
            },
          ],
        },
        isLoading: false,
      };
    }
    return { data: null, isLoading: false };
  },
}));

// Mock fetch globally to intercept API calls
global.fetch = vi.fn((url) => {
  if (typeof url === "string" && url.includes("/convert/ddi4-to-ddi3")) {
    return Promise.resolve({
      ok: true,
      text: () => mockConvertToDDI3(),
      json: () => mockConvertToDDI3(),
    } as Response);
  }
  return Promise.reject(new Error(`Unexpected fetch call to ${url}`));
}) as any;

vi.mock("@mantle-ui/react/progressspinner", () => ({
  ProgressSpinner: () => <div data-testid="progress-spinner">Loading...</div>,
}));

// La vue pilote le toast par ref (`toast.current?.show(...)`) : le mock doit accepter
// une ref, sinon React avertit « Function components cannot be given refs ».
vi.mock("@mantle-ui/react/toast", async () => {
  const { forwardRef, useImperativeHandle } =
    await vi.importActual<typeof import("react")>("react");
  return {
    Toast: forwardRef((_props, ref) => {
      useImperativeHandle(ref, () => ({ show: mockToastShow, clear: vi.fn(), replace: vi.fn() }));
      return null;
    }),
  };
});

vi.mock("@mantle-ui/react/message", () => ({
  Message: ({ severity, text }: any) => (
    <div data-testid="message" data-severity={severity}>
      {text}
    </div>
  ),
}));

vi.mock("@mantle-ui/react/dropdown", () => ({
  // Les props propres à PrimeReact sont écartées avant le spread : `<select>` ne les
  // comprend pas et React avertit (ex. `loading={false}` sur un attribut non booléen).
  Dropdown: ({
    id,
    value,
    options,
    onChange,
    disabled,
    loading: _loading,
    filter: _filter,
    filterBy: _filterBy,
    showClear: _showClear,
    appendTo: _appendTo,
    panelStyle: _panelStyle,
    emptyMessage: _emptyMessage,
    itemTemplate: _itemTemplate,
    optionLabel: _optionLabel,
    optionValue: _optionValue,
    optionGroupLabel: _optionGroupLabel,
    optionGroupChildren: _optionGroupChildren,
    ...props
  }: any) => {
    const handleChange = useCallback(
      (e: ChangeEvent<HTMLSelectElement>) => onChange({ value: e.target.value || null }),
      [onChange],
    );
    return (
      <select
        id={id}
        value={value || ""}
        onChange={handleChange}
        disabled={disabled}
        data-testid={id ? `dropdown-${id}` : undefined}
        {...props}
      >
        <option value="">Select...</option>
        {options?.map((opt: any) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    );
  },
}));

// Le ConfirmDialog de Mantle UI rend aussi ce Dialog, ses boutons passant par `footer`.
vi.mock("@mantle-ui/react/dialog", () => ({
  Dialog: ({ visible, children, header, footer }: any) =>
    visible ? (
      <dialog open aria-label={header}>
        <h2>{header}</h2>
        {children}
        {footer}
      </dialog>
    ) : null,
}));

vi.mock("@mantle-ui/react/tabview", () => ({
  TabView: ({ children, activeIndex, onTabChange }: any) => {
    const panels = Array.isArray(children) ? children : [children];
    const handleTabClick = useCallback(
      (e: MouseEvent<HTMLButtonElement>) =>
        onTabChange?.({ index: Number(e.currentTarget.dataset.index) }),
      [onTabChange],
    );
    return (
      <div data-testid="tabview" data-active-index={activeIndex}>
        <div role="tablist">
          {panels.map((child: any, index: number) => {
            const headerContent = child?.props?.headerTemplate
              ? child.props.headerTemplate({
                  className: "",
                  onClick: () => onTabChange?.({ index }),
                })
              : child?.props?.header || `Tab ${index}`;
            return (
              <button
                key={index}
                type="button"
                role="tab"
                data-index={index}
                onClick={handleTabClick}
              >
                {headerContent}
              </button>
            );
          })}
        </div>
        {panels.map((child: any, index: number) =>
          activeIndex === index ? (
            <div key={index} role="tabpanel">
              {child?.props?.children}
            </div>
          ) : null,
        )}
      </div>
    );
  },
  TabPanel: ({ children }: any) => <div>{children}</div>,
}));

// Mock for file download
const mockCreateObjectURL = vi.fn();
const mockRevokeObjectURL = vi.fn();
const mockClick = vi.fn();

global.URL.createObjectURL = mockCreateObjectURL;
global.URL.revokeObjectURL = mockRevokeObjectURL;

// Mock document.createElement to track link creation
const originalCreateElement = document.createElement.bind(document);
document.createElement = vi.fn((tagName: string) => {
  const element = originalCreateElement(tagName);
  if (tagName === "a") {
    element.click = mockClick;
  }
  return element;
}) as any;

const EDIT_MODAL_TITLE = "physicalInstance.view.editModal.title";

const fr = (value: string) => [{ "@language": "fr-FR", "@value": value }];

type PhysicalInstanceDataOptions = {
  /** Description renvoyée par le hook. */
  description?: string;
  /** Titre renvoyé par le hook ; sert aussi de Citation.Title sauf si `itemTitle` est fourni. */
  title?: string;
  itemTitle?: string;
  /** Nom renvoyé par le hook ; sert aussi de DataRelationshipName sauf si `itemDataRelationshipName` est fourni. */
  dataRelationshipName?: string;
  itemDataRelationshipName?: string;
  /** Lignes du tableau (forme aplatie renvoyée par le hook). */
  variables?: unknown[];
  /** Items DDI4 `Variable` de l'enveloppe. */
  ddiVariables?: readonly unknown[];
  variableUsedReference?: unknown[];
  /** Champs d'identification ajoutés aux items PhysicalInstance / DataRelationship / LogicalRecord. */
  physicalInstance?: Record<string, unknown>;
  dataRelationship?: Record<string, unknown>;
  logicalRecord?: Record<string, unknown>;
  extraItems?: Parameters<typeof envelope>[0];
};

const mockPhysicalInstanceData = ({
  description = "",
  title = "Test Physical Instance",
  itemTitle = title,
  dataRelationshipName = "Test Data Relationship",
  itemDataRelationshipName = dataRelationshipName,
  variables = [],
  ddiVariables = [],
  variableUsedReference = [],
  physicalInstance = {},
  dataRelationship = {},
  logicalRecord = {},
  extraItems = {},
}: PhysicalInstanceDataOptions = {}) => {
  const data = envelope({
    PhysicalInstance: [{ ...physicalInstance, Citation: { Title: fr(itemTitle) } }],
    DataRelationship: [
      {
        ...dataRelationship,
        DataRelationshipName: fr(itemDataRelationshipName),
        LogicalRecord: [
          {
            ...logicalRecord,
            VariablesInRecord: { VariableUsedReference: variableUsedReference },
          },
        ],
      },
    ],
    Variable: ddiVariables,
    ...extraItems,
  });
  mockUsePhysicalInstancesData.mockReturnValue({
    data,
    variables,
    title,
    description,
    dataRelationshipName,
    isLoading: false,
    isError: false,
  });
  return data;
};

const variableReference = (id: string) => ({
  Agency: "test-agency-123",
  ID: id,
  Version: "1",
  TypeOfObject: "Variable",
});

// Instance contenant une variable déjà enregistrée, « Variable1 » (var-1).
const mockDataWithExistingVariable = () =>
  mockPhysicalInstanceData({
    title: "Test",
    dataRelationshipName: "Test",
    variableUsedReference: [variableReference("var-1")],
    ddiVariables: [
      {
        ID: "var-1",
        Agency: "test-agency",
        Version: "1",
        URN: "urn:ddi:test-agency:var-1:1",
        VariableName: fr("Variable1"),
        Label: fr("Variable 1"),
        VariableRepresentation: {
          ValueRepresentation: { $type: "TextRepresentationBaseType", MaxLength: 100 },
        },
      },
    ],
    variables: [
      {
        id: "var-1",
        name: "Variable1",
        label: "Variable 1",
        type: "text",
        lastModified: "2024-01-01",
      },
    ],
  });

const mockMutation =
  (hook: Mock) =>
  ({
    mutateAsync = vi.fn().mockResolvedValue({}),
    isPending = false,
  }: { mutateAsync?: Mock; isPending?: boolean } = {}) => {
    hook.mockReturnValue({ mutateAsync, isPending, isError: false });
    return mutateAsync;
  };
const mockPublish = mockMutation(mockPublishPhysicalInstance);
const mockUpdate = mockMutation(mockUpdatePhysicalInstance);

const selectRepresentationType = (type: string) => {
  fireEvent.click(screen.getByText("physicalInstance.view.tabs.representation"));
  fireEvent.change(screen.getByLabelText("physicalInstance.view.columns.type"), {
    target: { value: type },
  });
};

const labelField = () => screen.getByLabelText(/physicalInstance\.view\.columns\.label/);

// Ouvre le formulaire de nouvelle variable et le remplit, sans quitter le champ en cours.
const fillNewVariable = (name: string, label: string, type?: string) => {
  fireEvent.click(screen.getByLabelText("physicalInstance.view.newVariable"));
  fireEvent.change(screen.getByLabelText(/physicalInstance\.view\.columns\.name/), {
    target: { value: name },
  });
  fireEvent.change(screen.getByLabelText(/physicalInstance\.view\.columns\.label/), {
    target: { value: label },
  });
  if (type) {
    selectRepresentationType(type);
  }
};

// Quitter un champ reporte la variable dans le tableau (#1608).
const leaveField = (field: HTMLElement) => fireEvent.blur(field);

// Crée une variable : la saisie est reportée dans le tableau en quittant le dernier champ rempli.
const createTestVariable = (name = "TestVar", label = "Test Variable", type?: string) => {
  fillNewVariable(name, label, type);
  leaveField(type ? screen.getByLabelText("physicalInstance.view.columns.type") : labelField());
};

const VALIDATION_SUMMARY = "physicalInstance.view.validation.summary";
const VARIABLE_HAS_ERRORS = "physicalInstance.view.validation.variableHasErrors";

const clickSaveAll = () => fireEvent.click(screen.getByLabelText("physicalInstance.view.saveAll"));

// Clique « Sauvegarder », attend la publication et renvoie l'enveloppe publiée.
const saveAll = async (mutateAsync: Mock) => {
  clickSaveAll();
  await waitFor(() => {
    expect(mutateAsync).toHaveBeenCalled();
  });
  return mutateAsync.mock.calls[0][0].data;
};

const savedVariableNamed = (data: any, name: string) =>
  itemsOfType(data, "Variable").find((v: any) => v.VariableName?.[0]?.["@value"] === name);

const expectUnsaved = (name: string) =>
  waitFor(() => {
    expect(screen.getByText(name).closest("tr")).toHaveClass("font-italic");
  });

const selectFirstVariable = () => fireEvent.click(screen.getAllByRole("row")[1]);

const deleteFirstVariable = async () => {
  fireEvent.click(screen.getAllByLabelText("physicalInstance.view.delete")[0]);
  fireEvent.click(screen.getByText("physicalInstance.view.confirmDelete"));

  // Variable should no longer be visible in the table
  await waitFor(() => {
    expect(screen.queryByText("Variable1")).not.toBeInTheDocument();
  });
};

const clickEditTitle = () =>
  fireEvent.click(screen.getByLabelText("physicalInstance.view.editTitle"));

const openEditModal = async () => {
  clickEditTitle();
  await waitFor(() => {
    expect(screen.getByText(EDIT_MODAL_TITLE)).toBeInTheDocument();
  });
};

// SplitButton creates multiple elements with the same aria-label, get the first button
const clickExport = () => {
  const exportButtons = screen.getAllByLabelText("physicalInstance.view.export");
  fireEvent.click(exportButtons.find((el) => el.tagName === "BUTTON")!);
};

// Capture the download link before it's removed; appendChild is restored on dispose.
const captureDownloadLink = () => {
  const originalAppendChild = document.body.appendChild;
  let capturedLink: HTMLAnchorElement | null = null;
  document.body.appendChild = vi.fn((node) => {
    if (node instanceof HTMLAnchorElement && node.download) {
      capturedLink = node;
    }
    return originalAppendChild.call(document.body, node);
  }) as any;
  return {
    get download() {
      return capturedLink?.download;
    },
    [Symbol.dispose]() {
      document.body.appendChild = originalAppendChild;
    },
  };
};

describe("View Component", () => {
  let queryClient: QueryClient;

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const renderView = () => render(<Component />, { wrapper });

  beforeEach(() => {
    appProperties.colecticaLangs = undefined;
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });
    vi.clearAllMocks();
    mockConvertToDDI3.mockResolvedValue("<ddi3-xml-content></ddi3-xml-content>");

    // Reset blocker state
    mockBlocker.state = "unblocked";
    mockBlocker.proceed.mockClear();
    mockBlocker.reset.mockClear();
    mockSetSearchParams.mockClear();
    mockSearchParams = new URLSearchParams();

    // Default mock implementation
    mockPhysicalInstanceData({
      variables: [
        {
          id: "1",
          name: "Variable1",
          label: "Label 1",
          type: "Code",
          lastModified: "03/06/2024",
        },
        {
          id: "2",
          name: "Variable2",
          label: "Label 2",
          type: "Numeric",
          lastModified: "03/06/2024",
        },
      ],
    });

    mockUsePhysicalInstanceParents.mockReturnValue({
      data: {
        group: { agency: "agency-1", id: "group-1" },
        studyUnit: { agency: "agency-1", id: "study-1" },
      },
      isLoading: false,
    });

    // Default mock for mutation
    mockUpdate();
    mockPublish();

    mockUseStudyUnitVariables.mockReturnValue({ data: [], isLoading: false });
    mockUseStudyUnitVariableUsages.mockReturnValue({ data: [], isLoading: false });

    mockPublishPhysicalInstance.mockReturnValue({
      mutateAsync: vi.fn().mockResolvedValue({}),
      isPending: false,
      isError: false,
    });

    mockValidateDdi4.mockReturnValue({
      validate: vi.fn().mockResolvedValue(undefined),
      isValidating: false,
    });
  });

  describe("Loading state", () => {
    beforeEach(() => {
      mockUsePhysicalInstancesData.mockReturnValue({
        variables: [],
        isLoading: true,
        isError: false,
      });
    });

    it("should render a full-screen loading overlay when data is loading", () => {
      renderView();

      expect(screen.getByTestId("progress-spinner")).toBeInTheDocument();
      const overlay = screen.getByLabelText("Loading in progress...");
      expect(overlay).toHaveClass("loading-overlay");
      expect(screen.getByText("Loading in progress...")).toBeInTheDocument();
    });

    it("keeps the loading overlay while the parents request is not finished", () => {
      mockUsePhysicalInstanceParents.mockReturnValue({ data: undefined, isLoading: true });

      render(<Component />, { wrapper });

      expect(screen.getByLabelText("Loading in progress...")).toHaveClass("loading-overlay");
    });

    it("keeps the loading overlay while the study unit variable usages request is not finished", () => {
      mockUsePhysicalInstancesData.mockReturnValue({
        data: { physicalInstance: [] },
        variables: [],
        title: "Test",
        isLoading: false,
        isError: false,
      });
      mockUseStudyUnitVariableUsages.mockReturnValue({ data: undefined, isLoading: true });

      render(<Component />, { wrapper });

      expect(screen.getByLabelText("Loading in progress...")).toHaveClass("loading-overlay");
    });

    it("should have correct accessibility attributes for loading state", () => {
      renderView();

      const loadingContainer = screen.getByRole("status");
      expect(loadingContainer).toHaveAttribute("aria-live", "polite");
    });
  });

  describe("Error state", () => {
    // Même traitement que les autres fiches de l'application : LoadingErrorBloc (toast d'erreur
    // centré et persistant, page vide).
    const mockError = (error: unknown) =>
      mockUsePhysicalInstancesData.mockReturnValue({
        variables: [],
        isLoading: false,
        isError: true,
        error,
      });

    it("shows the shared loading error toast instead of an inline message", async () => {
      mockError(sdkRejection.text(500, "Colectica unavailable"));

      renderView();

      await waitFor(() =>
        expect(mockToastShow).toHaveBeenCalledWith(
          expect.objectContaining({
            severity: "error",
            summary: "This item could not be loaded.",
            sticky: true,
          }),
        ),
      );
      expect(screen.queryByTestId("message")).not.toBeInTheDocument();
    });

    it("says the physical instance could not be found on a 404", async () => {
      mockError(sdkRejection.emptyBody(404));

      const { container } = renderView();

      await waitFor(() => expect(mockToastShow).toHaveBeenCalled());
      const { detail } = mockToastShow.mock.calls.at(-1)![0];
      const { getByText } = render(detail, {
        container: container.appendChild(document.createElement("div")),
      });
      expect(getByText("This item could not be found.")).toBeInTheDocument();
    });

    it("does not request the parents of a physical instance that could not be loaded", () => {
      // Une PI introuvable n'a pas de parents : l'appel /parents ne ferait qu'ajouter une 404.
      mockError(sdkRejection.emptyBody(404));

      renderView();

      expect(mockUsePhysicalInstanceParents).toHaveBeenCalled();
      for (const call of mockUsePhysicalInstanceParents.mock.calls) {
        expect(call[2]).toEqual({ enabled: false });
      }
    });
  });

  describe("Parents request in error", () => {
    beforeEach(() => {
      mockUsePhysicalInstanceParents.mockReturnValue({
        data: undefined,
        isLoading: false,
        isError: true,
        error: new Error("parents unavailable"),
      });
    });

    it("still displays the physical instance and its variables", () => {
      renderView();

      expect(
        screen.getByRole("heading", { level: 1, name: "Test Physical Instance" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Variable1")).toBeInTheDocument();
    });

    it("explains that saving will not work and invites to contact the administrators", () => {
      renderView();

      expect(screen.getByText("physicalInstance.view.parentsError")).toBeInTheDocument();
    });

    it("hides every button leading to a save of the physical instance", () => {
      renderView();

      for (const label of [
        "physicalInstance.view.saveAll",
        "physicalInstance.view.newVariable",
        "physicalInstance.view.reuseVariable.open",
        "physicalInstance.view.editTitle",
        "physicalInstance.view.delete",
        "physicalInstance.view.duplicatePhysicalInstance",
      ]) {
        expect(screen.queryByLabelText(label)).not.toBeInTheDocument();
      }
    });

    it("hides the duplicate button of the variable panel", () => {
      renderView();

      selectFirstVariable();

      expect(screen.getByRole("complementary")).toBeInTheDocument();
      expect(screen.queryByText("physicalInstance.view.duplicate")).not.toBeInTheDocument();
    });

    it("keeps the export available", () => {
      renderView();

      expect(screen.getAllByLabelText("physicalInstance.view.export").length).toBeGreaterThan(0);
    });
  });

  describe("Parents request succeeded", () => {
    it("does not display the read-only message", () => {
      renderView();

      expect(screen.queryByText("physicalInstance.view.parentsError")).not.toBeInTheDocument();
    });
  });

  describe("Successful render", () => {
    it("should render the physical instance title", () => {
      renderView();

      expect(
        screen.getByRole("heading", { level: 1, name: "Test Physical Instance" }),
      ).toBeInTheDocument();
    });

    it("should initialize form data with data relationship name", () => {
      renderView();

      // The data relationship name is not directly displayed,
      // but it should be available in the component state for the edit modal
      // This test verifies the component doesn't crash with the provided data
      expect(screen.getByRole("main")).toBeInTheDocument();
    });

    it("should have correct accessibility role for main container", () => {
      renderView();

      expect(screen.getByRole("main")).toBeInTheDocument();
    });

    it("should have correct accessibility role for complementary section", () => {
      renderView();

      selectFirstVariable();

      expect(screen.getByRole("complementary")).toBeInTheDocument();
    });

    it("should close the side panel when Escape is pressed", () => {
      renderView();

      selectFirstVariable();
      expect(screen.getByRole("complementary")).toBeInTheDocument();

      fireEvent.keyDown(document, { key: "Escape" });

      expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    });

    it("should close the side panel when the close button is clicked", () => {
      renderView();

      selectFirstVariable();

      fireEvent.click(
        screen.getByRole("button", { name: "physicalInstance.view.closeVariablePanel" }),
      );

      expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    });

    it("should render SearchFilters component", () => {
      renderView();

      expect(screen.getByPlaceholderText("physicalInstance.view.search")).toBeInTheDocument();
    });

    it("should render GlobalActionsCard component", () => {
      renderView();

      expect(screen.getByText("physicalInstance.view.globalActions")).toBeInTheDocument();
    });
  });

  describe("Edit modal", () => {
    it("should open edit modal when pencil button is clicked", async () => {
      renderView();

      await openEditModal();
    });

    it("should close edit modal when cancel is clicked", async () => {
      renderView();
      await openEditModal();

      fireEvent.click(screen.getByText("physicalInstance.view.editModal.cancel"));

      await waitFor(() => {
        expect(screen.queryByText(EDIT_MODAL_TITLE)).not.toBeInTheDocument();
      });
    });

    it("should update form data in edit modal", async () => {
      renderView();
      await openEditModal();

      const labelInput = screen.getByLabelText("physicalInstance.creation.label");
      fireEvent.change(labelInput, { target: { value: "New Label" } });

      expect((labelInput as HTMLInputElement).value).toBe("New Label");
    });
  });

  describe("Filtering", () => {
    it("should filter variables by search value", async () => {
      renderView();

      const searchInput = screen.getByPlaceholderText("physicalInstance.view.search");
      fireEvent.change(searchInput, { target: { value: "Variable1" } });

      await waitFor(() => {
        expect(screen.getByText("Variable1")).toBeInTheDocument();
        expect(screen.queryByText("Variable2")).not.toBeInTheDocument();
      });
    });

    it("should filter variables by type", async () => {
      renderView();

      const typeDropdown = screen.getByLabelText("physicalInstance.view.typeFilter");
      fireEvent.change(typeDropdown, { target: { value: "code" } });

      await waitFor(() => {
        expect(screen.getByText("Variable1")).toBeInTheDocument();
        expect(screen.queryByText("Variable2")).not.toBeInTheDocument();
      });
    });

    it("should generate dynamic type options from variables", () => {
      renderView();

      const typeDropdown = screen.getByLabelText(
        "physicalInstance.view.typeFilter",
      ) as HTMLSelectElement;

      expect(typeDropdown).toBeInTheDocument();
      expect(typeDropdown).toHaveValue("all");

      // Verify all type options are present
      for (const name of [
        "physicalInstance.view.allTypes",
        "physicalInstance.view.variableTypes.text",
        "physicalInstance.view.variableTypes.code",
        "physicalInstance.view.variableTypes.date",
        "physicalInstance.view.variableTypes.numeric",
      ]) {
        expect(screen.getByRole("option", { name })).toBeInTheDocument();
      }
    });
  });

  describe("Export functionality", () => {
    beforeEach(() => {
      mockCreateObjectURL.mockReturnValue("blob:mock-url");
      mockClick.mockClear();
      mockCreateObjectURL.mockClear();
      mockRevokeObjectURL.mockClear();
    });

    it("should download DDI3 file when export button is clicked (default DDI3)", async () => {
      using link = captureDownloadLink();

      renderView();
      clickExport();

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(mockCreateObjectURL).toHaveBeenCalled();
        expect(mockClick).toHaveBeenCalled();
        expect(mockRevokeObjectURL).toHaveBeenCalled();
      });

      // Check that the link has the correct download attribute
      expect(link.download).toBe("test_physical_instance-ddi3.xml");
    });

    it("should download DDI4 file when DDI4 option is selected", async () => {
      renderView();

      // Click the button (which defaults to DDI3)
      clickExport();

      await waitFor(() => {
        expect(mockCreateObjectURL).toHaveBeenCalled();
        expect(mockClick).toHaveBeenCalled();
      });
    });

    it("should sanitize title for filename", async () => {
      using link = captureDownloadLink();

      mockPhysicalInstanceData({
        title: "Test @ Physical # Instance!",
        itemTitle: "Test Physical Instance",
      });

      renderView();
      clickExport();

      await waitFor(() => {
        expect(mockClick).toHaveBeenCalled();
      });

      expect(link.download).toBe("test___physical___instance_-ddi3.xml");
    });

    it("should call DDIApi.convertToDDI3 with correct data", async () => {
      const mockData = mockPhysicalInstanceData();

      renderView();
      clickExport();

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          expect.stringContaining("/convert/ddi4-to-ddi3"),
          expect.objectContaining({
            method: "POST",
            body: JSON.stringify(mockData),
          }),
        );
      });
    });

    it("should handle export error gracefully", async () => {
      // Make fetch return an error response instead of rejecting
      (global.fetch as any).mockImplementationOnce(() =>
        Promise.resolve({
          ok: false,
          status: 500,
          text: () => Promise.resolve("Internal Server Error"),
        } as Response),
      );

      renderView();
      clickExport();

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalled();
      });

      // Should not create download link on error
      await waitFor(() => {
        expect(mockClick).not.toHaveBeenCalled();
      });
    });
  });

  describe("Save functionality", () => {
    // Helper function to fill and submit the edit modal
    // Group and studyUnit dropdowns are disabled in edit mode (pre-filled from initialData)
    const fillAndSubmitEditModal = async (label = "Updated Title") => {
      // Fill label
      const labelInput = screen.getByLabelText("physicalInstance.creation.label");
      fireEvent.change(labelInput, { target: { value: label } });

      // Wait for the save button to be enabled (group and studyUnit are pre-filled from initialData)
      await waitFor(() => {
        const saveButton = screen.getByText("physicalInstance.view.editModal.save");
        expect(saveButton).not.toBeDisabled();
      });

      // Submit form — la sauvegarde est asynchrone et remet à jour l'état (rollback du
      // libellé en cas d'erreur) : `act` englobe le flush de ces mises à jour.
      const form = screen.getByRole("dialog").querySelector("form");
      if (form) {
        await act(async () => {
          fireEvent.submit(form);
        });
      }
    };

    const expectEditModalClosed = () =>
      waitFor(() => {
        expect(screen.queryByText(EDIT_MODAL_TITLE)).not.toBeInTheDocument();
      });

    it("should initialize edit modal with title", () => {
      renderView();
      clickEditTitle();

      const labelInput = screen.getByLabelText(
        "physicalInstance.creation.label",
      ) as HTMLInputElement;

      expect(labelInput.value).toBe("Test Physical Instance");
    });

    it("keeps the typed description in the modal while the save is pending", async () => {
      mockPhysicalInstanceData({ description: "Ancienne description" });
      mockUpdate({ mutateAsync: vi.fn(() => new Promise(() => {})) });

      renderView();
      await openEditModal();
      fireEvent.change(screen.getByLabelText("physicalInstance.creation.description"), {
        target: { value: "Nouvelle description" },
      });

      await fillAndSubmitEditModal("Updated Title");

      expect(screen.getByLabelText("physicalInstance.creation.description")).toHaveValue(
        "Nouvelle description",
      );
    });

    it("should call mutation when save button is clicked", async () => {
      const mutateAsyncMock = mockUpdate();

      renderView();
      clickEditTitle();

      await fillAndSubmitEditModal("Updated Title");

      await waitFor(() => {
        expect(mutateAsyncMock).toHaveBeenCalledWith({
          id: "test-id-123",
          agencyId: "test-agency-123",
          data: {
            physicalInstanceLabel: "Updated Title",
            physicalInstanceDescription: "",
            dataRelationshipLabel: "Structure : Updated Title",
            logicalRecordLabel: "Enregistrement logique : Updated Title",
            groupId: "group-1",
            groupAgency: "agency-1",
            studyUnitId: "study-1",
            studyUnitAgency: "agency-1",
          },
        });
      });

      // Wait for modal to close after successful save
      await expectEditModalClosed();
    });

    it("should close modal after successful save", async () => {
      mockUpdate();

      renderView();
      clickEditTitle();

      await fillAndSubmitEditModal();

      await expectEditModalClosed();
    });

    it("should handle save error gracefully", async () => {
      const mutateAsyncMock = mockUpdate({
        mutateAsync: vi.fn().mockRejectedValue(new Error("Save failed")),
      });

      renderView();
      await openEditModal();

      await fillAndSubmitEditModal();

      await waitFor(() => {
        expect(mutateAsyncMock).toHaveBeenCalled();
      });

      // Modal should remain open on error
      await waitFor(() => {
        expect(screen.getByText(EDIT_MODAL_TITLE)).toBeInTheDocument();
      });
    });

    it("should show the translated backend error in the toast when the edit fails because a scheme is missing", async () => {
      // Le back refuse le PATCH (409) quand l'opération n'a pas le LogicalProduct / VariableScheme
      // où ranger les variables : il n'en crée plus à la volée. Son code est traduit.
      mockUpdatePhysicalInstance.mockReturnValue({
        mutateAsync: vi.fn().mockRejectedValue({
          message: "L'opération (StudyUnit agency-1/study-1) n'a pas de VariableScheme…",
          code: "STUDY_UNIT_MISSING_VARIABLE_SCHEME",
          params: { studyUnit: "agency-1/study-1" },
          status: 409,
        }),
        isPending: false,
        isError: false,
      });

      render(<Component />, { wrapper });

      fireEvent.click(screen.getByLabelText("physicalInstance.view.editTitle"));
      await fillAndSubmitEditModal();

      await waitFor(() => {
        expect(mockToastShow).toHaveBeenCalledWith(
          expect.objectContaining({
            severity: "error",
            summary: "physicalInstance.view.saveError",
            detail: appI18n.t("errors.STUDY_UNIT_MISSING_VARIABLE_SCHEME", {
              studyUnit: "agency-1/study-1",
            }),
          }),
        );
      });
    });
  });

  describe("Save All functionality", () => {
    it("should display a full-screen saving overlay while the save is pending", () => {
      mockPublish({ isPending: true });

      renderView();

      const overlay = screen.getByLabelText("Saving in progress...");
      expect(overlay).toHaveClass("loading-overlay");
      expect(screen.getByText("Saving in progress...")).toBeInTheDocument();
    });

    it("should not display the saving overlay when no save is pending", () => {
      renderView();

      expect(screen.queryByText("Saving in progress...")).not.toBeInTheDocument();
    });

    it("should display a full-screen overlay while the DDI4 validation is running", () => {
      mockValidateDdi4.mockReturnValue({ validate: vi.fn(), isValidating: true });

      renderView();

      const overlay = screen.getByLabelText("physicalInstance.view.validateDdi4InProgress");
      expect(overlay).toHaveClass("loading-overlay");
      expect(screen.getByText("physicalInstance.view.validateDdi4InProgress")).toBeInTheDocument();
    });

    it("should not display the validation overlay when no validation is running", () => {
      renderView();

      expect(
        screen.queryByText("physicalInstance.view.validateDdi4InProgress"),
      ).not.toBeInTheDocument();
    });

    it("should ship the created sentinel MMVR, its code list and the variable reference (#1566)", async () => {
      const mutateAsyncMock = mockPublish();

      renderView();

      // Nouvelle variable numérique (le TabView mocké ne rend que l'onglet actif).
      fillNewVariable("VarSentinelle", "Variable à sentinelles", "numeric");

      // Création d'une valeur sentinelle à la volée : déplier la section, créer, nommer la liste.
      fireEvent.click(screen.getByText("physicalInstance.view.sentinel.title"));
      fireEvent.click(screen.getByText("physicalInstance.view.sentinel.createNewList"));
      fireEvent.change(screen.getByLabelText("physicalInstance.view.code.codeListLabel"), {
        target: { value: "Sentinelles âge" },
      });

      // Quitter le champ reporte la variable dans le tableau, puis « Sauvegarder » le fichier.
      leaveField(screen.getByLabelText("physicalInstance.view.code.codeListLabel"));
      const payload = await saveAll(mutateAsyncMock);

      // La MMVR créée est embarquée, avec son label...
      expect(itemsOfType(payload, "ManagedMissingValuesRepresentation")).toHaveLength(1);
      const mmvr = itemsOfType(payload, "ManagedMissingValuesRepresentation")[0];
      expect(mmvr.Label).toEqual(fr("Sentinelles âge"));
      // ...la variable porte la référence vers cette MMVR...
      const savedVariable = itemsOfType(payload, "Variable").find(
        (variable: any) => variable.VariableRepresentation?.MissingValuesReference,
      );
      expect(savedVariable.VariableRepresentation.MissingValuesReference.ID).toBe(mmvr.ID);
      // ...et la CodeList de sentinelles référencée par la MMVR est dans le payload.
      const sentinelCodeListId = mmvr.MissingCodeRepresentation[0].CodeListReference.ID;
      expect(itemsOfType(payload, "CodeList").map((cl: any) => cl.ID)).toContain(
        sentinelCodeListId,
      );
    });

    it("should call savePhysicalInstance mutation when Save All button is clicked", async () => {
      const mutateAsyncMock = mockPublish();

      renderView();

      // Create a new variable to enable the Save All button
      createTestVariable();

      await saveAll(mutateAsyncMock);

      expect(mutateAsyncMock).toHaveBeenCalledWith({
        id: "test-id-123",
        agencyId: "test-agency-123",
        data: expect.objectContaining({
          items: expect.any(Array),
        }),
      });
    });

    it("should keep a reloading overlay after the PUT until the physical instance is fetched again", async () => {
      mockPublishPhysicalInstance.mockReturnValue({
        mutateAsync: vi.fn().mockResolvedValue({}),
        isPending: false,
        isError: false,
      });
      let resolveReload!: (value: unknown) => void;
      const getPhysicalInstanceMock = vi
        .fn()
        .mockResolvedValueOnce({})
        .mockReturnValueOnce(new Promise((resolve) => (resolveReload = resolve)));
      await queryClient.prefetchQuery({
        queryKey: ["physicalInstanceById", "test-agency-123", "test-id-123"],
        queryFn: getPhysicalInstanceMock,
      });

      render(<Component />, { wrapper });
      createTestVariable();
      fireEvent.click(screen.getByLabelText("physicalInstance.view.saveAll"));

      expect(
        await screen.findByText("physicalInstance.view.reloadingAfterSave"),
      ).toBeInTheDocument();
      expect(getPhysicalInstanceMock).toHaveBeenCalledTimes(2);
      expect(mockToastShow).not.toHaveBeenCalledWith(
        expect.objectContaining({ summary: "physicalInstance.view.saveAllSuccess" }),
      );

      resolveReload({});

      await waitFor(() => {
        expect(
          screen.queryByText("physicalInstance.view.reloadingAfterSave"),
        ).not.toBeInTheDocument();
      });
      expect(mockToastShow).toHaveBeenCalledWith(
        expect.objectContaining({ summary: "physicalInstance.view.saveAllSuccess" }),
      );
    });

    it("should merge local variables with existing variables on save", async () => {
      const mutateAsyncMock = mockPublish();

      mockPhysicalInstanceData({
        itemTitle: "Test",
        itemDataRelationshipName: "Test",
        variableUsedReference: [variableReference("existing-var-1")],
        ddiVariables: [
          {
            ID: "existing-var-1",
            VariableName: fr("ExistingVar"),
            Label: fr("Existing Variable"),
          },
        ],
      });

      renderView();

      createTestVariable("NewVariable", "New Variable Label");
      const savedData = await saveAll(mutateAsyncMock);

      expect(itemsOfType(savedData, "Variable")).toHaveLength(2);
      expect(itemsOfType(savedData, "Variable")).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ ID: "existing-var-1" }),
          expect.objectContaining({ VariableName: fr("NewVariable") }),
        ]),
      );
    });

    it("should save new variables in the configured Colectica language", async () => {
      appProperties.colecticaLangs = ["en-GB"];
      const mutateAsyncMock = mockPublish();

      renderView();

      createTestVariable("NewVariable", "New Variable Label");
      const savedData = await saveAll(mutateAsyncMock);

      expect(itemsOfType(savedData, "Variable")).toEqual([
        expect.objectContaining({
          VariableName: [{ "@language": "en-GB", "@value": "NewVariable" }],
          Label: [{ "@language": "en-GB", "@value": "New Variable Label" }],
        }),
      ]);
    });

    it("should clear local variables after successful save", async () => {
      const mutateAsyncMock = mockPublish();

      renderView();

      createTestVariable("TempVar", "Temp Variable");

      // Check that variable is marked as unsaved (italic)
      await expectUnsaved("TempVar");

      await saveAll(mutateAsyncMock);

      // Check that local variable was cleared (variable no longer in italic or not present)
      await waitFor(() => {
        const variableElement = screen.queryByText("TempVar");
        // After clearing local variables, the variable should either:
        // 1. Not exist anymore (cleared from local state and not in API response), or
        // 2. Exist without italic class (if it was added to API response)
        if (variableElement) {
          expect(variableElement.closest("tr")).not.toHaveClass("font-italic");
        } else {
          // Variable was cleared from local state
          expect(variableElement).toBeNull();
        }
      });
    });

    it("should handle save all error gracefully", async () => {
      const mutateAsyncMock = mockPublish({
        mutateAsync: vi.fn().mockRejectedValue(new Error("Save failed")),
      });

      renderView();

      // Create a new variable to enable the Save All button
      createTestVariable();

      await saveAll(mutateAsyncMock);

      // Should not crash and should show error message via toast
      expect(screen.getByRole("main")).toBeInTheDocument();
    });

    it("should show the translated backend error in the toast when save all fails because a scheme is missing", async () => {
      // Le back refuse le save (409) quand la série n'a pas le scheme où ranger les objets :
      // il n'en crée plus à la volée. Le SDK rejette un objet nu { message, code, params, status },
      // dont le code est traduit (le t mocké renvoie la clé).
      mockPublishPhysicalInstance.mockReturnValue({
        mutateAsync: vi.fn().mockRejectedValue({
          message: "La série (Group fr.insee/group-1) n'a pas de CodeListScheme…",
          code: "GROUP_MISSING_CODE_LIST_SCHEME",
          params: { group: "fr.insee/group-1" },
          status: 409,
        }),
        isPending: false,
        isError: false,
      });

      render(<Component />, { wrapper });

      createTestVariable();
      fireEvent.click(screen.getByLabelText("physicalInstance.view.saveAll"));

      await waitFor(() => {
        expect(mockToastShow).toHaveBeenCalledWith(
          expect.objectContaining({
            severity: "error",
            summary: "physicalInstance.view.saveAllError",
            detail: appI18n.t("errors.GROUP_MISSING_CODE_LIST_SCHEME", {
              group: "fr.insee/group-1",
            }),
          }),
        );
      });
    });

    it("should transform local variables to DDI format correctly", async () => {
      const mutateAsyncMock = mockPublish();
      mockPhysicalInstanceData({ title: "Test", dataRelationshipName: "Test" });

      renderView();

      createTestVariable("DateVar", "Date Variable", "date");
      const savedData = await saveAll(mutateAsyncMock);

      const dateVariable = savedVariableNamed(savedData, "DateVar");
      expect(dateVariable).toBeDefined();
      expect(dateVariable.VariableRepresentation.ValueRepresentation).toHaveProperty(
        "$type",
        "DateTimeRepresentationBaseType",
      );
      expect(dateVariable.VariableRepresentation.ValueRepresentation).toHaveProperty(
        "DateTypeCode",
      );
    });

    // #1592 : une variable Text sans aucun attribut (ni min, ni max, ni regexp) doit quand même
    // porter une TextRepresentation, sinon le DDI exporté n'a qu'un <VariableRepresentation/> vide
    // et le type Text est perdu.
    it("should keep an empty TextRepresentation for a text variable without attributes", async () => {
      const mutateAsyncMock = mockPublish();

      renderView();

      createTestVariable("EmptyTextVar", "Empty Text Variable");
      const savedData = await saveAll(mutateAsyncMock);

      const textVariable = savedVariableNamed(savedData, "EmptyTextVar");
      expect(textVariable.VariableRepresentation.ValueRepresentation).toEqual({
        $type: "TextRepresentationBaseType",
      });
    });

    it("should not include null values in transformed variables", async () => {
      const mutateAsyncMock = mockPublish();

      renderView();

      // Create a simple text variable
      createTestVariable("TextVar", "Text Variable");
      const savedData = await saveAll(mutateAsyncMock);

      const textVariable = savedVariableNamed(savedData, "TextVar");
      // Check that variable doesn't have Description if it wasn't set
      expect(textVariable).not.toHaveProperty("Description");
      // Check that @isGeographic is not present if not set
      expect(textVariable).not.toHaveProperty("@isGeographic");
    });

    describe("code variables", () => {
      let mutateAsyncMock: Mock;

      beforeEach(() => {
        mutateAsyncMock = mockPublish();
        mockPhysicalInstanceData({
          title: "Test",
          dataRelationshipName: "Test",
          extraItems: { CodeList: [], Category: [] },
        });
      });

      it("should include CodeList and Category when saving code variables", async () => {
        renderView();

        createTestVariable("CodeVar", "Code Variable", "code");
        const savedData = await saveAll(mutateAsyncMock);

        // Verify that CodeList and Category are included
        expect(itemsOfType(savedData, "CodeList")).toBeDefined();
        expect(itemsOfType(savedData, "Category")).toBeDefined();
        // CodeList and Category should be arrays (not null)
        expect(Array.isArray(itemsOfType(savedData, "CodeList"))).toBe(true);
        expect(Array.isArray(itemsOfType(savedData, "Category"))).toBe(true);
      });

      it("should number the levels of a hierarchical code list on save (#1595)", async () => {
        using _layout = withScreenLayout();
        using _catalogSpy = vi.spyOn(DDIApi, "getMutualizedCodeLists").mockResolvedValue([]);
        renderView();

        fillNewVariable("CodeVar", "Code Variable", "code");
        fireEvent.click(await screen.findByText("physicalInstance.view.code.createNewList"));
        fireEvent.change(await screen.findByLabelText("physicalInstance.view.code.value"), {
          target: { value: "A" },
        });
        fireEvent.click(screen.getByLabelText("physicalInstance.view.code.actionsMenu"));
        fireEvent.click(await screen.findByText("physicalInstance.view.code.addChildCode"));
        await waitFor(() =>
          expect(screen.getAllByLabelText("physicalInstance.view.code.value")).toHaveLength(2),
        );
        const childValue = screen.getAllByLabelText("physicalInstance.view.code.value")[1];
        fireEvent.change(childValue, { target: { value: "A1" } });
        leaveField(childValue);
        const savedData = await saveAll(mutateAsyncMock);

        const codeList = itemsOfType(savedData, "CodeList")[0];
        expect(codeList.Level).toEqual([
          { LevelNumber: 1, CategoryRelationship: "Nominal" },
          { LevelNumber: 2, CategoryRelationship: "Nominal" },
        ]);
        expect(codeList.Code[0].LevelNumber).toBe(1);
        expect(codeList.Code[0].Code[0].LevelNumber).toBe(2);
      });

      it("should block Save All when two codes of the list share the same value", async () => {
        using _layout = withScreenLayout();
        using _catalogSpy = vi.spyOn(DDIApi, "getMutualizedCodeLists").mockResolvedValue([]);
        renderView();

        fillNewVariable("CodeVar", "Code Variable", "code");
        fireEvent.click(await screen.findByText("physicalInstance.view.code.createNewList"));
        const firstValue = await screen.findByLabelText("physicalInstance.view.code.value");
        fireEvent.change(firstValue, { target: { value: "1" } });
        fireEvent.change(screen.getAllByLabelText("physicalInstance.view.code.label")[0], {
          target: { value: "Oui" },
        });
        fireEvent.click(screen.getByText("physicalInstance.view.code.addCode"));
        await waitFor(() =>
          expect(screen.getAllByLabelText("physicalInstance.view.code.value")).toHaveLength(2),
        );
        const secondValue = screen.getAllByLabelText("physicalInstance.view.code.value")[1];
        fireEvent.change(secondValue, { target: { value: "1" } });
        fireEvent.change(screen.getAllByLabelText("physicalInstance.view.code.label")[1], {
          target: { value: "Non" },
        });
        leaveField(secondValue);
        clickSaveAll();

        const summary = await screen.findByRole("alert", { name: VALIDATION_SUMMARY });
        expect(summary).toHaveTextContent(
          "physicalInstance.view.validation.errors.codeValueDuplicate",
        );
        expect(mutateAsyncMock).not.toHaveBeenCalled();
        expect(screen.getAllByLabelText("physicalInstance.view.code.value")[0]).toHaveClass(
          "p-invalid",
        );
      });

      it("should ensure CodeListReference ID matches CodeList ID", async () => {
        renderView();

        createTestVariable("CodeVar", "Code Variable", "code");
        const savedData = await saveAll(mutateAsyncMock);

        // Verify that CodeListReference.ID matches the CodeList.ID
        if (
          itemsOfType(savedData, "Variable").length > 0 &&
          itemsOfType(savedData, "CodeList").length > 0
        ) {
          const variable = itemsOfType(savedData, "Variable")[0];
          const codeList = itemsOfType(savedData, "CodeList")[0];
          const codeListRefId = representationsOf(variable.VariableRepresentation).code
            ?.CodeListReference?.ID;

          expect(codeListRefId).toBeDefined();
          expect(codeListRefId).toBe(codeList.ID);
        }
      });
    });

    it("should update VariablesInRecord with all variable references", async () => {
      const mutateAsyncMock = mockPublish();
      mockDataWithExistingVariable();

      renderView();

      createTestVariable("NewVariable", "New Variable");
      const savedData = await saveAll(mutateAsyncMock);

      // Verify that VariablesInRecord includes references to both variables
      const variablesInRecord = itemsOfType(savedData, "DataRelationship")[0].LogicalRecord[0]
        .VariablesInRecord;
      expect(variablesInRecord).toBeDefined();
      expect(variablesInRecord.VariableUsedReference).toHaveLength(2);
      expect(variablesInRecord.VariableUsedReference).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            $type: "Variable",
            Agency: "test-agency",
            ID: "var-1",
            Version: "1",
          }),
          expect.objectContaining({
            $type: "Variable",
            Agency: "test-agency-123",
            Version: "1",
          }),
        ]),
      );
    });

    it("should exclude deleted variables from save", async () => {
      const mutateAsyncMock = mockPublish();
      mockDataWithExistingVariable();

      renderView();

      // Verify variable is initially displayed
      expect(screen.getByText("Variable1")).toBeInTheDocument();

      await deleteFirstVariable();
      const savedData = await saveAll(mutateAsyncMock);

      // Verify that the saved data does not include the deleted variable
      expect(itemsOfType(savedData, "Variable")).toEqual([]);
    });
  });

  it("ne propose plus de dupliquer le fichier : la duplication part de l'accueil", () => {
    render(<Component />, { wrapper });

    expect(
      screen.queryByLabelText("physicalInstance.view.duplicatePhysicalInstance"),
    ).not.toBeInTheDocument();
  });

  describe("Variable edits reported to the table (#1608)", () => {
    const tableRowsNamed = (name: string) =>
      screen.queryAllByRole("row").filter((row) => row.querySelector("td")?.textContent === name);

    it("should keep Save All disabled while nothing has been changed", () => {
      renderView();

      expect(screen.getByLabelText("physicalInstance.view.saveAll")).toBeDisabled();
    });

    it("should report a new variable to the table when a field is left, keeping the panel open on it", async () => {
      renderView();

      createTestVariable();

      await expectUnsaved("TestVar");
      expect(screen.getByText("physicalInstance.view.editVariable - TestVar")).toBeInTheDocument();
      expect(screen.getByLabelText("physicalInstance.view.saveAll")).not.toBeDisabled();
    });

    it("should update the same row when the new variable is edited again", async () => {
      renderView();

      createTestVariable();
      fireEvent.change(labelField(), { target: { value: "Libellé modifié" } });
      leaveField(labelField());

      await waitFor(() => expect(screen.getByText("Libellé modifié")).toBeInTheDocument());
      expect(tableRowsNamed("TestVar")).toHaveLength(1);
    });

    it("should report the edit of an existing variable to the table when the field is left", async () => {
      mockDataWithExistingVariable();
      renderView();

      selectFirstVariable();
      await screen.findByText("physicalInstance.view.editVariable - Variable1");
      fireEvent.change(labelField(), { target: { value: "Libellé modifié" } });
      leaveField(labelField());

      await expectUnsaved("Variable1");
      expect(screen.getByText("Libellé modifié")).toBeInTheDocument();
    });

    it("should report the pending edit when the panel is closed", async () => {
      mockDataWithExistingVariable();
      renderView();

      selectFirstVariable();
      await screen.findByText("physicalInstance.view.editVariable - Variable1");
      fireEvent.change(labelField(), { target: { value: "Libellé modifié" } });
      fireEvent.click(screen.getByLabelText("physicalInstance.view.closeVariablePanel"));

      await expectUnsaved("Variable1");
    });

    it("should not add a row when an untouched new variable is closed", () => {
      renderView();

      fireEvent.click(screen.getByLabelText("physicalInstance.view.newVariable"));
      fireEvent.click(screen.getByLabelText("physicalInstance.view.closeVariablePanel"));

      expect(screen.getAllByRole("row")).toHaveLength(3);
      expect(screen.getByLabelText("physicalInstance.view.saveAll")).toBeDisabled();
    });

    it("should save the edits reported to the table", async () => {
      const mutateAsync = mockPublish();
      mockDataWithExistingVariable();
      renderView();

      selectFirstVariable();
      await screen.findByText("physicalInstance.view.editVariable - Variable1");
      fireEvent.change(labelField(), { target: { value: "Libellé modifié" } });
      leaveField(labelField());
      const saved = await saveAll(mutateAsync);

      expect(itemsOfType(saved, "Variable").map((v: any) => v.Label[0]["@value"])).toEqual([
        "Libellé modifié",
      ]);
    });
  });

  describe("Global validation on Save All (#1608)", () => {
    const tableRow = (name: string) =>
      screen.getAllByRole("row").find((row) => row.querySelector("td")?.textContent === name)!;
    const validationSummary = () => screen.queryByRole("alert", { name: VALIDATION_SUMMARY });

    // Deux variables invalides : l'une sans libellé, l'autre sans nom.
    const createInvalidVariables = () => {
      createTestVariable("SansLibelle", "");
      fireEvent.click(screen.getByLabelText("physicalInstance.view.newVariable"));
      fireEvent.change(labelField(), { target: { value: "Variable sans nom" } });
      leaveField(labelField());
    };

    it("should not save when a modified variable is invalid", async () => {
      const mutateAsync = mockPublish();
      renderView();

      createInvalidVariables();
      clickSaveAll();

      await waitFor(() => expect(validationSummary()).toBeInTheDocument());
      expect(mutateAsync).not.toHaveBeenCalled();
    });

    it("should list every invalid variable with the reason of each error", async () => {
      renderView();

      createInvalidVariables();
      clickSaveAll();

      const summary = await screen.findByRole("alert", { name: VALIDATION_SUMMARY });
      const items = within(summary).getAllByRole("listitem");
      expect(items).toHaveLength(2);
      expect(items[0]).toHaveTextContent("SansLibelle");
      expect(items[0]).toHaveTextContent("physicalInstance.view.validation.errors.labelRequired");
      expect(items[1]).toHaveTextContent("Variable sans nom");
      expect(items[1]).toHaveTextContent("physicalInstance.view.validation.errors.nameRequired");
    });

    it("should flag each invalid variable in the table", async () => {
      renderView();

      createInvalidVariables();
      clickSaveAll();

      await waitFor(() => expect(screen.getAllByLabelText(VARIABLE_HAS_ERRORS)).toHaveLength(2));
      expect(
        within(tableRow("SansLibelle")).getByLabelText(VARIABLE_HAS_ERRORS),
      ).toBeInTheDocument();
      expect(
        within(tableRow("Variable1")).queryByLabelText(VARIABLE_HAS_ERRORS),
      ).not.toBeInTheDocument();
    });

    it("should not flag anything before Save All is clicked", () => {
      renderView();

      createInvalidVariables();

      expect(validationSummary()).not.toBeInTheDocument();
      expect(screen.queryByLabelText(VARIABLE_HAS_ERRORS)).not.toBeInTheDocument();
    });

    it("should clear the errors of a variable once it is fixed", async () => {
      renderView();

      createTestVariable("SansLibelle", "");
      clickSaveAll();
      await waitFor(() => expect(validationSummary()).toBeInTheDocument());

      fireEvent.change(labelField(), { target: { value: "Libellé ajouté" } });
      leaveField(labelField());

      await waitFor(() => expect(validationSummary()).not.toBeInTheDocument());
      expect(screen.queryByLabelText(VARIABLE_HAS_ERRORS)).not.toBeInTheDocument();
    });

    it("should save once every variable is valid", async () => {
      const mutateAsync = mockPublish();
      renderView();

      createTestVariable("SansLibelle", "");
      clickSaveAll();
      await waitFor(() => expect(validationSummary()).toBeInTheDocument());

      fireEvent.change(labelField(), { target: { value: "Libellé ajouté" } });
      leaveField(labelField());
      const saved = await saveAll(mutateAsync);

      expect(savedVariableNamed(saved, "SansLibelle").Label).toEqual(fr("Libellé ajouté"));
    });

    it("should not validate deleted variables", async () => {
      const mutateAsync = mockPublish();
      renderView();

      createTestVariable("SansLibelle", "");
      fireEvent.click(
        within(screen.getByText("SansLibelle").closest("tr")!).getByLabelText(
          "physicalInstance.view.delete",
        ),
      );
      fireEvent.click(screen.getByText("physicalInstance.view.confirmDelete"));
      createTestVariable();
      await saveAll(mutateAsync);

      expect(validationSummary()).not.toBeInTheDocument();
    });
  });

  describe("Unique variable names and labels in the physical instance", () => {
    const DUPLICATE_OF = "physicalInstance.view.validation.duplicateOf";
    const nameField = () => screen.getByLabelText(/physicalInstance\.view\.columns\.name/);
    const validationSummary = () => screen.queryByRole("alert", { name: VALIDATION_SUMMARY });

    it("should not flag a name already used by another variable while it is being typed", () => {
      mockDataWithExistingVariable();
      renderView();

      fillNewVariable("Variable1", "Autre libellé");

      expect(screen.queryByText(DUPLICATE_OF)).not.toBeInTheDocument();
    });

    it("should flag a name already used by another variable once the field is left", async () => {
      mockDataWithExistingVariable();
      renderView();

      fillNewVariable("Variable1", "Autre libellé");
      leaveField(nameField());

      expect(await screen.findByText(DUPLICATE_OF)).toBeInTheDocument();
      expect(nameField()).toHaveClass("p-invalid");
    });

    it("should flag a label already used by another variable once the field is left", async () => {
      mockDataWithExistingVariable();
      renderView();

      fillNewVariable("Variable2", "Variable 1");
      leaveField(labelField());

      expect(await screen.findByText(DUPLICATE_OF)).toBeInTheDocument();
      expect(labelField()).toHaveClass("p-invalid");
    });

    it("should block Save All and list the duplicate", async () => {
      const mutateAsync = mockPublish();
      mockDataWithExistingVariable();
      renderView();

      createTestVariable("Variable1", "Autre libellé");
      clickSaveAll();

      const summary = await screen.findByRole("alert", { name: VALIDATION_SUMMARY });
      expect(summary).toHaveTextContent("physicalInstance.view.validation.errors.nameDuplicate");
      expect(mutateAsync).not.toHaveBeenCalled();
    });

    it("should save once the duplicate name is fixed", async () => {
      const mutateAsync = mockPublish();
      mockDataWithExistingVariable();
      renderView();

      createTestVariable("Variable1", "Autre libellé");
      clickSaveAll();
      await waitFor(() => expect(validationSummary()).toBeInTheDocument());
      fireEvent.change(nameField(), { target: { value: "Variable2" } });
      leaveField(nameField());

      await waitFor(() => expect(validationSummary()).not.toBeInTheDocument());
      const saved = await saveAll(mutateAsync);
      expect(savedVariableNamed(saved, "Variable2")).toBeDefined();
    });
  });

  describe("Unsaved changes navigation blocking", () => {
    it("should not block navigation when there are no unsaved changes", () => {
      renderView();

      // With no local variables or deleted variables, blocker should not be triggered
      expect(mockBlocker.state).toBe("unblocked");
    });

    it("should have unsaved changes when a new variable is added", async () => {
      renderView();

      createTestVariable();

      // Variable should be marked as unsaved (italic)
      await expectUnsaved("TestVar");
    });

    it("should have unsaved changes when a variable is deleted", async () => {
      mockDataWithExistingVariable();

      renderView();

      await deleteFirstVariable();

      // At this point, the component should have unsaved changes
      // The Save All button should be enabled
      expect(screen.getByLabelText("physicalInstance.view.saveAll")).not.toBeDisabled();
    });

    it("should clear unsaved changes after successful save", async () => {
      const mutateAsyncMock = mockPublish();

      renderView();

      createTestVariable();

      // Variable should be marked as unsaved (italic)
      await expectUnsaved("TestVar");

      await saveAll(mutateAsyncMock);

      // After save, local variables should be cleared
      // The variable should no longer be in italic (or may not exist depending on API response)
      await waitFor(() => {
        const variableElement = screen.queryByText("TestVar");
        if (variableElement) {
          expect(variableElement.closest("tr")).not.toHaveClass("font-italic");
        }
      });
    });
  });

  describe("Confirmation dialog", () => {
    it("should not offer a resize handle on the confirmation dialog", async () => {
      renderView();

      fireEvent.click(screen.getAllByLabelText("physicalInstance.view.delete")[0]);

      await screen.findByText("physicalInstance.view.confirmDelete");

      expect(document.querySelector(".p-dialog .p-resizable-handle")).toBeNull();
    });
  });

  describe("Opening a code variable", () => {
    it("shows the module error toast when the code list of the variable cannot be loaded", async () => {
      using _catalogSpy = vi.spyOn(DDIApi, "getMutualizedCodeLists").mockResolvedValue([]);
      using _codeListSpy = vi
        .spyOn(DDIApi, "getMutualizedCodeList")
        // Rejet réel du SDK pour une 500 à corps vide : un objet nu, jamais une Error.
        .mockRejectedValue({ message: "", status: 500 });
      mockSearchParams = new URLSearchParams("variableId=1");
      mockUsePhysicalInstancesData.mockReturnValue({
        ...mockUsePhysicalInstancesData(),
        data: envelope({
          Variable: [
            {
              ID: "1",
              VariableName: [{ "@language": "fr-FR", "@value": "Variable1" }],
              VariableRepresentation: {
                ValueRepresentation: {
                  $type: "CodeRepresentationBaseType",
                  CodeListReference: { Agency: "agency-1", ID: "cl-1", TypeOfObject: "CodeList" },
                },
              },
            },
          ],
        }),
      });

      render(<Component />, { wrapper });

      await waitFor(() =>
        expect(mockToastShow).toHaveBeenCalledWith(
          expect.objectContaining({
            severity: "error",
            summary: "physicalInstance.view.code.loadCodeListErrorTitle",
          }),
        ),
      );
    });
  });

  describe("Opening a variable bound to a mutualized code list", () => {
    it("does not download the full DDI4 content of the mutualized list", async () => {
      using _catalogSpy = vi
        .spyOn(DDIApi, "getMutualizedCodeLists")
        .mockResolvedValue([{ id: "mut-1", agencyId: "agency-1", label: "Liste mutualisée" }]);
      using codeListSpy = vi.spyOn(DDIApi, "getMutualizedCodeList").mockResolvedValue({});
      mockSearchParams = new URLSearchParams("variableId=1");
      mockUsePhysicalInstancesData.mockReturnValue({
        ...mockUsePhysicalInstancesData(),
        data: envelope({
          Variable: [
            {
              ID: "1",
              VariableName: [{ "@language": "fr-FR", "@value": "Variable1" }],
              VariableRepresentation: {
                ValueRepresentation: {
                  $type: "CodeRepresentationBaseType",
                  CodeListReference: { Agency: "agency-1", ID: "mut-1", TypeOfObject: "CodeList" },
                },
              },
            },
          ],
        }),
      });

      render(<Component />, { wrapper });

      await waitFor(() => expect(DDIApi.getMutualizedCodeLists).toHaveBeenCalled());
      expect(codeListSpy).not.toHaveBeenCalled();
      expect(mockToastShow).not.toHaveBeenCalled();
    });
  });

  describe("URL search params synchronization", () => {
    const clickTab = (tab: "information" | "representation") =>
      fireEvent.click(screen.getByText(`physicalInstance.view.tabs.${tab}`));

    it("should set variableId search param when a variable is clicked", () => {
      renderView();

      selectFirstVariable();

      expect(mockSetSearchParams).toHaveBeenCalled();
      expect(mockSearchParams.get("variableId")).toBe("1");
    });

    it("should remove variableId and tab search params when variable is deselected", async () => {
      renderView();

      selectFirstVariable();

      expect(mockSearchParams.get("variableId")).toBe("1");

      fireEvent.click(screen.getByLabelText("physicalInstance.view.closeVariablePanel"));

      await waitFor(() => {
        expect(mockSearchParams.has("variableId")).toBe(false);
        expect(mockSearchParams.has("tab")).toBe(false);
      });
    });

    it("should restore selected variable from URL on initial load", () => {
      mockSearchParams.set("variableId", "1");

      renderView();

      // The variable should be selected and the edit form should be visible
      expect(screen.getByRole("complementary")).toBeInTheDocument();
    });

    it("should not restore variable if variableId in URL does not match any variable", () => {
      mockSearchParams.set("variableId", "non-existent-id");

      renderView();

      // No variable should be selected
      expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    });

    it("should set tab search param when tab is changed", () => {
      renderView();

      // Select a variable to show the edit form
      selectFirstVariable();

      // Click on the representation tab (index 1)
      clickTab("representation");

      expect(mockSearchParams.get("tab")).toBe("1");
    });

    it("should not set tab param when tab 0 is selected", () => {
      renderView();

      selectFirstVariable();

      // Click on tab 1 then back to tab 0
      clickTab("representation");
      clickTab("information");

      expect(mockSearchParams.has("tab")).toBe(false);
    });

    for (const { name, tab, expectedIndex } of [
      { name: "should restore active tab from URL on initial load", tab: "1", expectedIndex: "1" },
      {
        name: "should default to tab 0 for invalid tab values in URL",
        tab: "abc",
        expectedIndex: "0",
      },
      {
        name: "should default to tab 0 for out-of-range tab values in URL",
        tab: "99",
        expectedIndex: "0",
      },
    ]) {
      it(name, () => {
        mockSearchParams.set("variableId", "1");
        mockSearchParams.set("tab", tab);

        renderView();

        // The variable should be selected
        expect(screen.getByRole("complementary")).toBeInTheDocument();

        expect(screen.getByTestId("tabview")).toHaveAttribute("data-active-index", expectedIndex);
      });
    }
  });

  describe("Variable duplication", () => {
    const variableNamesInTable = () =>
      screen
        .getAllByRole("row")
        .slice(1)
        .map((row) => row.querySelectorAll("td")[0]?.textContent);

    it("should insert the duplicated variable right after the source variable", () => {
      renderView();

      // Variable1 est la première ligne du tableau (aucun tri de colonne actif).
      selectFirstVariable();
      fireEvent.click(screen.getByText("physicalInstance.view.duplicate"));

      expect(variableNamesInTable()).toEqual(["Variable1", "Variable1 (copy)", "Variable2"]);
    });
  });
  describe("view — versionDate d'une variable existante", () => {
    it("should preview the stored VersionDate of an existing variable instead of the current date", async () => {
      mockPhysicalInstanceData({
        ddiVariables: [
          {
            ID: "var-1",
            Agency: "fr.insee",
            Version: "1",
            VersionDate: { DateTime: "2026-01-15T09:30:00+01:00" },
            VariableName: fr("Variable1"),
            Label: fr("Label 1"),
            VariableRepresentation: {
              ValueRepresentation: { $type: "TextRepresentationBaseType" },
            },
          },
        ],
        variables: [
          {
            id: "var-1",
            name: "Variable1",
            label: "Label 1",
            type: "text",
            lastModified: "2026-01-15T09:30:00+01:00",
          },
        ],
      });

      renderView();

      fireEvent.click(screen.getByText("Variable1"));

      await screen.findByText("physicalInstance.view.tabs.information");
      fireEvent.click(screen.getByLabelText("physicalInstance.view.tabs.ddiPreview"));

      await waitFor(() => expect(global.fetch).toHaveBeenCalled());

      const [, init] = (global.fetch as any).mock.calls.at(-1);
      const previewed = JSON.parse(init.body).items.find((i: any) => i.ID === "var-1");
      expect(previewed.VersionDate).toEqual({ DateTime: "2026-01-15T09:30:00+01:00" });
    });
  });

  describe("Variable reuse (#1387)", () => {
    const en = (value: string) => [{ "@language": "en-GB", "@value": value }];

    // Variable du VariableScheme de l'étude, déjà utilisée par un autre fichier : autre agence,
    // version > 1 et libellés bilingues, pour vérifier qu'elle n'est ni recopiée ni appauvrie.
    const sharedVariable = {
      $type: "Variable",
      URN: "urn:ddi:other-agency:var-shared:4",
      Agency: "other-agency",
      ID: "var-shared",
      Version: "4",
      VariableName: [...fr("SHARED"), ...en("SHARED")],
      Label: [...fr("Variable partagée"), ...en("Shared variable")],
      VariableRepresentation: {
        ValueRepresentation: { $type: "TextRepresentationBaseType", MaxLength: 10 },
      },
    };

    const usage = (
      physicalInstanceId: string,
      physicalInstanceLabel: string,
      variableId: string,
    ) => ({
      studyUnitAgencyId: "agency-1",
      studyUnitId: "study-1",
      studyUnitLabel: null,
      // La PI affichée est test-agency-123/test-id-123 (cf. le mock de useParams).
      physicalInstanceAgencyId:
        physicalInstanceId === "test-id-123" ? "test-agency-123" : "fr.insee",
      physicalInstanceId,
      physicalInstanceLabel,
      variableAgencyId: "fr.insee",
      variableId,
      variableLabel: null,
    });

    const reuseVariable = (key = "other-agency/var-shared") => {
      fireEvent.click(screen.getByLabelText("physicalInstance.view.reuseVariable.open"));
      fireEvent.change(screen.getByLabelText("physicalInstance.view.reuseVariable.select"), {
        target: { value: key },
      });
      fireEvent.click(
        screen.getByRole("button", { name: "physicalInstance.view.reuseVariable.confirm" }),
      );
    };

    const savedVariable = (saved: any, id: string) =>
      itemsOfType(saved, "Variable").find((variable: any) => variable.ID === id);

    const savedReferences = (saved: any) =>
      itemsOfType(saved, "DataRelationship")[0].LogicalRecord[0].VariablesInRecord
        .VariableUsedReference;

    beforeEach(() => {
      mockUseStudyUnitVariables.mockReturnValue({ data: [sharedVariable], isLoading: false });
    });

    it("should search the variables of the study unit and add the chosen one to the table, unsaved", async () => {
      renderView();

      reuseVariable();

      expect(mockUseStudyUnitVariables).toHaveBeenCalledWith("agency-1", "study-1");
      await expectUnsaved("SHARED");
      expect(screen.getByText("physicalInstance.view.editVariable - SHARED")).toBeInTheDocument();
      expect(screen.getByLabelText("physicalInstance.view.saveAll")).not.toBeDisabled();
    });

    it("should not offer a variable the physical instance already uses", () => {
      mockDataWithExistingVariable();
      mockUseStudyUnitVariables.mockReturnValue({
        data: [{ ...sharedVariable, ID: "var-1" }],
        isLoading: false,
      });
      renderView();

      fireEvent.click(screen.getByLabelText("physicalInstance.view.reuseVariable.open"));

      expect(screen.queryByRole("option", { name: /SHARED/ })).not.toBeInTheDocument();
    });

    it("should save the reused Variable item unchanged, referenced with its own agency and version", async () => {
      const mutateAsync = mockPublish();
      renderView();

      reuseVariable();
      const saved = await saveAll(mutateAsync);

      expect(savedVariable(saved, "var-shared")).toEqual(sharedVariable);
      expect(savedReferences(saved)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            URN: "urn:ddi:other-agency:var-shared:4",
            Agency: "other-agency",
            ID: "var-shared",
            Version: "4",
          }),
        ]),
      );
    });

    it("should keep the agency and version of a reused variable edited before saving", async () => {
      const mutateAsync = mockPublish();
      renderView();

      reuseVariable();
      fireEvent.change(labelField(), { target: { value: "Libellé modifié" } });
      leaveField(labelField());
      const saved = await saveAll(mutateAsync);

      expect(savedVariable(saved, "var-shared")).toEqual(
        expect.objectContaining({
          URN: "urn:ddi:other-agency:var-shared:4",
          Agency: "other-agency",
          Version: "4",
          Label: fr("Libellé modifié"),
        }),
      );
    });

    it("should label the reusable variables in the default Colectica language", () => {
      appProperties.colecticaLangs = ["en-GB"];
      renderView();

      fireEvent.click(screen.getByLabelText("physicalInstance.view.reuseVariable.open"));

      expect(screen.getByRole("option", { name: "SHARED — Shared variable" })).toBeInTheDocument();
    });

    it("should save an edited variable in the default Colectica language", async () => {
      appProperties.colecticaLangs = ["en-GB"];
      const mutateAsync = mockPublish();
      renderView();

      reuseVariable();
      fireEvent.change(labelField(), { target: { value: "Edited label" } });
      leaveField(labelField());
      const saved = await saveAll(mutateAsync);

      expect(savedVariable(saved, "var-shared")).toEqual(
        expect.objectContaining({ VariableName: en("SHARED"), Label: en("Edited label") }),
      );
    });

    it("should keep the stored agency and version of an existing variable when it is edited", async () => {
      // Sans cela, la sauvegarde réécrivait toute variable modifiée en version 1 sous l'agence de
      // la PI : une variable partagée en v3 aurait laissé les autres fichiers sur l'ancienne.
      const mutateAsync = mockPublish();
      mockPhysicalInstanceData({
        variableUsedReference: [variableReference("var-1")],
        ddiVariables: [
          {
            ID: "var-1",
            Agency: "fr.insee",
            Version: "3",
            URN: "urn:ddi:fr.insee:var-1:3",
            VariableName: fr("Variable1"),
            Label: fr("Variable 1"),
            VariableRepresentation: {
              ValueRepresentation: { $type: "TextRepresentationBaseType" },
            },
          },
        ],
        variables: [{ id: "var-1", name: "Variable1", label: "Variable 1", type: "text" }],
      });
      renderView();

      selectFirstVariable();
      await screen.findByText("physicalInstance.view.editVariable - Variable1");
      fireEvent.change(labelField(), { target: { value: "Libellé modifié" } });
      leaveField(labelField());
      const saved = await saveAll(mutateAsync);

      expect(savedVariable(saved, "var-1")).toEqual(
        expect.objectContaining({
          URN: "urn:ddi:fr.insee:var-1:3",
          Agency: "fr.insee",
          Version: "3",
        }),
      );
      expect(savedReferences(saved)).toEqual([
        expect.objectContaining({ Agency: "fr.insee", ID: "var-1", Version: "3" }),
      ]);
    });

    it("should keep the variable it is based on when a derived variable is edited (#1649)", async () => {
      const mutateAsync = mockPublish();
      const basedOn = {
        BasedOnReference: [
          { $type: "Variable", Agency: "fr.insee", ID: "var-source", Version: "1" },
        ],
      };
      mockPhysicalInstanceData({
        variableUsedReference: [variableReference("var-1")],
        ddiVariables: [
          {
            ID: "var-1",
            Agency: "fr.insee",
            Version: "1",
            VariableName: fr("Variable1"),
            Label: fr("Variable 1"),
            BasedOnObject: basedOn,
            VariableRepresentation: {
              ValueRepresentation: { $type: "TextRepresentationBaseType" },
            },
          },
        ],
        variables: [{ id: "var-1", name: "Variable1", label: "Variable 1", type: "text" }],
      });
      renderView();

      selectFirstVariable();
      await screen.findByText("physicalInstance.view.editVariable - Variable1");
      fireEvent.change(labelField(), { target: { value: "Libellé modifié" } });
      leaveField(labelField());
      const saved = await saveAll(mutateAsync);

      expect(savedVariable(saved, "var-1")).toEqual(
        expect.objectContaining({ BasedOnObject: basedOn }),
      );
    });

    it("should preview the variable a derived variable is based on in the DDI tab (#1649)", async () => {
      const basedOn = {
        BasedOnReference: [
          { $type: "Variable", Agency: "fr.insee", ID: "var-source", Version: "1" },
        ],
      };
      mockPhysicalInstanceData({
        variableUsedReference: [variableReference("var-1")],
        ddiVariables: [
          {
            ID: "var-1",
            Agency: "fr.insee",
            Version: "1",
            VariableName: fr("Variable1"),
            Label: fr("Variable 1"),
            BasedOnObject: basedOn,
            VariableRepresentation: {
              ValueRepresentation: { $type: "TextRepresentationBaseType" },
            },
          },
        ],
        variables: [{ id: "var-1", name: "Variable1", label: "Variable 1", type: "text" }],
      });
      renderView();

      selectFirstVariable();
      await screen.findByText("physicalInstance.view.tabs.information");
      fireEvent.click(screen.getByLabelText("physicalInstance.view.tabs.ddiPreview"));

      await waitFor(() => expect(global.fetch).toHaveBeenCalled());
      const [, init] = (global.fetch as any).mock.calls.at(-1);
      const previewed = JSON.parse(init.body).items.find((i: any) => i.ID === "var-1");
      expect(previewed.BasedOnObject).toEqual(basedOn);
    });

    it("should no longer save a reused variable removed before saving", async () => {
      const mutateAsync = mockPublish();
      mockDataWithExistingVariable();
      renderView();

      reuseVariable();
      await expectUnsaved("SHARED");
      fireEvent.click(screen.getAllByLabelText("physicalInstance.view.delete")[1]);
      fireEvent.click(screen.getByText("physicalInstance.view.confirmDelete"));
      const saved = await saveAll(mutateAsync);

      expect(savedVariable(saved, "var-shared")).toBeUndefined();
    });

    it("should flag in the table the variables shared with another physical instance", () => {
      mockDataWithExistingVariable();
      mockUseStudyUnitVariableUsages.mockReturnValue({
        data: [
          usage("test-id-123", "Ce fichier", "var-1"),
          usage("pi-2025", "Fichier 2025", "var-1"),
        ],
        isLoading: false,
      });
      renderView();

      expect(mockUseStudyUnitVariableUsages).toHaveBeenCalledWith("agency-1", "study-1");
      expect(
        within(screen.getByText("Variable1").closest("tr")!).getByLabelText(
          "physicalInstance.view.sharedVariable.badge",
        ),
      ).toBeInTheDocument();
    });

    it("should warn in the edit panel that editing a shared variable updates the other physical instances", async () => {
      mockDataWithExistingVariable();
      mockUseStudyUnitVariableUsages.mockReturnValue({
        data: [usage("pi-2025", "Fichier 2025", "var-1")],
        isLoading: false,
      });
      renderView();

      selectFirstVariable();

      expect(
        await screen.findByText("physicalInstance.view.sharedVariable.message"),
      ).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Fichier 2025" })).toHaveAttribute(
        "href",
        "/ddi/physical-instances/fr.insee/pi-2025",
      );
    });

    it("should warn as soon as it is reused that the variable belongs to other physical instances", async () => {
      mockUseStudyUnitVariableUsages.mockReturnValue({
        data: [usage("pi-2025", "Fichier 2025", "var-shared")],
        isLoading: false,
      });
      renderView();

      reuseVariable();

      expect(
        await screen.findByText("physicalInstance.view.sharedVariable.message"),
      ).toBeInTheDocument();
    });

    it("should not flag a variable used by this physical instance only", () => {
      mockDataWithExistingVariable();
      mockUseStudyUnitVariableUsages.mockReturnValue({
        data: [usage("test-id-123", "Ce fichier", "var-1")],
        isLoading: false,
      });
      renderView();

      expect(
        screen.queryByLabelText("physicalInstance.view.sharedVariable.badge"),
      ).not.toBeInTheDocument();
    });
  });
});
