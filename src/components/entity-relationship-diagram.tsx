"use client";

import { cn } from "@moritzbrantner/ui";
import * as React from "react";

import { DiagramCanvas, DiagramEmptyText, DiagramFigure } from "./diagram-canvas-frame";
import {
  estimateEdgeLabelBounds,
  getRouteLabelPoint,
  routeDiagramEdges,
} from "./diagram-edge-routes";
import { DiagramSvgToggleButton } from "./diagram-item-buttons";
import {
  AUTO_LAYOUT_GAP_X,
  clampFiniteNumber,
  DiagramSvgItemInteraction,
  getDiagramCanvasStyle,
  type DiagramItemAction,
  defaultEdgeToneClasses,
  defaultToneClasses,
  getAutoGridPosition,
  getReactNodeAccessibleName,
  getSpatialBounds,
  pointsToPath,
  useDiagramCanvasInteractions,
  useDiagramCanvasSettings,
  type DiagramInteractiveProps,
  type HullRoute,
  type DiagramPoint,
  type DiagramTone,
  useControlledSetState,
} from "./diagram-utils";
import { getNearestItemForKey, useDiagramItemFocus } from "./use-diagram-item-focus";
import { withToggledId } from "./with-toggled-id";

export type EntityRelationshipField = {
  id: string;
  name: React.ReactNode;
  type?: React.ReactNode;
  key?: "primary" | "foreign" | "unique";
  nullable?: boolean;
};

export type EntityRelationshipEntity = {
  id: string;
  name: React.ReactNode;
  fields?: readonly EntityRelationshipField[];
  x?: number;
  y?: number;
  width?: number;
  tone?: DiagramTone;
};

export type EntityRelationshipCardinality = "one" | "zero-or-one" | "many" | "zero-or-many";

export type EntityRelationshipRelation = {
  id: string;
  source: string;
  target: string;
  label?: React.ReactNode;
  sourceCardinality?: EntityRelationshipCardinality;
  targetCardinality?: EntityRelationshipCardinality;
  identifying?: boolean;
  points?: readonly DiagramPoint[];
  waypoints?: readonly DiagramPoint[];
};

export type EntityRelationshipEntityAction = DiagramItemAction<PositionedEntityRelationshipEntity>;

export type EntityRelationshipDiagramProps = Omit<React.ComponentProps<"figure">, "children"> & {
  entities: readonly EntityRelationshipEntity[];
  relations?: readonly EntityRelationshipRelation[];
  ariaLabel?: string;
  caption?: React.ReactNode;
  emptyMessage?: React.ReactNode;
  padding?: number;
  autoLayoutColumns?: number;
  selectedEntityId?: string | null;
  focusedEntityId?: string | null;
  defaultFocusedEntityId?: string | null;
  keyboardMode?: "nodes" | "none";
  getEntityDisabled?: (entity: PositionedEntityRelationshipEntity) => boolean;
  renderEntitySelection?: (entity: PositionedEntityRelationshipEntity) => React.ReactNode;
  entityActions?:
    | readonly EntityRelationshipEntityAction[]
    | ((entity: PositionedEntityRelationshipEntity) => readonly EntityRelationshipEntityAction[]);
  onEntitySelect?: (entity: PositionedEntityRelationshipEntity) => void;
  onEntityDeselect?: () => void;
  onFocusedEntityIdChange?: (entity: PositionedEntityRelationshipEntity | null) => void;
  onEntityActionSelect?: (
    action: EntityRelationshipEntityAction,
    entity: PositionedEntityRelationshipEntity,
  ) => void;
  selectedFieldId?: string | null;
  onFieldSelect?: (
    entity: PositionedEntityRelationshipEntity,
    field: EntityRelationshipField,
  ) => void;
  collapsedEntityIds?: readonly string[];
  defaultCollapsedEntityIds?: readonly string[];
  onCollapsedEntityIdsChange?: (
    entityIds: string[],
    entity: PositionedEntityRelationshipEntity,
    collapsed: boolean,
  ) => void;
} & DiagramInteractiveProps<PositionedEntityRelationshipEntity, EntityRelationshipRelation>;

type PositionedEntityRelationshipEntity = EntityRelationshipEntity &
  Required<Pick<EntityRelationshipEntity, "x" | "y">> & {
    width: number;
    height: number;
  };

const ENTITY_WIDTH = 232;
const HEADER_HEIGHT = 42;
const FIELD_HEIGHT = 28;
/** The `foreignObject` of a relation label, relative to its label point. */
const RELATION_LABEL_FRAME = { x: -70, y: -22, width: 140, height: 32 } as const;

function EntityRelationshipDiagram({
  entities,
  relations = [],
  ariaLabel = "Entity relationship diagram",
  caption,
  emptyMessage = "No entities to display.",
  padding = 32,
  autoLayoutColumns = 3,
  selectedEntityId,
  focusedEntityId,
  defaultFocusedEntityId,
  keyboardMode,
  getEntityDisabled,
  renderEntitySelection,
  entityActions,
  onEntitySelect,
  onEntityDeselect,
  onFocusedEntityIdChange,
  onEntityActionSelect,
  selectedFieldId,
  onFieldSelect,
  collapsedEntityIds,
  defaultCollapsedEntityIds,
  onCollapsedEntityIdsChange,
  interactiveFeatures,
  viewport,
  defaultViewport,
  onViewportChange,
  highlightedElement,
  defaultHighlightedElement,
  onHighlightedElementChange,
  searchQuery,
  defaultSearchQuery,
  onSearchQueryChange,
  focusedSearchResult,
  onFocusedSearchResultChange,
  getSearchText,
  inspectedEdgeId,
  defaultInspectedEdgeId,
  onInspectedEdgeIdChange,
  renderEdgeInspector,
  className,
  ...props
}: EntityRelationshipDiagramProps) {
  const canvasSettings = useDiagramCanvasSettings();
  const positionedEntities = React.useMemo(
    () => positionEntities(entities, autoLayoutColumns),
    [autoLayoutColumns, entities],
  );
  const [internalCollapsedEntityIds, setInternalCollapsedEntityIds] = useControlledSetState({
    value: collapsedEntityIds,
    defaultValue: defaultCollapsedEntityIds,
  });
  const renderEntities = React.useMemo(
    () =>
      positionedEntities.map((entity) =>
        internalCollapsedEntityIds.has(entity.id)
          ? {
              ...entity,
              height: HEADER_HEIGHT + FIELD_HEIGHT,
            }
          : entity,
      ),
    [internalCollapsedEntityIds, positionedEntities],
  );
  const entityMap = React.useMemo(
    () => new Map(renderEntities.map((entity) => [entity.id, entity])),
    [renderEntities],
  );
  const validRelations = relations.filter(
    (relation) => entityMap.has(relation.source) && entityMap.has(relation.target),
  );
  const resolvedKeyboardMode =
    keyboardMode ?? (onEntitySelect || entityActions || onFieldSelect ? "nodes" : "none");
  const focus = useDiagramItemFocus({
    items: renderEntities,
    enabled: resolvedKeyboardMode === "nodes",
    focusedId: focusedEntityId,
    defaultFocusedId: defaultFocusedEntityId,
    selectedId: selectedEntityId,
    isItemDisabled: getEntityDisabled,
    getNextItem: getNearestItemForKey,
    onFocusedItemChange: onFocusedEntityIdChange,
    onSelect: onEntitySelect,
    onDeselect: onEntityDeselect,
  });
  const toggleEntity = React.useCallback(
    (entity: PositionedEntityRelationshipEntity, collapsed: boolean) => {
      const nextEntityIds = withToggledId(internalCollapsedEntityIds, entity.id, collapsed);

      setInternalCollapsedEntityIds(nextEntityIds);
      onCollapsedEntityIdsChange?.(nextEntityIds, entity, collapsed);
    },
    [internalCollapsedEntityIds, onCollapsedEntityIdsChange, setInternalCollapsedEntityIds],
  );
  const relationRoutes = routeDiagramEdges(
    validRelations,
    entityMap,
    renderEntities,
    getRelationLabelBounds,
  );
  const routePoints = relationRoutes.flatMap(({ route }) => route.points);
  const bounds = getSpatialBounds(renderEntities, routePoints);
  const canvasStyle = getDiagramCanvasStyle(bounds, {
    minHeight: 320,
    minWidth: 640,
    padding,
  });
  const interaction = useDiagramCanvasInteractions({
    interactiveFeatures,
    contentBounds: bounds,
    nodes: renderEntities.map((entity) => ({
      id: entity.id,
      item: entity,
      label: entity.name,
      bounds: { x: entity.x, y: entity.y, width: entity.width, height: entity.height },
    })),
    edges: relationRoutes.map(({ edge: relation, route }) => ({
      id: relation.id,
      item: relation,
      sourceId: relation.source,
      targetId: relation.target,
      label: relation.label,
      kind: relation.identifying ? "identifying" : "non-identifying",
      direction: "both",
      labelPoint: getRouteLabelPoint(route),
    })),
    viewport,
    defaultViewport,
    onViewportChange,
    highlightedElement,
    defaultHighlightedElement,
    onHighlightedElementChange,
    searchQuery,
    defaultSearchQuery,
    onSearchQueryChange,
    focusedSearchResult,
    onFocusedSearchResultChange,
    inspectedEdgeId,
    defaultInspectedEdgeId,
    onInspectedEdgeIdChange,
    getSearchText,
    renderEdgeInspector,
    padding,
  });

  return (
    <DiagramFigure
      diagram="entity-relationship-diagram"
      caption={caption}
      className={className}
      {...props}
    >
      <DiagramCanvas
        diagram="entity-relationship-diagram"
        ariaLabel={ariaLabel}
        interactive={Boolean(
          onEntitySelect ||
          entityActions ||
          onFieldSelect ||
          onCollapsedEntityIdsChange ||
          collapsedEntityIds ||
          defaultCollapsedEntityIds,
        )}
        canvasStyle={canvasStyle}
        interaction={interaction}
        settings={canvasSettings}
      >
        {renderEntities.length ? (
          <>
            <g data-slot="entity-relationship-diagram-relations">
              {relationRoutes.map(({ edge: relation, route }) => (
                <RelationShape
                  key={relation.id}
                  relation={relation}
                  route={route}
                  highlightState={interaction.getEdgeHighlightState(relation.id)}
                  interactionProps={interaction.getEdgeInteractionProps(relation.id)}
                />
              ))}
            </g>
            <g data-slot="entity-relationship-diagram-entities">
              {renderEntities.map((entity) => (
                <DiagramSvgItemInteraction
                  key={entity.id}
                  item={entity}
                  slot="entity-relationship-diagram-entity"
                  accessibleName={getReactNodeAccessibleName(entity.name, entity.id)}
                  selected={selectedEntityId === entity.id}
                  focused={focus.effectiveFocusedId === entity.id}
                  disabled={Boolean(getEntityDisabled?.(entity))}
                  keyboardMode={resolvedKeyboardMode}
                  actions={
                    typeof entityActions === "function"
                      ? entityActions(entity)
                      : (entityActions ?? [])
                  }
                  renderSelection={(item) => renderEntitySelection?.(item)}
                  onSelect={onEntitySelect ? (item) => onEntitySelect(item) : undefined}
                  onFocus={focus.handleItemFocus}
                  onKeyDown={focus.handleItemKeyDown}
                  onActionSelect={onEntityActionSelect}
                  setItemRef={(entityId, element) => {
                    focus.setItemElement(entityId, element);
                    interaction.setNodeElement(entityId, element);
                  }}
                  highlightState={interaction.getNodeHighlightState(entity.id)}
                  interactionProps={interaction.getNodeInteractionProps(entity.id)}
                >
                  <EntityShape
                    entity={entity}
                    collapsed={internalCollapsedEntityIds.has(entity.id)}
                    selectedFieldId={selectedFieldId}
                    onFieldSelect={onFieldSelect}
                  />
                  {onCollapsedEntityIdsChange || collapsedEntityIds || defaultCollapsedEntityIds ? (
                    <DiagramSvgToggleButton
                      slot="entity-relationship-diagram-entity-action"
                      ariaLabel={`${internalCollapsedEntityIds.has(entity.id) ? "Show" : "Hide"} ${getReactNodeAccessibleName(entity.name, entity.id)}`}
                      x={entity.x + entity.width - 64}
                      y={entity.y + 8}
                      width={56}
                      onToggle={() =>
                        toggleEntity(entity, !internalCollapsedEntityIds.has(entity.id))
                      }
                    >
                      {internalCollapsedEntityIds.has(entity.id) ? "Show" : "Hide"}
                    </DiagramSvgToggleButton>
                  ) : null}
                </DiagramSvgItemInteraction>
              ))}
            </g>
          </>
        ) : (
          <DiagramEmptyText bounds={bounds}>{emptyMessage}</DiagramEmptyText>
        )}
      </DiagramCanvas>
    </DiagramFigure>
  );
}

function RelationShape({
  relation,
  route,
  highlightState,
  interactionProps,
}: {
  relation: EntityRelationshipRelation;
  route: HullRoute;
  highlightState?: "active" | "related" | "dimmed";
  interactionProps?: React.SVGProps<SVGGElement>;
}) {
  const points = route.points;
  const start = points[0];
  const end = points[points.length - 1];
  const labelPoint = getRouteLabelPoint(route);

  return (
    <g
      data-diagram-edge="true"
      data-slot="entity-relationship-diagram-relation"
      data-identifying={relation.identifying ? "true" : undefined}
      data-highlight-state={highlightState}
      className="data-[highlight-state=dimmed]:[&>path]:opacity-25"
      {...interactionProps}
    >
      <path
        d={pointsToPath(points)}
        fill="none"
        strokeWidth={2}
        strokeDasharray={relation.identifying ? undefined : "6 6"}
        className={defaultEdgeToneClasses.default}
      />
      {start ? (
        <text
          data-diagram-label="true"
          x={start.x + 8}
          y={start.y - 8}
          className="fill-muted-foreground text-xs"
        >
          {formatCardinality(relation.sourceCardinality)}
        </text>
      ) : null}
      {end ? (
        <text
          data-diagram-label="true"
          x={end.x - 28}
          y={end.y - 8}
          className="fill-muted-foreground text-xs"
        >
          {formatCardinality(relation.targetCardinality)}
        </text>
      ) : null}
      {relation.label && labelPoint ? (
        <foreignObject
          data-diagram-label="true"
          x={labelPoint.x + RELATION_LABEL_FRAME.x}
          y={labelPoint.y + RELATION_LABEL_FRAME.y}
          width={RELATION_LABEL_FRAME.width}
          height={RELATION_LABEL_FRAME.height}
        >
          <div className="mx-auto flex w-fit max-w-full rounded-md border bg-background px-2 py-1 text-center text-xs text-muted-foreground shadow-sm">
            {relation.label}
          </div>
        </foreignObject>
      ) : null}
    </g>
  );
}

function EntityShape({
  entity,
  collapsed,
  selectedFieldId,
  onFieldSelect,
}: {
  entity: PositionedEntityRelationshipEntity;
  collapsed: boolean;
  selectedFieldId?: string | null;
  onFieldSelect?: EntityRelationshipDiagramProps["onFieldSelect"];
}) {
  return (
    <foreignObject
      data-slot="entity-relationship-diagram-entity"
      x={entity.x}
      y={entity.y}
      width={entity.width}
      height={entity.height}
    >
      <div
        data-entity-id={entity.id}
        data-tone={entity.tone ?? "default"}
        className={cn(
          "grid size-full overflow-hidden rounded-md border text-sm shadow-sm",
          defaultToneClasses[entity.tone ?? "default"],
        )}
      >
        <div className="border-b bg-muted/40 px-3 py-2 font-medium leading-5">{entity.name}</div>
        <div className="grid">
          {collapsed ? (
            <div className="px-3 py-1.5 text-xs text-muted-foreground">
              {(entity.fields ?? []).length} fields hidden
            </div>
          ) : (
            (entity.fields ?? []).map((field) => (
              <div
                key={field.id}
                data-slot="entity-relationship-diagram-field"
                data-field-id={field.id}
                data-key={field.key}
                data-selected={selectedFieldId === field.id ? "true" : undefined}
                role={onFieldSelect ? "button" : undefined}
                tabIndex={onFieldSelect ? 0 : undefined}
                className={cn(
                  "grid grid-cols-[auto_minmax(0,1fr)_auto] gap-2 border-b px-3 py-1.5 text-xs outline-none last:border-b-0",
                  selectedFieldId === field.id && "bg-primary/10",
                  onFieldSelect && "cursor-pointer focus-visible:ring-2 focus-visible:ring-ring/50",
                )}
                onClick={
                  onFieldSelect
                    ? (event) => {
                        event.stopPropagation();
                        onFieldSelect(entity, field);
                      }
                    : undefined
                }
                onKeyDown={
                  onFieldSelect
                    ? (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          event.stopPropagation();
                          onFieldSelect(entity, field);
                        }
                      }
                    : undefined
                }
              >
                <span className="font-medium text-muted-foreground">
                  {field.key ? field.key.toUpperCase() : ""}
                </span>
                <span className="truncate">{field.name}</span>
                <span className="text-muted-foreground">
                  {field.type}
                  {field.nullable ? "?" : ""}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </foreignObject>
  );
}

function getRelationLabelBounds(relation: EntityRelationshipRelation) {
  return estimateEdgeLabelBounds([relation.label], RELATION_LABEL_FRAME);
}

function positionEntities(
  entities: readonly EntityRelationshipEntity[],
  columns: number,
): PositionedEntityRelationshipEntity[] {
  return entities.map((entity, index) => {
    const fieldCount = entity.fields?.length ?? 0;
    const height = HEADER_HEIGHT + Math.max(1, fieldCount) * FIELD_HEIGHT;
    const fallback = getAutoGridPosition(
      index,
      columns,
      { x: AUTO_LAYOUT_GAP_X, y: 88 },
      { width: ENTITY_WIDTH, height },
    );

    return {
      ...entity,
      x: clampFiniteNumber(entity.x, fallback.x),
      y: clampFiniteNumber(entity.y, fallback.y),
      width: Math.max(180, clampFiniteNumber(entity.width, ENTITY_WIDTH)),
      height,
    };
  });
}

function formatCardinality(cardinality: EntityRelationshipCardinality | undefined) {
  switch (cardinality) {
    case "one":
      return "1";
    case "zero-or-one":
      return "0..1";
    case "many":
      return "*";
    case "zero-or-many":
      return "0..*";
    default:
      return "";
  }
}

export { EntityRelationshipDiagram };
export type {
  DiagramPoint as EntityRelationshipDiagramPoint,
  DiagramTone as EntityRelationshipDiagramTone,
  PositionedEntityRelationshipEntity,
};
