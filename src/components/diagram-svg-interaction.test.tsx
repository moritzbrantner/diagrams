import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { DiagramSvgItemActions } from "./diagram-svg-interaction";

test("a destructive action is red instead of the normal text colour", () => {
  render(
    <svg>
      <DiagramSvgItemActions
        slot="node"
        item={{ id: "a", x: 0, y: 0, width: 100, height: 40 }}
        actions={[
          { id: "edit", label: "Edit" },
          { id: "delete", label: "Delete", destructive: true },
        ]}
      />
    </svg>,
  );

  const classesOf = (name: string) => [...screen.getByRole("button", { name }).classList];
  expect(classesOf("Edit")).toContain("text-foreground");
  expect(classesOf("Delete")).toContain("text-destructive");
  expect(classesOf("Delete")).not.toContain("text-foreground");
});
