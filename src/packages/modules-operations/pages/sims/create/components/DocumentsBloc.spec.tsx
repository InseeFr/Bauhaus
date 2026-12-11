import { fireEvent, render, screen } from "@testing-library/react";
import { ReactElement } from "react";

import { getListItems } from "@components/ui/list-group/testing";

import { Document } from "@model/operations/document";

import { getLang } from "@utils/dictionary";

import { expectNoBootstrapClass } from "../../../../../tests/bootstrap-classes.testing";
import { createQueryWrapper } from "../../../../hooks/queryClientWrapper.testing";
import {
  DocumentsStoreContextType,
  DocumentsStoreProvider,
} from "../../hooks/useDocumentsStoreContext";
import { DocumentsBloc } from "./DocumentsBloc";

vi.mock("@sdk/build-api", () => ({
  getBaseURI: vi.fn().mockReturnValue("http://base-uri"),
  buildApi: vi.fn().mockReturnValue({}),
}));

const translations: Record<string, string> = {
  "documents.addDocument": "Add a document",
  "documents.addLink": "Add a link",
  "documents.titleDocument": "Document",
  "documents.titleLink": "Link",
  "app.btnAdd": "Add",
};

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => translations[key] ?? key,
  }),
}));

const documents = [
  {
    uri: "http://uri1-bis.fr",
    url: "http://google.fr?q=url-1",
    updatedDate: "2019-03-04T10:00:00.000Z",
    labelLg1: "B labelLg1-0",
    labelLg2: "B labelLg2-0",
    lang: "fr",
    descriptionLg1: "descriptionLg1",
    descriptionLg2: "descriptionLg2",
    aside: `fr-${new Intl.DateTimeFormat(getLang()).format(new Date("2019-03-04T10:00:00.000Z"))}`,
  },
  {
    uri: "http://uri2-bis.fr",
    url: "http://google.fr?q=url-2",
    updatedDate: "2019-04-04T10:00:00.000Z",
    labelLg1: "A labelLg1-1",
    labelLg2: "A labelLg2-1",
    descriptionLg1: "descriptionLg1-2",
    descriptionLg2: "descriptionLg2-2",
    aside: `${new Intl.DateTimeFormat(getLang()).format(new Date("2019-04-04T10:00:00.000Z"))}`,
  },
  {
    uri: "http://uri3-bis.fr",
    url: "http://google.fr?q=url-2",
    labelLg1: "Z labelLg1-2",
    labelLg2: "Z labelLg2-2",
    lang: "fr",
    descriptionLg1: "descriptionLg1-2",
    descriptionLg2: "descriptionLg2-2",
    aside: "fr",
  },
] as unknown as Document[];

const NO_DOCUMENTS: Document[] = [];

const renderWithStoreValue = (value: DocumentsStoreContextType, component: ReactElement) =>
  render(<DocumentsStoreProvider value={value}>{component}</DocumentsStoreProvider>, {
    wrapper: createQueryWrapper().wrapper,
  });

export const renderWithStore = async (component: ReactElement) =>
  renderWithStoreValue(
    {
      documentStores: { lg1: documents, lg2: documents },
      updateDocumentStores: vi.fn(),
      rubricIdForNewDocument: null,
      setRubricIdForNewDocument: vi.fn(),
    },
    component,
  );

describe("DocumentsBloc", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ne pose aucune classe Bootstrap sur le sélecteur de documents", async () => {
    await renderWithStore(
      <DocumentsBloc
        documents={documents}
        localPrefix="Lg1"
        editMode={true}
        objectType="documents"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Add a document" }));
    expectNoBootstrapClass();
  });

  it("should display nothing if the documents props is not defined", async () => {
    const { container } = await renderWithStore(<DocumentsBloc objectType="documents" />);
    expect(container.querySelectorAll(".documentsbloc")).toHaveLength(0);
  });

  it("should display nothing if the documents props is an empty array", async () => {
    const { container } = await renderWithStore(
      <DocumentsBloc documents={NO_DOCUMENTS} objectType="documents" />,
    );
    expect(container.querySelectorAll(".documentsbloc")).toHaveLength(0);
  });

  it("should display three items", async () => {
    const { container } = await renderWithStore(
      <DocumentsBloc documents={documents} objectType="documents" />,
    );
    expect(container.querySelectorAll("li")).toHaveLength(3);
  });

  // Explicit literals in a deliberately non-alphabetical order (Z before A) so
  // the test cannot be fooled by the shared `documents` array being mutated in
  // place by a previous render. The component must honour the back-defined order
  // and NOT re-sort alphabetically.
  const backOrdered = [
    {
      uri: "http://z.fr",
      url: "http://z",
      labelLg1: "Z first",
      labelLg2: "Z first lg2",
      descriptionLg1: "descZ1",
      descriptionLg2: "descZ2",
      lang: "fr",
      aside: "fr",
    },
    {
      uri: "http://a.fr",
      url: "http://a",
      labelLg1: "A second",
      labelLg2: "A second lg2",
      descriptionLg1: "descA1",
      descriptionLg2: "descA2",
      lang: "fr",
      aside: "fr",
    },
  ] as unknown as Document[];

  it("should display the Lg1 labels in the given array order (back-defined order), not alphabetically", async () => {
    const { container } = await renderWithStore(
      <DocumentsBloc documents={backOrdered} objectType="documents" />,
    );

    const labels = getListItems(container).map((item) => item.querySelector("a")?.textContent);
    expect(labels).toEqual(backOrdered.map((doc) => doc.labelLg1));
  });

  it("should display the Lg2 labels in the given array order (back-defined order), not alphabetically", async () => {
    const { container } = await renderWithStore(
      <DocumentsBloc documents={backOrdered} localPrefix="Lg2" objectType="documents" />,
    );

    const labels = getListItems(container).map((item) => item.querySelector("a")?.textContent);
    expect(labels).toEqual(backOrdered.map((doc) => doc.labelLg2));
  });

  describe.each`
    lang     | expectedEdit | expectedView
    ${"Lg2"} | ${3}         | ${0}
    ${"Lg1"} | ${3}         | ${0}
  `("$a + $b", ({ lang, expectedEdit, expectedView }) => {
    it("should not display delete buttons", async () => {
      const { container } = await renderWithStore(
        <DocumentsBloc
          documents={documents}
          localPrefix={lang}
          editMode={false}
          objectType="documents"
        />,
      );

      expect(container.querySelectorAll(".documentsbloc-delete")).toHaveLength(expectedView);
    });

    it("should display zero delete buttons", async () => {
      const { container } = await renderWithStore(
        <DocumentsBloc
          documents={documents}
          localPrefix={lang}
          editMode={true}
          objectType="documents"
        />,
      );

      expect(container.querySelectorAll(".documentsbloc-delete")).toHaveLength(expectedEdit);
    });
  });

  // Boucle plutôt que it.each : les titres interpolés sont tronqués par Vitest.
  for (const name of [
    "should display the Add Document button if there is not more document to add",
    "should display the Add Document button if there is more than on document available",
  ]) {
    it(name, async () => {
      const { container } = await renderWithStore(
        <DocumentsBloc
          documents={documents}
          localPrefix="Lg1"
          editMode={true}
          objectType="documents"
        />,
      );

      expect(container.querySelectorAll(".documentsbloc-add")).toHaveLength(1);
    });
  }

  it("should display the Add new Document button", async () => {
    const openLateralPanelOpened = vi.fn();
    const setRubricIdForNewDocument = vi.fn();
    renderWithStoreValue(
      {
        documentStores: { lg1: [], lg2: [] },
        updateDocumentStores: vi.fn(),
        rubricIdForNewDocument: null,
        openLateralPanelOpened,
        setRubricIdForNewDocument,
      },
      <DocumentsBloc
        documents={documents}
        localPrefix="Lg1"
        editMode={true}
        idMas="1"
        objectType="links"
      />,
    );

    const btn = screen.getByLabelText(translations["app.btnAdd"]);
    fireEvent.click(btn);
    expect(openLateralPanelOpened).toHaveBeenCalledWith("link");
    expect(setRubricIdForNewDocument).toHaveBeenCalledWith({
      lang: "Lg1",
      rubric: "1",
    });
  });

  it("should not display the Add Document button for Lg2", async () => {
    const { container } = await renderWithStore(
      <DocumentsBloc
        documents={documents}
        localPrefix="Lg2"
        editMode={false}
        objectType="documents"
      />,
    );

    expect(container.querySelectorAll(".documentsbloc-add")).toHaveLength(0);
  });

  describe("sortable mode (onReorder provided)", () => {
    it("should render the documents in array order, not sorted by label", async () => {
      // Fresh array: sortArray mutates in place, so a shared array could already
      // be alphabetically ordered by previous tests.
      const unordered = [
        {
          uri: "http://uri-b.fr",
          url: "http://b",
          labelLg1: "B labelLg1-0",
          lang: "fr",
        },
        {
          uri: "http://uri-a.fr",
          url: "http://a",
          labelLg1: "A labelLg1-1",
          lang: "fr",
        },
        {
          uri: "http://uri-z.fr",
          url: "http://z",
          labelLg1: "Z labelLg1-2",
          lang: "fr",
        },
      ] as Document[];
      const { container } = await renderWithStore(
        <DocumentsBloc
          documents={unordered}
          localPrefix="Lg1"
          editMode={true}
          onReorder={vi.fn()}
          objectType="documents"
        />,
      );

      const labels = [...container.querySelectorAll("li a")].map((a) => a.textContent);
      expect(labels).toEqual(["B labelLg1-0", "A labelLg1-1", "Z labelLg1-2"]);
    });

    it("should display a drag handle for each document", async () => {
      const { container } = await renderWithStore(
        <DocumentsBloc
          documents={documents}
          localPrefix="Lg1"
          editMode={true}
          onReorder={vi.fn()}
          objectType="documents"
        />,
      );

      expect(container.querySelectorAll(".documentsbloc-drag-handle")).toHaveLength(
        documents.length,
      );
    });

    it("should not display drag handles when onReorder is not provided", async () => {
      const { container } = await renderWithStore(
        <DocumentsBloc
          documents={documents}
          localPrefix="Lg1"
          editMode={true}
          objectType="documents"
        />,
      );

      expect(container.querySelectorAll(".documentsbloc-drag-handle")).toHaveLength(0);
    });
  });
});
