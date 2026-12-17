import { useTranslation } from "react-i18next";

import { InseeOrganization } from "@components/business/organizations/organizations";
import { CreationUpdateItems } from "@components/creation-update-items";
import { Row } from "@components/layout";
import { Note, SecondaryLanguageNote } from "@components/note";
import type { ValidationState } from "@components/status";
import { PublicationStatusItem } from "@components/status/PublicationStatusItem";

import { isEmpty } from "@utils/value-utils";

export interface CollectionAttribute {
  created?: string;
  modified?: string | null;
  creator?: string | string[];
  contributor?: string | string[] | null;
  validationState?: ValidationState;
  descriptionLg1?: string;
  descriptionLg2?: string;
}

interface CollectionGeneralProps {
  attr: CollectionAttribute;
  secondLang?: boolean;
}

type FieldName = "creator" | "contributor" | "validationState";

// Helper functions to render specific field types with type safety
const renderOrganizationField = (
  fieldName: "creator" | "contributor",
  label: string,
  value: string,
): React.JSX.Element => {
  return (
    <li key={fieldName}>
      {label}: <InseeOrganization creator={value} />
    </li>
  );
};

const renderValidationField = (
  fieldName: "validationState",
  label: string,
  value: ValidationState,
): React.JSX.Element => {
  return (
    <PublicationStatusItem
      key={fieldName}
      label={label}
      object={{ validationState: value }}
      gender="female"
    />
  );
};

// Main helper function with type guards
const renderFieldItem = (
  fieldName: FieldName,
  label: string,
  attr: CollectionAttribute,
): React.JSX.Element | null => {
  const value = attr[fieldName];

  if (isEmpty(value)) return null;

  switch (fieldName) {
    case "creator":
    case "contributor":
      return renderOrganizationField(fieldName, label, value as string);
    case "validationState":
      return renderValidationField(fieldName, label, value as ValidationState);
    default:
      // This should never happen due to FieldName type, but TypeScript needs this
      return null;
  }
};

export function CollectionGeneral({ attr, secondLang }: Readonly<CollectionGeneralProps>) {
  const { t } = useTranslation();

  const fields: readonly { name: FieldName; label: string }[] = [
    { name: "creator", label: t("common.creatorTitle") },
    { name: "contributor", label: t("collection.general.contributorTitle") },
    {
      name: "validationState",
      label: t("collection.general.isCollectionValidTitle"),
    },
  ] as const;

  return (
    <>
      <Row>
        <Note
          title={t("common.globalInformationsTitle")}
          alone={true}
          text={
            <ul>
              <CreationUpdateItems creation={attr.created} update={attr.modified} />
              {fields.map(({ name, label }) => renderFieldItem(name, label, attr))}
            </ul>
          }
        />
      </Row>
      {attr.descriptionLg1 && (
        <Row>
          <Note
            text={attr.descriptionLg1}
            title={t("common.descriptionTitle", {
              lng: "fr",
            })}
            alone={!secondLang}
          />
          {secondLang && (
            <SecondaryLanguageNote
              text={attr.descriptionLg2}
              title={t("common.descriptionTitle", {
                lng: "en",
              })}
              alone={false}
            />
          )}
        </Row>
      )}
    </>
  );
}
