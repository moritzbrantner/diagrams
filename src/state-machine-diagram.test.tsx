import { render } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import { StateMachineDiagram } from "./state-machine-diagram";

describe("StateMachineDiagram", () => {
  test("keeps a short transition label between two states at the default spacing clear of both", () => {
    const { container } = render(
      <StateMachineDiagram
        ariaLabel="Labelled states"
        states={[
          { id: "draft", label: "Draft" },
          { id: "review", label: "Review" },
        ]}
        transitions={[{ id: "submit", source: "draft", target: "review", event: "submit" }]}
      />,
    );
    const [draft, review] = Array.from(
      container.querySelectorAll('foreignObject[data-slot="state-machine-diagram-state"]'),
      (state) => ({
        left: Number(state.getAttribute("x")),
        right: Number(state.getAttribute("x")) + Number(state.getAttribute("width")),
      }),
    );
    const label = container.querySelector('[data-diagram-label="true"]')!;
    const labelCenter = Number(label.getAttribute("x")) + Number(label.getAttribute("width")) / 2;
    // Half of a label with six characters, which is drawn about 60 wide.
    const halfLabelWidth = 30;

    expect(labelCenter - halfLabelWidth).toBeGreaterThan(draft.right);
    expect(labelCenter + halfLabelWidth).toBeLessThan(review.left);
  });
});
