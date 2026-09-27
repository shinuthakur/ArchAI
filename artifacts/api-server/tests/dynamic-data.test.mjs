import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DESIGN_TEMPLATES,
  generateDynamicTemplate,
  getElectricalRecommendations,
  getPlumbingRecommendations,
} from "../src/data/templates.ts";

const styles = [...new Set(DESIGN_TEMPLATES.map((template) => template.style))];
const dimensions = [[12, 20], [20, 40], [30, 60], [45, 60], [60, 80]];
const tiers = ["free", "basic", "premium"];

test("all style, size and tier combinations produce in-plot rooms and service data", () => {
  for (const style of styles) {
    for (const [width, length] of dimensions) {
      const design = generateDynamicTemplate(width, length, style);
      assert.equal(design.style, style);
      assert.equal(design.plotWidth, width);
      assert.equal(design.plotLength, length);
      assert.ok(design.rooms.length > 0);
      for (const room of design.rooms) {
        assert.ok(room.x >= 0 && room.y >= 0 && room.width > 0 && room.length > 0, room.name);
        assert.ok(room.x + room.width <= width + 0.11, `${style}: ${room.name} exceeds plot width`);
        assert.ok(room.y + room.length <= length + 0.11, `${style}: ${room.name} exceeds plot length`);
      }
      for (const tier of tiers) {
        const electrical = getElectricalRecommendations(design, tier);
        const plumbing = getPlumbingRecommendations(design, tier);
        assert.ok(electrical.some((item) => item.type === "main_panel"));
        assert.ok(plumbing.some((item) => item.type === "water_inlet"));
        assert.ok(plumbing.some((item) => item.type === "drainage"));
        assert.ok(electrical.some((item) => item.type === "circuit"));
        assert.ok(plumbing.some((item) => item.type === "water_line"));
        for (const item of [...electrical, ...plumbing]) {
          assert.ok(item.x >= 0 && item.x <= width && item.y >= 0 && item.y <= length, item.id);
          if (item.endX !== undefined) assert.ok(item.endX >= 0 && item.endX <= width, item.id);
          if (item.endY !== undefined) assert.ok(item.endY >= 0 && item.endY <= length, item.id);
          assert.doesNotMatch(item.description, /\b(?:10A|15A|20A|mm diameter|litre tank)\b/i);
        }
        for (const [index, room] of design.rooms.entries()) {
          if (/kitchen|bath|wc|toilet|wash|utility|laundry|pantry/i.test(room.name)) {
            assert.ok(plumbing.some((item) => item.id === `wet-supply-${index}`));
            assert.ok(plumbing.some((item) => item.id === `wet-drain-${index}`));
          }
        }
      }
    }
  }
});

test("seven South Indian concepts have distinct room programs", () => {
  const selected = [
    "kerala_traditional", "tamil_traditional", "chettinad_mansion",
    "south_indian_courtyard", "karnataka_traditional",
    "andhra_telangana_traditional", "contemporary_south_indian",
  ];
  const signatures = selected.map((style) => {
    const design = generateDynamicTemplate(30, 60, style);
    return design.rooms.map(({ name, x, y, width, length }) =>
      `${name}:${x},${y},${width},${length}`).join("|");
  });
  assert.equal(new Set(signatures).size, selected.length);
});