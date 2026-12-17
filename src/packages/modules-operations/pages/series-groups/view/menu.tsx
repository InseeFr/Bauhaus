import { ActionToolbar } from "@components/action-toolbar";
import { ReturnButton, UpdateButton } from "@components/buttons/buttons-with-icons";
import { ValidationButton } from "@components/validationButton";

import { SeriesGroup } from "@model/operations/series-group";

import { useGoBack } from "@utils/hooks/useGoBack";

import { HasAccess } from "../../../../auth/components/auth";

interface MenuTypes {
  group: SeriesGroup;
  publish: VoidFunction;
}

export const Menu = ({ group, publish }: Readonly<MenuTypes>) => {
  const goBack = useGoBack();

  const contributors = group.contributor ?? [];

  return (
    <ActionToolbar>
      <ReturnButton action={() => goBack("/operations/series-groups")} />
      <HasAccess module="OPERATION_SERIES_GROUP" privilege="PUBLISH" stamps={contributors}>
        <ValidationButton object={group} callback={publish} />
      </HasAccess>
      <HasAccess module="OPERATION_SERIES_GROUP" privilege="UPDATE" stamps={contributors}>
        <UpdateButton action={`/operations/series-group/${group.id}/modify`} />
      </HasAccess>
    </ActionToolbar>
  );
};
