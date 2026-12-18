// Small avatar (photo, falling back to initials) for an employee row —
// Employee Directory and Manage Employees tables, the header/employee-picker
// search results, and anywhere else a compact employee identity marker is
// wanted alongside their name. Not the same component as the larger one
// inside @/components/employee-hover-card's popover.
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Employee } from "@/data/employees";
import { openPhotoLightbox } from "@/lib/photo-lightbox";
import { cn } from "@/lib/utils";

function initials(name: string) {
  return (
    name
      .split(" ")
      .map((n) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

export function EmployeeAvatar({
  employee,
  className,
  zoomable = true,
}: {
  employee: Pick<Employee, "name" | "photoUrl">;
  className?: string;
  /** Click to view the photo enlarged. Turn off inside pickers, where a click
   * should select the row instead. */
  zoomable?: boolean;
}) {
  const avatar = (
    <Avatar className={cn("size-7 shrink-0", className)}>
      {employee.photoUrl && <AvatarImage src={employee.photoUrl} alt={employee.name} />}
      <AvatarFallback className="text-[10px]">{initials(employee.name)}</AvatarFallback>
    </Avatar>
  );

  const photoUrl = employee.photoUrl;
  if (!zoomable || !photoUrl) return avatar;

  return (
    <button
      type="button"
      aria-label={`View ${employee.name}'s photo`}
      className="shrink-0 cursor-zoom-in rounded-full transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        openPhotoLightbox({ src: photoUrl, name: employee.name });
      }}
    >
      {avatar}
    </button>
  );
}
