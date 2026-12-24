import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { stepThroughItems, useDiagramItemFocus } from "./use-diagram-item-focus";

type Item = { id: string };

const items: Item[] = [{ id: "a" }, { id: "b" }, { id: "c" }];
const getNextItem = stepThroughItems({ next: ["ArrowDown"], previous: ["ArrowUp"] });

function ItemList(
  props: Partial<Parameters<typeof useDiagramItemFocus<Item>>[0]> & { disabledId?: string },
) {
  const { disabledId, ...options } = props;
  const focus = useDiagramItemFocus<Item>({
    items,
    enabled: true,
    getNextItem,
    isItemDisabled: (item) => item.id === disabledId,
    ...options,
  });

  return items.map((item) => (
    <button
      key={item.id}
      tabIndex={focus.effectiveFocusedId === item.id ? 0 : -1}
      onFocus={() => focus.handleItemFocus(item)}
      onKeyDown={(event) => focus.handleItemKeyDown(event, item)}
      ref={(element) => focus.setItemElement(item.id, element)}
    >
      {item.id}
    </button>
  ));
}

async function press(name: string, key: string) {
  await act(async () => {
    fireEvent.keyDown(screen.getByRole("button", { name }), { key });
    await Promise.resolve();
  });
}

describe("useDiagramItemFocus", () => {
  test("steps through enabled items and stops at the ends", async () => {
    const onFocusedItemChange = vi.fn();
    render(<ItemList disabledId="b" onFocusedItemChange={onFocusedItemChange} />);

    expect(screen.getByRole("button", { name: "a" }).tabIndex).toBe(0);
    await press("a", "ArrowDown");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "c" }));
    expect(screen.getByRole("button", { name: "c" }).tabIndex).toBe(0);
    await press("c", "ArrowDown");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "c" }));
    expect(onFocusedItemChange).toHaveBeenLastCalledWith({ id: "c" });
  });

  test("selects with Enter, clears an existing selection with Escape, and ignores other keys", async () => {
    const onSelect = vi.fn();
    const onDeselect = vi.fn();
    const { rerender } = render(<ItemList onSelect={onSelect} onDeselect={onDeselect} />);

    await press("a", "Enter");
    expect(onSelect).toHaveBeenCalledExactlyOnceWith({ id: "a" });
    await press("a", "Escape");
    expect(onDeselect).not.toHaveBeenCalled();
    rerender(<ItemList selectedId="a" onSelect={onSelect} onDeselect={onDeselect} />);
    await press("a", "Escape");
    expect(onDeselect).toHaveBeenCalledOnce();
    expect(fireEvent.keyDown(screen.getByRole("button", { name: "a" }), { key: "x" })).toBe(true);
  });

  test("reports pointer focus on a disabled item only when asked to", () => {
    const onFocusedItemChange = vi.fn();
    const { rerender } = render(
      <ItemList disabledId="b" onFocusedItemChange={onFocusedItemChange} />,
    );

    fireEvent.focus(screen.getByRole("button", { name: "b" }));
    expect(onFocusedItemChange).not.toHaveBeenCalled();
    rerender(
      <ItemList disabledId="b" reportDisabledFocus onFocusedItemChange={onFocusedItemChange} />,
    );
    fireEvent.focus(screen.getByRole("button", { name: "b" }));
    expect(onFocusedItemChange).toHaveBeenCalledExactlyOnceWith({ id: "b" });
  });
});
