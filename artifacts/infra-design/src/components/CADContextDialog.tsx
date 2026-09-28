import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { CADProjectContext } from "@/lib/cadProject";

type RoomSummary = { id?: string; name: string };
type FloorContext = CADProjectContext & { autoFitLayout?: boolean };

const noteFields: { name: keyof CADProjectContext; label: string; hint: string }[] = [
  { name: "sitePlanning", label: "Survey, road and planning constraints", hint: "e.g. measured setbacks or authority reference" },
  { name: "floorLevels", label: "Ground datum, floor heights and roof level", hint: "e.g. measured FFLs and floor-to-floor dimensions" },
  { name: "openings", label: "Doors and windows", hint: "e.g. opening sizes, locations, head and sill levels" },
  { name: "facade", label: "Facade and materials", hint: "e.g. wall assembly, roof form, finish specification" },
  { name: "structure", label: "Structural design information", hint: "e.g. supplied grid or member schedule" },
  { name: "foundation", label: "Soil report and foundation information", hint: "e.g. verified bearing value or designed foundation reference" },
  { name: "electrical", label: "Electrical schedule", hint: "e.g. service entrance, load and circuit schedule" },
  { name: "plumbing", label: "Water and drainage schedule", hint: "e.g. water source, fixtures and drain invert levels" },
  { name: "sewage", label: "Sewage / sewer connection", hint: "e.g. sewer connection, inspection chambers, invert levels" },
  { name: "roof", label: "Roof design information", hint: "e.g. roof material, slope, outlets and rainwater discharge" },
];

const sides = ["north", "south", "east", "west"] as const;
const numericFields: { name: keyof FloorContext; label: string; unit: string }[] = [
  { name: "setbackNorthFt", label: "North setback", unit: "ft" },
  { name: "setbackSouthFt", label: "South setback", unit: "ft" },
  { name: "setbackEastFt", label: "East setback", unit: "ft" },
  { name: "setbackWestFt", label: "West setback", unit: "ft" },
  { name: "groundFFLM", label: "Ground FFL", unit: "m" },
  { name: "floorToFloorM", label: "Floor to floor", unit: "m" },
  { name: "roofLevelM", label: "Roof level", unit: "m" },
  { name: "parapetM", label: "Parapet height", unit: "m" },
  { name: "slabThicknessMm", label: "Slab thickness", unit: "mm" },
  { name: "doorWidthMm", label: "Door width", unit: "mm" },
  { name: "doorHeightMm", label: "Door height", unit: "mm" },
  { name: "windowWidthMm", label: "Window width", unit: "mm" },
  { name: "windowHeightMm", label: "Window height", unit: "mm" },
];

function makeDefaults(value: Partial<FloorContext>): FloorContext {
  return {
    ...Object.fromEntries(noteFields.map(({ name }) => [name, value[name] ?? ""])),
    levelCount: value.levelCount,
    roomLevels: value.roomLevels ?? {},
    autoFitLayout: value.autoFitLayout ?? false,
    roadSide: value.roadSide,
    entranceSide: value.entranceSide,
    setbackNorthFt: value.setbackNorthFt,
    setbackSouthFt: value.setbackSouthFt,
    setbackEastFt: value.setbackEastFt,
    setbackWestFt: value.setbackWestFt,
    groundFFLM: value.groundFFLM,
    floorToFloorM: value.floorToFloorM,
    roofLevelM: value.roofLevelM,
    parapetM: value.parapetM,
    slabThicknessMm: value.slabThicknessMm,
    doorWidthMm: value.doorWidthMm,
    doorHeightMm: value.doorHeightMm,
    windowWidthMm: value.windowWidthMm,
    windowHeightMm: value.windowHeightMm,
  } as FloorContext;
}

function numericValue(raw: unknown): number | undefined {
  if (raw === "" || raw === null || raw === undefined) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function CADContextDialog({
  open, onOpenChange, value, rooms, onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: Partial<FloorContext>;
  rooms: RoomSummary[];
  onSave: (value: FloorContext) => void;
}) {
  const form = useForm<FloorContext>({
    defaultValues: makeDefaults(value),
  });
  const { reset } = form;
  const levelCount = form.watch("levelCount") ?? 1;
  const floorOptions = Array.from({ length: Math.max(1, Number(levelCount) || 1) }, (_, index) =>
    index === 0 ? { value: "G", label: "Ground (G)" } : { value: `F${index}`, label: `Floor ${index} (F${index})` },
  );

  useEffect(() => {
    if (open) reset(makeDefaults(value));
  }, [open, value, reset]);

  const selectClass = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary";
  const inputClass = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[calc(100vw-2rem)] max-w-3xl flex-col overflow-hidden p-0">
        <div className="shrink-0 px-6 pt-6">
          <DialogHeader>
            <DialogTitle>CAD report project context</DialogTitle>
            <DialogDescription>
              Add known project information to structure the drawing set. Blank optional dimensions are left unspecified;
              submitted details are project inputs, not verified measurements or engineering design.
            </DialogDescription>
          </DialogHeader>
        </div>
        <div className="min-h-0 overflow-y-auto px-6 pb-6">
          <form onSubmit={form.handleSubmit((submitted) => onSave(submitted))} className="grid gap-5">
            <section className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cad-level-count" className="mb-1.5 block text-sm font-medium">Number of floors</label>
                <select
                  id="cad-level-count"
                  data-testid="select-cad-level-count"
                  className={selectClass}
                  aria-invalid={!!form.formState.errors.levelCount}
                  {...form.register("levelCount", {
                    required: "Choose the number of floors before saving.",
                    setValueAs: numericValue,
                  })}
                >
                  <option value="">Choose floor count</option>
                  {[1, 2, 3, 4].map((count) => <option key={count} value={count}>{count} {count === 1 ? "floor" : "floors"}</option>)}
                </select>
                {form.formState.errors.levelCount && (
                  <p role="alert" className="mt-1 text-xs text-red-700">{form.formState.errors.levelCount.message}</p>
                )}
              </div>
              <div>
                <label htmlFor="cad-road-side" className="mb-1.5 block text-sm font-medium">Road side</label>
                <select id="cad-road-side" data-testid="select-cad-road-side" className={selectClass} {...form.register("roadSide")}>
                  <option value="">Not specified</option>
                  {sides.map((side) => <option key={side} value={side}>{side[0].toUpperCase() + side.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="cad-entrance-side" className="mb-1.5 block text-sm font-medium">Main entrance side</label>
                <select id="cad-entrance-side" data-testid="select-cad-entrance-side" className={selectClass} {...form.register("entranceSide")}>
                  <option value="">Not specified</option>
                  {sides.map((side) => <option key={side} value={side}>{side[0].toUpperCase() + side.slice(1)}</option>)}
                </select>
              </div>
            </section>

            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                data-testid="checkbox-cad-auto-fit-layout"
                className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
                {...form.register("autoFitLayout")}
              />
              <span>Fit schematic template zones within setbacks (changes room dimensions)</span>
            </label>

            {rooms.length > 0 && (
              <section className="grid gap-3">
                <div>
                  <h3 className="text-sm font-semibold">Room floor assignments</h3>
                  <p className="text-xs text-muted-foreground">Assignments use stable room IDs when available.</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {rooms.map((room, index) => {
                    const roomKey = room.id?.trim() || String(index);
                    const fieldName = `roomLevels.${roomKey}` as const;
                    const roomError = form.getFieldState(fieldName).error;
                    return (
                      <div key={roomKey} className="grid grid-cols-[minmax(0,1fr)_minmax(7rem,auto)] items-center gap-3">
                        <label htmlFor={`cad-room-level-${roomKey}`} className="truncate text-sm">{room.name}</label>
                        <div>
                          <select
                            id={`cad-room-level-${roomKey}`}
                            data-testid={`select-cad-room-level-${roomKey}`}
                            aria-invalid={!!roomError}
                            className={selectClass}
                            {...form.register(fieldName, {
                              validate: (assignment) => Number(levelCount) < 2 || !!assignment ||
                                "Select a floor for this room before saving.",
                            })}
                          >
                            <option value="">Unassigned</option>
                            {floorOptions.map((floor) => <option key={floor.value} value={floor.value}>{floor.label}</option>)}
                          </select>
                          {roomError && (
                            <p role="alert" className="mt-1 text-xs text-red-700">{roomError.message}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <section className="grid gap-3">
              <h3 className="text-sm font-semibold">Optional site dimensions</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {numericFields.slice(0, 4).map(({ name, label, unit }) => (
                  <label key={name} className="grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-3 text-sm">
                    <span>{label}</span>
                    <span className="flex items-center gap-2">
                      <input aria-label={`${label} (${unit})`} data-testid={`input-cad-${name}`} type="number" step="any" className={inputClass}
                        {...form.register(name, { setValueAs: numericValue })} />
                      <span className="text-xs text-muted-foreground">{unit}</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>

            <section className="grid gap-3">
              <h3 className="text-sm font-semibold">Optional level and opening dimensions</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {numericFields.slice(4).map(({ name, label, unit }) => (
                  <label key={name} className="grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-3 text-sm">
                    <span>{label}</span>
                    <span className="flex items-center gap-2">
                      <input aria-label={`${label} (${unit})`} data-testid={`input-cad-${name}`} type="number" step="any" className={inputClass}
                        {...form.register(name, { setValueAs: numericValue })} />
                      <span className="text-xs text-muted-foreground">{unit}</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>

            <details className="rounded-lg border border-border p-4">
              <summary className="cursor-pointer text-sm font-semibold">Additional project notes</summary>
              <p className="mt-2 text-xs text-muted-foreground">These notes are optional and retain the existing project-context fields.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {noteFields.map(({ name, label, hint }) => (
                  <label key={name} className="grid gap-1.5 text-sm font-medium">
                    {label}
                    <textarea
                      {...form.register(name)}
                      data-testid={`input-cad-${name}`}
                      maxLength={180}
                      rows={3}
                      placeholder={hint}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal outline-none focus:ring-2 focus:ring-primary"
                    />
                  </label>
                ))}
              </div>
            </details>

            <div className="sticky bottom-0 -mx-6 flex justify-end gap-2 border-t border-border bg-background px-6 py-4">
              <button type="button" data-testid="button-cancel-cad-context" onClick={() => onOpenChange(false)}
                className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
              <button type="submit" data-testid="button-save-cad-context"
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Save context</button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}