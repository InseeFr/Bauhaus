import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { AppContextProvider, type AppProperties } from "../../application/app-context";

import { ConfigurableField, FieldPolicyProvider } from ".";

const renderWithHiddenFields = (hiddenFields: AppProperties["hiddenFields"], children: ReactNode) =>
  render(
    <AppContextProvider lg1="fr" lg2="en" properties={{ hiddenFields } as AppProperties}>
      {children}
    </AppContextProvider>,
  );

describe("ConfigurableField", () => {
  it("renders its content when the field is not hidden by the configuration", () => {
    renderWithHiddenFields(
      { "physical-instance": ["label"] },
      <ConfigurableField form="physical-instance" name="description">
        <span>Description</span>
      </ConfigurableField>,
    );

    expect(screen.getByText("Description")).toBeInTheDocument();
  });

  it("renders nothing when the configuration hides the field", () => {
    renderWithHiddenFields(
      { "physical-instance": ["description"] },
      <ConfigurableField form="physical-instance" name="description">
        <span>Description</span>
      </ConfigurableField>,
    );

    expect(screen.queryByText("Description")).not.toBeInTheDocument();
  });

  it("renders its content when the configuration declares no hidden field", () => {
    renderWithHiddenFields(
      undefined,
      <ConfigurableField form="physical-instance" name="description">
        <span>Description</span>
      </ConfigurableField>,
    );

    expect(screen.getByText("Description")).toBeInTheDocument();
  });

  it("only hides the field in the form it is configured for", () => {
    renderWithHiddenFields(
      { "physical-instance": ["description"] },
      <ConfigurableField form="study-unit" name="description">
        <span>Description</span>
      </ConfigurableField>,
    );

    expect(screen.getByText("Description")).toBeInTheDocument();
  });

  it("takes the form from an enclosing FieldPolicyProvider", () => {
    renderWithHiddenFields(
      { "physical-instance": ["description"] },
      <FieldPolicyProvider form="physical-instance">
        <ConfigurableField name="description">
          <span>Description</span>
        </ConfigurableField>
        <ConfigurableField name="label">
          <span>Label</span>
        </ConfigurableField>
      </FieldPolicyProvider>,
    );

    expect(screen.queryByText("Description")).not.toBeInTheDocument();
    expect(screen.getByText("Label")).toBeInTheDocument();
  });
});
