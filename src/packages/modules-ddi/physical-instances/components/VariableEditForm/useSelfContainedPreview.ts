import { useMemo } from "react";
import { useParams } from "react-router";

import { useAllMissingValuesRepresentations } from "../../../hooks/useAllMissingValuesRepresentations";
import { useDefaultLocale } from "../../../hooks/useDefaultLocale";
import { useMutualizedCodeList } from "../../../hooks/useMutualizedCodeList";
import { useMutualizedCodeLists } from "../../../hooks/useMutualizedCodeLists";
import type {
  Category,
  CodeList,
  Ddi4Item,
  ManagedMissingValuesRepresentation,
  PartialMissingValuesRepresentation,
  PhysicalInstanceResponse,
} from "../../types/api";
import { itemsOfType, singleItemOfType } from "../../types/ddi4Items";
import { representationsOf } from "../../types/valueRepresentation";
import {
  createDefaultRepresentation,
  createLabel,
} from "../CodeRepresentation/CodeRepresentation.utils";
import { allCodes } from "../CodeRepresentation/codeTree";

/**
 * Item MMVR reconstruit depuis la vue partielle du groupe, pour une MMVR seulement réutilisée :
 * le formulaire ne la matérialise qu'à la première édition locale, mais l'aperçu doit la montrer.
 *
 * Sans `VersionDate` : le sélecteur ne la connaît pas, et en stamper une (`now()`) afficherait une
 * date que l'export ne produira jamais. Le convertisseur DDI 3 l'accepte absente.
 */
const reusedMmvrItem = (
  partial: PartialMissingValuesRepresentation,
  locale: string,
): ManagedMissingValuesRepresentation => ({
  $type: "ManagedMissingValuesRepresentation",
  URN: `urn:ddi:${partial.agency}:${partial.id}:${partial.version}`,
  Agency: partial.agency,
  ID: partial.id,
  Version: partial.version,
  Label: createLabel(partial.label ?? "", locale),
  ...(partial.codeListId
    ? {
        MissingCodeRepresentation: [
          createDefaultRepresentation(partial.codeListId, partial.agency),
        ],
      }
    : {}),
});

/** La liste de codes demandée et les seules catégories que ses codes référencent. */
const codeListItems = (
  content: PhysicalInstanceResponse | undefined,
  codeListId: string | undefined,
): Ddi4Item[] => {
  const codeList = itemsOfType(content, "CodeList").find((cl) => cl.ID === codeListId);
  if (!codeList) return [];

  const categoryIds = new Set(allCodes(codeList.Code).map((code) => code.CategoryReference?.ID));
  const categories = itemsOfType(content, "Category").filter((cat: Category) =>
    categoryIds.has(cat.ID),
  );
  return [codeList, ...categories];
};

const itemKey = (item: { $type: string; ID?: string }) => `${item.$type}:${item.ID}`;

/**
 * Retire de l'enveloppe la liste de codes `codeListId` et les catégories que seuls ses codes
 * référencent. Sert aux listes mutualisées : le formulaire peut en porter le contenu complet (liste
 * chargée en entier faute de catalogue à l'ouverture de la variable), mais l'aperçu, comme la
 * sauvegarde, n'en garde que la référence.
 */
const withoutCodeList = (
  envelope: PhysicalInstanceResponse,
  codeListId: string | undefined,
): PhysicalInstanceResponse => {
  const codeLists = itemsOfType(envelope, "CodeList");
  const removed = codeLists.find((cl) => cl.ID === codeListId);
  if (!removed) return envelope;

  const categoryIdsOf = (codeList: CodeList) =>
    allCodes(codeList.Code).map((code) => code.CategoryReference?.ID);
  const stillReferenced = new Set(codeLists.filter((cl) => cl !== removed).flatMap(categoryIdsOf));
  const orphaned = new Set(categoryIdsOf(removed).filter((id) => !stillReferenced.has(id)));

  return {
    ...envelope,
    items: (envelope.items ?? []).filter(
      (item) => item !== removed && !(item.$type === "Category" && orphaned.has(item.ID)),
    ),
  };
};

/**
 * Rend l'enveloppe de l'aperçu autoportante : un item seulement *référencé* par la variable
 * (liste de codes de groupe réutilisée, MMVR réutilisée non encore modifiée) n'existe pas
 * dans l'état du formulaire, et la conversion DDI 3 étant sans état, l'aperçu n'affichait alors
 * que la référence — là où le panneau de représentation, lui, montre les codes.
 *
 * Résolution d'AFFICHAGE uniquement : les items résolus ne rejoignent pas l'état du formulaire,
 * sans quoi une sauvegarde réécrirait une liste ou une MMVR partagée qu'on laisse volontairement
 * en lecture seule. Même intention que {@link enrichDataWithCodeLists} pour l'export.
 */
export const useSelfContainedPreview = (
  envelope: PhysicalInstanceResponse,
): { envelope: PhysicalInstanceResponse; isResolving: boolean } => {
  const { id: physicalInstanceId = "", agencyId = "" } = useParams<{
    id: string;
    agencyId: string;
  }>();
  const defaultLocale = useDefaultLocale();

  const representation = singleItemOfType(envelope, "Variable")?.VariableRepresentation;

  const codeListReference = representationsOf(representation).code?.CodeListReference;
  const codeListAbsent =
    Boolean(codeListReference?.ID) &&
    !itemsOfType(envelope, "CodeList").some((cl) => cl.ID === codeListReference?.ID);
  // Une liste mutualisée reste une simple référence dans l'aperçu : elle vit hors de la PI, comme
  // à la sauvegarde, et l'embarquer reviendrait à la déréférencer (jusqu'à 45 000 codes).
  const { data: mutualizedCodeLists, isLoading: isCatalogLoading } = useMutualizedCodeLists();
  const isReferenceMutualized = (mutualizedCodeLists ?? []).some(
    (cl) => cl.agencyId === codeListReference?.Agency && cl.id === codeListReference?.ID,
  );
  const codeListMissing = codeListAbsent && !isCatalogLoading && !isReferenceMutualized;
  const { data: codeListContent, isLoading: isCodeListLoading } = useMutualizedCodeList(
    codeListMissing ? (codeListReference?.Agency ?? "") : "",
    codeListMissing ? (codeListReference?.ID ?? "") : "",
  );

  const mmvrReference = representation?.MissingValuesReference;
  const mmvrMissing =
    Boolean(mmvrReference?.ID) &&
    !itemsOfType(envelope, "ManagedMissingValuesRepresentation").some(
      (mmvr) => mmvr.ID === mmvrReference?.ID,
    );
  // Les MMVR du groupe portent le libellé et l'ID de la liste de sentinelles : même source que le
  // sélecteur de réutilisation, donc déjà en cache dès que la section a été affichée.
  const { data: reusableMmvrs, isLoading: areMmvrsLoading } = useAllMissingValuesRepresentations(
    mmvrMissing ? agencyId : "",
    mmvrMissing ? physicalInstanceId : "",
  );
  const reusedMmvr = mmvrMissing
    ? reusableMmvrs.find(
        (item) => item.agency === mmvrReference?.Agency && item.id === mmvrReference?.ID,
      )
    : undefined;
  const { data: sentinelContent, isLoading: areSentinelsLoading } = useMutualizedCodeList(
    reusedMmvr?.agency ?? "",
    reusedMmvr?.codeListId ?? "",
  );

  // Tant qu'un item référencé se charge, l'enveloppe serait incomplète : sa conversion afficherait
  // brièvement un XML sans la liste ni les sentinelles, aussitôt remplacé.
  const isResolving =
    (Boolean(codeListReference?.ID) && isCatalogLoading) ||
    isCodeListLoading ||
    areMmvrsLoading ||
    areSentinelsLoading;

  const resolvedEnvelope = useMemo(() => {
    const baseEnvelope = isReferenceMutualized
      ? withoutCodeList(envelope, codeListReference?.ID)
      : envelope;
    const known = new Set((baseEnvelope.items ?? []).map(itemKey));
    const resolved = [
      ...(reusedMmvr ? [reusedMmvrItem(reusedMmvr, defaultLocale)] : []),
      ...codeListItems(codeListContent, codeListReference?.ID),
      ...codeListItems(sentinelContent, reusedMmvr?.codeListId ?? undefined),
    ].filter((item) => {
      if (known.has(itemKey(item))) return false;
      known.add(itemKey(item));
      return true;
    });

    if (resolved.length === 0) return baseEnvelope;
    return { ...baseEnvelope, items: [...(baseEnvelope.items ?? []), ...resolved] };
  }, [
    envelope,
    isReferenceMutualized,
    codeListContent,
    codeListReference?.ID,
    sentinelContent,
    reusedMmvr,
    defaultLocale,
  ]);

  return { envelope: resolvedEnvelope, isResolving };
};
