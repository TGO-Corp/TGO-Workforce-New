import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  LayoutGrid,
  List,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/app-shell";
import { TableStateRow } from "@/components/table-state-row";
import { AwardFormDialog } from "@/components/award-form-dialog";
import { AwardPhoto } from "@/components/award-photo";
import { Input } from "@/components/ui/input";
import { EmployeeAvatar } from "@/components/employee-avatar";
import { EmployeeNameLink } from "@/components/employee-name-link";
import { MetricCard } from "@/components/metric-card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Award } from "@/data/award-api";
import { useAwardsQuery, useDeleteAward } from "@/data/award-store";
import { useEmployees } from "@/data/employee-store";
import { formatDate, parseCalendarDate } from "@/data/employees";
import { canManageAwards, canViewAwards } from "@/lib/permissions";
import { ROLE_LABELS } from "@/lib/roles";
import { useCurrentAccount } from "@/lib/session";

export const Route = createFileRoute("/awards")({
  head: () => ({
    meta: [
      { title: "Recognition & Awards — Torero Global Outsourcing HR Operations" },
      {
        name: "description",
        content: "Give and track employee recognition awards across TGO delivery hubs.",
      },
      {
        property: "og:title",
        content: "Recognition & Awards — Torero Global Outsourcing HR Operations",
      },
      {
        property: "og:description",
        content: "Recognize active employees and keep a record of every award given.",
      },
    ],
  }),
  component: AwardsPage,
});

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");
}

function AwardsPage() {
  const { data: account, isLoading: accountLoading } = useCurrentAccount();
  const canView = canViewAwards(account?.permissions);
  const canManage = canManageAwards(account?.permissions);

  const { data, isLoading, isError, refetch } = useAwardsQuery(canView);
  const awards = data ?? [];
  const deleteMutation = useDeleteAward();
  // For linking a row's name to their full profile (/directory/$employeeId)
  // and the hover preview — Award only carries employeeId/employeeName/
  // employeeOffice, not a full Employee record.
  const employees = useEmployees();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Award | null>(null);
  const [deleting, setDeleting] = useState<Award | null>(null);
  const [search, setSearch] = useState("");
  const [layout, setLayout] = useState<"list" | "grid">("list");
  const query = search.trim().toLowerCase();
  const visibleAwards = awards.filter((a) =>
    [a.employeeName, a.title, a.description, a.employeeOffice].some((value) =>
      value?.toLowerCase().includes(query),
    ),
  );

  const currentMonthName = new Date().toLocaleString("en-US", { month: "long" });
  const thisMonthCount = awards.filter(
    (a) =>
      parseCalendarDate(a.awardedDate).toLocaleString("en-US", { month: "long" }) ===
      currentMonthName,
  ).length;
  const uniqueRecipients = new Set(awards.map((a) => a.employeeId)).size;

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await deleteMutation.mutateAsync(deleting.id);
      toast.success(`Removed "${deleting.title}"`);
      setDeleting(null);
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error ? error.message : "Couldn't delete this award. Please try again.",
      );
    }
  }

  if (accountLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Recognition & Awards"
          description="Give and track employee recognition awards."
        />
        <p className="text-sm text-muted-foreground">Checking access…</p>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Recognition & Awards"
          description="Give and track employee recognition awards."
        />
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <ShieldAlert className="h-10 w-10 text-muted-foreground" />
            <div>
              <p className="font-medium">No access</p>
              <p className="text-sm text-muted-foreground">
                Your account ({account ? ROLE_LABELS[account.role] : "signed out"}) doesn't have
                access to Recognition & Awards. Ask a Super Admin to grant it from the permission
                matrix on User Management if you need it.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recognition & Awards"
        description="Give and track employee recognition awards."
        action={
          canManage ? (
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" /> Give an Award
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          loading={isLoading}
          unavailable={isError}
          tone="positive"
          title="Total Awards"
          value={awards.length}
          hint="All time"
          icon={Trophy}
        />
        <MetricCard
          loading={isLoading}
          unavailable={isError}
          title="This Month"
          value={thisMonthCount}
          hint={`Given in ${currentMonthName}`}
          icon={Trophy}
        />
        <MetricCard
          loading={isLoading}
          unavailable={isError}
          tone="positive"
          title="Employees Recognized"
          value={uniqueRecipients}
          hint="Unique recipients"
          icon={Trophy}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Awards</CardTitle>
          <CardDescription>Most recent first</CardDescription>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="relative min-w-0 flex-[1_1_220px]">
              <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                aria-label="Search awards"
                placeholder="Search employee, award, or description..."
                className="pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div role="group" aria-label="Award layout" className="flex gap-1">
              <Button
                size="sm"
                variant={layout === "list" ? "secondary" : "outline"}
                aria-pressed={layout === "list"}
                onClick={() => setLayout("list")}
              >
                <List className="mr-2 size-4" />
                List
              </Button>
              <Button
                size="sm"
                variant={layout === "grid" ? "secondary" : "outline"}
                aria-pressed={layout === "grid"}
                onClick={() => setLayout("grid")}
              >
                <LayoutGrid className="mr-2 size-4" />
                Grid
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {layout === "grid" && !isLoading && !isError && visibleAwards.length > 0 ? (
            <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleAwards.map((award) => (
                <article
                  key={award.id}
                  className="min-w-0 overflow-hidden rounded-lg border bg-card"
                >
                  <AwardPhoto
                    award={award}
                    className="aspect-[16/10] h-auto w-full rounded-none border-0"
                  />
                  <div className="space-y-2 p-4">
                    <h3 className="break-words font-semibold">{award.title}</h3>
                    <p className="text-sm font-medium">{award.employeeName}</p>
                    <p className="text-xs text-muted-foreground">
                      {award.employeeOffice} · {formatDate(award.awardedDate)}
                    </p>
                    {award.description && (
                      <p className="line-clamp-3 text-sm text-muted-foreground">
                        {award.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-2 border-t pt-2">
                      <p className="text-xs text-muted-foreground">
                        Given by {award.awardedByLabel}
                      </p>
                      {canManage && (
                        <div className="flex">
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Edit ${award.title} for ${award.employeeName}`}
                            onClick={() => {
                              setEditing(award);
                              setFormOpen(true);
                            }}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Delete ${award.title} for ${award.employeeName}`}
                            onClick={() => setDeleting(award)}
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Award</TableHead>
                    <TableHead>Photo</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Given By</TableHead>
                    {canManage && <TableHead className="w-24" />}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableStateRow
                      colSpan={canManage ? 6 : 5}
                      kind="loading"
                      title="Loading awards…"
                    />
                  ) : isError ? (
                    <TableStateRow
                      colSpan={canManage ? 6 : 5}
                      kind="error"
                      title="Couldn't load awards"
                      description="Something went wrong fetching the awards."
                      onRetry={() => void refetch()}
                    />
                  ) : visibleAwards.length === 0 ? (
                    <TableStateRow
                      colSpan={canManage ? 6 : 5}
                      kind="empty"
                      title={search ? "No awards match your search" : "No awards given yet"}
                      description={
                        search
                          ? "Try a different employee or award."
                          : "Awards you give will show up here."
                      }
                    />
                  ) : (
                    visibleAwards.map((a) => {
                      const employee = employees.find((e) => e.id === a.employeeId);
                      return (
                        <TableRow key={a.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              {employee ? (
                                <EmployeeAvatar employee={employee} className="size-8" />
                              ) : (
                                <Avatar className="size-8">
                                  <AvatarFallback className="text-xs">
                                    {initials(a.employeeName)}
                                  </AvatarFallback>
                                </Avatar>
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium">
                                  {employee ? (
                                    <EmployeeNameLink employee={employee} />
                                  ) : (
                                    a.employeeName
                                  )}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {a.employeeOffice}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <p className="text-sm font-medium">{a.title}</p>
                            {a.description && (
                              <p className="max-w-xs truncate text-xs text-muted-foreground">
                                {a.description}
                              </p>
                            )}
                          </TableCell>
                          <TableCell>
                            <AwardPhoto award={a} />
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                            {formatDate(a.awardedDate)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                            {a.awardedByLabel}
                          </TableCell>
                          {canManage && (
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7"
                                  onClick={() => {
                                    setEditing(a);
                                    setFormOpen(true);
                                  }}
                                  aria-label={`Edit ${a.title} for ${a.employeeName}`}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 text-destructive hover:text-destructive"
                                  onClick={() => setDeleting(a)}
                                  aria-label={`Delete ${a.title} for ${a.employeeName}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {canManage && (
        <AwardFormDialog
          open={formOpen}
          onOpenChange={(next) => {
            setFormOpen(next);
            if (!next) setEditing(null);
          }}
          award={editing}
        />
      )}

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <AlertDialogTitle>Delete this award?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes "{deleting?.title}" from {deleting?.employeeName}'s record.
              This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
