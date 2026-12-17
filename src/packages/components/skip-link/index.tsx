import { PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";

import { componentsI18n } from "../i18n";
import "./skip-link.css";

export const MAIN_CONTENT_ID = "main-content";

export const SkipLink = () => {
  const { t } = useTranslation("translation", { i18n: componentsI18n });

  return (
    <a className="skip-link" href={`#${MAIN_CONTENT_ID}`}>
      {t("skipLink")}
    </a>
  );
};

export const MainContent = ({ children }: PropsWithChildren) => (
  <main id={MAIN_CONTENT_ID} tabIndex={-1}>
    {children}
  </main>
);
