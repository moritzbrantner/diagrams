import { diagramPages, siteUrl } from "./diagram-pages";

import type { Plugin } from "vite";

const siteTitle = "diagrams · React components for structural diagrams";
const siteDescription =
  "Fifteen React components for diagrams, from architecture and org charts to Gantt charts and UML, each with a live example and its code.";

/** Follows the system colour scheme before the first paint, so dark mode does not flash. */
const themeScript = `(() => {
  const query = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    document.documentElement.classList.toggle("dark", query.matches);
    document.documentElement.style.colorScheme = query.matches ? "dark" : "light";
  };
  apply();
  query.addEventListener("change", apply);
})();`;

/** Writes title, description, icon, link preview and colour scheme into every page, and the gallery into the index. */
export function siteHtml(): Plugin {
  let base = "/";

  return {
    name: "diagrams-site-html",
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: "pre",
      handler(html, context) {
        const slug = context.path.split("/").filter(Boolean)[0] ?? "";
        const page = diagramPages.find((item) => item.slug === slug);
        const title = page ? `${page.label} · diagrams` : siteTitle;
        const description = page ? `${page.title} for React. ${page.description}` : siteDescription;
        const meta = (key: "name" | "property", name: string, content: string) => ({
          tag: "meta",
          attrs: { [key]: name, content },
          injectTo: "head" as const,
        });

        return {
          html: html
            .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
            .replace("<!-- gallery -->", () => renderGallery(base)),
          tags: [
            { tag: "script", children: themeScript, injectTo: "head-prepend" as const },
            {
              tag: "link",
              attrs: { rel: "icon", type: "image/svg+xml", href: `${base}favicon.svg` },
              injectTo: "head" as const,
            },
            meta("name", "description", description),
            meta("property", "og:type", "website"),
            meta("property", "og:title", title),
            meta("property", "og:description", description),
            meta("property", "og:url", page ? `${siteUrl}${page.slug}/` : siteUrl),
            meta("property", "og:image", `${siteUrl}preview.png`),
            meta("property", "og:image:alt", "Previews of several diagram types"),
            meta("name", "twitter:card", "summary_large_image"),
          ],
        };
      },
    },
  };
}

function renderGallery(base: string) {
  return diagramPages
    .map(
      (page) => `<li>
          <a
            class="group flex h-full flex-col overflow-hidden rounded-md border bg-card text-card-foreground outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-ring"
            href="./${page.slug}/"
          >
            <picture>
              <source media="(prefers-color-scheme: dark)" srcset="${base}previews/${page.slug}-dark.webp" />
              <img
                class="aspect-8/5 w-full border-b object-contain"
                src="${base}previews/${page.slug}.webp"
                width="800"
                height="500"
                loading="lazy"
                alt=""
              />
            </picture>
            <span class="grid gap-1 p-4">
              <span class="font-medium group-hover:underline">${page.label}</span>
              <span class="text-sm leading-6 text-muted-foreground">${page.description}</span>
            </span>
          </a>
        </li>`,
    )
    .join("\n");
}
