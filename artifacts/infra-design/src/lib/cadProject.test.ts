import assert from "node:assert/strict";
import test from "node:test";
import { buildCADProject, type CADProjectContext, type CADRoomInput } from "./cadProject";

const context: Partial<CADProjectContext> = {
  sitePlanning: "",
  floorLevels: "",
  openings: "",
  facade: "",
  structure: "",
  foundation: "",
  electrical: "",
  plumbing: "",
  sewage: "",
  roof: "",
  levelCount: 2,
  roomLevels: { "0": "G", "1": "F1", "2": "G" },
  setbackNorthFt: 5,
  setbackSouthFt: 5,
  setbackEastFt: 3,
  setbackWestFt: 3,
  groundFFLM: 0.4,
  floorToFloorM: 3.1,
  roofLevelM: 6.8,
  parapetM: 0.9,
  slabThicknessMm: 150,
  doorWidthMm: 900,
  doorHeightMm: 2100,
  windowWidthMm: 1200,
  windowHeightMm: 1200,
};

const rooms: CADRoomInput[] = [
  { name: "Living", x: 5, y: 7, width: 10, length: 10 },
  { name: "Bedroom", x: 5, y: 7, width: 10, length: 10 },
  { name: "Kitchen", x: 13, y: 10, width: 4, length: 4 },
];

test("builds a 30 × 40 G+1 project with explicit floor mapping and site setbacks", () => {
  const project = buildCADProject(
    { plotWidth: 30, plotLength: 40, rooms },
    context,
    { roadFacing: "North road", northSource: "compass-visible" },
  );

  assert.equal(project.levelCount, 2);
  assert.deepEqual(project.levels.map(({ id }) => id), ["G", "F1"]);
  assert.deepEqual(project.levels.map(({ elevationM }) => elevationM), [0.4, 3.5]);
  assert.deepEqual(project.rooms.map(({ levelId }) => levelId), ["G", "F1", "G"]);
  assert.deepEqual(project.rooms.map(({ levelSource }) => levelSource), ["explicit", "explicit", "explicit"]);
  assert.deepEqual(project.site, {
    plotWidth: 30,
    plotLength: 40,
    roadSide: "north",
    roadSource: "plotScan",
    entranceSide: null,
    setbacks: { north: 5, south: 5, east: 3, west: 3 },
    envelope: { x: 3, y: 5, width: 24, length: 30 },
  });
  assert.equal(project.geometry.plotAreaSqFt, 1200);
  assert.equal(project.geometry.sumRoomAreaSqFt, 216);
  assert.equal(project.geometry.overlapAreaSqFt, 8);
  assert.deepEqual(project.validation.overlaps, [
    { first: "Living", second: "Kitchen", levelId: "G", areaSqFt: 8, x: 13, y: 10, width: 2, length: 4 },
  ]);
  assert.deepEqual(project.geometry.groundBounds, { minX: 5, minY: 7, maxX: 17, maxY: 17 });
  assert.equal(project.validation.errors.length, 1);
  assert.match(project.validation.errors[0], /Living.*Kitchen.*G.*8 sq ft at x=13, y=10, width=2, length=4/);
  assert.ok(project.validation.warnings.some((warning) => /not a built-up-area measurement/.test(warning)));
});

test("does not guess missing multi-storey room assignments and permits legacy [F1] fallback", () => {
  const project = buildCADProject(
    {
      plotWidth: 30,
      plotLength: 40,
      rooms: [
        { name: "Unassigned", x: 1, y: 1, width: 4, length: 4 },
        { name: "Legacy room [F1]", x: 1, y: 1, width: 4, length: 4 },
      ],
    },
    { levelCount: 2 },
  );

  assert.deepEqual(project.rooms.map(({ levelId }) => levelId), [null, "F1"]);
  assert.equal(project.geometry.overlapAreaSqFt, 0);
  assert.ok(project.validation.warnings.some((warning) => /Unassigned has no floor assignment/.test(warning)));
  assert.ok(project.validation.errors.length === 0);
});

test("uses a visible scan cardinal only when no explicit road side overrides it", () => {
  const template = { plotWidth: 30, plotLength: 40, rooms: [{ name: "Room", x: 4, y: 6, width: 8, length: 9 }] };
  const fromScan = buildCADProject(template, {}, { roadFacing: "south side", northSource: "surveyed north arrow" });
  const explicit = buildCADProject(
    { ...template, plotWidth: 32, plotLength: 45 },
    { roadSide: "east", entranceSide: "west" },
    { roadFacing: "north", northSource: "visible" },
  );
  const imageOnly = buildCADProject(template, {}, { roadFacing: "north", northSource: "not-visible" });

  assert.equal(fromScan.site.roadSide, "south");
  assert.equal(fromScan.site.roadSource, "plotScan");
  assert.equal(explicit.site.roadSide, "east");
  assert.equal(explicit.site.roadSource, "explicit");
  assert.equal(explicit.site.entranceSide, "west");
  assert.equal(explicit.geometry.plotAreaSqFt, 1440);
  assert.deepEqual(explicit.geometry.groundBounds, { minX: 4, minY: 6, maxX: 12, maxY: 15 });
  assert.equal(imageOnly.site.roadSide, null);
  assert.equal(imageOnly.site.roadSource, "unknown");
});

test("treats empty select sides as absent and fits all floors into the setback envelope", () => {
  const template = {
    plotWidth: 30,
    plotLength: 40,
    rooms: [
      { name: "Ground living", x: 0, y: 0, width: 20, length: 20 },
      { name: "Upper living", x: 0, y: 0, width: 20, length: 20 },
      { name: "Ground kitchen", x: 15, y: 15, width: 15, length: 25 },
    ],
  };
  const project = buildCADProject(template, {
    autoFitLayout: true,
    levelCount: 2,
    roomLevels: { "0": "G", "1": "F1", "2": "G" },
    roadSide: "",
    entranceSide: "",
    setbackNorthFt: 5,
    setbackSouthFt: 5,
    setbackEastFt: 3,
    setbackWestFt: 3,
  }, { roadFacing: "north road", northSource: "visible" });

  assert.equal(project.site.roadSide, "north");
  assert.equal(project.site.roadSource, "plotScan");
  assert.equal(project.site.entranceSide, null);
  assert.equal(project.validation.errors.some((error) => /side must be/.test(error)), false);
  assert.equal(project.geometry.layoutAutoFitted, true);
  assert.deepEqual(project.rooms.map(({ levelId }) => levelId), ["G", "F1", "G"]);
  assert.deepEqual(project.rooms.map(({ x, y, width, length }) => ({ x, y, width, length })), [
    { x: 3, y: 5, width: 16, length: 15 },
    { x: 3, y: 5, width: 16, length: 15 },
    { x: 15, y: 16.25, width: 12, length: 18.75 },
  ]);
  for (const room of project.rooms) {
    assert.ok(room.x >= 3 && room.y >= 5);
    assert.ok(room.x + room.width <= 27 && room.y + room.length <= 35);
  }
  assert.equal(project.geometry.overlapAreaSqFt, 15);
  assert.deepEqual(project.validation.overlaps, [
    { first: "Ground living", second: "Ground kitchen", levelId: "G", areaSqFt: 15, x: 15, y: 16.25, width: 4, length: 3.75 },
  ]);
  assert.deepEqual(project.rooms.map(({ levelSource }) => levelSource), ["explicit", "explicit", "explicit"]);
  assert.ok(project.validation.warnings.some((warning) => /not measured room sizes/.test(warning)));
  assert.deepEqual(template.rooms[0], { name: "Ground living", x: 0, y: 0, width: 20, length: 20 });
});

test("does not auto-fit when the envelope is missing or an input rectangle is invalid", () => {
  const template = { plotWidth: 30, plotLength: 40, rooms: [{ name: "Room", x: 1, y: 2, width: 5, length: 6 }] };
  const noEnvelope = buildCADProject(template, { autoFitLayout: true });
  const invalidInput = buildCADProject(
    { ...template, rooms: [{ ...template.rooms[0], x: 28 }] },
    {
      autoFitLayout: true,
      setbackNorthFt: 5,
      setbackSouthFt: 5,
      setbackEastFt: 3,
      setbackWestFt: 3,
    },
  );

  assert.equal(noEnvelope.geometry.layoutAutoFitted, false);
  assert.deepEqual(noEnvelope.rooms[0], { ...template.rooms[0], levelId: "G", levelSource: "unspecified" });
  assert.ok(noEnvelope.validation.warnings.some((warning) => /four valid setbacks/.test(warning)));
  assert.equal(invalidInput.geometry.layoutAutoFitted, false);
  assert.equal(invalidInput.rooms[0].x, 28);
  assert.ok(invalidInput.validation.warnings.some((warning) => /every input room rectangle/.test(warning)));
});

test("reports absent and invalid numeric, bounds, and setback inputs without inventing dimensions", () => {
  const missing = buildCADProject(
    { plotWidth: 20, plotLength: 25, rooms: [{ name: "Room", x: 1, y: 1, width: 3, length: 4 }] },
    {},
  );
  assert.equal(missing.levelCount, 1);
  assert.equal(missing.vertical.groundFFLM, null);
  assert.equal(missing.vertical.floorToFloorM, null);
  assert.equal(missing.openings.doorWidthMm, null);
  assert.equal(missing.site.setbacks, null);
  assert.equal(missing.geometry.layoutAutoFitted, false);
  assert.equal(missing.validation.errors.length, 0);

  const invalid = buildCADProject(
    {
      plotWidth: 20,
      plotLength: 25,
      rooms: [
        { name: "Outside", x: 18, y: 1, width: 5, length: 5 },
        { name: "Bad size", x: 0, y: 0, width: Number.NaN, length: 5 },
      ],
    },
    { levelCount: 2, floorToFloorM: 0, setbackNorthFt: 4 },
  );
  assert.ok(invalid.validation.errors.some((error) => /Outside/.test(error)));
  assert.ok(invalid.validation.errors.some((error) => /invalid name, dimensions, or bounds/.test(error)));
  assert.ok(invalid.validation.errors.some((error) => /floorToFloorM/.test(error)));
  assert.ok(invalid.validation.errors.some((error) => /All four setbacks/.test(error)));
  assert.equal(invalid.site.envelope, null);
  assert.equal(invalid.geometry.layoutAutoFitted, false);
});

test("rejects infeasible setback envelopes and footprints outside the envelope", () => {
  const tooNarrow = buildCADProject(
    { plotWidth: 30, plotLength: 40, rooms: [{ name: "Room", x: 2, y: 2, width: 5, length: 5 }] },
    { setbackWestFt: 16, setbackEastFt: 15, setbackNorthFt: 1, setbackSouthFt: 1 },
  );
  assert.ok(tooNarrow.validation.errors.some((error) => /no positive building envelope/.test(error)));
  assert.equal(tooNarrow.site.envelope, null);

  const footprintOutside = buildCADProject(
    { plotWidth: 30, plotLength: 40, rooms: [{ name: "Room", x: 2, y: 2, width: 5, length: 5 }] },
    { setbackWestFt: 4, setbackEastFt: 4, setbackNorthFt: 4, setbackSouthFt: 4 },
  );
  assert.ok(footprintOutside.validation.errors.some((error) =>
    /Room "Room" on G at x=2, y=2, width=5, length=5 extends beyond setback envelope x=4, y=4, width=22, length=32/.test(error)));
});

test("uses stable room ids after removing and reordering rooms, never stale numeric mappings", () => {
  const project = buildCADProject(
    {
      plotWidth: 30,
      plotLength: 40,
      rooms: [
        { id: "room-b", name: "Upper", x: 1, y: 1, width: 4, length: 4 },
        { id: "room-a", name: "Ground", x: 10, y: 10, width: 4, length: 4 },
      ],
    },
    {
      levelCount: 2,
      roomLevels: { "0": "G", "1": "F1", "room-a": "G", "room-b": "F1" },
    },
  );
  assert.deepEqual(project.rooms.map(({ levelId, levelSource }) => ({ levelId, levelSource })), [
    { levelId: "F1", levelSource: "explicit" },
    { levelId: "G", levelSource: "explicit" },
  ]);

  const duplicateIds = buildCADProject(
    {
      plotWidth: 30,
      plotLength: 40,
      rooms: [
        { id: "same", name: "One", x: 1, y: 1, width: 2, length: 2 },
        { id: "same", name: "Two", x: 5, y: 5, width: 2, length: 2 },
      ],
    },
    { levelCount: 1, roomLevels: { same: "G" } },
  );
  assert.ok(duplicateIds.validation.errors.some((error) => /Duplicate room id "same"/.test(error)));
});

test("checks setback containment for upper floors and reports inferred levels as unspecified", () => {
  const outsideF1 = buildCADProject(
    {
      plotWidth: 30,
      plotLength: 40,
      rooms: [
        { id: "ground", name: "Ground", x: 4, y: 6, width: 5, length: 5 },
        { id: "upper", name: "Upper", x: 1, y: 7, width: 2, length: 3 },
      ],
    },
    {
      levelCount: 2,
      roomLevels: { ground: "G", upper: "F1" },
      setbackNorthFt: 5,
      setbackSouthFt: 5,
      setbackEastFt: 3,
      setbackWestFt: 3,
    },
  );
  assert.ok(outsideF1.validation.errors.some((error) =>
    /Room "Upper" on F1 at x=1, y=7, width=2, length=3 extends beyond setback envelope x=3, y=5, width=24, length=30/.test(error)));

  const inferred = buildCADProject(
    { plotWidth: 30, plotLength: 40, rooms: [{ name: "Legacy upper [F1]", x: 1, y: 1, width: 3, length: 3 }] },
    {},
  );
  assert.equal(inferred.levelCount, 2);
  assert.equal(inferred.rooms[0].levelId, "F1");
  assert.equal(inferred.rooms[0].levelSource, "legacy");
  assert.ok(inferred.validation.warnings.some((warning) => /not formally specified or approved/.test(warning)));
});

test("auto-fit tolerates roundoff at touching room and setback edges", () => {
  const project = buildCADProject(
    {
      plotWidth: 30,
      plotLength: 40,
      rooms: [
        { id: "a", name: "North zone", x: 0, y: 0, width: 30, length: 33.3 },
        { id: "b", name: "South zone", x: 0, y: 33.3, width: 30, length: 6.7 },
      ],
    },
    {
      levelCount: 1,
      roomLevels: { a: "G", b: "G" },
      setbackNorthFt: 5,
      setbackSouthFt: 5,
      setbackEastFt: 3,
      setbackWestFt: 3,
      autoFitLayout: true,
    },
  );
  assert.deepEqual(project.validation.errors, []);
  assert.deepEqual(project.validation.overlaps, []);
});