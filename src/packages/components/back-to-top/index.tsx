import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { componentsI18n } from "../i18n";
import "./index.css";

const className = "sticky-top";

interface BackToTopTypes {
  label?: string;
}

export function BackToTop({ label }: Readonly<BackToTopTypes>) {
  const { t } = useTranslation("translation", { i18n: componentsI18n });

  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 100);
    document.addEventListener("scroll", onScroll);
    return () => document.removeEventListener("scroll", onScroll);
  }, []);

  const clickHandler = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }, []);

  const text = t("backToTop") || label;

  return (
    <button
      type="button"
      onClick={clickHandler}
      className={visible ? `${className} block` : className}
    >
      <span className="pi pi-chevron-up" />
      <span className="sticky-text">{text}</span>
    </button>
  );
}
