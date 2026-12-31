---
"@moritzbrantner/diagrams": patch
---

Edge labels are placed by the size of their text instead of a fixed box of 152 by 48, so a short label such as "create" stays in the gap between two nodes and is no longer pushed under one of them. A label that does not fit stays where the nodes hide the least of it. Nodes that a diagram places itself are now 128 apart horizontally in architecture, dependency, entity relationship, relationship and state machine diagrams (before: 88 to 104), which leaves room for a label of about 13 characters.
