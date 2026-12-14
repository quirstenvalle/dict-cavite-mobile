import {
  MonitoringProject,
  ProjectStatus,
  projects,
} from "@/constants/projects";

export type Severity = "Critical" | "Warning" | "Info";

export type AlertItem = {
  id: string;
  severity: Severity;
  title: string;
  detail: string;
  project: MonitoringProject;
};

export type ReportType = "portfolio" | "performance" | "watchlist";

export const REPORT_TYPES: {
  key: ReportType;
  label: string;
  description: string;
}[] = [
  {
    key: "portfolio",
    label: "Portfolio status",
    description: "Counts by status and every project's current standing.",
  },
  {
    key: "performance",
    label: "Performance metrics",
    description: "Progress, budget exposure and results by district.",
  },
  {
    key: "watchlist",
    label: "Risk watchlist",
    description: "At-risk projects ordered by lowest progress.",
  },
];

const STATUSES: ProjectStatus[] = ["On track", "At risk", "Completed"];

const MONTH_INDEX: Record<string, number> = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
};

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function percent(part: number, whole: number) {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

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

// Whole months from today until the due month (negative means overdue)
export function monthsUntil(due: string) {
  const [month, year] = due.split(" ");
  const now = new Date();
  return (
    (Number(year) - now.getFullYear()) * 12 +
    ((MONTH_INDEX[month] ?? 0) - now.getMonth())
  );
}

export function buildAlerts(): AlertItem[] {
  const alerts: AlertItem[] = [];

  projects.forEach((p) => {
    const months = monthsUntil(p.due);

    if (p.status === "Completed") {
      alerts.push({
        id: `${p.id}-complete`,
        severity: "Info",
        title: "Project completed",
        detail: `${p.name} is marked complete in ${p.location}.`,
        project: p,
      });
      return;
    }

    if (months < 0) {
      alerts.push({
        id: `${p.id}-overdue`,
        severity: "Critical",
        title: "Past target completion",
        detail: `Target was ${p.due} and the project is at ${p.progress}%.`,
        project: p,
      });
    } else if (p.status === "At risk") {
      alerts.push({
        id: `${p.id}-risk`,
        severity: months <= 3 ? "Critical" : "Warning",
        title: "Flagged at risk",
        detail: `${p.progress}% complete with ${months} month${months === 1 ? "" : "s"} to target.`,
        project: p,
      });
    } else if (months <= 3 && p.progress < 50) {
      alerts.push({
        id: `${p.id}-schedule`,
        severity: "Warning",
        title: "Behind schedule",
        detail: `Only ${p.progress}% complete with ${months} month${months === 1 ? "" : "s"} left.`,
        project: p,
      });
    }
  });

  const order: Record<Severity, number> = { Critical: 0, Warning: 1, Info: 2 };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}

export function buildReport(
  type: ReportType,
  generatedAt: Date,
): { title: string; body: string } {
  const stamp = `Generated: ${generatedAt.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}, ${generatedAt.toLocaleTimeString("en-PH", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;

  const total = projects.length;
  const totalBudget = sum(projects.map((p) => parseBudget(p.budget)));
  const avgProgress = Math.round(
    sum(projects.map((p) => p.progress)) / (total || 1),
  );
  const lines: string[] = [];

  if (type === "portfolio") {
    lines.push(
      "PORTFOLIO STATUS REPORT",
      "Cavite Provincial Office, DICT",
      stamp,
      "",
    );
    lines.push("SUMMARY", `Total projects: ${total}`);
    STATUSES.forEach((status) => {
      const count = projects.filter((p) => p.status === status).length;
      lines.push(`${status}: ${count} (${percent(count, total)}%)`);
    });
    lines.push(`Average progress: ${avgProgress}%`);
    lines.push(
      `Total allocated budget: ${formatPesos(totalBudget)}`,
      "",
      "PROJECTS",
    );
    projects.forEach((p, index) => {
      lines.push(
        `${index + 1}. ${p.name}`,
        `   ${p.location}, ${p.district}`,
        `   Status: ${p.status} | Progress: ${p.progress}% | Target: ${p.due}`,
      );
    });
    return { title: "Portfolio Status Report", body: lines.join("\n") };
  }

  if (type === "performance") {
    const weighted = Math.round(
      sum(projects.map((p) => p.progress * parseBudget(p.budget))) /
        (totalBudget || 1),
    );
    lines.push(
      "PERFORMANCE METRICS REPORT",
      "Cavite Provincial Office, DICT",
      stamp,
      "",
    );
    lines.push("KEY METRICS", `Average progress: ${avgProgress}%`);
    lines.push(`Budget-weighted progress: ${weighted}%`);
    lines.push(
      `Total allocated budget: ${formatPesos(totalBudget)}`,
      "",
      "BY DISTRICT",
    );

    const districts = new Map<
      string,
      { count: number; budget: number; progress: number; atRisk: number }
    >();
    projects.forEach((p) => {
      const entry = districts.get(p.district) ?? {
        count: 0,
        budget: 0,
        progress: 0,
        atRisk: 0,
      };
      entry.count += 1;
      entry.budget += parseBudget(p.budget);
      entry.progress += p.progress;
      if (p.status === "At risk") entry.atRisk += 1;
      districts.set(p.district, entry);
    });
    Array.from(districts.entries())
      .sort((a, b) => b[1].budget - a[1].budget)
      .forEach(([name, d]) => {
        lines.push(
          `${name}: ${d.count} project${d.count === 1 ? "" : "s"}, ${formatPesos(d.budget)}, avg ${Math.round(d.progress / d.count)}%, ${d.atRisk} at risk`,
        );
      });
    return { title: "Performance Metrics Report", body: lines.join("\n") };
  }

  // watchlist
  const watch = projects
    .filter((p) => p.status === "At risk")
    .sort((a, b) => a.progress - b.progress);
  lines.push(
    "RISK WATCHLIST REPORT",
    "Cavite Provincial Office, DICT",
    stamp,
    "",
  );
  lines.push(`Projects at risk: ${watch.length} of ${total}`, "");
  if (watch.length === 0) {
    lines.push("No projects are currently flagged at risk.");
  }
  watch.forEach((p, index) => {
    const months = monthsUntil(p.due);
    lines.push(
      `${index + 1}. ${p.name}`,
      `   ${p.location}, ${p.district}`,
      `   Progress: ${p.progress}% | Budget: ${p.budget} | Target: ${p.due}`,
      `   ${months < 0 ? "Past target date" : `${months} month${months === 1 ? "" : "s"} to target`}`,
    );
  });
  return { title: "Risk Watchlist Report", body: lines.join("\n") };
}
