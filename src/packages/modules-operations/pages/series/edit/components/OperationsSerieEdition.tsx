import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { ActionToolbar } from "@components/action-toolbar";
import { CreatorsInput } from "@components/business/creators-input";
import { OrganizationInput } from "@components/business/stamps-input/stamps-input";
import { ThemesSelect } from "@components/business/themes";
import { CancelButton, SaveButton } from "@components/buttons/buttons-with-icons";
import { ClientSideError, ErrorBloc, GlobalClientSideErrorBloc } from "@components/errors-bloc";
import { TextInput } from "@components/form/input";
import { LabelRequired } from "@components/label-required";
import { Row } from "@components/layout";
import { Saving } from "@components/loading";
import { PageTitleBlock } from "@components/page-title-block";
import { MDEditor } from "@components/rich-editor/react-md-editor";
import { Select } from "@components/select-rmes";

import { Codelist } from "@model/Codelist";
import { FamilyHome } from "@model/operations/family";
import { OperationsLink } from "@model/operations/operations-link";
import { SeriesGroupHome } from "@model/operations/series-group";
import { Organization } from "@model/organization";
import { Option } from "@model/SelectOption";

import { OperationsApi } from "@sdk/operations-api";

import { toFormErrors } from "@utils/api-errors";
import { useInvalidateOperations } from "@utils/hooks/operations";
import { useInvalidateSeries } from "@utils/hooks/series";
import * as ItemToSelectModel from "@utils/item-to-select-model";

import { CL_FREQ, CL_SOURCE_CATEGORY } from "../../../../../constants/code-lists";
import { PublishersInput } from "../../../../components/PublishersInput";
import { useInvalidateIndicators } from "../../../../hooks/useIndicators";
import { useInvalidateSeriesGroups } from "../../../../hooks/useSeriesGroups";
import { validate } from "../validation";

/**
 * Série telle que manipulée par ce formulaire : les listes de liens
 * (`replaces`, `isReplacedBy`, `seeAlso`, `generate`) et les organizations
 * (`publishers`, `contributors`, `dataCollectors`) sont posées par le back
 * sous forme d'objets liés, et remplacées par de simples identifiants juste
 * avant l'envoi (voir la variable locale `serie` dans le composant).
 */
export interface SerieEditItem {
  id: string;
  prefLabelLg1?: string;
  prefLabelLg2?: string;
  altLabelLg1?: string;
  altLabelLg2?: string;
  abstractLg1?: string;
  abstractLg2?: string;
  historyNoteLg1?: string;
  historyNoteLg2?: string;
  accrualPeriodicityList?: string;
  typeList?: string;
  typeCode?: string;
  accrualPeriodicityCode?: string;
  family?: { id: string };
  creators?: string[];
  publishers?: { id: string }[];
  contributors?: { id: string }[];
  dataCollectors?: { id: string }[];
  replaces?: OperationsLink[];
  isReplacedBy?: OperationsLink[];
  seeAlso?: OperationsLink[];
  generate?: OperationsLink[];
  /** IRI des thèmes, enregistrés en `dcterms:subject`. */
  themes?: string[];
}

/** Champs dont une erreur de validation du back s'affiche à côté de la saisie. */
const FIELDS_WITH_ERROR_SLOT = [
  "family",
  "prefLabelLg1",
  "prefLabelLg2",
  "typeCode",
  "accrualPeriodicityCode",
  "creators",
];

export interface SeriesOrIndicatorItem {
  id: string;
  label: string;
}

interface ClientSideErrors {
  errorMessage?: string[];
  fields?: Record<string, string>;
}

interface OperationsSerieEditionTypes {
  id?: string;
  serie: Partial<SerieEditItem>;
  categories: Codelist;
  organizations?: Organization[];
  series?: SeriesOrIndicatorItem[];
  families: FamilyHome[];
  indicators?: SeriesOrIndicatorItem[];
  seriesGroups?: SeriesGroupHome[];
  initialSeriesGroups?: string[];
  frequencies: Codelist;
  goBack: (url: string, replace?: boolean) => void;
  extraMandatoryFields: string[];
}

interface State {
  serverSideError: unknown;
  clientSideErrors: ClientSideErrors;
  submitting: boolean;
  /** Une tentative d'enregistrement a échoué à la validation : chaque saisie revalide le formulaire. */
  saveAttempted: boolean;
  saving: boolean;
  serie: SerieEditItem;
  seriesGroups: string[];
}

const defaultSerie: Partial<SerieEditItem> = {
  id: "",
  prefLabelLg1: "",
  prefLabelLg2: "",
  altLabelLg1: "",
  altLabelLg2: "",
  abstractLg1: "",
  abstractLg2: "",
  historyNoteLg1: "",
  historyNoteLg2: "",
  accrualPeriodicityList: CL_FREQ,
  typeList: CL_SOURCE_CATEGORY,
};

const setInitialState = (props: Readonly<OperationsSerieEditionTypes>): State => ({
  serverSideError: "",
  clientSideErrors: {},
  submitting: false,
  saveAttempted: false,
  saving: false,
  serie: {
    ...defaultSerie,
    ...props.serie,
  } as SerieEditItem,
  seriesGroups: props.initialSeriesGroups ?? [],
});

const NO_GROUPS: string[] = [];

const sameGroups = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

export const OperationsSerieEdition = ({
  indicators = [],
  series = [],
  seriesGroups = [],
  ...props
}: Readonly<OperationsSerieEditionTypes>) => {
  const { t } = useTranslation();

  const [state, setState] = useState<State>(() =>
    setInitialState({ ...props, indicators, series }),
  );

  // Une fiche d'indicateur affiche le libellé des séries qui le produisent.
  const invalidateIndicators = useInvalidateIndicators();

  const invalidateSeries = useInvalidateSeries();

  // Une fiche d'opération affiche le libellé de sa série.
  const invalidateOperations = useInvalidateOperations();

  const invalidateSeriesGroups = useInvalidateSeriesGroups();

  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setState(setInitialState({ ...props, indicators, series }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.serie.id]);

  const onChange = (e: { target: { id: string; value: any } }) => {
    let override: Record<string, unknown> = {
      [e.target.id]: e.target.value,
    };
    if (e.target.id === "idFamily") {
      override = {
        family: {
          id: e.target.value,
        },
      };
    }
    setState((state) => {
      const serie = {
        ...state.serie,
        ...override,
      };
      return {
        ...state,
        serverSideError: "",
        submitting: true,
        clientSideErrors: state.saveAttempted
          ? validate(props.extraMandatoryFields)(serie)
          : { ...state.clientSideErrors, errorMessage: [] },
        serie,
      };
    });
  };

  const onSubmit = () => {
    const clientSideErrors = validate(props.extraMandatoryFields)(state.serie);
    if (clientSideErrors.errorMessage?.length > 0) {
      setState((state) => ({
        ...state,
        submitting: true,
        saveAttempted: true,
        clientSideErrors,
      }));
    } else {
      setState((state) => ({ ...state, saving: true }));
      const isCreation = !state.serie.id;
      const method = isCreation ? "postSeries" : "putSeries";
      // Pas de retour au formulaire après un succès : la navigation de goBack est asynchrone,
      // le formulaire réapparaîtrait le temps qu'elle aboutisse.
      const initialGroups = props.initialSeriesGroups ?? NO_GROUPS;
      return OperationsApi[method](state.serie)
        .then(async (id: string = state.serie.id) => {
          if (!sameGroups(initialGroups, state.seriesGroups)) {
            await OperationsApi.putGroupsOfSeries(id, state.seriesGroups);
          }
          return id;
        })
        .then(
          async (id: string) => {
            await Promise.all([
              invalidateSeries(),
              invalidateIndicators(),
              invalidateOperations(),
              invalidateSeriesGroups(),
            ]);
            props.goBack(`/operations/series/${id}`, isCreation);
          },
          (err: unknown) => {
            const { clientSideErrors, serverSideError } = toFormErrors(err, FIELDS_WITH_ERROR_SLOT);
            setState((state) => ({
              ...state,
              saving: false,
              ...(clientSideErrors && { submitting: true, clientSideErrors }),
              serverSideError,
            }));
          },
        );
    }
  };

  if (state.saving) return <Saving />;

  const { frequencies, categories, goBack } = props;

  const serie = {
    ...state.serie,
    seeAlso: (state.serie.seeAlso || []).map((link) => link.id),
    contributors: (state.serie.contributors || []).map((link) => link.id),
    dataCollectors: (state.serie.dataCollectors || []).map((link) => link.id),
    publishers: (state.serie.publishers || []).map((publisher) => publisher.id),
    replaces: (state.serie.replaces || []).map((link) => link.id),
    replacedBy: (state.serie.isReplacedBy || []).map((link) => link.id),
    generate: (state.serie.generate || []).map((link) => link.id),
  };

  const familiesOptions = props.families.map((s) => {
    return { value: s.id, label: s.label };
  });

  const family = serie.family || { id: "" };

  const isEditing = !!serie.id;

  const seriesOptions = ItemToSelectModel.toSelectModel(
    series.filter((s) => s.id !== serie.id),
    "series",
  );

  const indicatorsOptions = ItemToSelectModel.toSelectModel(indicators, "indicator");

  // `toSelectModel`/`mergedItemsToSelectModels` type their `type` field as
  // `string | undefined` since the parameter is optional, even though it is
  // always given a literal here; the actual runtime shape does satisfy `Option`.
  const seriesAndIndicatorsOptions = ItemToSelectModel.mergedItemsToSelectModels(
    indicatorsOptions as { type: string; label: string }[],
    seriesOptions as { type: string; label: string }[],
  ) as unknown as Option[];

  const isMandatoryField = (fieldName: string) => props.extraMandatoryFields.includes(fieldName);

  const seriesGroupsOptions = seriesGroups.map(({ id, label }) => ({ value: id, label }));

  return (
    <div className="container editor-container">
      {isEditing && (
        <PageTitleBlock titleLg1={props.serie.prefLabelLg1} titleLg2={props.serie.prefLabelLg2} />
      )}
      <ActionToolbar>
        <CancelButton action={() => goBack("/operations/series")} />
        <SaveButton
          action={onSubmit}
          disabled={(state.clientSideErrors.errorMessage?.length ?? 0) > 0}
        />
      </ActionToolbar>
      {state.submitting && state.clientSideErrors && (
        <GlobalClientSideErrorBloc clientSideErrors={state.clientSideErrors.errorMessage} />
      )}
      <ErrorBloc error={state.serverSideError} />
      <form>
        {!isEditing && (
          <Row>
            <div className="bauhaus-form-group col-12">
              <LabelRequired>{t("common.familyTitle")}</LabelRequired>
              <Select
                placeholder={t("common.familiesTitle")}
                value={family.id}
                options={familiesOptions}
                onChange={(value) =>
                  onChange({
                    target: { value, id: "idFamily" },
                  })
                }
              />
              <ClientSideError
                id="family-error"
                error={state.clientSideErrors?.fields?.family}
              ></ClientSideError>
            </div>
          </Row>
        )}
        <Row>
          <div className="bauhaus-form-group col-12 lg:col-6">
            <LabelRequired htmlFor="prefLabelLg1">{t("common.title", { lng: "fr" })}</LabelRequired>
            <TextInput
              id="prefLabelLg1"
              value={serie.prefLabelLg1}
              onChange={onChange}
              aria-invalid={!!state.clientSideErrors.fields?.prefLabelLg1}
              aria-describedby={
                state.clientSideErrors.fields?.prefLabelLg1 ? "prefLabelLg1-error" : undefined
              }
            />
            <ClientSideError
              id="prefLabelLg1-error"
              error={state.clientSideErrors?.fields?.prefLabelLg1}
            ></ClientSideError>
          </div>
          <div className="bauhaus-form-group col-12 lg:col-6">
            <LabelRequired htmlFor="prefLabelLg2">{t("common.title", { lng: "en" })}</LabelRequired>
            <TextInput
              id="prefLabelLg2"
              value={serie.prefLabelLg2}
              onChange={onChange}
              aria-invalid={!!state.clientSideErrors.fields?.prefLabelLg2}
              aria-describedby={
                state.clientSideErrors.fields?.prefLabelLg2 ? "prefLabelLg2-error" : undefined
              }
            />
            <ClientSideError
              id="prefLabelLg2-error"
              error={state.clientSideErrors?.fields?.prefLabelLg2}
            ></ClientSideError>
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12 lg:col-6">
            <label htmlFor="altLabelLg1">{t("app.altLabel", { lng: "fr" })}</label>
            <TextInput id="altLabelLg1" value={serie.altLabelLg1} onChange={onChange} />
          </div>
          <div className="bauhaus-form-group col-12 lg:col-6">
            <label htmlFor="altLabel2">{t("app.altLabel", { lng: "en" })}</label>
            <TextInput id="altLabelLg2" value={serie.altLabelLg2} onChange={onChange} />
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12 lg:col-6">
            <label htmlFor="abstractLg1">{t("common.summary", { lng: "fr" })}</label>
            <MDEditor
              text={serie.abstractLg1 ?? ""}
              handleChange={(value) =>
                onChange({ target: { value: value ?? "", id: "abstractLg1" } })
              }
              textareaProps={{ id: "abstractLg1" }}
            />
          </div>
          <div className="bauhaus-form-group col-12 lg:col-6">
            <label htmlFor="abstractLg2">{t("common.summary", { lng: "en" })}</label>
            <MDEditor
              text={serie.abstractLg2 ?? ""}
              handleChange={(value) =>
                onChange({ target: { value: value ?? "", id: "abstractLg2" } })
              }
              textareaProps={{ id: "abstractLg2" }}
            />
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12 lg:col-6">
            <label htmlFor="historyNoteLg1">{t("common.history", { lng: "fr" })}</label>
            <MDEditor
              text={serie.historyNoteLg1 ?? ""}
              handleChange={(value) =>
                onChange({ target: { value: value ?? "", id: "historyNoteLg1" } })
              }
              textareaProps={{ id: "historyNoteLg1" }}
            />
          </div>
          <div className="bauhaus-form-group col-12 lg:col-6">
            <label htmlFor="historyNoteLg2">{t("common.history", { lng: "en" })}</label>
            <MDEditor
              text={serie.historyNoteLg2 ?? ""}
              handleChange={(value) =>
                onChange({ target: { value: value ?? "", id: "historyNoteLg2" } })
              }
              textareaProps={{ id: "historyNoteLg2" }}
            />
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12">
            {isMandatoryField("typeCode") ? (
              <LabelRequired htmlFor="typeCode">
                {t("common.operationType", { lng: "fr" })}
              </LabelRequired>
            ) : (
              <label htmlFor="typeCode" className="w-100">
                {t("common.operationType", { lng: "fr" })}
              </label>
            )}
            <Select
              placeholder=""
              value={serie.typeCode}
              options={categories?.codes?.map((cat) => {
                return { value: cat.code, label: cat.labelLg1 };
              })}
              onChange={(value) =>
                onChange({
                  target: { value, id: "typeCode" },
                })
              }
            />
            <ClientSideError
              id="typeCode-error"
              error={state.clientSideErrors?.fields?.typeCode}
            ></ClientSideError>
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12">
            {isMandatoryField("accrualPeriodicityCode") ? (
              <LabelRequired htmlFor="accrualPeriodicityCode">
                {t("common.dataCollectFrequency", { lng: "fr" })}
              </LabelRequired>
            ) : (
              <label htmlFor="accrualPeriodicityCode" className="w-100">
                {t("common.dataCollectFrequency", { lng: "fr" })}
              </label>
            )}
            <Select
              placeholder=""
              value={serie.accrualPeriodicityCode}
              options={frequencies?.codes?.map((cat) => {
                return { value: cat.code, label: cat.labelLg1 };
              })}
              onChange={(value) =>
                onChange({
                  target: { value, id: "accrualPeriodicityCode" },
                })
              }
            />
            <ClientSideError
              id="accrualPeriodicityCode-error"
              error={state.clientSideErrors?.fields?.accrualPeriodicityCode}
            ></ClientSideError>
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12">
            <ThemesSelect
              label={t("common.themes", { lng: "fr" })}
              value={serie.themes}
              onChange={(value) => onChange({ target: { value, id: "themes" } })}
            />
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12">
            <PublishersInput
              value={serie.publishers}
              required={false}
              onChange={(value) =>
                onChange({
                  target: {
                    value: (Array.isArray(value) ? value : []).map((v) => ({
                      id: v,
                    })),
                    id: "publishers",
                  },
                })
              }
            />
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12">
            <OrganizationInput
              multi
              required={false}
              lang="first"
              labelSingle={t("common.stakeholders", {
                lng: "fr",
              })}
              labelMulti={t("common.stakeholders", {
                lng: "fr",
              })}
              value={serie.contributors}
              onChange={(value) =>
                onChange({
                  target: {
                    value: (Array.isArray(value) ? value : []).map((v) => ({
                      id: v,
                    })),
                    id: "contributors",
                  },
                })
              }
            />
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12">
            <OrganizationInput
              multi
              required={false}
              lang="first"
              labelSingle={t("common.dataCollector", {
                lng: "fr",
              })}
              labelMulti={t("common.dataCollector", {
                lng: "fr",
              })}
              value={serie.dataCollectors}
              onChange={(value) =>
                onChange({
                  target: {
                    value: (Array.isArray(value) ? value : []).map((v) => ({
                      id: v,
                    })),
                    id: "dataCollectors",
                  },
                })
              }
            />
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12">
            <CreatorsInput
              mode="organization"
              value={serie.creators ?? []}
              onChange={(value) =>
                onChange({
                  target: {
                    value,
                    id: "creators",
                  },
                })
              }
              multi
            />
            <ClientSideError
              id="creators-error"
              error={state.clientSideErrors?.fields?.creators}
            ></ClientSideError>
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12">
            <label htmlFor="seriesGroups" className="w-100">
              {t("common.seriesGroupsTitle", { lng: "fr" })}
              <Select
                placeholder=""
                value={state.seriesGroups}
                options={seriesGroupsOptions}
                onChange={(value: string[]) =>
                  setState((state) => ({ ...state, seriesGroups: value ?? [] }))
                }
                multi
              />
            </label>
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12">
            <label htmlFor="replaces" className="w-100">
              {t("common.replaces", { lng: "fr" })}
              <Select
                placeholder=""
                value={serie.replaces}
                options={seriesOptions}
                onChange={(value) =>
                  onChange({
                    target: {
                      value: value.map((v: string) => {
                        return { id: v, type: "series" };
                      }),
                      id: "replaces",
                    },
                  })
                }
                multi
              />
            </label>
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12">
            <label htmlFor="replacedBy" className="w-100">
              {t("common.replacedBy", { lng: "fr" })}
              <Select
                placeholder=""
                value={serie.replacedBy}
                options={seriesOptions}
                onChange={(value) =>
                  onChange({
                    target: {
                      value: value.map((v: string) => {
                        return { id: v, type: "series" };
                      }),
                      id: "isReplacedBy",
                    },
                  })
                }
                multi
              />
            </label>
          </div>
        </Row>
        <Row>
          <div className="bauhaus-form-group col-12">
            <label htmlFor="seeAlso" className="w-100">
              {t("common.seeAlso", { lng: "fr" })}
              <Select
                placeholder=""
                value={serie.seeAlso}
                options={seriesAndIndicatorsOptions}
                onChange={(value) =>
                  onChange({
                    target: {
                      value: value.map((v: string) => {
                        return {
                          id: v,
                          type: indicatorsOptions.some((option) => option.value === v)
                            ? "indicator"
                            : "series",
                        };
                      }),
                      id: "seeAlso",
                    },
                  })
                }
                multi
              />
            </label>
          </div>
        </Row>
      </form>
    </div>
  );
};
