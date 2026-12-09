import { useTranslation } from "react-i18next";

import { componentsI18n } from "../i18n";
import "./index.css";

export const ApplicationTitle = () => {
  const { t } = useTranslation("translation", { i18n: componentsI18n });

  return (
    <header className="application-title">
      <h1>
        <img src="/img/logo.svg" alt="" />
        <span className="application-title-text">{t("welcome")}</span>
      </h1>
    </header>
  );
};
