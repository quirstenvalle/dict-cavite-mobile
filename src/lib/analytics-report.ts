import {
  MonitoringProject,
  ProjectStatus,
  projects,
} from "@/constants/projects";

export type ReportSection = { heading: string; lines: string[] };

export type ReportSummary = {
  total: number;
  onTrack: number;
  atRisk: number;
  completed: number;
  avgProgress: number;
  weightedProgress: number;
  totalBudget: number;
  atRiskBudget: number;
  atRiskRate: number;
};

export type AnalyticsReport = {
  title: string;
  generatedAt: string;
  summary: ReportSummary;
  sections: ReportSection[];
  text: string;
};

const MONTHS: Record<string, number> = {
  Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6,
  Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
};

const STATUSES: ProjectStatus[] = ["On track", "At risk", "Completed"];

const PROGRESS_BANDS = [
  { label: "0–25%", min: 0, max: 25 },
  { label: "26–50%", min: 26, max: 50 },
  { label: "51–75%", min: 51, max: 75 },
  { label: "76–100%", min: 76, max: 100 },
];

// ---------- helpers ----------

// "PHP 12.8M" -> 12800000
export function parseBudget(budget: string): number {
  const match = budget.replace(/,/g, "").match(/([\d.]+)\s*([KMB]?)/i);
  if (!match) return 0;
  const value = parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  if (unit === "B") return value * 1_000_000_000;
  if (unit === "M") return value * 1_000_000;
  if (unit === "K") return value * 1_000;
  return value;
}

export function formatPesos(amount: number) {
  if (amount >= 1_000_000_000)
    return `PHP ${(amount / 1_000_000_000).toFixed(2)}B`;
  return `PHP ${(amount / 1_000_000).toFixed(1)}M`;
}

// "Mar 2027" -> a number that increases by one per month
function monthIndex(due: string) {
  const [month, year] = due.split(" ");
  return Number(year) * 12 + (MONTHS[month] ?? 1);
}

// Months from the current month to the due month (negative = overdue)
function monthsUntil(due: string, now: Date) {
  const current = now.getFullYear() * 12 + (now.getMonth() + 1);
  return monthIndex(due) - current;
}

function timingLabel(months: number) {
  if (months < 0) return "Overdue";
  if (months === 0) return "Due this month";
  return `${months} month${months === 1 ? "" : "s"} left`;
}

function percent(part: number, whole: number) {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

function average(values: number[]) {
  return values.length === 0
    ? 0
    : Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}

function groupBy(
  items: MonitoringProject[],
  key: (p: MonitoringProject) => string,
) {
  const map = new Map<string, MonitoringProject[]>();
  items.forEach((p) => {
    const k = key(p);
    map.set(k, [...(map.get(k) ?? []), p]);
  });
  return Array.from(map.entries());
}

// ---------- report ----------

export function buildAnalyticsReport(now: Date = new Date()): AnalyticsReport {
  const total = projects.length;
  const budgetOf = (p: MonitoringProject) => parseBudget(p.budget);
  const totalBudget = projects.reduce((sum, p) => sum + budgetOf(p), 0);

  const byStatus = (s: ProjectStatus) => projects.filter((p) => p.status === s);
  const atRiskList = byStatus("At risk");
  const atRiskBudget = atRiskList.reduce((sum, p) => sum + budgetOf(p), 0);
  const weightedProgress = Math.round(
    projects.reduce((sum, p) => sum + p.progress * budgetOf(p), 0) /
      (totalBudget || 1),
  );

  const summary: ReportSummary = {
    total,
    onTrack: byStatus("On track").length,
    atRisk: atRiskList.length,
    completed: byStatus("Completed").length,
    avgProgress: average(projects.map((p) => p.progress)),
    weightedProgress,
    totalBudget,
    atRiskBudget,
    atRiskRate: percent(atRiskList.length, total),
  };

  // 1. Summary
  const summarySection: ReportSection = {
    heading: "Summary",
    lines: [
      `Total projects: ${summary.total}`,
      `On track: ${summary.onTrack} · At risk: ${summary.atRisk} · Completed: ${summary.completed}`,
      `Average progress: ${summary.avgProgress}%`,
      `Budget-weighted progress: ${summary.weightedProgress}%`,
      `Total allocated budget: ${formatPesos(summary.totalBudget)}`,
      `Budget flagged at risk: ${formatPesos(atRiskBudget)} (${percent(atRiskBudget, totalBudget)}%)`,
      `At-risk rate: ${summary.atRiskRate}%`,
    ],
  };

  // 2. Status breakdown
  const statusSection: ReportSection = {
    heading: "Status breakdown",
    lines: STATUSES.map((status) => {
      const list = byStatus(status);
      const budget = list.reduce((sum, p) => sum + budgetOf(p), 0);
      return `${status}: ${list.length} project${list.length === 1 ? "" : "s"} (${percent(list.length, total)}%), ${formatPesos(budget)}, average ${average(list.map((p) => p.progress))}% progress`;
    }),
  };

  // 3. Progress distribution
  const progressSection: ReportSection = {
    heading: "Progress distribution",
    lines: PROGRESS_BANDS.map((band) => {
      const count = projects.filter(
        (p) => p.progress >= band.min && p.progress <= band.max,
      ).length;
      return `${band.label}: ${count} project${count === 1 ? "" : "s"} (${percent(count, total)}%)`;
    }),
  };

  // 4. District performance (largest budget first)
  const districtRows = groupBy(projects, (p) => p.district)
    .map(([name, list]) => ({
      name,
      count: list.length,
      budget: list.reduce((sum, p) => sum + budgetOf(p), 0),
      avg: average(list.map((p) => p.progress)),
      atRisk: list.filter((p) => p.status === "At risk").length,
    }))
    .sort((a, b) => b.budget - a.budget);

  const districtSection: ReportSection = {
    heading: "District performance",
    lines: districtRows.map(
      (d) =>
        `${d.name}: ${d.count} project${d.count === 1 ? "" : "s"}, ${formatPesos(d.budget)} (${percent(d.budget, totalBudget)}% of budget), average ${d.avg}% progress, ${d.atRisk} at risk`,
    ),
  };

  // 5. Program categories
  const categoryRows = groupBy(projects, (p) => p.code)
    .map(([code, list]) => ({
      code,
      count: list.length,
      budget: list.reduce((sum, p) => sum + budgetOf(p), 0),
    }))
    .sort((a, b) => b.budget - a.budget);

  const categorySection: ReportSection = {
    heading: "Program categories",
    lines: categoryRows.map(
      (c) =>
        `${c.code}: ${c.count} project${c.count === 1 ? "" : "s"}, ${formatPesos(c.budget)} (${percent(c.budget, totalBudget)}%)`,
    ),
  };

  // 6. Delivery timeline (open projects, soonest first)
  const openProjects = projects
    .filter((p) => p.status !== "Completed")
    .sort((a, b) => monthIndex(a.due) - monthIndex(b.due));

  const timelineSection: ReportSection = {
    heading: "Delivery timeline",
    lines:
      openProjects.length === 0
        ? ["No open projects."]
        : openProjects.map(
            (p) =>
              `${p.name} | ${p.location} | Due ${p.due} | ${p.progress}% | ${timingLabel(monthsUntil(p.due, now))}`,
          ),
  };

  // 7. Risk watchlist (lowest progress first)
  const watchlist = [...atRiskList].sort((a, b) => a.progress - b.progress);

  const watchlistSection: ReportSection = {
    heading: "Risk watchlist",
    lines:
      watchlist.length === 0
        ? ["No projects are currently flagged at risk."]
        : watchlist.map(
            (p) =>
              `${p.name} | ${p.location} | ${p.progress}% | ${p.budget} | ${timingLabel(monthsUntil(p.due, now))}`,
          ),
  };

  // 8. Key insights
  const sortedByProgress = [...projects].sort((a, b) => a.progress - b.progress);
  const lowest = sortedByProgress[0];
  const highest = sortedByProgress[sortedByProgress.length - 1];
  const topRiskDistrict = [...districtRows]
    .filter((d) => d.atRisk > 0)
    .sort((a, b) => b.atRisk - a.atRisk)[0];
  const dueSoon = openProjects.filter((p) => {
    const m = monthsUntil(p.due, now);
    return m >= 0 && m <= 6;
  }).length;

  const insights: string[] = [];
  if (lowest && highest) {
    insights.push(
      `Lowest progress: ${lowest.name} at ${lowest.progress}%. Highest: ${highest.name} at ${highest.progress}%.`,
    );
  }
  insights.push(
    `${summary.atRisk} of ${total} projects (${summary.atRiskRate}%) are at risk, holding ${percent(atRiskBudget, totalBudget)}% of the budget.`,
  );
  if (topRiskDistrict) {
    insights.push(
      `${topRiskDistrict.name} has the most at-risk projects (${topRiskDistrict.atRisk}).`,
    );
  }
  if (openProjects[0]) {
    insights.push(
      `Next deadline: ${openProjects[0].name}, due ${openProjects[0].due} at ${openProjects[0].progress}% progress.`,
    );
  }
  insights.push(
    `${dueSoon} open project${dueSoon === 1 ? " is" : "s are"} due within the next 6 months.`,
  );

  const insightSection: ReportSection = {
    heading: "Key insights",
    lines: insights,
  };

  const sections = [
    summarySection,
    statusSection,
    progressSection,
    districtSection,
    categorySection,
    timelineSection,
    watchlistSection,
    insightSection,
  ];

  const title = "Portfolio Analytics Report";
  const generatedAt = now.toLocaleString("en-PH");

  const text = [
    title,
    "Cavite Provincial Office, DICT",
    `Generated: ${generatedAt}`,
    "",
    ...sections.flatMap((s) => [s.heading.toUpperCase(), ...s.lines, ""]),
  ].join("\n");

  return { title, generatedAt, summary, sections, text };
}

// ---------- CSV export of the project register ----------

export function buildProjectCsv(): string {
  const header = [
    "Code",
    "Name",
    "Location",
    "District",
    "Status",
    "Progress (%)",
    "Budget",
    "Target completion",
  ];
  const escape = (value: string | number) =>
    `"${String(value).replace(/"/g, '""')}"`;
  const rows = projects.map((p) =>
    [p.code, p.name, p.location, p.district, p.status, p.progress, p.budget, p.due]
      .map(escape)
      .join(","),
  );
  return [header.map(escape).join(","), ...rows].join("\n");
}