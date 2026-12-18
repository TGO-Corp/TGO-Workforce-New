// The standard way an employee's name renders wherever one shows up across
// the app (Directory, Dashboard, New Hires, Anniversaries, Birthdays,
// Recognition & Awards) — opens their profile in a modal (see
// @/components/employee-profile-modal, mounted once in app-shell.tsx)
// wrapped in the same hover preview (@/components/employee-hover-card)
// everywhere, so the experience is identical no matter which page you're
// looking at their name from. A modal rather than a link to
// /directory/$employeeId so clicking a name never navigates away from — and
// unmounts — whatever list/table it was clicked from (losing its current
// page, filters, etc.).
import { EmployeeHoverCard } from "@/components/employee-hover-card";
import type { Employee } from "@/data/employees";
import { openEmployeeProfile } from "@/lib/employee-profile-modal";
import { cn } from "@/lib/utils";

export function EmployeeNameLink({
  employee,
  className,
}: {
  employee: Employee;
  className?: string;
}) {
  return (
    <EmployeeHoverCard employee={employee}>
      <button
        type="button"
        onClick={() => openEmployeeProfile(employee.id)}
        className={cn(
          "text-left hover:underline hover:decoration-primary/60 hover:underline-offset-2",
          className,
        )}
      >
        {employee.name}
      </button>
    </EmployeeHoverCard>
  );
}
