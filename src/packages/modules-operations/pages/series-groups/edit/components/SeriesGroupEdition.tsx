import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ActionToolbar } from "@components/action-toolbar";
import { ContributorsInput } from "@components/business/contributors-input/contributors-input";
import { CreatorsInput } from "@components/business/creators-input";
import { CancelButton, SaveButton } from "@components/buttons/buttons-with-icons";
import { ClientSideError, ErrorBloc, GlobalClientSideErrorBloc } from "@components/errors-bloc";
import { TextInput } from "@components/form/input";
import { LabelRequired } from "@components/label-required";
import { Row } from "@components/layout";
import { Saving } from "@components/loading";
import { PageTitleBlock } from "@components/page-title-block";
import { PickList } from "@components/ui/pick-list";

import { SeriesGroup, SeriesGroupPayload } from "@model/operations/series-group";

import { OperationsApi } from "@sdk/operations-api";

import { toFormErrors } from "@utils/api-errors";
import { useInvalidateSeries } from "@utils/hooks/series";

import { useInvalidateSeriesGroups } from "../../../../hooks/useSeriesGroups";
import { validate } from "../validation";

const FIELDS_WITH_ERROR_SLOT = ["id", "prefLabelLg1", "creator"];

interface SeriesItem {
  id: string;
  label: string;
}

interface SeriesGroupEditionProps {
  group?: SeriesGroup;
  series: SeriesItem[];
  goBack: (url: string, replace?: boolean) => void;
}

interface ClientSideErrors {
  errorMessage: string[];
  fields?: Record<string, string>;
}

const toPayload = (group?: SeriesGroup): SeriesGroupPayload => ({
  id: "",
  prefLabelLg1: "",
  prefLabelLg2: "",
  descriptionLg1: "",
  descriptionLg2: "",
  contributor: [],
  ...group,
  series: (group?.series ?? []).map((member) => member.id),
});

const NO_ERRORS: ClientSideErrors = { errorMessage: [] };

export const SeriesGroupEdition = ({
  group: initialGroup,
  series,
  goBack,
}: Readonly<SeriesGroupEditionProps>) => {
  const { t } = useTranslation();

  const invalidateSeriesGroups = useInvalidateSeriesGroups();

  const invalidateSeries = useInvalidateSeries();

  const isCreation = !initialGroup;

  const [group, setGroup] = useState<SeriesGroupPayload>(() => toPayload(initialGroup));

  const [clientSideErrors, setClientSideErrors] = useState<ClientSideErrors>(NO_ERRORS);

  const [saveAttempted, setSaveAttempted] = useState(false);

  const [serverSideError, setServerSideError] = useState<unknown>("");

  const [saving, setSaving] = useState(false);

  const change = (update: Partial<SeriesGroupPayload>) => {
    const next = { ...group, ...update };
    setGroup(next);
    setServerSideError("");
    setClientSideErrors(saveAttempted ? validate(next) : NO_ERRORS);
  };

  const onSubmit = () => {
    const errors = validate(group);
    if (errors.errorMessage.length > 0) {
      setSaveAttempted(true);
      setClientSideErrors(errors);
      return;
    }
    setSaving(true);
    const method = isCreation ? "createSeriesGroup" : "updateSeriesGroup";
    return OperationsApi[method](group).then(
      async (id: string = group.id) => {
        await Promise.all([invalidateSeriesGroups(), invalidateSeries()]);
        goBack(`/operations/series-group/${id}`, isCreation);
      },
      (err: unknown) => {
        const formErrors = toFormErrors(err, FIELDS_WITH_ERROR_SLOT);
        if (formErrors.clientSideErrors) {
          setSaveAttempted(true);
          setClientSideErrors(formErrors.clientSideErrors);
        }
        setServerSideError(formErrors.serverSideError);
        setSaving(false);
      },
    );
  };

  if (saving) return <Saving />;

  const selectedIds = new Set(group.series);
  const available = series.filter(({ id }) => !selectedIds.has(id));
  const selected = group.series.map(
    (id) => series.find((item) => item.id === id) ?? { id, label: id },
  );

  return (
    <div className="container editor-container">
      {!isCreation && (
        <PageTitleBlock titleLg1={initialGroup.prefLabelLg1} titleLg2={initialGroup.prefLabelLg2} />
      )}
      <ActionToolbar>
        <CancelButton action={() => goBack("/operations/series-groups")} />
        <SaveButton action={onSubmit} disabled={clientSideErrors.errorMessage.length > 0} />
      </ActionToolbar>
      {saveAttempted && (
        <GlobalClientSideErrorBloc clientSideErrors={clientSideErrors.errorMessage} />
      )}
      <ErrorBloc error={serverSideError} />
      <form>
        <Row>
          <div className="col-12 bauhaus-form-group">
            <LabelRequired htmlFor="id">
              {t("seriesGroups.identifier", { lng: "fr" })}
            </LabelRequired>
            <TextInput
              id="id"
              value={group.id}
              disabled={!isCreation}
              onChange={(e) => change({ id: e.target.value })}
              aria-invalid={!!clientSideErrors.fields?.id}
              aria-describedby={clientSideErrors.fields?.id ? "id-error" : undefined}
            />
            <ClientSideError id="id-error" error={clientSideErrors.fields?.id} />
          </div>
        </Row>
        <Row>
          <div className="col-12 lg:col-6 bauhaus-form-group">
            <LabelRequired htmlFor="prefLabelLg1">
              {t("seriesGroups.label", { lng: "fr" })}
            </LabelRequired>
            <TextInput
              id="prefLabelLg1"
              value={group.prefLabelLg1}
              onChange={(e) => change({ prefLabelLg1: e.target.value })}
              aria-invalid={!!clientSideErrors.fields?.prefLabelLg1}
              aria-describedby={
                clientSideErrors.fields?.prefLabelLg1 ? "prefLabelLg1-error" : undefined
              }
            />
            <ClientSideError
              id="prefLabelLg1-error"
              error={clientSideErrors.fields?.prefLabelLg1}
            />
          </div>
          <div className="col-12 lg:col-6 bauhaus-form-group">
            <label htmlFor="prefLabelLg2">{t("seriesGroups.label", { lng: "en" })}</label>
            <TextInput
              id="prefLabelLg2"
              value={group.prefLabelLg2}
              onChange={(e) => change({ prefLabelLg2: e.target.value })}
            />
          </div>
        </Row>
        <Row>
          <div className="col-12 bauhaus-form-group">
            <CreatorsInput
              mode="organization"
              value={group.creator ?? ""}
              onChange={(value) => change({ creator: value as string })}
            />
            <ClientSideError id="creator-error" error={clientSideErrors.fields?.creator} />
          </div>
        </Row>
        <Row>
          <div className="col-12 bauhaus-form-group">
            <ContributorsInput
              multi
              mode="organization"
              value={group.contributor ?? []}
              onChange={(value) => change({ contributor: value as string[] })}
            />
          </div>
        </Row>
        <Row>
          <div className="col-12 lg:col-6 bauhaus-form-group">
            <label htmlFor="descriptionLg1">{t("seriesGroups.description", { lng: "fr" })}</label>
            <TextInput
              id="descriptionLg1"
              value={group.descriptionLg1}
              onChange={(e) => change({ descriptionLg1: e.target.value })}
            />
          </div>
          <div className="col-12 lg:col-6 bauhaus-form-group">
            <label htmlFor="descriptionLg2">{t("seriesGroups.description", { lng: "en" })}</label>
            <TextInput
              id="descriptionLg2"
              value={group.descriptionLg2}
              onChange={(e) => change({ descriptionLg2: e.target.value })}
            />
          </div>
        </Row>
        <PickList
          dataKey="id"
          source={available}
          target={selected}
          onChange={(event) =>
            change({ series: (event.target as SeriesItem[]).map((item) => item.id) })
          }
          itemTemplate={(item: SeriesItem) => item.label}
          sourceHeader={t("seriesGroups.availableSeries", { size: available.length })}
          targetHeader={t("seriesGroups.selectedSeries", { size: selected.length })}
          filter
          filterBy="label"
          showSourceControls={false}
          showTargetControls={false}
          sourceStyle={{ height: "20rem" }}
          targetStyle={{ height: "20rem" }}
        />
      </form>
    </div>
  );
};
