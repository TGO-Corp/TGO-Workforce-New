import { Fragment, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Award, CalendarClock, Search, ShieldAlert, Star, Trophy } from "lucide-react";

import { PageHeader } from "@/components/app-shell";
import { EmployeeAvatar } from "@/components/employee-avatar";
import { EmployeeNameLink } from "@/components/employee-name-link";
import { MetricCard } from "@/components/metric-card";
import { SavedFiltersIndicator } from "@/components/saved-filters-indicator";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  anniversaries,
  formatDate,
  formatTenure,
  formatYears,
  arrangedMonths,
  MONTH_ARRANGEMENT_LABELS,
  MONTH_ARRANGEMENTS,
  matchesMilestoneTimeFilter,
  MILESTONE_TIME_FILTER_LABELS,
  OFFICES,
  type MilestoneTimeFilter,
  type MonthArrangement,
} from "@/data/employees";
import { useEmployees } from "@/data/employee-store";
import { canViewMilestones } from "@/lib/permissions";
import { ROLE_LABELS } from "@/lib/roles";
import { useCurrentAccount } from "@/lib/session";
import { useSavedMilestoneFilters } from "@/lib/use-saved-milestone-filters";

const TIME_FILTERS: MilestoneTimeFilter[] = [
  "all",
  "this-month",
  "last-7",
  "next-7",
  "last-30",
  "next-30",
];

// Exact-months options (1–11) so someone can pull up everyone at e.g. their
// 3- or 4-month mark, plus yearly buckets for anyone past their first year.
const ALL_TENURES = "all";
const FIVE_PLUS_YEARS = "60";
const TENURE_FILTERS: { value: string; label: string }[] = [
  { value: ALL_TENURES, label: "All tenures" },
  ...Array.from({ length: 11 }, (_, i) => {
    const m = i + 1;
    return { value: String(m), label: `${m} month${m === 1 ? "" : "s"}` };
  }),
  { value: "12", label: "1 year" },
  { value: "24", label: "2 years" },
  { value: "36", label: "3 years" },
  { value: "48", label: "4 years" },
  { value: FIVE_PLUS_YEARS, label: "5+ years" },
];

function matchesTenureFilter(months: number, filter: string): boolean {
  if (filter === ALL_TENURES) return true;
  if (filter === FIVE_PLUS_YEARS) return months >= 60;
  return months === Number(filter);
}

// Sentinel Select value for "every office" — Radix Select can't take an
// empty string as an item value.
const ALL_OFFICES = "all";
type OfficeFilter = typeof ALL_OFFICES | (typeof OFFICES)[number];

const CURRENT_YEAR = new Date().getFullYear();

export const Route = createFileRoute("/anniversaries")({
  head: () => ({
    meta: [
      { title: "Work Anniversaries — Torero Global Outsourcing HR Operations" },
      {
        name: "description",
        content: "Upcoming TGO work anniversaries and tenure milestones by month.",
      },
      {
        property: "og:title",
        content: "Work Anniversaries — Torero Global Outsourcing HR Operations",
      },
      {
        property: "og:description",
        content: "Recognise tenure milestones across TGO delivery hubs.",
      },
    ],
  }),
  component: AnniversariesPage,
});

function AnniversariesPage() {
  const { data: account, isLoading: accountLoading } = useCurrentAccount();
  const canView = canViewMilestones(account?.permissions);
  const employees = useEmployees();
  // Filters live on the account (see use-saved-milestone-filters.ts): they
  // load with it and save themselves when changed.
  const {
    time: timeFilter,
    office: officeFilter,
    arrangement,
    setTime: setTimeFilter,
    setOffice: setOfficeFilter,
    setArrangement,
    status: saveStatus,
  } = useSavedMilestoneFilters("anniversaries");
  const [search, setSearch] = useState("");
  const [tenureFilter, setTenureFilter] = useState(ALL_TENURES);
  const query = search.trim().toLowerCase();
  const allMilestones = anniversaries(employees).filter(
    (e) =>
      !query ||
      [e.name, e.office, e.department, e.position].some((value) =>
        value?.toLowerCase().includes(query),
      ),
  );
  const officeMilestones = allMilestones.filter(
    (e) => officeFilter === ALL_OFFICES || e.office === officeFilter,
  );
  // Which months show, and in what order, comes from the arrangement picker;
  // the time-range filter then narrows within them.
  const arranged = arrangedMonths(arrangement);
  const visibleMonths = new Set(arranged.map((m) => m.monthIndex));
  const list = officeMilestones
    .filter((e) => matchesMilestoneTimeFilter(e.monthIndex, e.day, timeFilter))
    .filter((e) => visibleMonths.has(e.monthIndex))
    .filter((e) => matchesTenureFilter(e.tenureMonths, tenureFilter));
  const monthGroups = arranged.filter((m) => list.some((e) => e.monthIndex === m.monthIndex));
  const months = monthGroups.map((m) => list.find((e) => e.monthIndex === m.monthIndex)!.monthName);
  const currentMonthName = new Date().toLocaleString("en-US", { month: "long" });
  const thisMonth = officeMilestones.filter((e) => e.monthName === currentMonthName).length;
  const milestoneYears = list.filter((e) => e.years > 0);
  const longestTenure = milestoneYears.reduce((max, e) => Math.max(max, e.years), 0);

  if (accountLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Anniversaries"
          description="Tenure milestones grouped by month for recognition planning."
        />
        <p className="text-sm text-muted-foreground">Checking access…</p>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Anniversaries"
          description="Tenure milestones grouped by month for recognition planning."
        />
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <ShieldAlert className="h-10 w-10 text-muted-foreground" />
            <div>
              <p className="font-medium">No access</p>
              <p className="text-sm text-muted-foreground">
                Your account ({account ? ROLE_LABELS[account.role] : "signed out"}) doesn't have
                access to Milestones. Ask a Super Admin to grant it from the permission matrix on
                User Management if you need it.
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
        title="Anniversaries"
        description="Tenure milestones grouped by month for recognition planning."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-[1_1_200px]">
              <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                aria-label="Search anniversaries"
                placeholder="Search name, office, or department..."
                className="pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Select value={officeFilter} onValueChange={(v) => setOfficeFilter(v as OfficeFilter)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_OFFICES}>All offices</SelectItem>
                {OFFICES.map((o) => (
                  <SelectItem key={o} value={o}>
                    {o}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={timeFilter}
              onValueChange={(v) => setTimeFilter(v as MilestoneTimeFilter)}
            >
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIME_FILTERS.map((f) => (
                  <SelectItem key={f} value={f}>
                    {MILESTONE_TIME_FILTER_LABELS[f]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={arrangement}
              onValueChange={(v) => setArrangement(v as MonthArrangement)}
            >
              <SelectTrigger className="w-[220px]" aria-label="Arrange months">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTH_ARRANGEMENTS.map((a) => (
                  <SelectItem key={a} value={a}>
                    {MONTH_ARRANGEMENT_LABELS[a]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={tenureFilter} onValueChange={setTenureFilter}>
              <SelectTrigger className="w-[160px]" aria-label="Filter by tenure">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TENURE_FILTERS.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <SavedFiltersIndicator status={saveStatus} />
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Milestones"
          value={list.length}
          hint="Active employees tracked"
          icon={Award}
        />
        <MetricCard
          title="This Month"
          value={thisMonth}
          hint={`Anniversaries in ${currentMonthName}`}
          icon={CalendarClock}
        />
        <MetricCard
          title="Months Covered"
          value={months.length}
          hint="Months with a milestone"
          icon={Star}
        />
        <MetricCard
          title="Longest Tenure"
          value={formatYears(longestTenure)}
          hint="Most years with TGO"
          icon={Trophy}
        />
      </div>
      {list.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <Award className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {query
                ? `No anniversaries match "${search}".`
                : tenureFilter !== ALL_TENURES
                  ? "No one matches that tenure filter."
                  : `No anniversaries match "${MILESTONE_TIME_FILTER_LABELS[timeFilter]}". Try a wider range.`}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {months.map((month, index) => (
            <Fragment key={month}>
              {monthGroups[index]?.past && !monthGroups[index - 1]?.past && (
                <div className="col-span-full flex items-center gap-3 pt-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <span className="h-px flex-1 bg-border" />
                  Earlier this year
                  <span className="h-px flex-1 bg-border" />
                </div>
              )}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Award className="h-4 w-4 text-muted-foreground" /> {month}
                  </CardTitle>
                  <CardDescription>
                    {list.filter((e) => e.monthName === month).length} milestone(s)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {list
                    .filter((e) => e.monthName === month)
                    .map((e) => (
                      <div key={e.id} className="flex items-center gap-3">
                        <EmployeeAvatar employee={e} className="size-8" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            <EmployeeNameLink employee={e} />
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {e.monthName} {e.day}, {CURRENT_YEAR} · Joined {formatDate(e.startDate)}{" "}
                            · {e.office}
                          </p>
                        </div>
                        <Badge variant="secondary">{formatTenure(e.tenureMonths)}</Badge>
                      </div>
                    ))}
                </CardContent>
              </Card>
            </Fragment>
          ))}
        </div>
      )}
    </div>
  );
}
