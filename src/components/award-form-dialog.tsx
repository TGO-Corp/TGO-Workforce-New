// Give / edit an award — one dialog for both: `award` present means edit
// (title/description/date only, employee is fixed), absent means give a new
// one (employee picker, restricted to Active employees only — the whole
// point of the restriction being that recognizing someone who's already
// left doesn't make sense here).

import { useEffect, useRef, useState } from "react";
import { Check, ChevronsUpDown, ImagePlus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { EmployeeAvatar } from "@/components/employee-avatar";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { awardPhotoSrc, type Award } from "@/data/award-api";
import { prepareAwardPhoto } from "@/lib/award-photo";
import { useCreateAward, useUpdateAward } from "@/data/award-store";
import { useEmployees } from "@/data/employee-store";
import { cn } from "@/lib/utils";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

// Sentinel Select value for "no filter" — Radix Select can't take an empty
// string as an item value (same pattern as Settings' default-office picker).
const ALL = "all";

function distinctSorted(values: string[]): string[] {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}

export function AwardFormDialog({
  open,
  onOpenChange,
  award,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Non-null = editing this award; null = giving a new one. */
  award: Award | null;
}) {
  const isEdit = !!award;
  const employees = useEmployees();
  const activeEmployees = employees
    .filter((e) => e.status === "Active")
    .sort((a, b) => a.name.localeCompare(b.name));

  const [employeeId, setEmployeeId] = useState("");
  const selectedEmployee = activeEmployees.find((e) => e.id === employeeId);
  const [employeePickerOpen, setEmployeePickerOpen] = useState(false);
  const [officeFilter, setOfficeFilter] = useState(ALL);
  const [departmentFilter, setDepartmentFilter] = useState(ALL);
  const [positionFilter, setPositionFilter] = useState(ALL);
  const officeOptions = distinctSorted(activeEmployees.map((e) => e.office));
  const departmentOptions = distinctSorted(activeEmployees.map((e) => e.department));
  const positionOptions = distinctSorted(activeEmployees.map((e) => e.position));
  const filteredEmployees = activeEmployees.filter(
    (e) =>
      (officeFilter === ALL || e.office === officeFilter) &&
      (departmentFilter === ALL || e.department === departmentFilter) &&
      (positionFilter === ALL || e.position === positionFilter),
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [awardedDate, setAwardedDate] = useState(today());
  const [photoData, setPhotoData] = useState<string | null | undefined>();
  const [photoName, setPhotoName] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const photoPreview =
    photoData === undefined ? (award ? awardPhotoSrc(award) : undefined) : photoData;

  const createMutation = useCreateAward();
  const updateMutation = useUpdateAward();
  const busy = createMutation.isPending || updateMutation.isPending || processingPhoto;

  // Re-seed every time the dialog opens (or the target award changes) —
  // same reasoning as every other edit-form dialog in this app: a previous
  // cancelled edit shouldn't linger into the next open.
  useEffect(() => {
    if (!open) return;
    setEmployeeId(award?.employeeId ?? "");
    setTitle(award?.title ?? "");
    setDescription(award?.description ?? "");
    setAwardedDate(award?.awardedDate ?? today());
    setPhotoData(undefined);
    setPhotoName("");
    setPhotoError("");
    setOfficeFilter(ALL);
    setDepartmentFilter(ALL);
    setPositionFilter(ALL);
  }, [open, award]);

  async function selectPhoto(file: File) {
    setProcessingPhoto(true);
    setPhotoError("");
    try {
      setPhotoData(await prepareAwardPhoto(file));
      setPhotoName(file.name);
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Could not read this photo.");
    } finally {
      setProcessingPhoto(false);
    }
  }

  async function handleSubmit() {
    if (!isEdit && !employeeId) {
      toast.error("Choose which employee this award is for.");
      return;
    }
    if (!title.trim()) {
      toast.error("Give the award a title.");
      return;
    }
    if (!awardedDate) {
      toast.error("Pick a date for this award.");
      return;
    }

    try {
      if (award) {
        await updateMutation.mutateAsync({
          id: award.id,
          patch: { title: title.trim(), description: description.trim(), awardedDate, photoData },
        });
        toast.success("Award updated");
      } else {
        await createMutation.mutateAsync({
          employeeId,
          title: title.trim(),
          description: description.trim(),
          awardedDate,
          photoData,
        });
        toast.success("Award given");
      }
      onOpenChange(false);
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error ? error.message : "Couldn't save this award. Please try again.",
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent
        className="flex max-h-[92dvh] w-[calc(100vw-2rem)] flex-col sm:max-w-xl"
        onEscapeKeyDown={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>{isEdit ? "Edit Award" : "Give an Award"}</DialogTitle>
          <DialogDescription>
            {award
              ? `Editing ${award.title} for ${award.employeeName}.`
              : "Recognize an active employee with a named award."}
          </DialogDescription>
        </DialogHeader>

        <fieldset
          disabled={busy}
          className="min-h-0 min-w-0 space-y-4 overflow-y-auto px-0.5 py-1 [&>div]:grid-cols-[minmax(0,1fr)]"
        >
          {!isEdit && (
            <div className="grid gap-2">
              <Label>Employee</Label>
              <Popover open={employeePickerOpen} onOpenChange={setEmployeePickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={employeePickerOpen}
                    className="min-w-0 w-full justify-between font-normal"
                  >
                    <span className="min-w-0 truncate">
                      {selectedEmployee
                        ? `${selectedEmployee.name} · ${selectedEmployee.office}`
                        : "Search for an active employee..."}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[460px] max-w-[90vw] p-0" align="start">
                  <div className="flex flex-wrap gap-1.5 border-b p-2">
                    <Select value={officeFilter} onValueChange={setOfficeFilter}>
                      <SelectTrigger className="h-7 flex-1 text-xs">
                        <SelectValue placeholder="Office" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL}>All offices</SelectItem>
                        {officeOptions.map((o) => (
                          <SelectItem key={o} value={o}>
                            {o}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                      <SelectTrigger className="h-7 flex-1 text-xs">
                        <SelectValue placeholder="Department" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL}>All departments</SelectItem>
                        {departmentOptions.map((d) => (
                          <SelectItem key={d} value={d}>
                            {d}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={positionFilter} onValueChange={setPositionFilter}>
                      <SelectTrigger className="h-7 flex-1 text-xs">
                        <SelectValue placeholder="Position" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL}>All positions</SelectItem>
                        {positionOptions.map((p) => (
                          <SelectItem key={p} value={p}>
                            {p}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Command>
                    <CommandInput placeholder="Search by name, office, department, or position..." />
                    <CommandList>
                      <CommandEmpty>No active employees match.</CommandEmpty>
                      <CommandGroup>
                        {filteredEmployees.map((e) => (
                          <CommandItem
                            key={e.id}
                            value={`${e.name} ${e.office} ${e.department} ${e.position} ${e.id}`}
                            onSelect={() => {
                              setEmployeeId(e.id);
                              setEmployeePickerOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mt-0.5 h-4 w-4 shrink-0",
                                employeeId === e.id ? "opacity-100" : "opacity-0",
                              )}
                            />
                            <EmployeeAvatar employee={e} zoomable={false} />
                            <div className="min-w-0">
                              <p className="truncate">{e.name}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                {e.office} · {e.department} · {e.position}
                              </p>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              <p className="text-xs text-muted-foreground">
                Only Active employees are searchable — resigned or terminated employees can't be
                given a new award.
              </p>
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="award-title">Award title</Label>
            <Input
              id="award-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Employee of the Month"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="award-description">Description (optional)</Label>
            <Textarea
              id="award-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Why this award is being given..."
              rows={3}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="award-date">Date</Label>
            <Input
              id="award-date"
              type="date"
              value={awardedDate}
              onChange={(e) => setAwardedDate(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="award-photo">Award photo (optional)</Label>
            <p className="text-xs text-muted-foreground">
              Appears on the awards page and dashboard. JPG, PNG or WebP · Up to 5 MB.
            </p>
            <input
              ref={photoInput}
              id="award-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void selectPhoto(file);
              }}
            />
            {photoPreview ? (
              <>
                <img
                  src={photoPreview}
                  alt="Award photo preview"
                  className="max-h-60 w-full rounded-lg border bg-muted object-contain"
                />
                <p className="truncate text-xs text-muted-foreground">
                  {photoName || "Current award photo"}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => photoInput.current?.click()}
                  >
                    <Upload className="mr-2 size-4" />
                    Change photo
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => {
                      setPhotoData(null);
                      setPhotoName("");
                      setPhotoError("");
                    }}
                  >
                    <Trash2 className="mr-2 size-4" />
                    Remove photo
                  </Button>
                </div>
              </>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => photoInput.current?.click()}
                className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/30 p-4 text-sm text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ImagePlus className="size-6" />
                Upload award photo
              </button>
            )}
            {processingPhoto && (
              <p role="status" className="text-xs text-muted-foreground">
                Preparing photo…
              </p>
            )}
            {photoError && (
              <p role="alert" className="text-xs text-destructive">
                {photoError}
              </p>
            )}
          </div>
        </fieldset>

        <DialogFooter className="shrink-0">
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={busy}>
            {busy ? "Saving..." : isEdit ? "Save changes" : "Give award"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
