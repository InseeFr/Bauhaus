import type {
  CodeRepresentation,
  DateTimeRepresentation,
  NumericRepresentation,
  TextRepresentation,
  ValueRepresentation,
  VariableRepresentation,
} from "./api";

export interface Representations {
  code?: CodeRepresentation;
  numeric?: NumericRepresentation;
  dateTime?: DateTimeRepresentation;
  text?: TextRepresentation;
}

export const toValueRepresentation = ({
  code,
  numeric,
  dateTime,
  text,
}: Representations): ValueRepresentation | undefined => {
  if (code) return { $type: "CodeRepresentationBaseType", ...code };
  if (numeric) return { $type: "NumericRepresentationBaseType", ...numeric };
  if (dateTime) return { $type: "DateTimeRepresentationBaseType", ...dateTime };
  if (text) return { $type: "TextRepresentationBaseType", ...text };
  return undefined;
};

export const representationsOf = (
  variableRepresentation: VariableRepresentation | undefined,
): Representations => {
  const valueRepresentation = variableRepresentation?.ValueRepresentation;
  switch (valueRepresentation?.$type) {
    case "CodeRepresentationBaseType": {
      const { $type: _, ...code } = valueRepresentation;
      return { code };
    }
    case "NumericRepresentationBaseType": {
      const { $type: _, ...numeric } = valueRepresentation;
      return { numeric };
    }
    case "DateTimeRepresentationBaseType": {
      const { $type: _, ...dateTime } = valueRepresentation;
      return { dateTime };
    }
    case "TextRepresentationBaseType": {
      const { $type: _, ...text } = valueRepresentation;
      return { text };
    }
    default:
      return {};
  }
};
