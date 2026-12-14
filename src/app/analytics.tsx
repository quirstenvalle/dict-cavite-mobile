import { SymbolView } from "expo-symbols";
import {
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { NotificationBell } from "@/components/notification";
import { useMenu } from "@/components/menu-context";
import {
  MonitoringProject,
  ProjectStatus,
  projects,
} from "@/constants/projects";

const colors = {
  blue: "#073B9A",
  blueSoft: "#EDF3FF",
  ink: "#15243B",
  muted: "#64748B",
  paper: "#F4F7FB",
  white: "#FFFFFF",
  line: "#E3E9F1",
  track: "#E9EEF5",
  red: "#E9233A",
  teal: "#0A9B9A",
  green: "#16845B",
  amber: "#B36B00",
  gold: "#F6C445",
};

const STATUSES: ProjectStatus[] = ["On track", "At risk", "Completed"];

const PROGRESS_BUCKETS = [
  { label: "0–25%", min: 0, max: 25 },
  { label: "26–50%", min: 26, max: 50 },
  { label: "51–75%", min: 51, max: 75 },
  { label: "76–100%", min: 76, max: 100 },
];

const MONTHS: Record<string, number> = {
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

// ---------- helpers ----------

function statusColor(status: ProjectStatus) {
  if (status === "At risk") return colors.red;
  if (status === "Completed") return colors.green;
  return colors.teal;
}

// "PHP 12.8M" -> 12800000
function parseBudget(budget: string): number {
  const match = budget.replace(/,/g, "").match(/([\d.]+)\s*([KMB]?)/i);
  if (!match) return 0;
  const value = parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  if (unit === "B") return value * 1_000_000_000;
  if (unit === "M") return value * 1_000_000;
  if (unit === "K") return value * 1_000;
  return value;
}

function formatPesos(amount: number) {
  if (amount >= 1_000_000_000)
    return `PHP ${(amount / 1_000_000_000).toFixed(2)}B`;
  return `PHP ${(amount / 1_000_000).toFixed(1)}M`;
}

// "Mar 2027" -> sortable timestamp
function dueTime(due: string) {
  const [month, year] = due.split(" ");
  return new Date(Number(year), MONTHS[month] ?? 0, 1).getTime();
}

// Whole months from today until the due month (negative = overdue)
function monthsUntil(due: string) {
  const [month, year] = due.split(" ");
  const now = new Date();
  const dueMonth = MONTHS[month] ?? 0;
  const dueYear = Number(year);
  return (dueYear - now.getFullYear()) * 12 + (dueMonth - now.getMonth());
}

function percent(part: number, whole: number) {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

function average(values: number[]) {
  return values.length === 0
    ? 0
    : Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}

// ---------- small components ----------

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Kpi({
  label,
  value,
  caption,
  accent,
  valueColor,
}: {
  label: string;
  value: string;
  caption: string;
  accent: string;
  valueColor: string;
}) {
  return (
    <View style={[styles.kpiCard, { borderLeftColor: accent }]}>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={[styles.kpiValue, { color: valueColor }]}>{value}</Text>
      <Text style={styles.kpiCaption}>{caption}</Text>
    </View>
  );
}

function BarRow({
  label,
  sublabel,
  value,
  percentWidth,
  color,
}: {
  label: string;
  sublabel?: string;
  value: string;
  percentWidth: number;
  color: string;
}) {
  return (
    <View style={styles.barRow}>
      <View style={styles.barHeading}>
        <View style={styles.barLabelBlock}>
          <Text style={styles.barLabel} numberOfLines={1}>
            {label}
          </Text>
          {sublabel ? <Text style={styles.barSublabel}>{sublabel}</Text> : null}
        </View>
        <Text style={styles.barValue}>{value}</Text>
      </View>
      <View style={styles.barTrack}>
        <View
          style={[
            styles.barFill,
            {
              width: `${Math.max(0, Math.min(100, percentWidth))}%`,
              backgroundColor: color,
            },
          ]}
        />
      </View>
    </View>
  );
}

function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <View style={styles.legend}>
      {items.map((item) => (
        <View key={item.label} style={styles.legendItem}>
          <View
            style={[styles.legendSwatch, { backgroundColor: item.color }]}
          />
          <Text style={styles.legendText}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

// ---------- screen ----------

export default function AnalyticsScreen() {
  const { toggle } = useMenu();

  // Portfolio totals
  const total = projects.length;
  const budgets = projects.map((p) => parseBudget(p.budget));
  const totalBudget = budgets.reduce((sum, b) => sum + b, 0);
  const avgProgress = average(projects.map((p) => p.progress));
  const budgetWeightedProgress = Math.round(
    projects.reduce((sum, p) => sum + p.progress * parseBudget(p.budget), 0) /
      (totalBudget || 1),
  );

  // Status breakdown
  const statusRows = STATUSES.map((status) => {
    const list = projects.filter((p) => p.status === status);
    const budget = list.reduce((sum, p) => sum + parseBudget(p.budget), 0);
    return {
      status,
      count: list.length,
      budget,
      share: percent(list.length, total),
      budgetShare: percent(budget, totalBudget),
      avgProgress: average(list.map((p) => p.progress)),
    };
  });
  const atRisk = statusRows.find((r) => r.status === "At risk")!;
  const onTrack = statusRows.find((r) => r.status === "On track")!;
  const completed = statusRows.find((r) => r.status === "Completed")!;

  // Progress distribution
  const progressBuckets = PROGRESS_BUCKETS.map((bucket) => {
    const count = projects.filter(
      (p) => p.progress >= bucket.min && p.progress <= bucket.max,
    ).length;
    return { ...bucket, count, share: percent(count, total) };
  });

  // District breakdown
  const districtMap = new Map<
    string,
    {
      name: string;
      count: number;
      budget: number;
      progressSum: number;
      atRisk: number;
    }
  >();
  projects.forEach((p) => {
    const entry = districtMap.get(p.district) ?? {
      name: p.district,
      count: 0,
      budget: 0,
      progressSum: 0,
      atRisk: 0,
    };
    entry.count += 1;
    entry.budget += parseBudget(p.budget);
    entry.progressSum += p.progress;
    if (p.status === "At risk") entry.atRisk += 1;
    districtMap.set(p.district, entry);
  });
  const districts = Array.from(districtMap.values())
    .map((d) => ({ ...d, avgProgress: Math.round(d.progressSum / d.count) }))
    .sort((a, b) => b.budget - a.budget);

  // Category (project code) breakdown
  const categoryMap = new Map<
    string,
    { code: string; count: number; budget: number }
  >();
  projects.forEach((p) => {
    const entry = categoryMap.get(p.code) ?? {
      code: p.code,
      count: 0,
      budget: 0,
    };
    entry.count += 1;
    entry.budget += parseBudget(p.budget);
    categoryMap.set(p.code, entry);
  });
  const categories = Array.from(categoryMap.values()).sort(
    (a, b) => b.budget - a.budget,
  );

  // Deadline timeline (open projects only, soonest first)
  const timeline = [...projects]
    .filter((p) => p.status !== "Completed")
    .sort((a, b) => dueTime(a.due) - dueTime(b.due));
  const dueWithin6Months = timeline.filter((p) => {
    const m = monthsUntil(p.due);
    return m >= 0 && m <= 6;
  }).length;

  // Risk watchlist: at-risk projects, lowest progress first
  const watchlist = projects
    .filter((p) => p.status === "At risk")
    .sort((a, b) => a.progress - b.progress);

  // Generated insights
  const lowest = [...projects].sort((a, b) => a.progress - b.progress)[0];
  const highest = [...projects].sort((a, b) => b.progress - a.progress)[0];
  const topRiskDistrict = districts
    .filter((d) => d.atRisk > 0)
    .sort((a, b) => b.atRisk - a.atRisk)[0];
  const nextDeadline = timeline[0];

  const insights: string[] = [
    `${atRisk.count} of ${total} projects (${atRisk.share}%) are flagged at risk, holding ${atRisk.budgetShare}% of the allocated budget.`,
    `${completed.count} project${completed.count === 1 ? " is" : "s are"} completed. Open projects average ${average(
      projects.filter((p) => p.status !== "Completed").map((p) => p.progress),
    )}% progress.`,
    `Lowest progress: ${lowest.name} at ${lowest.progress}%. Highest: ${highest.name} at ${highest.progress}%.`,
  ];
  if (topRiskDistrict) {
    insights.push(
      `${topRiskDistrict.name} has the most at-risk projects (${topRiskDistrict.atRisk}).`,
    );
  }
  if (nextDeadline) {
    insights.push(
      `Next deadline: ${nextDeadline.name}, due ${nextDeadline.due} at ${nextDeadline.progress}% progress.`,
    );
  }
  if (dueWithin6Months > 0) {
    insights.push(
      `${dueWithin6Months} open project${dueWithin6Months === 1 ? " is" : "s are"} due within the next 6 months.`,
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView edges={["top"]} style={styles.headerSafeArea}>
        <View style={styles.header}>
          <View style={styles.brandLine}>
            <Pressable
              onPress={toggle}
              accessibilityRole="button"
              accessibilityLabel="Open menu"
              style={styles.brandMark}
            >
              <Image
                source={require("../../assets/images/DICT.jpg")}
                style={styles.brandLogo}
                resizeMode="contain"
              />
            </Pressable>
            <View>
              <Text style={styles.brandEyebrow}>CAVITE PROVINCIAL OFFICE</Text>
              <Text style={styles.brandTitle}>Analytics</Text>
            </View>
            <NotificationBell />
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>PORTFOLIO PERFORMANCE</Text>
            <Text style={styles.title}>All projects</Text>
            <Text style={styles.subtitle}>
              {total} projects across {districts.length} districts,{" "}
              {categories.length} categories
            </Text>
          </View>
          <SymbolView
            name={{
              ios: "chart.bar.xaxis",
              android: "bar_chart",
              web: "bar_chart",
            }}
            size={22}
            tintColor={colors.blue}
          />
        </View>

        {/* KPIs */}
        <View style={styles.kpiRow}>
          <Kpi
            label="TOTAL PROJECTS"
            value={String(total)}
            caption={`${onTrack.count} on track · ${completed.count} completed`}
            accent={colors.blue}
            valueColor={colors.blue}
          />
          <Kpi
            label="AVG. PROGRESS"
            value={`${avgProgress}%`}
            caption={`Budget-weighted: ${budgetWeightedProgress}%`}
            accent={colors.teal}
            valueColor={colors.teal}
          />
        </View>
        <View style={styles.kpiRow}>
          <Kpi
            label="TOTAL BUDGET"
            value={formatPesos(totalBudget)}
            caption={`${formatPesos(atRisk.budget)} at risk`}
            accent={colors.gold}
            valueColor={colors.amber}
          />
          <Kpi
            label="AT-RISK RATE"
            value={`${atRisk.share}%`}
            caption={`${atRisk.count} project${atRisk.count === 1 ? "" : "s"} need review`}
            accent={colors.red}
            valueColor={colors.red}
          />
        </View>

        {/* Insights */}
        <Section
          title="Key insights"
          subtitle="Generated from the current project register"
        >
          {insights.map((text, index) => (
            <View key={index} style={styles.insightRow}>
              <View style={styles.insightIndex}>
                <Text style={styles.insightIndexText}>{index + 1}</Text>
              </View>
              <Text style={styles.insightText}>{text}</Text>
            </View>
          ))}
        </Section>

        {/* Status breakdown */}
        <Section
          title="Status breakdown"
          subtitle="Share of projects and budget by status"
        >
          <View style={styles.stackTrack}>
            {statusRows.map((row) =>
              row.count > 0 ? (
                <View
                  key={row.status}
                  style={{
                    flex: row.count,
                    backgroundColor: statusColor(row.status),
                  }}
                />
              ) : null,
            )}
          </View>
          <Legend
            items={statusRows.map((row) => ({
              label: `${row.status} (${row.count})`,
              color: statusColor(row.status),
            }))}
          />
          <View style={styles.tableHeader}>
            <Text style={[styles.th, { flex: 1.6 }]}>STATUS</Text>
            <Text style={[styles.th, styles.thRight]}>COUNT</Text>
            <Text style={[styles.th, styles.thRight]}>BUDGET</Text>
            <Text style={[styles.th, styles.thRight]}>AVG</Text>
          </View>
          {statusRows.map((row) => (
            <View key={row.status} style={styles.tableRow}>
              <View style={[styles.tableStatus, { flex: 1.6 }]}>
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: statusColor(row.status) },
                  ]}
                />
                <Text style={styles.tdStrong}>{row.status}</Text>
              </View>
              <Text style={[styles.td, styles.thRight]}>{row.count}</Text>
              <Text style={[styles.td, styles.thRight]}>
                {formatPesos(row.budget)}
              </Text>
              <Text style={[styles.td, styles.thRight]}>
                {row.avgProgress}%
              </Text>
            </View>
          ))}
        </Section>

        {/* Progress distribution */}
        <Section
          title="Progress distribution"
          subtitle="How many projects fall into each completion band"
        >
          {progressBuckets.map((bucket) => (
            <BarRow
              key={bucket.label}
              label={bucket.label}
              value={`${bucket.count} · ${bucket.share}%`}
              percentWidth={bucket.share}
              color={colors.blue}
            />
          ))}
        </Section>

        {/* Budget by district */}
        <Section
          title="District performance"
          subtitle="Budget and progress by congressional district"
        >
          {districts.map((d) => (
            <BarRow
              key={d.name}
              label={d.name}
              sublabel={`${d.count} project${d.count === 1 ? "" : "s"}${d.atRisk > 0 ? ` · ${d.atRisk} at risk` : ""}`}
              value={`${formatPesos(d.budget)} · ${d.avgProgress}%`}
              percentWidth={percent(d.budget, totalBudget)}
              color={d.atRisk > 0 ? colors.red : colors.teal}
            />
          ))}
        </Section>

        {/* Category breakdown */}
        <Section
          title="Program categories"
          subtitle="Allocated budget by project category"
        >
          {categories.map((c) => (
            <BarRow
              key={c.code}
              label={c.code}
              sublabel={`${c.count} project${c.count === 1 ? "" : "s"}`}
              value={`${formatPesos(c.budget)} · ${percent(c.budget, totalBudget)}%`}
              percentWidth={percent(c.budget, totalBudget)}
              color={colors.blue}
            />
          ))}
        </Section>

        {/* Deadline timeline */}
        <Section
          title="Delivery timeline"
          subtitle="Open projects, soonest deadline first"
        >
          {timeline.length === 0 ? (
            <Text style={styles.emptyText}>No open projects.</Text>
          ) : (
            timeline.map((p, index) => {
              const m = monthsUntil(p.due);
              const timing =
                m < 0
                  ? "Overdue"
                  : m === 0
                    ? "Due this month"
                    : `${m} month${m === 1 ? "" : "s"} left`;
              const timingColor =
                m < 0 ? colors.red : m <= 6 ? colors.amber : colors.muted;
              return (
                <View
                  key={p.id}
                  style={[
                    styles.timelineRow,
                    index === timeline.length - 1 && styles.lastRow,
                  ]}
                >
                  <View style={styles.timelineRail}>
                    <View
                      style={[
                        styles.timelineDot,
                        { backgroundColor: statusColor(p.status) },
                      ]}
                    />
                  </View>
                  <View style={styles.timelineCopy}>
                    <Text style={styles.tdStrong} numberOfLines={1}>
                      {p.name}
                    </Text>
                    <Text style={styles.timelineMeta}>
                      {p.location} · Due {p.due}
                    </Text>
                    <View style={styles.timelineBar}>
                      <View
                        style={[
                          styles.timelineFill,
                          {
                            width: `${p.progress}%`,
                            backgroundColor: statusColor(p.status),
                          },
                        ]}
                      />
                    </View>
                  </View>
                  <View style={styles.timelineRight}>
                    <Text style={styles.timelinePercent}>{p.progress}%</Text>
                    <Text
                      style={[styles.timelineTiming, { color: timingColor }]}
                    >
                      {timing}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </Section>

        {/* Risk watchlist */}
        <Section
          title="Risk watchlist"
          subtitle="At-risk projects, lowest progress first"
        >
          {watchlist.length === 0 ? (
            <Text style={styles.emptyText}>
              No projects are currently at risk.
            </Text>
          ) : (
            watchlist.map((p: MonitoringProject, index) => (
              <View
                key={p.id}
                style={[
                  styles.watchRow,
                  index === watchlist.length - 1 && styles.lastRow,
                ]}
              >
                <View style={styles.watchTop}>
                  <Text style={[styles.watchTag]}>AT RISK</Text>
                  <Text style={styles.watchCode}>{p.code}</Text>
                </View>
                <Text style={styles.tdStrong}>{p.name}</Text>
                <Text style={styles.timelineMeta}>
                  {p.location} · {p.district} · Due {p.due}
                </Text>
                <View style={styles.watchMetrics}>
                  <View>
                    <Text style={styles.metricLabel}>PROGRESS</Text>
                    <Text style={styles.metricValue}>{p.progress}%</Text>
                  </View>
                  <View>
                    <Text style={styles.metricLabel}>BUDGET</Text>
                    <Text style={styles.metricValue}>{p.budget}</Text>
                  </View>
                  <View>
                    <Text style={styles.metricLabel}>MONTHS LEFT</Text>
                    <Text style={styles.metricValue}>
                      {Math.max(0, monthsUntil(p.due))}
                    </Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </Section>

        <Text style={styles.footnote}>
          All figures are calculated live from the project register. Budget
          values are parsed from the allocated amounts shown on each project.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  headerSafeArea: { backgroundColor: colors.blue },
  header: {
    paddingLeft: 20,
    paddingRight: 20,
    paddingTop: 8,
    paddingBottom: 15,
  },
  brandLine: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: {
    width: 56,
    height: 48,
    borderRadius: 4,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  brandLogo: { width: "100%", height: "100%" },
  brandEyebrow: {
    color: "#B9D2FF",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
  },
  brandTitle: {
    color: colors.white,
    fontWeight: "800",
    fontSize: 16,
    marginTop: 2,
  },

  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 32,
    maxWidth: 720,
    alignSelf: "center",
    width: "100%",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  title: { color: colors.ink, fontSize: 23, fontWeight: "900", marginTop: 4 },
  subtitle: { color: colors.muted, fontSize: 11, marginTop: 5 },

  kpiRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
  kpiCard: {
    flex: 1,
    padding: 13,
    borderRadius: 4,
    borderLeftWidth: 3,
    backgroundColor: colors.white,
    minHeight: 96,
  },
  kpiLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  kpiValue: { fontSize: 22, fontWeight: "900", marginTop: 6 },
  kpiCaption: { color: colors.muted, fontSize: 9, marginTop: 4 },

  section: { marginTop: 18 },
  sectionTitle: { color: colors.ink, fontSize: 15, fontWeight: "800" },
  sectionSubtitle: { color: colors.muted, fontSize: 10, marginTop: 3 },
  sectionBody: {
    marginTop: 10,
    backgroundColor: colors.white,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
  },

  insightRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
    alignItems: "flex-start",
  },
  insightIndex: {
    width: 20,
    height: 20,
    borderRadius: 3,
    backgroundColor: colors.blueSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  insightIndexText: { color: colors.blue, fontSize: 9, fontWeight: "900" },
  insightText: { flex: 1, color: colors.ink, fontSize: 11, lineHeight: 16 },

  stackTrack: {
    flexDirection: "row",
    height: 12,
    borderRadius: 3,
    overflow: "hidden",
    backgroundColor: colors.track,
  },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendSwatch: { width: 8, height: 8, borderRadius: 2 },
  legendText: { color: colors.muted, fontSize: 9, fontWeight: "700" },

  tableHeader: {
    flexDirection: "row",
    marginTop: 16,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  th: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.6,
    flex: 1,
  },
  thRight: { textAlign: "right" },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: "#EDF1F6",
  },
  tableStatus: { flexDirection: "row", alignItems: "center", gap: 7 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  td: { color: colors.ink, fontSize: 10, flex: 1 },
  tdStrong: { color: colors.ink, fontSize: 11, fontWeight: "800" },

  barRow: { marginBottom: 14 },
  barHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 8,
  },
  barLabelBlock: { flex: 1 },
  barLabel: { color: colors.ink, fontSize: 11, fontWeight: "700" },
  barSublabel: { color: colors.muted, fontSize: 9, marginTop: 2 },
  barValue: { color: colors.ink, fontSize: 10, fontWeight: "800" },
  barTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.track,
    overflow: "hidden",
    marginTop: 7,
  },
  barFill: { height: "100%", borderRadius: 3 },

  timelineRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EDF1F6",
  },
  lastRow: { borderBottomWidth: 0 },
  timelineRail: { width: 10, alignItems: "center", paddingTop: 4 },
  timelineDot: { width: 8, height: 8, borderRadius: 4 },
  timelineCopy: { flex: 1 },
  timelineMeta: { color: colors.muted, fontSize: 9, marginTop: 3 },
  timelineBar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.track,
    overflow: "hidden",
    marginTop: 8,
  },
  timelineFill: { height: "100%", borderRadius: 2 },
  timelineRight: { alignItems: "flex-end" },
  timelinePercent: { color: colors.ink, fontSize: 11, fontWeight: "800" },
  timelineTiming: { fontSize: 9, fontWeight: "700", marginTop: 3 },

  watchRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EDF1F6",
  },
  watchTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  watchTag: {
    color: colors.red,
    backgroundColor: "#FDECEE",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 3,
    overflow: "hidden",
  },
  watchCode: {
    color: "#8290A4",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  watchMetrics: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  metricLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  metricValue: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: "900",
    marginTop: 3,
  },

  emptyText: { color: colors.muted, fontSize: 11 },
  footnote: {
    color: "#8390A2",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 18,
    textAlign: "center",
  },
});
