import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import type { CADProjectContext } from "@/lib/generateCAD";

const fields: { name: keyof CADProjectContext; label: string; hint: string }[] = [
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

export function CADContextDialog({
  open, onOpenChange, value, onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: Partial<CADProjectContext>;
  onSave: (value: CADProjectContext) => void;
}) {
  const form = useForm<CADProjectContext>({
    defaultValues: Object.fromEntries(fields.map(({ name }) => [name, value[name] ?? ""])) as CADProjectContext,
  });
  useEffect(() => {
    if (open) form.reset(Object.fromEntries(fields.map(({ name }) => [name, value[name] ?? ""])) as CADProjectContext);
  }, [open, value, form]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>CAD report project context</DialogTitle>
          <DialogDescription>
            Add only information you have. Provided text appears on the relevant PDF sheets as unverified project input;
            blank fields remain marked for completion. This does not create measured geometry from text alone.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSave)} className="grid gap-4 sm:grid-cols-2">
            {fields.map(({ name, label, hint }) => (
              <FormField key={name} control={form.control} name={name} render={({ field }) => (
                <FormItem>
                  <FormLabel>{label}</FormLabel>
                  <FormControl>
                    <textarea
                      {...field}
                      data-testid={`input-cad-${name}`}
                      maxLength={180}
                      rows={3}
                      placeholder={hint}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />
                  </FormControl>
                </FormItem>
              )} />
            ))}
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button type="button" data-testid="button-cancel-cad-context" onClick={() => onOpenChange(false)}
                className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
              <button type="submit" data-testid="button-save-cad-context"
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Save context</button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}