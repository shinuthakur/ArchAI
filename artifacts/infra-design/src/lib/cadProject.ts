export type CADCardinal = "north" | "south" | "east" | "west";
export type CADLevelId = "G" | "F1" | "F2" | "F3";

export type CADProjectContext = {
  sitePlanning: string;
  floorLevels: string;
  openings: string;
  facade: string;
  structure: string;
  foundation: string;
  electrical: string;
  plumbing: string;
  sewage: string;
  roof: string;
  levelCount?: number;
  roomLevels?: Record<string, string>;
  autoFitLayout?: boolean;
  roadSide?: CADCardinal | "";
  entranceSide?: CADCardinal | "";
  setbackNorthFt?: number;
  setbackSouthFt?: number;
  setbackEastFt?: number;
  setbackWestFt?: number;
  groundFFLM?: number;
  floorToFloorM?: number;
  roofLevelM?: number;
  parapetM?: number;
  slabThicknessMm?: number;
  doorWidthMm?: number;
  doorHeightMm?: number;
  windowWidthMm?: number;
  windowHeightMm?: number;
};

export type CADRoomInput = {
  id?: string;
  name: string;
  x: number;
  y: number;
  width: number;
  length: number;
  height?: number;
  color?: string;
};

export type CADRoom = CADRoomInput & {
  levelId: CADLevelId | null;
  levelSource: "explicit" | "legacy" | "unspecified";
};
export type CADLevel = { id: CADLevelId; label: string; elevationM: number | null };

export type CADProject = {
  rooms: CADRoom[];
  levels: CADLevel[];
  levelCount: number;
  site: {
    plotWidth: number;
    plotLength: number;
    roadSide: CADCardinal | null;
    roadSource: "explicit" | "plotScan" | "unknown";
    entranceSide: CADCardinal | null;
    setbacks: { north: number; south: number; east: number; west: number } | null;
    envelope: { x: number; y: number; width: number; length: number } | null;
  };
  geometry: {
    plotAreaSqFt: number | null;
    sumRoomAreaSqFt: number | null;
    groundBounds: { minX: number; minY: number; maxX: number; maxY: number } | null;
    overlapAreaSqFt: number;
    layoutAutoFitted: boolean;
  };
  vertical: {
    groundFFLM: number | null;
    floorToFloorM: number | null;
    roofLevelM: number | null;
    parapetM: number | null;
    slabThicknessMm: number | null;
  };
  openings: {
    doorWidthMm: number | null;
    doorHeightMm: number | null;
    windowWidthMm: number | null;
    windowHeightMm: number | null;
  };
  validation: {
    errors: string[];
    warnings: string[];
    overlaps: {
      first: string;
      second: string;
      levelId: CADLevelId;
      areaSqFt: number;
      x: number;
      y: number;
      width: number;
      length: number;
    }[];
  };
};

type PlotScanInput = { roadFacing?: string; northSource?: string } | null;
type Cardinal = CADCardinal;
const CARDINALS: Cardinal[] = ["north", "south", "east", "west"];
const FLOOR_IDS: CADLevelId[] = ["G", "F1", "F2", "F3"];
const GEOMETRY_EPSILON = 1e-6;

function isCardinal(value: unknown): value is Cardinal {
  return typeof value === "string" && CARDINALS.includes(value.toLowerCase() as Cardinal);
}

function parseLevel(value: string): CADLevelId | null {
  const normalized = value.trim().toUpperCase();
  if (normalized === "G" || normalized === "GROUND" || normalized === "GROUND FLOOR") return "G";
  const match = normalized.match(/^F?([1-3])$/);
  return match ? `F${match[1]}` as CADLevelId : null;
}

function cardinalFromScan(scan?: PlotScanInput): Cardinal | null {
  if (!scan?.northSource?.trim() || scan.northSource.trim().toLowerCase() === "not-visible") return null;
  const matches = scan.roadFacing?.match(/\b(north|south|east|west)\b/gi) ?? [];
  const unique = [...new Set(matches.map((side) => side.toLowerCase()))];
  return unique.length === 1 ? unique[0] as Cardinal : null;
}

function finiteOrNull(value: number | undefined): number | null {
  return value !== undefined && Number.isFinite(value) ? value : null;
}

function roomArea(room: CADRoomInput): number | null {
  const area = room.width * room.length;
  return Number.isFinite(area) ? area : null;
}

export function buildCADProject(
  template: { plotWidth: number; plotLength: number; rooms: CADRoomInput[] },
  context: Partial<CADProjectContext>,
  plotScan?: PlotScanInput,
): CADProject {
  const errors: string[] = [];
  const warnings: string[] = [];
  const overlaps: CADProject["validation"]["overlaps"] = [];
  const plotWidth = template.plotWidth;
  const plotLength = template.plotLength;
  const validPlotWidth = Number.isFinite(plotWidth) && plotWidth > 0;
  const validPlotLength = Number.isFinite(plotLength) && plotLength > 0;

  if (!validPlotWidth) errors.push("Plot width must be a finite positive number.");
  if (!validPlotLength) errors.push("Plot length must be a finite positive number.");
  if (!Array.isArray(template.rooms)) errors.push("Rooms must be supplied as an array.");
  const inputRooms = Array.isArray(template.rooms) ? template.rooms : [];
  const idOccurrences = new Map<string, number[]>();
  inputRooms.forEach((room, index) => {
    const id = typeof room?.id === "string" && room.id.trim() ? room.id : null;
    if (id) idOccurrences.set(id, [...(idOccurrences.get(id) ?? []), index]);
  });
  for (const [id, indexes] of idOccurrences) {
    if (indexes.length > 1) {
      errors.push(`Duplicate room id "${id}" found at room indexes ${indexes.join(", ")}.`);
    }
  }

  const explicitRoad = context.roadSide;
  const roadSideIsAbsent = explicitRoad === undefined || explicitRoad === "";
  const roadSide = !roadSideIsAbsent && isCardinal(explicitRoad)
    ? explicitRoad.toLowerCase() as Cardinal
    : cardinalFromScan(plotScan);
  const roadSource: CADProject["site"]["roadSource"] = isCardinal(explicitRoad)
    ? "explicit"
    : roadSide ? "plotScan" : "unknown";
  if (!roadSideIsAbsent && !isCardinal(explicitRoad)) {
    errors.push("Road side must be north, south, east, or west.");
  }
  const entranceSideIsAbsent = context.entranceSide === undefined || context.entranceSide === "";
  const entranceSide = entranceSideIsAbsent
    ? null
    : isCardinal(context.entranceSide) ? context.entranceSide.toLowerCase() as Cardinal : null;
  if (!entranceSideIsAbsent && !isCardinal(context.entranceSide)) {
    errors.push("Entrance side must be north, south, east, or west.");
  }
  if (context.autoFitLayout !== undefined && typeof context.autoFitLayout !== "boolean") {
    errors.push("autoFitLayout must be a boolean.");
  }

  const numericFields = [
    "levelCount", "setbackNorthFt", "setbackSouthFt", "setbackEastFt", "setbackWestFt",
    "groundFFLM", "floorToFloorM", "roofLevelM", "parapetM", "slabThicknessMm",
    "doorWidthMm", "doorHeightMm", "windowWidthMm", "windowHeightMm",
  ] as const;
  for (const field of numericFields) {
    const value = context[field];
    if (value !== undefined && !Number.isFinite(value)) errors.push(`${field} must be a finite number.`);
  }
  const positiveFields = [
    "floorToFloorM", "slabThicknessMm", "doorWidthMm", "doorHeightMm", "windowWidthMm", "windowHeightMm",
  ] as const;
  for (const field of positiveFields) {
    const value = context[field];
    if (value !== undefined && Number.isFinite(value) && value <= 0) {
      errors.push(`${field} must be greater than zero.`);
    }
  }
  if (context.parapetM !== undefined && Number.isFinite(context.parapetM) && context.parapetM < 0) {
    errors.push("parapetM cannot be negative.");
  }
  if (context.slabThicknessMm !== undefined && Number.isFinite(context.slabThicknessMm) && context.slabThicknessMm < 0) {
    errors.push("slabThicknessMm cannot be negative.");
  }

  const setbackKeys = ["setbackNorthFt", "setbackSouthFt", "setbackEastFt", "setbackWestFt"] as const;
  const suppliedSetbacks = setbackKeys.filter((key) => context[key] !== undefined).length;
  let setbacks: CADProject["site"]["setbacks"] = null;
  let envelope: CADProject["site"]["envelope"] = null;
  if (suppliedSetbacks > 0 && suppliedSetbacks < setbackKeys.length) {
    errors.push("All four setbacks are required to calculate the setback envelope.");
  } else if (suppliedSetbacks === setbackKeys.length) {
    const values = setbackKeys.map((key) => context[key] as number);
    if (values.every((value) => Number.isFinite(value) && value >= 0)) {
      const [north, south, east, west] = values;
      setbacks = { north, south, east, west };
      if (validPlotWidth && validPlotLength) {
        const width = plotWidth - west - east;
        const length = plotLength - north - south;
        if (width <= 0 || length <= 0) {
          errors.push("Setbacks leave no positive building envelope within the plot.");
        } else {
          envelope = { x: west, y: north, width, length };
        }
      }
    } else {
      errors.push("Setbacks must each be finite non-negative numbers.");
    }
  }

  let layoutAutoFitted = false;
  let projectRooms = inputRooms;
  if (context.autoFitLayout === true) {
    const validInputRectangles = inputRooms.length > 0 && validPlotWidth && validPlotLength &&
      inputRooms.every((room) => Boolean(room) &&
        [room.x, room.y, room.width, room.length].every(Number.isFinite) &&
        room.width > 0 && room.length > 0 && Number.isFinite(room.width * room.length) &&
        Number.isFinite(room.x + room.width) && Number.isFinite(room.y + room.length) &&
        room.x >= 0 && room.y >= 0 && room.x + room.width <= plotWidth && room.y + room.length <= plotLength);
    if (!envelope) {
      warnings.push("Layout auto-fit was not applied because four valid setbacks and a positive envelope are required.");
    } else if (!validInputRectangles) {
      warnings.push("Layout auto-fit was not applied because every input room rectangle must be valid and within the plot.");
    } else {
      const sourceBounds = inputRooms.reduce((bounds, room) => ({
        minX: Math.min(bounds.minX, room.x),
        minY: Math.min(bounds.minY, room.y),
        maxX: Math.max(bounds.maxX, room.x + room.width),
        maxY: Math.max(bounds.maxY, room.y + room.length),
      }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
      const scaleX = envelope.width / (sourceBounds.maxX - sourceBounds.minX);
      const scaleY = envelope.length / (sourceBounds.maxY - sourceBounds.minY);
      if (!Number.isFinite(scaleX) || !Number.isFinite(scaleY) || scaleX <= 0 || scaleY <= 0) {
        warnings.push("Layout auto-fit was not applied because the required affine scale is not finite.");
      } else {
        projectRooms = inputRooms.map((room) => ({
          ...room,
          x: envelope!.x + (room.x - sourceBounds.minX) * scaleX,
          y: envelope!.y + (room.y - sourceBounds.minY) * scaleY,
          width: room.width * scaleX,
          length: room.length * scaleY,
        }));
        layoutAutoFitted = true;
        warnings.push("Room dimensions changed from the current schematic room inputs during auto-fit; they are not measured room sizes.");
      }
    }
  }

  const legacyOrExplicit = inputRooms.map((room, index) => {
    const stableId = typeof room?.id === "string" && room.id.trim() ? room.id : null;
    const levelKey = stableId ?? String(index);
    const hasExplicit = context.roomLevels !== undefined &&
      Object.prototype.hasOwnProperty.call(context.roomLevels, levelKey);
    if (hasExplicit) {
      const value = context.roomLevels?.[levelKey] ?? "";
      const parsed = parseLevel(value);
      if (value.trim() && !parsed) errors.push(`Room ${room?.name || index + 1} has an invalid floor assignment: ${value}.`);
      return { levelId: parsed, levelSource: parsed ? "explicit" as const : "unspecified" as const };
    }
    const isLegacyFirstFloor = Boolean(room && typeof room.name === "string" && /\[F1\]\s*$/i.test(room.name));
    return {
      levelId: isLegacyFirstFloor ? "F1" as CADLevelId : null,
      levelSource: isLegacyFirstFloor ? "legacy" as const : "unspecified" as const,
    };
  });

  const inferredLevelCount = Math.max(
    1,
    ...legacyOrExplicit.map(({ levelId }) => levelId ? FLOOR_IDS.indexOf(levelId) + 1 : 1),
  );
  let levelCount = context.levelCount;
  if (levelCount !== undefined && Number.isFinite(levelCount) &&
      (!Number.isInteger(levelCount) || levelCount < 1 || levelCount > 4)) {
    errors.push("levelCount must be an integer from 1 through 4.");
    levelCount = inferredLevelCount;
  }
  if (levelCount === undefined) levelCount = inferredLevelCount;
  if (!Number.isFinite(levelCount) || levelCount < 1 || levelCount > 4) levelCount = 1;
  levelCount = Math.floor(levelCount);
  if (context.levelCount === undefined) {
    warnings.push("Floor count was inferred and is not formally specified or approved.");
  }

  const rooms: CADRoom[] = projectRooms.map((room, index) => {
    const validShape = Boolean(room) && typeof room.name === "string" && Boolean(room.name.trim()) &&
      [room.x, room.y, room.width, room.length].every(Number.isFinite) &&
      room.width > 0 && room.length > 0 && Number.isFinite(room.width * room.length) &&
      Number.isFinite(room.x + room.width) && Number.isFinite(room.y + room.length) &&
      (room.height === undefined || (Number.isFinite(room.height) && room.height >= 0));
    if (!validShape) {
      errors.push(`Room ${index + 1} has invalid name, dimensions, or bounds.`);
    } else if (room.x < -GEOMETRY_EPSILON || room.y < -GEOMETRY_EPSILON ||
        (validPlotWidth && room.x + room.width > plotWidth + GEOMETRY_EPSILON) ||
        (validPlotLength && room.y + room.length > plotLength + GEOMETRY_EPSILON)) {
      errors.push(`Room ${room.name} lies outside the ${plotWidth} × ${plotLength} ft plot.`);
    }

    let levelId = legacyOrExplicit[index]?.levelId ?? null;
    const levelSource = legacyOrExplicit[index]?.levelSource ?? "unspecified";
    if (levelId && FLOOR_IDS.indexOf(levelId) >= levelCount) {
      errors.push(`Room ${room?.name || index + 1} is assigned to ${levelId}, beyond the ${levelCount}-floor project.`);
      levelId = null;
    }
    if (!levelId && levelCount > 1) {
      warnings.push(`Room ${room?.name || index + 1} has no floor assignment; no floor was inferred.`);
    } else if (!levelId && levelCount === 1) {
      levelId = "G";
    }
    return { ...room, levelId, levelSource };
  });

  const validRooms = rooms.filter((room) => {
    const source = room;
    return Boolean(source) && typeof source.name === "string" && Boolean(source.name.trim()) &&
      [source.x, source.y, source.width, source.length].every(Number.isFinite) &&
      source.width > 0 && source.length > 0 && Number.isFinite(source.width * source.length) &&
      Number.isFinite(source.x + source.width) && Number.isFinite(source.y + source.length) &&
      (source.height === undefined || (Number.isFinite(source.height) && source.height >= 0)) &&
      source.x >= -GEOMETRY_EPSILON && source.y >= -GEOMETRY_EPSILON &&
      (!validPlotWidth || source.x + source.width <= plotWidth + GEOMETRY_EPSILON) &&
      (!validPlotLength || source.y + source.length <= plotLength + GEOMETRY_EPSILON);
  });

  const groundRooms = validRooms.filter((room) => room.levelId === "G");
  const groundBounds = groundRooms.length ? groundRooms.reduce((bounds, room) => ({
    minX: Math.min(bounds.minX, room.x),
    minY: Math.min(bounds.minY, room.y),
    maxX: Math.max(bounds.maxX, room.x + room.width),
    maxY: Math.max(bounds.maxY, room.y + room.length),
  }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }) : null;

  let overlapAreaSqFt = 0;
  for (let firstIndex = 0; firstIndex < validRooms.length; firstIndex += 1) {
    for (let secondIndex = firstIndex + 1; secondIndex < validRooms.length; secondIndex += 1) {
      const first = validRooms[firstIndex];
      const second = validRooms[secondIndex];
      if (!first.levelId || first.levelId !== second.levelId) continue;
      const width = Math.max(0, Math.min(first.x + first.width, second.x + second.width) - Math.max(first.x, second.x));
      const length = Math.max(0, Math.min(first.y + first.length, second.y + second.length) - Math.max(first.y, second.y));
      const area = width * length;
      if (width > GEOMETRY_EPSILON && length > GEOMETRY_EPSILON) {
        const overlap = {
          first: first.name,
          second: second.name,
          levelId: first.levelId,
          areaSqFt: area,
          x: Math.max(first.x, second.x),
          y: Math.max(first.y, second.y),
          width,
          length,
        };
        overlaps.push(overlap);
        errors.push(
          `Rooms "${overlap.first}" and "${overlap.second}" overlap on ${overlap.levelId}: ` +
          `${overlap.areaSqFt} sq ft at x=${overlap.x}, y=${overlap.y}, width=${overlap.width}, length=${overlap.length}.`,
        );
        overlapAreaSqFt += area;
      }
    }
  }

  if (envelope) {
    for (const room of rooms) {
      if (!room.levelId || ![room.x, room.y, room.width, room.length].every(Number.isFinite) ||
          room.width <= 0 || room.length <= 0 ||
          !Number.isFinite(room.x + room.width) || !Number.isFinite(room.y + room.length)) continue;
      if (room.x < envelope.x - GEOMETRY_EPSILON || room.y < envelope.y - GEOMETRY_EPSILON ||
          room.x + room.width > envelope.x + envelope.width + GEOMETRY_EPSILON ||
          room.y + room.length > envelope.y + envelope.length + GEOMETRY_EPSILON) {
        errors.push(
          `Room "${room.name}" on ${room.levelId} at x=${room.x}, y=${room.y}, width=${room.width}, length=${room.length} ` +
          `extends beyond setback envelope x=${envelope.x}, y=${envelope.y}, width=${envelope.width}, length=${envelope.length}.`,
        );
      }
    }
  }

  const sumRoomAreaSqFt = rooms.reduce((sum, room) => {
    const valid = validRooms.includes(room);
    if (!valid) return sum;
    const area = roomArea(room);
    return area === null ? sum : sum + area;
  }, 0);
  const finiteRoomArea = Number.isFinite(sumRoomAreaSqFt) ? sumRoomAreaSqFt : null;
  if (finiteRoomArea !== null && inputRooms.length > 0) {
    warnings.push("Summed room-zone area is not a built-up-area measurement.");
  } else if (finiteRoomArea === null) {
    errors.push("The supplied room-zone area total is outside the finite numeric range.");
  }

  const floorToFloorM = finiteOrNull(context.floorToFloorM);
  const groundFFLM = finiteOrNull(context.groundFFLM);
  const levels: CADLevel[] = FLOOR_IDS.slice(0, levelCount).map((id, index) => ({
    id,
    label: id === "G" ? "Ground" : `Floor ${index}`,
    elevationM: index === 0
      ? groundFFLM
      : groundFFLM !== null && floorToFloorM !== null
        ? groundFFLM + floorToFloorM * index
        : null,
  }));

  const plotAreaSqFt = validPlotWidth && validPlotLength && Number.isFinite(plotWidth * plotLength)
    ? plotWidth * plotLength
    : null;

  return {
    rooms,
    levels,
    levelCount,
    site: {
      plotWidth,
      plotLength,
      roadSide,
      roadSource,
      entranceSide,
      setbacks,
      envelope,
    },
    geometry: {
      plotAreaSqFt,
      sumRoomAreaSqFt: finiteRoomArea,
      groundBounds,
      overlapAreaSqFt,
      layoutAutoFitted,
    },
    vertical: {
      groundFFLM,
      floorToFloorM,
      roofLevelM: finiteOrNull(context.roofLevelM),
      parapetM: finiteOrNull(context.parapetM),
      slabThicknessMm: finiteOrNull(context.slabThicknessMm),
    },
    openings: {
      doorWidthMm: finiteOrNull(context.doorWidthMm),
      doorHeightMm: finiteOrNull(context.doorHeightMm),
      windowWidthMm: finiteOrNull(context.windowWidthMm),
      windowHeightMm: finiteOrNull(context.windowHeightMm),
    },
    validation: { errors, warnings, overlaps },
  };
}