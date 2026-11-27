import { QueryClientProvider } from "@tanstack/react-query";
import { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { useTranslation } from "react-i18next";

import { ApplicationTitle } from "@components/application-title";
import { BackToTop } from "@components/back-to-top";
import { MAIN_CONTENT_ID, SkipLink } from "@components/skip-link";

import { setAuthType } from "@sdk/build-api";
import { GeneralApi } from "@sdk/general-api";

import { getLang } from "@utils/dictionary";

import { AppContextProvider, type AppProperties } from "./packages/application/app-context";
import { GlobalErrorToast } from "./packages/application/global-error-toast";
import { appQueryClient } from "./packages/application/query-client";
import { Root } from "./packages/application/router";
import { createAppRouter } from "./packages/application/router/routes";
import { OidcInitializationGate } from "./packages/auth/create-oidc";
import { appI18n } from "./packages/i18n";
import "./packages/styles/main.css";

const ErrorBlock = () => {
  const { t } = useTranslation("translation", { i18n: appI18n });

  return (
    <div>
      <div className="container">
        <h1 className="text-center">{t("home.errorTitle")}</h1>
        <p className="text-center">{t("home.errorBody")}</p>
      </div>
    </div>
  );
};

/**
 * Données renvoyées par `GeneralApi.getInit()`. Sur le chemin d'erreur, l'API
 * n'a rien renvoyé : on rend la page d'erreur avec un état vide, d'où le
 * `Partial` et la conversion explicite plus bas — la page d'erreur ne lit
 * aucune de ces propriétés.
 */
type InitState = {
  authType: string;
  lg1: string;
  lg2: string;
  version: string;
} & AppProperties;

const renderApp = (page: ReactNode, initState: Partial<InitState>) => {
  const { authType, lg1, lg2, version, ...properties } = initState;

  setAuthType(authType);

  document.querySelector("html")!.setAttribute("lang", lg1 || getLang());

  const container = document.getElementById("root");
  const root = createRoot(container!);

  root.render(
    <OidcInitializationGate fallback="Checking authentication ⌛️">
      <QueryClientProvider client={appQueryClient}>
        <AppContextProvider
          lg1={lg1 ?? ""}
          lg2={lg2 ?? ""}
          version={version}
          properties={properties as AppProperties}
          authType={authType}
        >
          <SkipLink />
          <ApplicationTitle />
          <GlobalErrorToast />
          <main id={MAIN_CONTENT_ID} tabIndex={-1}>
            {page}
            <BackToTop />
          </main>
        </AppContextProvider>
      </QueryClientProvider>
    </OidcInitializationGate>,
  );
};

/**
 * `getInit` rejette déjà sur un statut HTTP en erreur ; le parsing est dans le même
 * `try` pour qu'un corps non JSON (page HTML d'un proxy) mène aussi à la page
 * d'erreur. Le rendu, lui, reste hors du `try` : une erreur de rendu n'est pas un
 * échec de l'initialisation.
 */
const loadInitState = async (): Promise<any> => {
  try {
    const response: Response = await GeneralApi.getInit();
    return await response.json();
  } catch {
    return undefined;
  }
};

// En fin de module : `renderApp` doit être initialisé quand l'exécution reprend
// après l'await.
const initState = await loadInitState();
if (initState === undefined) {
  renderApp(<ErrorBlock />, {});
} else {
  renderApp(<Root router={createAppRouter(initState.modules)} />, initState);
}
