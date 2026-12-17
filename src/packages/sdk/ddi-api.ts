import { buildApi } from "./build-api";

const api = {
  getGroups: () => ["group"],
  getGroup: (agencyId: string, id: string) => ["group/" + agencyId + "/" + id],
  getPhysicalInstances: () => ["physical-instance"],
  getPhysicalInstancesForAdvancedSearch: () => ["physical-instance/search"],
  getPhysicalInstance: (agencyId: string, id: string) => [
    "physical-instance/" + agencyId + "/" + id,
  ],
  // PhysicalInstances de toutes les études miroirs de l'opération ; liste vide sans miroir.
  getOperationPhysicalInstances: (operationId: string) => [
    `operation/${operationId}/physical-instances`,
  ],
  // Études miroirs de l'opération, chacune avec le groupe (série) qui la classe.
  getOperationStudyUnits: (operationId: string) => [`operation/${operationId}/study-units`],
  getPhysicalInstanceParents: (agencyId: string, id: string) => [
    "physical-instance/" + agencyId + "/" + id + "/parents",
  ],
  postPhysicalInstance: (data: {
    physicalInstanceLabel: string;
    physicalInstanceDescription?: string;
    dataRelationshipLabel: string;
    logicalRecordLabel: string;
    groupId: string;
    groupAgency: string;
    studyUnitId: string;
    studyUnitAgency: string;
  }) => [
    "physical-instance",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  ],
  patchPhysicalInstance: (
    agencyId: string,
    id: string,
    data: {
      physicalInstanceLabel: string;
      physicalInstanceDescription?: string;
      dataRelationshipLabel: string;
      logicalRecordLabel: string;
      groupId: string;
      groupAgency: string;
      studyUnitId: string;
      studyUnitAgency: string;
    },
  ) => [
    "physical-instance/" + agencyId + "/" + id,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  ],
  // Duplication côté back : la copie, son rattachement à l'Étude et le rangement de ses variables
  // partent dans un seul enregistrement Colectica.
  duplicatePhysicalInstance: (
    agencyId: string,
    id: string,
    data: {
      physicalInstanceLabel: string;
      dataRelationshipLabel: string;
      logicalRecordLabel: string;
      groupId: string;
      groupAgency: string;
      studyUnitId: string;
      studyUnitAgency: string;
    },
  ) => [
    "physical-instance/" + agencyId + "/" + id + "/duplicate",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  ],
  // Nouveau fichier dans l'étude de la source, qui partage les variables choisies (#1674).
  reuseVariables: (
    agencyId: string,
    id: string,
    data: {
      physicalInstanceLabel: string;
      dataRelationshipLabel: string;
      logicalRecordLabel: string;
      groupId: string;
      groupAgency: string;
      variableIds: string[];
    },
  ) => [
    "physical-instance/" + agencyId + "/" + id + "/reuse-variables",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  ],
  // Nouvelle période (#1672) : nouveau fichier dans une autre étude du groupe de la source, qui
  // copie les variables choisies ou réutilise celles déjà dérivées d'elles dans l'étude cible.
  rollover: (
    agencyId: string,
    id: string,
    data: {
      physicalInstanceLabel: string;
      dataRelationshipLabel: string;
      logicalRecordLabel: string;
      studyUnitId: string;
      studyUnitAgency: string;
      groupId: string;
      groupAgency: string;
      variables: { sourceId: string; reusedAgency?: string; reusedId?: string }[];
    },
  ) => [
    "physical-instance/" + agencyId + "/" + id + "/rollover",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  ],
  putPhysicalInstance: (agencyId: string, id: string, data: unknown) => {
    const stringified = JSON.stringify(data);
    return [
      "physical-instance/" + agencyId + "/" + id,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: stringified,
      },
      // 204 sans corps : l'instance à jour se relit par le GET (invalidé après la sauvegarde).
      () => Promise.resolve(undefined),
    ];
  },
  convertToDDI3: (data: unknown) => [
    "convert/ddi4-to-ddi3",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
    (res: Response) => res.text(),
  ],
  // Validation du DDI4 contre ddi-schema.json (côté back). Répond 400 `ApiError` quand la
  // PI n'est pas conforme : un `errors[]` par écart au schéma, rattaché au corps entier
  // (`field: "body"`). `buildCall` rejette avec ce corps.
  postValidateDdi4: (data: unknown) => [
    "validate",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
  ],
  getPhysicalCodeLists: (agencyId: string, physicalInstanceId: string) => [
    `physical-instance/${agencyId}/${physicalInstanceId}/codeslists`,
  ],
  getGroupCodeLists: (agencyId: string, groupId: string) => [
    `groups/${agencyId}/${groupId}/codes-list`,
  ],
  // Valeurs sentinelles (#1566)
  getGroupMissingCodeLists: (agencyId: string, groupId: string) => [
    `groups/${agencyId}/${groupId}/missing-codes-list`,
  ],
  getGroupMissingValuesRepresentations: (agencyId: string, groupId: string) => [
    `groups/${agencyId}/${groupId}/missing-values-representations`,
  ],
  getMissingValuesRepresentationUsers: (agencyId: string, id: string) => [
    `missing-values-representations/${agencyId}/${id}/users`,
  ],
  getCodeListUsers: (agencyId: string, id: string) => [`codes-list/${agencyId}/${id}/users`],
  getCategoryUsers: (agencyId: string, id: string) => [`category/${agencyId}/${id}/users`],
  // Réutilisation de variables (#1387) : le vivier = le VariableScheme de la StudyUnit, et les
  // variables utilisées par chaque PI de l'étude pour signaler celles qui sont partagées.
  getStudyUnitVariables: (agencyId: string, id: string) => [
    `study-units/${agencyId}/${id}/variables`,
  ],
  getStudyUnitVariableUsages: (agencyId: string, id: string) => [
    `study-units/${agencyId}/${id}/variable-usages`,
  ],
  // Réservé aux administrateurs (privilège ADMINISTRATION) ; 204 sans corps.
  evictCaches: () => ["cache", { method: "DELETE" }, () => Promise.resolve(undefined)],
  getMutualizedCodeLists: () => ["mutualized-codes-list"],
  getMutualizedCodeListCodes: (agencyId: string, id: string) => [
    `mutualized-codes-list/${agencyId}/${id}/codes`,
  ],
  getMutualizedCodeList: (agencyId: string, id: string) => [
    `mutualized-codes-list/${agencyId}/${id}`,
    {},
    // Le back renvoie 200 + corps VIDE quand la liste de codes n'existe pas
    // (ResponseEntity.ok().body(null)). On évite que res.json() échoue sur un corps
    // vide ("Unexpected end of JSON input") en renvoyant null dans ce cas.
    async (res: Response) => {
      const text = await res.text();
      return text ? JSON.parse(text) : null;
    },
  ],
};

export const DDIApi = buildApi("ddi", api) as any;
