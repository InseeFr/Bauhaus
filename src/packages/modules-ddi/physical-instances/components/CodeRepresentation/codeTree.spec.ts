import { describe, expect, it } from "vitest";

import type { Code, CodeList } from "../../types/api";
import {
  addChildCode,
  allCodes,
  filterCodes,
  flattenCodes,
  indentCode,
  mapCodes,
  moveCode,
  outdentCode,
  removeCode,
  withLevels,
} from "./codeTree";

const code = (id: string, children?: Code[]): Code =>
  ({
    $type: "CodeType",
    URN: `urn:ddi:fr.insee:${id}:1`,
    Agency: "fr.insee",
    ID: id,
    Version: "1",
    Value: { StringValue: id },
    ...(children ? { Code: children } : {}),
  }) as Code;

const shape = (codes: Code[] | undefined): unknown[] =>
  (codes ?? []).map((c) => (c.Code?.length ? { [c.ID]: shape(c.Code) } : c.ID));

const tree = () => [code("A", [code("A1"), code("A2", [code("A2a")])]), code("B")];

describe("flattenCodes", () => {
  it("parcourt l'arbre en profondeur d'abord, avec la profondeur et le parent de chaque code", () => {
    expect(
      flattenCodes(tree()).map(({ code: c, depth, parentId, hasChildren }) => ({
        id: c.ID,
        depth,
        parentId,
        hasChildren,
      })),
    ).toEqual([
      { id: "A", depth: 0, parentId: undefined, hasChildren: true },
      { id: "A1", depth: 1, parentId: "A", hasChildren: false },
      { id: "A2", depth: 1, parentId: "A", hasChildren: true },
      { id: "A2a", depth: 2, parentId: "A2", hasChildren: false },
      { id: "B", depth: 0, parentId: undefined, hasChildren: false },
    ]);
  });

  it("omet les descendants des codes repliés", () => {
    expect(flattenCodes(tree(), new Set(["A2"])).map((entry) => entry.code.ID)).toEqual([
      "A",
      "A1",
      "A2",
      "B",
    ]);
  });
});

describe("allCodes", () => {
  it("rend tous les codes de l'arbre, sous-codes compris", () => {
    expect(allCodes(tree()).map((c) => c.ID)).toEqual(["A", "A1", "A2", "A2a", "B"]);
  });
});

describe("mapCodes", () => {
  it("transforme chaque code de l'arbre en conservant la hiérarchie", () => {
    const mapped = mapCodes(tree(), (c) => ({ ...c, ID: c.ID.toLowerCase() }));
    expect(shape(mapped)).toEqual([{ a: ["a1", { a2: ["a2a"] }] }, "b"]);
  });
});

describe("removeCode", () => {
  it("retire un sous-code avec ses propres descendants", () => {
    expect(shape(removeCode(tree(), "A2"))).toEqual([{ A: ["A1"] }, "B"]);
  });

  it("retire la propriété Code d'un parent qui n'a plus d'enfant", () => {
    const [a] = removeCode([code("A", [code("A1")])], "A1");
    expect(a).not.toHaveProperty("Code");
  });
});

describe("addChildCode", () => {
  it("ajoute le code en dernier enfant du parent", () => {
    expect(shape(addChildCode(tree(), "A2", code("N")))).toEqual([
      { A: ["A1", { A2: ["A2a", "N"] }] },
      "B",
    ]);
  });

  it("crée la liste d'enfants d'un code qui n'en avait pas", () => {
    expect(shape(addChildCode(tree(), "B", code("N")))).toEqual([
      { A: ["A1", { A2: ["A2a"] }] },
      { B: ["N"] },
    ]);
  });
});

describe("indentCode", () => {
  it("rattache le code, avec ses descendants, à la fin des enfants de son frère précédent", () => {
    expect(shape(indentCode(tree(), "B"))).toEqual([{ A: ["A1", { A2: ["A2a"] }, "B"] }]);
    expect(shape(indentCode(tree(), "A2"))).toEqual([{ A: [{ A1: [{ A2: ["A2a"] }] }] }, "B"]);
  });

  it("ne change rien au premier enfant d'un niveau", () => {
    expect(shape(indentCode(tree(), "A1"))).toEqual(shape(tree()));
  });
});

describe("outdentCode", () => {
  it("remonte le code, avec ses descendants, juste après son parent", () => {
    expect(shape(outdentCode(tree(), "A1"))).toEqual([{ A: [{ A2: ["A2a"] }] }, "A1", "B"]);
    expect(shape(outdentCode(tree(), "A2a"))).toEqual([{ A: ["A1", "A2", "A2a"] }, "B"]);
  });

  it("ne change rien à un code de premier niveau", () => {
    expect(shape(outdentCode(tree(), "B"))).toEqual(shape(tree()));
  });
});

describe("moveCode", () => {
  it("échange le code avec son frère voisin, sous-arbres compris", () => {
    expect(shape(moveCode(tree(), "B", "up"))).toEqual(["B", { A: ["A1", { A2: ["A2a"] }] }]);
    expect(shape(moveCode(tree(), "A1", "down"))).toEqual([{ A: [{ A2: ["A2a"] }, "A1"] }, "B"]);
  });

  it("ne sort pas du niveau du code", () => {
    expect(shape(moveCode(tree(), "A1", "up"))).toEqual(shape(tree()));
    expect(shape(moveCode(tree(), "A2a", "down"))).toEqual(shape(tree()));
  });
});

describe("filterCodes", () => {
  it("retire les codes rejetés à tous les niveaux", () => {
    expect(shape(filterCodes(tree(), (c) => c.ID !== "A2a" && c.ID !== "B"))).toEqual([
      { A: ["A1", "A2"] },
    ]);
  });

  it("garde un code rejeté dont un descendant est conservé", () => {
    expect(shape(filterCodes(tree(), (c) => c.ID === "A2a"))).toEqual([{ A: [{ A2: ["A2a"] }] }]);
  });
});

describe("withLevels", () => {
  const codeList = (codes: Code[], extra: Partial<CodeList> = {}): CodeList =>
    ({
      $type: "CodeList",
      URN: "urn:ddi:fr.insee:cl:1",
      Agency: "fr.insee",
      ID: "cl",
      Version: "1",
      Code: codes,
      ...extra,
    }) as CodeList;

  const levelNumbers = (codes: Code[] | undefined): unknown[] =>
    (codes ?? []).map((c) =>
      c.Code?.length ? { [c.ID]: [c.LevelNumber, levelNumbers(c.Code)] } : [c.ID, c.LevelNumber],
    );

  it("déclare un niveau Nominal par profondeur, numéroté à partir de 1", () => {
    expect(withLevels(codeList(tree())).Level).toEqual([
      { LevelNumber: 1, CategoryRelationship: "Nominal" },
      { LevelNumber: 2, CategoryRelationship: "Nominal" },
      { LevelNumber: 3, CategoryRelationship: "Nominal" },
    ]);
  });

  it("numérote chaque code avec le niveau de sa profondeur", () => {
    expect(levelNumbers(withLevels(codeList(tree())).Code)).toEqual([
      { A: [1, [["A1", 2], { A2: [2, [["A2a", 3]]] }]] },
      ["B", 1],
    ]);
  });

  it("conserve le nom déjà saisi d'un niveau toujours présent", () => {
    const named = codeList(tree(), {
      Level: [
        {
          LevelNumber: 2,
          LevelName: [{ "@language": "fr-FR", "@value": "NUTS2" }],
          CategoryRelationship: "Nominal",
        },
        { LevelNumber: 4, CategoryRelationship: "Nominal" },
      ],
    });

    expect(withLevels(named).Level).toEqual([
      { LevelNumber: 1, CategoryRelationship: "Nominal" },
      {
        LevelNumber: 2,
        LevelName: [{ "@language": "fr-FR", "@value": "NUTS2" }],
        CategoryRelationship: "Nominal",
      },
      { LevelNumber: 3, CategoryRelationship: "Nominal" },
    ]);
  });

  it("ne déclare aucun niveau pour une liste à un seul niveau", () => {
    const flat = withLevels(
      codeList([{ ...code("A"), LevelNumber: 1 }, code("B")], {
        Level: [{ LevelNumber: 1, CategoryRelationship: "Nominal" }],
      }),
    );

    expect(flat.Level).toBeUndefined();
    expect(flat.Code?.map((c) => c.LevelNumber)).toEqual([undefined, undefined]);
    expect(flat.Code?.every((c) => !("LevelNumber" in c))).toBe(true);
  });
});
