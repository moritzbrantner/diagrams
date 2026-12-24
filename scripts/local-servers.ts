/** Where the browser suites start their servers. Fixed ports, so a busy port fails the run. */
const host = "127.0.0.1";

function localServer(port: number) {
  return { host, port: String(port), url: `http://${host}:${port}` };
}

/** The example pages, for the end-to-end and page-quality suites. */
export const examplesServer = localServer(41736);

/** Storybook, for the interaction and visual suites. */
export const storybookServer = localServer(6017);
