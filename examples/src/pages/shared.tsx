import { Card } from "@moritzbrantner/ui";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { lazy, StrictMode, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import { loadAndInstallDiagramsWasmRuntime } from "@moritzbrantner/diagrams/wasm-runtime";

import { diagramPages, repositoryUrl, type DiagramPage } from "../diagram-pages";
import { ExampleSettingsProvider } from "../example-settings";
import "../styles.css";

import type React from "react";

// Loaded separately so the diagram does not wait for it.
const SourcePanel = lazy(() => import("../source-panel"));

const linkClass = "inline-flex min-h-10 items-center gap-2 underline underline-offset-4";

/** Renders the page of the example in `diagrams/<slug>.tsx`. */
export function renderDiagramPage(slug: string, example: React.ReactNode) {
  const index = diagramPages.findIndex((item) => item.slug === slug);

  if (index < 0) {
    throw new Error(`Unknown diagram page: ${slug}`);
  }

  const render = () =>
    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <ExampleSettingsProvider>
          <DiagramPageShell index={index}>{example}</DiagramPageShell>
        </ExampleSettingsProvider>
      </StrictMode>,
    );

  if (slug === "architecture-diagram") {
    // The only diagram with a WASM layout. Without it, the TypeScript layout is used.
    void loadAndInstallDiagramsWasmRuntime()
      .catch(() => undefined)
      .then(render);
  } else {
    render();
  }
}

function DiagramPageShell({ children, index }: { children: React.ReactNode; index: number }) {
  const page: DiagramPage = diagramPages[index];
  const previous: DiagramPage | undefined = diagramPages[index - 1];
  const next: DiagramPage | undefined = diagramPages[index + 1];

  return (
    <main className="mx-auto grid max-w-7xl gap-6 px-4 py-4 text-foreground">
      <header className="grid gap-2">
        <nav
          className="flex flex-wrap items-center gap-x-5 text-sm"
          aria-label="Example navigation"
        >
          <a className={linkClass} href="../">
            <ArrowLeftIcon className="size-4" aria-hidden="true" />
            All diagrams
          </a>
          <a className={linkClass} href={`../api/functions/${page.component}.html`}>
            API reference
          </a>
          <a className={linkClass} href={repositoryUrl}>
            Source code
          </a>
        </nav>
        <h1 className="text-3xl font-semibold tracking-normal">{page.title}</h1>
        <p className="max-w-3xl leading-7 text-muted-foreground">{page.description}</p>
      </header>

      <section
        aria-label="Example"
        aria-describedby="example-summary"
        data-testid={`${page.slug}-example`}
        className="grid min-w-0 gap-3"
      >
        <Card className="grid min-w-0 gap-4 p-3 sm:p-4">
          <DiagramStage hints={page.hints}>{children}</DiagramStage>
        </Card>
        <p id="example-summary" className="max-w-3xl text-sm leading-6 text-muted-foreground">
          {page.summary}
        </p>
      </section>

      <Suspense fallback={null}>
        <SourcePanel slug={page.slug} />
      </Suspense>

      <nav
        aria-label="Previous and next diagram"
        className="grid gap-3 border-t pt-6 sm:grid-cols-2"
      >
        {previous ? <NeighborLink page={previous} direction="previous" /> : null}
        {next ? <NeighborLink page={next} direction="next" /> : null}
      </nav>
    </main>
  );
}

function NeighborLink({ page, direction }: { page: DiagramPage; direction: "previous" | "next" }) {
  return (
    <a
      className={
        direction === "next"
          ? "flex items-center justify-end gap-3 rounded-md border px-4 py-3 text-right hover:bg-muted sm:col-start-2"
          : "flex items-center gap-3 rounded-md border px-4 py-3 hover:bg-muted"
      }
      href={`../${page.slug}/`}
      rel={direction === "next" ? "next" : "prev"}
    >
      {direction === "previous" ? <ArrowLeftIcon className="size-4" aria-hidden="true" /> : null}
      <span className="grid">
        <span className="text-xs text-muted-foreground">
          {direction === "next" ? "Next" : "Previous"}
        </span>
        <span className="font-medium">{page.label}</span>
      </span>
      {direction === "next" ? <ArrowRightIcon className="size-4" aria-hidden="true" /> : null}
    </a>
  );
}

/** The diagram with a line on how to use it. Says so when part of the diagram is out of view. */
function DiagramStage({
  children,
  hints,
}: {
  children: React.ReactNode;
  hints: readonly string[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ overflows: false, canvas: false });

  useEffect(() => {
    const stage = ref.current;
    const frame = stage?.querySelector<HTMLElement>(
      "[data-slot$='-scroll-area'],[data-slot='org-chart'],[data-slot='process-map']",
    );

    if (!stage || !frame) {
      return undefined;
    }

    const update = () => {
      const overflows = frame.scrollWidth > frame.clientWidth + 4;
      const canvas = Boolean(frame.querySelector(":scope > svg"));
      setState((current) =>
        current.overflows === overflows && current.canvas === canvas
          ? current
          : { overflows, canvas },
      );
    };
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    if (frame.lastElementChild) {
      observer.observe(frame.lastElementChild);
    }
    update();

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="grid min-w-0 gap-3">
      {state.overflows ? (
        <p className="text-sm font-medium">
          <span aria-hidden="true">↔ </span>
          Scroll sideways inside the frame to see the whole diagram.
        </p>
      ) : null}
      {children}
      <ul className="grid gap-1 text-sm leading-6 text-muted-foreground">
        {hints.map((hint) => (
          <li key={hint}>{hint}</li>
        ))}
        <li className="pointer-coarse:hidden">
          {state.canvas
            ? "Drag the empty background to move the diagram. Zoom with the buttons, or hold Ctrl or ⌘ and scroll."
            : "Zoom with the buttons in the corner."}
        </li>
        <li className="hidden pointer-coarse:list-item">
          {state.canvas
            ? "Zoom in with the buttons, then drag to move around. Reset view brings the whole diagram back."
            : "Zoom with the buttons in the corner."}
        </li>
      </ul>
    </div>
  );
}
