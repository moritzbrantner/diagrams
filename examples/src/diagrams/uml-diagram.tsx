import {
  UmlClassDiagram,
  type UmlClass,
  type UmlClassRelationship,
} from "@moritzbrantner/diagrams/uml-diagram";

const classes: UmlClass[] = [
  {
    id: "order",
    name: "Order",
    attributes: ["id: string", "placedAt: Date"],
    operations: ["total(): Money", "cancel(): void"],
    x: 0,
    y: 0,
  },
  {
    id: "line",
    name: "OrderLine",
    attributes: ["quantity: number", "price: Money"],
    x: 340,
    y: 0,
  },
  {
    id: "payment",
    name: "Payment",
    kind: "interface",
    operations: ["pay(amount: Money): Receipt"],
    x: 0,
    y: 260,
  },
  {
    id: "card",
    name: "CardPayment",
    attributes: ["lastDigits: string"],
    operations: ["pay(amount: Money): Receipt"],
    x: 340,
    y: 260,
  },
];

const relationships: UmlClassRelationship[] = [
  { id: "order-line", source: "order", target: "line", kind: "composition", label: "contains" },
  {
    id: "order-payment",
    source: "order",
    target: "payment",
    kind: "association",
    label: "paid by",
  },
  { id: "card-payment", source: "card", target: "payment", kind: "realization" },
];

export default function OrderClasses() {
  return (
    <UmlClassDiagram
      ariaLabel="Order class diagram"
      classes={classes}
      relationships={relationships}
    />
  );
}
