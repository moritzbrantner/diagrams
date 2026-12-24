import { readFileSync } from "node:fs";
import path from "node:path";

type PackageJson = {
  name: string;
  exports: Record<string, { import?: string; types?: string } | string>;
};

/**
 * Resolves every public entry point of this package to its source file. The WASM entry has no
 * source, so it resolves to the build output unless `replacements` names another file for it.
 */
export function getPackageAliases(
  rootDir: string,
  replacements: Readonly<Record<string, string>> = {},
): { find: RegExp; replacement: string }[] {
  const packageJson = JSON.parse(
    readFileSync(path.join(rootDir, "package.json"), "utf8"),
  ) as PackageJson;

  return Object.entries(packageJson.exports)
    .filter(([exportKey]) => exportKey !== "./package.json")
    .map(([exportKey, exportValue]) => {
      const name = exportKey === "." ? "index" : exportKey.slice(2);
      const find = exportKey === "." ? packageJson.name : `${packageJson.name}/${name}`;
      const generatedWasmPath =
        typeof exportValue === "object" && exportValue.import?.startsWith("./dist/wasm/")
          ? exportValue.import
          : undefined;

      return {
        find: new RegExp(`^${escapeRegExp(find)}$`),
        replacement: path.resolve(
          rootDir,
          replacements[name] ?? generatedWasmPath ?? `src/${name}.ts`,
        ),
      };
    });
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
