import { fireEvent, screen, within } from "@testing-library/react";
import { useLocation } from "react-router";
import { Mock, vi } from "vitest";

import { useOidc } from "../../auth/create-oidc";
import { appI18n } from "../../i18n";
import { expectNoBootstrapClass } from "../../tests/bootstrap-classes.testing";
import { renderWithAppContext } from "../../tests/render";
import { useAppContext } from "../app-context";

import { RBACLink } from ".";

vi.mock("../../auth/create-oidc", async () => {
  return {
    useOidc: vi.fn(),
  };
});

vi.mock("react-router", async () => {
  const originalModule = await vi.importActual("react-router");
  return {
    ...originalModule,
    useLocation: vi.fn(),
  };
});

vi.mock("../app-context", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../app-context")>();
  return {
    ...actual,
    useAppContext: vi.fn(),
  };
});

vi.stubEnv("VITE_NAME", "TestApp");
vi.stubEnv("VITE_VERSION", "1.0.0");

describe("RBACLink Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ne pose aucune classe Bootstrap dans le pied de page", () => {
    (useLocation as Mock).mockReturnValue({ pathname: "/" });
    (useOidc as Mock).mockReturnValue({ isUserLoggedIn: true });
    (useAppContext as Mock).mockReturnValue({ version: "2.0.0" });

    renderWithAppContext(
      <RBACLink>
        <div>Child Component</div>
      </RBACLink>,
    );

    expectNoBootstrapClass();
  });

  it("should render children and footer correctly", () => {
    (useLocation as Mock).mockReturnValue({ pathname: "/" });
    (useOidc as Mock).mockReturnValue({ isUserLoggedIn: true });
    (useAppContext as Mock).mockReturnValue({ version: "2.0.0" });

    renderWithAppContext(
      <RBACLink>
        <div>Child Component</div>
      </RBACLink>,
    );

    screen.getByText("Child Component");
    screen.getByText("TestApp - IHM 1.0.0 - API 2.0.0");
  });

  it("nomme les liens logo du pied de page par leur destination", () => {
    (useLocation as Mock).mockReturnValue({ pathname: "/" });
    (useOidc as Mock).mockReturnValue({ isUserLoggedIn: true });
    (useAppContext as Mock).mockReturnValue({ version: "2.0.0" });

    renderWithAppContext(
      <RBACLink>
        <div>Child Component</div>
      </RBACLink>,
    );

    const footer = screen.getByRole("contentinfo");
    expect(
      within(footer).getByRole("link", { name: appI18n.t("footer.inseeLink") }),
    ).toHaveAttribute("href", "https://www.insee.fr");
    expect(
      within(footer).getByRole("link", { name: appI18n.t("footer.casdLink") }),
    ).toHaveAttribute("href", "https://www.casd.eu/");
  });

  it("should call logout and remove token when logout button is clicked", () => {
    const logout = vi.fn();
    (useLocation as Mock).mockReturnValue({ pathname: "/" });
    (useOidc as Mock).mockReturnValue({ isUserLoggedIn: true, logout });
    (useAppContext as Mock).mockReturnValue({ version: "2.0.0" });

    renderWithAppContext(
      <RBACLink>
        <div>Child Component</div>
      </RBACLink>,
    );

    const logoutButton = screen.getByRole("button", {
      name: appI18n.t("auth.logout"),
    });
    fireEvent.click(logoutButton);

    expect(logout).toHaveBeenCalled();
  });

  it("renders the page in the main landmark and the footer outside of it", () => {
    (useLocation as Mock).mockReturnValue({ pathname: "/" });
    (useOidc as Mock).mockReturnValue({ isUserLoggedIn: true });
    (useAppContext as Mock).mockReturnValue({ version: "2.0.0" });

    renderWithAppContext(
      <RBACLink>
        <div>Child Component</div>
      </RBACLink>,
    );

    const main = screen.getByRole("main");
    within(main).getByText("Child Component");
    expect(main).not.toContainElement(screen.getByRole("contentinfo"));
  });
});
