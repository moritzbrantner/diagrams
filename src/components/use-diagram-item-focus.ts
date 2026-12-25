import * as React from "react";

import {
  getNearestDiagramItem,
  isActivationKey,
  type DiagramBoundsItem,
  type DiagramKeyboardKey,
} from "./diagram-utils";

/**
 * Chooses the item an unhandled key moves to: an item, `null` when the key belongs to the diagram
 * but leads nowhere, or `undefined` when the key is not a navigation key.
 */
type GetNextItem<TItem> = (
  item: TItem,
  key: string,
  enabledItems: readonly TItem[],
) => TItem | null | undefined;

type DiagramItemFocusOptions<TItem extends { id: string }> = {
  items: readonly TItem[];
  /** Whether items take part in keyboard navigation at all. */
  enabled: boolean;
  focusedId?: string | null;
  defaultFocusedId?: string | null;
  selectedId?: string | null;
  isItemDisabled?: (item: TItem) => boolean;
  /** Diagrams with a linear item order also report pointer focus on a disabled item. */
  reportDisabledFocus?: boolean;
  getNextItem: GetNextItem<TItem>;
  onFocusedItemChange?: (item: TItem) => void;
  onSelect?: (item: TItem) => void;
  onDeselect?: () => void;
};

/**
 * Roving focus for the selectable items of a diagram: exactly one enabled item is the tab stop,
 * Enter and Space select, Escape clears the selection, and `getNextItem` decides where other keys
 * lead. Focus can be controlled through `focusedId`.
 */
export function useDiagramItemFocus<TItem extends { id: string }>({
  items,
  enabled,
  focusedId,
  defaultFocusedId,
  selectedId,
  isItemDisabled,
  reportDisabledFocus = false,
  getNextItem,
  onFocusedItemChange,
  onSelect,
  onDeselect,
}: DiagramItemFocusOptions<TItem>) {
  const elementsRef = React.useRef(new Map<string, HTMLElement | SVGElement>());
  const [internalFocusedId, setInternalFocusedId] = React.useState<string | null>(
    () => defaultFocusedId ?? null,
  );
  const enabledItems = React.useMemo(
    () => items.filter((item) => !isItemDisabled?.(item)),
    [isItemDisabled, items],
  );
  const requestedFocusedId = focusedId !== undefined ? focusedId : internalFocusedId;
  const effectiveFocusedId = enabled
    ? (enabledItems.find((item) => item.id === requestedFocusedId)?.id ??
      enabledItems[0]?.id ??
      null)
    : null;

  const setItemElement = React.useCallback(
    (itemId: string, element: HTMLElement | SVGElement | null) => {
      if (element) {
        elementsRef.current.set(itemId, element);
      } else {
        elementsRef.current.delete(itemId);
      }
    },
    [],
  );

  function moveFocusState(item: TItem) {
    if (focusedId === undefined) {
      setInternalFocusedId(item.id);
    }

    onFocusedItemChange?.(item);
  }

  function handleItemFocus(item: TItem) {
    if (reportDisabledFocus || !isItemDisabled?.(item)) {
      moveFocusState(item);
    }
  }

  function handleItemKeyDown(event: React.KeyboardEvent, item: TItem) {
    if (!enabled || isItemDisabled?.(item)) {
      return;
    }

    if (isActivationKey(event)) {
      event.preventDefault();
      onSelect?.(item);
      return;
    }

    if (event.key === "Escape") {
      if (selectedId != null && onDeselect) {
        event.preventDefault();
        onDeselect();
      }

      return;
    }

    const nextItem = getNextItem(item, event.key, enabledItems);

    if (nextItem === undefined) {
      return;
    }

    event.preventDefault();

    if (nextItem) {
      moveFocusState(nextItem);
      queueMicrotask(() => elementsRef.current.get(nextItem.id)?.focus());
    }
  }

  return { effectiveFocusedId, handleItemFocus, handleItemKeyDown, setItemElement };
}

/** Arrow keys move to the nearest enabled item in that direction. */
export function getNearestItemForKey<TItem extends DiagramBoundsItem & { id: string }>(
  item: TItem,
  key: string,
  enabledItems: readonly TItem[],
): TItem | null | undefined {
  if (!isArrowKey(key)) {
    return undefined;
  }

  return getNearestDiagramItem(
    item,
    enabledItems.filter((candidate) => candidate.id !== item.id),
    key,
  );
}

/** The given keys step through the enabled items in order and stop at both ends. */
export function stepThroughItems(keys: { next: readonly string[]; previous: readonly string[] }) {
  return function getNextItem<TItem extends { id: string }>(
    item: TItem,
    key: string,
    enabledItems: readonly TItem[],
  ): TItem | undefined {
    const step = keys.next.includes(key) ? 1 : keys.previous.includes(key) ? -1 : 0;

    if (step === 0) {
      return undefined;
    }

    const index = enabledItems.findIndex((candidate) => candidate.id === item.id) + step;

    return enabledItems[Math.min(enabledItems.length - 1, Math.max(0, index))];
  };
}

function isArrowKey(key: string): key is DiagramKeyboardKey {
  return key === "ArrowRight" || key === "ArrowLeft" || key === "ArrowDown" || key === "ArrowUp";
}
