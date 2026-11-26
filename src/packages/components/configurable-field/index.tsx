import { createContext, type PropsWithChildren, useContext } from "react";

import { useAppContext } from "../../application/app-context";

const FieldPolicyContext = createContext<string | undefined>(undefined);

export const FieldPolicyProvider = ({ form, children }: PropsWithChildren<{ form: string }>) => (
  <FieldPolicyContext.Provider value={form}>{children}</FieldPolicyContext.Provider>
);

export const useHiddenFields = (form?: string) => {
  const { properties } = useAppContext();
  const enclosingForm = useContext(FieldPolicyContext);
  const formKey = form ?? enclosingForm;
  const hidden = (formKey && properties.hiddenFields?.[formKey]) || [];
  return (field: string) => hidden.includes(field);
};

interface ConfigurableFieldProps {
  form?: string;
  name: string;
}

export const ConfigurableField = ({
  form,
  name,
  children,
}: PropsWithChildren<ConfigurableFieldProps>) => {
  const isHidden = useHiddenFields(form);
  return isHidden(name) ? null : <>{children}</>;
};
