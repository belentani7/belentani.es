import { describe, expect, it } from "vitest";

import {
  buildEdgeBuffer,
  buildStarBuffer,
  hexToRgb,
  parseConstellation,
  starSeed,
  starsByKind,
  type ConstellationData,
} from "@/lib/webgl/profile-constellation";

const sample: ConstellationData = {
  repo: "belentani.es",
  schema: 1,
  stars: [
    {
      id: "chapter:genesis",
      label: "Génesis",
      kind: "chapter",
      x: -0.1,
      y: 0.2,
      z: 0,
      size: 3.2,
      color: "#ff073a",
      ref_table: "chapters",
      ref_id: "genesis",
    },
    {
      id: "system:belentani",
      label: "BELENTANI",
      kind: "system",
      x: 0,
      y: 0,
      z: 0,
      size: 4.5,
      color: "#d4af37",
      ref_table: "systems",
      ref_id: "belentani",
    },
  ],
  edges: [{ src: "system:belentani", dst: "chapter:genesis", kind: "origin" }],
};

describe("profile-constellation", () => {
  it("parsea y valida una constelación bien formada", () => {
    const data = parseConstellation(sample);
    expect(data.stars).toHaveLength(2);
    expect(data.edges).toHaveLength(1);
  });

  it("rechaza ids duplicados y aristas rotas", () => {
    expect(() =>
      parseConstellation({ ...sample, stars: [sample.stars[0], sample.stars[0]] }),
    ).toThrow(/duplicado/);
    expect(() =>
      parseConstellation({
        ...sample,
        edges: [{ src: "chapter:genesis", dst: "nope", kind: "x" }],
      }),
    ).toThrow(/arista/);
  });

  it("rechaza colores y tamaños inválidos", () => {
    expect(() =>
      parseConstellation({
        ...sample,
        stars: [{ ...sample.stars[0], color: "red" }],
        edges: [],
      }),
    ).toThrow(/color/);
    expect(() =>
      parseConstellation({
        ...sample,
        stars: [{ ...sample.stars[0], size: 0 }],
        edges: [],
      }),
    ).toThrow(/size/);
  });

  it("agrupa por tipo", () => {
    const grouped = starsByKind(sample);
    expect(grouped.chapter.map((s) => s.id)).toEqual(["chapter:genesis"]);
    expect(grouped.system).toHaveLength(1);
    expect(grouped.track).toEqual([]);
  });

  it("construye buffers interleaved deterministas", () => {
    const buf = buildStarBuffer(sample);
    expect(buf).toHaveLength(14);
    expect(buf[0]).toBeCloseTo(-0.1);
    expect(buf[3]).toBeCloseTo(3.2);
    expect(buf[4]).toBeCloseTo(1); // #ff073a -> r=1
    const edges = buildEdgeBuffer(sample);
    expect(edges).toHaveLength(6);
    expect(starSeed("chapter:genesis")).toBe(starSeed("chapter:genesis"));
    expect(starSeed("a")).not.toBe(starSeed("b"));
  });

  it("hexToRgb valida y normaliza", () => {
    expect(hexToRgb("#000000")).toEqual([0, 0, 0]);
    expect(hexToRgb("#ffffff")).toEqual([1, 1, 1]);
    expect(() => hexToRgb("#fff")).toThrow(/inválido/);
  });
});
