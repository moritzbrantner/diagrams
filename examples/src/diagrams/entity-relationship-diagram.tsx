import {
  EntityRelationshipDiagram,
  type EntityRelationshipEntity,
  type EntityRelationshipRelation,
} from "@moritzbrantner/diagrams/entity-relationship-diagram";

const entities: EntityRelationshipEntity[] = [
  {
    id: "customers",
    name: "customers",
    x: 0,
    y: 0,
    fields: [
      { id: "customer-id", name: "id", type: "uuid", key: "primary" },
      { id: "customer-email", name: "email", type: "text", key: "unique" },
      { id: "customer-name", name: "name", type: "text" },
    ],
  },
  {
    id: "orders",
    name: "orders",
    x: 400,
    y: 0,
    fields: [
      { id: "order-id", name: "id", type: "uuid", key: "primary" },
      { id: "order-customer", name: "customer_id", type: "uuid", key: "foreign" },
      { id: "order-status", name: "status", type: "text" },
    ],
  },
  {
    id: "order-lines",
    name: "order_lines",
    x: 400,
    y: 260,
    fields: [
      { id: "line-order", name: "order_id", type: "uuid", key: "foreign" },
      { id: "line-product", name: "product_id", type: "uuid", key: "foreign" },
      { id: "line-quantity", name: "quantity", type: "int" },
    ],
  },
  {
    id: "products",
    name: "products",
    x: 0,
    y: 260,
    fields: [
      { id: "product-id", name: "id", type: "uuid", key: "primary" },
      { id: "product-title", name: "title", type: "text" },
      { id: "product-price", name: "price", type: "numeric" },
    ],
  },
];

const relations: EntityRelationshipRelation[] = [
  {
    id: "customers-orders",
    source: "customers",
    target: "orders",
    label: "places",
    sourceCardinality: "one",
    targetCardinality: "zero-or-many",
    identifying: true,
  },
  {
    id: "orders-lines",
    source: "orders",
    target: "order-lines",
    label: "contains",
    sourceCardinality: "one",
    targetCardinality: "many",
    identifying: true,
  },
  {
    id: "products-lines",
    source: "products",
    target: "order-lines",
    label: "appears in",
    sourceCardinality: "one",
    targetCardinality: "zero-or-many",
  },
];

export default function ShopTables() {
  return (
    <EntityRelationshipDiagram
      ariaLabel="Shop database tables"
      entities={entities}
      relations={relations}
    />
  );
}
