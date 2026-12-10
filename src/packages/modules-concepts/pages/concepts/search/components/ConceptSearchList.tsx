import { ReactElement, useId } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { AdvancedSearchLayout } from "@components/advanced-search-layout";
import { AdvancedSearchCard } from "@components/advanced-search/fields";
import { CreatorsInput } from "@components/business/creators-input";
import { DatePicker } from "@components/date-picker";
import { DisseminationStatusInput } from "@components/dissemination-status/disseminationStatus";
import { ErrorBloc } from "@components/errors-bloc";
import { Pagination } from "@components/pagination";
import { Select } from "@components/select-rmes";
import { List } from "@components/ui/list-group";
import { SearchField, SearchTextField } from "@components/ui/search-field";

import { validateStateOptions } from "@model/ValidationState";

import { filterKeyDate, filterKeyDeburr } from "@utils/array-utils";
import { useTitle } from "@utils/hooks/useTitle";
import { useUrlQueryParameters } from "@utils/hooks/useUrlQueryParameters";

import { ExportButtons } from "../../../../components/ExportButtons";
import { ConceptForAdvancedSearch } from "../../../../types/concept";

const filterLabel = filterKeyDeburr(["label"]);
const filterAltLabel = filterKeyDeburr(["altLabel"]);
const filterDefinition = filterKeyDeburr(["definition"]);
const filterCreator = filterKeyDeburr(["creator"]);
const filterDisseminationStatus = filterKeyDeburr(["disseminationStatus"]);
const filterValidationStatus = filterKeyDeburr(["validationState"]);
const filterCreatedDate = filterKeyDate("created");
const filterModifiedDate = filterKeyDate("modified");

const defaultFormState = {
  label: "",
  altLabel: "",
  definition: "",
  creator: "",
  dateCreatedStart: "",
  dateCreatedEnd: "",
  dateModifiedStart: "",
  dateModifiedEnd: "",
  disseminationStatus: "",
  validationStatus: "",
};

const DateRangeField = ({
  label,
  transition,
  startLabel,
  endLabel,
  start,
  end,
  onStartChange,
  onEndChange,
}: Readonly<{
  label: string;
  transition: string;
  startLabel: string;
  endLabel: string;
  start: string;
  end: string;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
}>) => {
  const labelId = useId();

  return (
    <fieldset className="field col-12 md:col-6" aria-labelledby={labelId}>
      <label id={labelId}>{label}</label>
      <div className="flex align-items-center gap-2">
        <DatePicker
          className="flex-1"
          ariaLabel={startLabel}
          value={start}
          onChange={(value?: string) => onStartChange(value ?? "")}
        />
        <span className="white-space-nowrap">{transition}</span>
        <DatePicker
          className="flex-1"
          ariaLabel={endLabel}
          value={end}
          onChange={(value?: string) => onEndChange(value ?? "")}
        />
      </div>
    </fieldset>
  );
};

interface ConceptSearchListProps {
  conceptSearchList: ConceptForAdvancedSearch[];
  onExport: (ids: string[], type: string, withConcepts: boolean, lang?: "lg1" | "lg2") => void;
  /** Rejet du dernier export. */
  exportError?: unknown;
}

export const ConceptSearchList = ({
  conceptSearchList,
  onExport,
  exportError,
}: Readonly<ConceptSearchListProps>) => {
  const { t } = useTranslation();

  useTitle(`${t("concept.title")} - ${t("common.advancedSearch")}`);

  const { form, reset, handleChange } = useUrlQueryParameters(defaultFormState);

  const {
    label,
    altLabel,
    definition,
    creator,
    disseminationStatus,
    validationStatus,
    dateCreatedStart,
    dateCreatedEnd,
    dateModifiedStart,
    dateModifiedEnd,
  } = form;

  const hits: ConceptForAdvancedSearch[] = conceptSearchList
    .filter(filterLabel(label))
    .filter(filterAltLabel(altLabel))
    .filter(filterDefinition(definition))
    .filter(filterCreator(creator))
    .filter(filterDisseminationStatus(disseminationStatus))
    .filter(filterValidationStatus(validationStatus))
    .filter(filterCreatedDate(dateCreatedStart, dateCreatedEnd))
    .filter(filterModifiedDate(dateModifiedStart, dateModifiedEnd));

  const hitEls: ReactElement[] = hits.map(({ id, label }) => (
    <List.Item key={id}>
      <Link to={`/concepts/${id}`}>{label}</Link>
    </List.Item>
  ));

  return (
    <AdvancedSearchLayout
      title={t("concept.search.title")}
      backTo="/concepts"
      onReset={reset}
      actions={
        <ExportButtons
          exportHandler={(type, withConcepts, lang) =>
            onExport(
              hits.map(({ id }) => id),
              type,
              withConcepts,
              lang,
            )
          }
        />
      }
      results={hitEls}
      criteria={
        <>
          <ErrorBloc error={exportError} />
          <AdvancedSearchCard className="concept-search-form">
            <SearchTextField
              label={t("common.labelTitle")}
              value={label}
              onChange={(value) => handleChange("label", value)}
              placeholder={t("common.searchLabelPlaceholder")}
            />
            <SearchTextField
              label={t("concept.general.altLabelTitle")}
              value={altLabel}
              onChange={(value) => handleChange("altLabel", value)}
              placeholder={t("common.searchAltLabelPlaceholder")}
            />
            <SearchTextField
              label={t("concept.notes.conceptsDefinition")}
              value={definition}
              onChange={(value) => handleChange("definition", value)}
              placeholder={t("common.searchDefinitionPlaceholder")}
            />
            <div className="field col-12 md:col-4">
              <CreatorsInput
                mode="organization"
                value={creator}
                onChange={(value: string | string[]) => handleChange("creator", value as string)}
                required={false}
              />
            </div>
            <div className="field col-12 md:col-4">
              <DisseminationStatusInput
                value={disseminationStatus}
                handleChange={(option) => handleChange("disseminationStatus", option ?? "")}
              />
            </div>
            <SearchField label={t("common.validationStatusTitle")} col="col-12 md:col-4">
              {(id) => (
                <Select
                  inputId={id}
                  placeholder={t("common.validationStatusPlaceholder")}
                  value={
                    validateStateOptions.find(({ value }) => value === validationStatus)?.value ??
                    ""
                  }
                  options={validateStateOptions}
                  onChange={(value: string) => handleChange("validationStatus", value)}
                />
              )}
            </SearchField>
            <DateRangeField
              label={t("concept.dateMessage.creation")}
              transition={t("concept.dateMessage.transition")}
              startLabel={t("concept.dateMessage.creationStart")}
              endLabel={t("concept.dateMessage.creationEnd")}
              start={dateCreatedStart}
              end={dateCreatedEnd}
              onStartChange={(value) => handleChange("dateCreatedStart", value)}
              onEndChange={(value) => handleChange("dateCreatedEnd", value)}
            />
            <DateRangeField
              label={t("concept.dateMessage.update")}
              transition={t("concept.dateMessage.transition")}
              startLabel={t("concept.dateMessage.updateStart")}
              endLabel={t("concept.dateMessage.updateEnd")}
              start={dateModifiedStart}
              end={dateModifiedEnd}
              onStartChange={(value) => handleChange("dateModifiedStart", value)}
              onEndChange={(value) => handleChange("dateModifiedEnd", value)}
            />
          </AdvancedSearchCard>
        </>
      }
    >
      <Pagination itemEls={hitEls} />
    </AdvancedSearchLayout>
  );
};
