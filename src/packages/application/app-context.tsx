import { createContext, PropsWithChildren, useContext, useState } from "react";

export type AppName =
  | "concepts"
  | "classifications"
  | "operations"
  | "structures"
  | "codelists"
  | "datasets"
  | "ddi";

export interface Module {
  identifier: AppName;
  /** Tuile du module sur la page d'accueil. */
  show: boolean;
  /** Accès aux pages du module par URL, y compris quand sa tuile est masquée. */
  directAccess: boolean;
}

export interface AppProperties {
  modules: Module[];
  defaultContributor: string;
  maxLengthScopeNote: string;
  extraMandatoryFields: string;
  defaultAgencyId: string;
  enableDevTools?: boolean;
  colecticaLangs?: string[];
  hiddenFields?: Record<string, string[]>;
}

interface AppContextTypes {
  lg1: string;
  lg2: string;
  version?: string;
  authType?: string;
  secondLang: {
    value: boolean;
    toggle: VoidFunction;
  };
  properties: AppProperties;
}

const AppContext = createContext<AppContextTypes | undefined>(undefined);

export const AppContextProvider = ({
  lg1,
  lg2,
  version,
  properties,
  children,
  authType,
}: PropsWithChildren<
  Pick<AppContextTypes, "lg1" | "lg2" | "version" | "properties" | "authType">
>) => {
  const [secondLang, setSecondLang] = useState(false);

  return (
    <AppContext.Provider
      value={{
        lg1,
        lg2,
        version,
        properties,
        authType,
        secondLang: {
          value: secondLang,
          toggle: () => setSecondLang((value) => !value),
        },
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = (): AppContextTypes => {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("The context AppContextTypes is not available.");
  }

  return context;
};

export type Locale = "lg1" | "lg2";

export const useLangAttribute = (locale?: Locale): string | undefined => {
  const context = useContext(AppContext);

  return locale ? context?.[locale] : undefined;
};
