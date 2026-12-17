import { ValidationState } from "@components/status";

export interface SeriesGroupMember {
  id: string;
  labelLg1?: string;
  labelLg2?: string;
}

export interface SeriesGroup {
  id: string;
  prefLabelLg1: string;
  prefLabelLg2?: string;
  descriptionLg1?: string;
  descriptionLg2?: string;
  creator?: string;
  contributor?: string[];
  validationState?: ValidationState;
  created?: string;
  modified?: string;
  series: SeriesGroupMember[];
}

export type SeriesGroupPayload = Omit<SeriesGroup, "series"> & { series: string[] };

export interface SeriesGroupHome {
  id: string;
  label: string;
}
