import { CopyButton } from "@moritzbrantner/ui/components/stable/copy-button";
import { useEffect, useState } from "react";

import { useExampleSettings } from "./example-settings";

const sources = import.meta.glob<string>("./diagrams/*.tsx", {
  query: "?raw",
  import: "default",
});

/** The code of an example with a copy button and a switch that hides it. */
export default function SourcePanel({ slug }: { slug: string }) {
  const [source, setSource] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const { foundationStatus, showApiShape, setShowApiShape } = useExampleSettings();
  const [copyFailed, setCopyFailed] = useState(false);

  useEffect(() => {
    sources[`./diagrams/${slug}.tsx`]().then(
      (text) => setSource(text.trimEnd()),
      () => setLoadFailed(true),
    );
  }, [slug]);

  return (
    <section aria-label="Code" className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {showApiShape ? <h2 className="text-xl font-semibold">Code of this example</h2> : null}
        <div className="flex flex-wrap items-center gap-4">
          <label
            className="flex min-h-10 w-fit items-center gap-2 text-sm"
            data-settings-foundation={foundationStatus}
          >
            <input
              type="checkbox"
              className="size-4"
              checked={showApiShape}
              onChange={(event) => setShowApiShape(event.target.checked)}
              data-testid="show-api-shape-setting"
            />
            Show code
          </label>
          {showApiShape ? (
            <CopyButton
              value={source}
              disabled={!source}
              idleLabel="Copy code"
              copiedLabel="Copied"
              onCopied={() => setCopyFailed(false)}
              onCopyError={() => setCopyFailed(true)}
            />
          ) : null}
        </div>
      </div>
      {copyFailed ? (
        <p role="alert" className="text-sm">
          The browser did not allow copying. Select the code below instead.
        </p>
      ) : null}
      {showApiShape ? (
        <pre
          // The block scrolls, so it must be reachable with the keyboard.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          role="region"
          aria-label="Code of this example"
          className="max-h-140 min-w-0 overflow-auto rounded-md bg-muted p-4 text-xs leading-5 text-foreground"
        >
          <code>
            {loadFailed
              ? "The code could not be loaded. Reload the page to try again."
              : source || "Loading the code…"}
          </code>
        </pre>
      ) : null}
    </section>
  );
}
