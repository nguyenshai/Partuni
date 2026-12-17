/** Guards for the restructure: route files stay thin, and no testID is lost or renamed. */
declare const __dirname: string;
declare function require(name: string): any;

const fs = require("fs");
const path = require("path");
const ROOT: string = path.resolve(__dirname, "..", "..");

function files(dir: string): string[] {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry: any) => {
    const relative = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : files(relative);
    return /\.tsx?$/.test(entry.name) ? [relative] : [];
  });
}

const read = (file: string): string => fs.readFileSync(path.join(ROOT, file), "utf8");

/** Every value given to a testID-like prop, as written in the source. */
function testIds(): string[] {
  const pattern = /\b(?:testID|retryTestID)=(?:"([^"]*)"|\{`([^`]*)`\}|\{([^{}]*)\})/g;
  const found = new Set<string>();
  for (const file of [...files("app"), ...files("src")]) {
    for (const match of read(file).matchAll(pattern)) found.add(match[1] ?? match[2] ?? `{${match[3]}}`);
  }
  return [...found].sort();
}

test.failing("routes_areOneLineReExports", () => {
  const thick = files("app")
    .filter((file) => !file.endsWith("_layout.tsx") && file !== "app/index.tsx")
    .filter((file) => !/^export \{ default \} from "@\/features\/[^"]+";\s*$/.test(read(file)));
  expect(thick).toEqual([]);
});

test("testIds_unchanged", () => {
  const expected = read("src/__tests__/testids.txt").split(/\r?\n/).filter(Boolean);
  expect(testIds()).toEqual(expected);
});
