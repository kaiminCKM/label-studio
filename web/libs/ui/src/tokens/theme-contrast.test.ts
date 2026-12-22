import fs from "node:fs";
import path from "node:path";
import postcss, { type Rule } from "postcss";

const css = postcss.parse(fs.readFileSync(path.join(__dirname, "tokens.prefix.css"), "utf8"));

const readDeclarations = (selector: string) => {
  let rule: Rule | undefined;
  css.each((node) => {
    if (node.type === "rule" && node.selector === selector) rule = node;
  });
  if (!rule) throw new Error(`No rule found for ${selector}`);
  const values = new Map<string, string>();
  rule.each((node) => {
    if (node.type === "decl") values.set(node.prop, node.value);
  });
  return values;
};

const light = readDeclarations(":root");
const dark = readDeclarations('[data-color-scheme="dark"]');

type Rgb = [number, number, number];

const parseRgb = (value: string): Rgb => {
  const rgbMatch = value.trim().match(/^(\d+)\s+(\d+)\s+(\d+)$/);
  if (rgbMatch) return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
  const hexMatch = value.trim().match(/^#([0-9a-fA-F]{6})$/);
  if (hexMatch) {
    const hex = hexMatch[1];
    return [
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16),
    ];
  }
  throw new Error(`Unsupported color value: ${value}`);
};

const resolveToken = (name: string, declarations: Map<string, string>): Rgb => {
  const raw = declarations.get(`${name}-raw`);
  if (raw) return parseRgb(raw);
  const value = declarations.get(name) ?? light.get(name);
  if (!value) throw new Error(`Token not found: ${name}`);
  const reference = value.match(/^var\((--[\w-]+)\)$/);
  if (reference) {
    const referenceRaw = declarations.get(`${reference[1]}-raw`) ?? light.get(`${reference[1]}-raw`);
    if (referenceRaw) return parseRgb(referenceRaw);
    return resolveToken(reference[1], declarations);
  }
  return parseRgb(value);
};

const linearize = (channel: number) => {
  const normalized = channel / 255;
  return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
};

const relativeLuminance = ([r, g, b]: Rgb) => 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);

const contrastRatio = (a: Rgb, b: Rgb) => {
  const luminanceA = relativeLuminance(a);
  const luminanceB = relativeLuminance(b);
  const lighter = Math.max(luminanceA, luminanceB);
  const darker = Math.min(luminanceA, luminanceB);
  return (lighter + 0.05) / (darker + 0.05);
};

describe("dark theme token contrast", () => {
  it("keeps primary content readable on primary emphasis", () => {
    const content = resolveToken("--color-primary-content", dark);
    const emphasis = resolveToken("--color-primary-emphasis", dark);
    expect(contrastRatio(content, emphasis)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("dark component surface tokens", () => {
  const surfaceTokens = [
    "--color-component-card-surface",
    "--color-component-table-row-surface",
    "--color-component-filter-bar-surface",
    "--color-component-modal-surface",
  ];
  const componentTokens = ["--color-component-page-background", ...surfaceTokens];

  it("keeps component surfaces lighter than the page background", () => {
    const pageBackground = relativeLuminance(resolveToken("--color-component-page-background", dark));
    for (const token of surfaceTokens) {
      expect(relativeLuminance(resolveToken(token, dark))).toBeGreaterThan(pageBackground);
    }
  });

  it("defines distinct light and dark values for component surfaces", () => {
    for (const token of componentTokens) {
      expect(light.get(token)).toBeDefined();
      expect(dark.get(token)).toBeDefined();
      expect(dark.get(token)).not.toBe(light.get(token));
    }
  });
});
