
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Sparkles,
  Users,
  ClipboardList,
  TrendingUp,
  Target,
  Lightbulb,
  Brain,
  Loader2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { getStoredUser } from "../../lib/demoAuth";

// Team AI response types
interface TeamInsights {
  teamSummary: string;
  commonStrengths: string[];
  commonImprovementAreas: string[];
  notablePatterns: string[];
  recommendedActions: string[];
  managerFocus: string;
}

interface TeamMemberInput {
  label: string;
  reviewCount: number;
  averages: {
    outputQuality: number | null;
    attendance: number | null;
    teamwork: number | null;
  };
  monthlyHistory: {
    month: string;
    reviewCount: number;
    outputQuality: number;
    attendance: number;
    teamwork: number;
  }[];
}

interface ReviewRow {
  employee_id: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  review_month: string;
}

interface TeamAIResponse {
  success: boolean;
  employeesAnalyzed: number;
  totalReviews: number;
  period: string;
  insights: TeamInsights;
  error?: string;
}

interface TeamStats {
  activeEmployees: number;
  reviewedEmployees: number;
  totalReviews: number;
  outputQuality: number | null;
  attendance: number | null;
  teamwork: number | null;
}

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}-01`;
}

function getAnalysisPeriod() {
  const now = new Date();

  const start = new Date(
    now.getFullYear(),
    now.getMonth() - 2,
    1
  );

  const end = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    1
  );

  const startLabel = start.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const endLabel = now.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  return {
    start: formatDate(start),
    end: formatDate(end),
    label: `${startLabel} – ${endLabel}`,
  };
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;

  return (
    values.reduce((sum, value) => sum + value, 0) /
    values.length
  );
}

export default function TeamAIInsights() {
  const navigate = useNavigate();
  const currentUser = getStoredUser();

  const [insights, setInsights] = useState<TeamInsights | null>(
    null
  );

  const [stats, setStats] = useState<TeamStats | null>(null);

  const [period, setPeriod] = useState("");

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  // Generate team-wide AI insights
  async function handleGenerateInsights() {
    if (!currentUser || currentUser.role !== "manager") {
      setError("Only managers can generate team insights.");
      return;
    }

    setGenerating(true);
    setError("");
    setInsights(null);
    setStats(null);

    try {
      // 1. Get employee role
      const { data: employeeRole, error: roleError } =
        await supabase
          .from("roles")
          .select("id")
          .eq("name", "employee")
          .single();

      if (roleError) throw roleError;

      // 2. Fetch active employees
      const { data: employeeData, error: employeeError } =
        await supabase
          .from("users")
          .select("id")
          .eq("role_id", employeeRole.id)
          .eq("is_active", true);

      if (employeeError) throw employeeError;

      const employees = employeeData ?? [];

      if (employees.length === 0) {
        throw new Error("No active employees found.");
      }

      if (employees.length > 20) {
        throw new Error(
          "This prototype supports a maximum of 20 active employees."
        );
      }

      // 3. Determine latest three calendar months
      const dateRange = getAnalysisPeriod();

      // 4. Fetch reviews from the selected period
      const { data: reviewData, error: reviewError } =
        await supabase
          .from("reviews")
          .select(`
            employee_id,
            output_quality,
            attendance,
            teamwork,
            review_month
          `)
          .gte("review_month", dateRange.start)
          .lt("review_month", dateRange.end)
          .order("review_month", { ascending: true });

      if (reviewError) throw reviewError;

      const reviews = (reviewData ?? []) as ReviewRow[];

      if (reviews.length === 0) {
        throw new Error(
          "No reviews are available in the latest three months."
        );
      }

      // 5. Generate chronological month labels
      const firstMonth = new Date(
        dateRange.start + "T00:00:00"
      );

      const months = Array.from({ length: 3 }, (_, index) => {
        const date = new Date(
          firstMonth.getFullYear(),
          firstMonth.getMonth() + index,
          1
        );

        return {
          key: formatDate(date).slice(0, 7),
          label: date.toLocaleDateString("en-IN", {
            month: "short",
            year: "numeric",
          }),
        };
      });

      // 6. Prepare anonymized employee information
      const teamMembers: TeamMemberInput[] = [...employees]
        .sort((a, b) => a.id.localeCompare(b.id))
        .map((employee, index) => {
          const employeeReviews = reviews.filter(
            (review) => review.employee_id === employee.id
          );

          const monthlyHistory = months
            .map((month) => {
              const monthReviews = employeeReviews.filter(
                (review) =>
                  review.review_month.slice(0, 7) === month.key
              );

              if (monthReviews.length === 0) return null;

              return {
                month: month.key,
                reviewCount: monthReviews.length,

                outputQuality: Number(
                  (
                    average(
                      monthReviews.map((r) => r.output_quality)
                    ) ?? 0
                  ).toFixed(2)
                ),

                attendance: Number(
                  (
                    average(
                      monthReviews.map((r) => r.attendance)
                    ) ?? 0
                  ).toFixed(2)
                ),

                teamwork: Number(
                  (
                    average(
                      monthReviews.map((r) => r.teamwork)
                    ) ?? 0
                  ).toFixed(2)
                ),
              };
            })
            .filter((item) => item !== null);

          return {
            label: `Employee ${String(index + 1).padStart(2, "0")}`,

            reviewCount: employeeReviews.length,

            averages: {
              outputQuality: average(
                employeeReviews.map((r) => r.output_quality)
              ),

              attendance: average(
                employeeReviews.map((r) => r.attendance)
              ),

              teamwork: average(
                employeeReviews.map((r) => r.teamwork)
              ),
            },

            monthlyHistory,
          };
        });

      // 7. Calculate actual team statistics
      const reviewedMembers = teamMembers.filter(
        (employee) => employee.reviewCount > 0
      );

      const totalScoreRows = reviews.length;

      const teamStats: TeamStats = {
        activeEmployees: employees.length,
        reviewedEmployees: reviewedMembers.length,
        totalReviews: totalScoreRows,

        outputQuality: average(
          reviews.map((review) => review.output_quality)
        ),

        attendance: average(
          reviews.map((review) => review.attendance)
        ),

        teamwork: average(
          reviews.map((review) => review.teamwork)
        ),
      };

      // 8. Call our Supabase Edge Function
      const { data, error: functionError } =
        await supabase.functions.invoke<TeamAIResponse>(
          "team-performance-insights",
          {
            body: {
              period: dateRange.label,
              employees: teamMembers,
            },
          }
        );

      if (functionError) throw functionError;

      if (!data?.success || !data.insights) {
        throw new Error(
          data?.error ?? "Unable to generate team insights."
        );
      }

      // 9. Update UI
      setStats(teamStats);
      setInsights(data.insights);
      setPeriod(dateRange.label);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to analyze team performance."
      );
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-5 sm:px-8">

          <button
            onClick={() => navigate("/manager")}
            className="rounded-xl border border-slate-200 p-2 transition hover:bg-slate-50"
            aria-label="Back to dashboard"
          >
            <ArrowLeft size={19} />
          </button>

          <div className="flex-1">
            <div className="flex items-center gap-2">
              <Sparkles size={20} className="text-blue-600" />

              <h1 className="text-xl font-bold">
                Team Performance Intelligence
              </h1>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Understand your team's performance with AI-driven insights.
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-8">

        {/* Introduction */}
        <section className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-6 text-white shadow-lg shadow-blue-100 sm:p-8">

          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
                <Brain size={14} />
                AI-powered team analysis
              </div>

              <h2 className="mt-5 text-2xl font-bold sm:text-3xl">
                Your team's performance, at a glance.
              </h2>

              <p className="mt-3 text-sm leading-7 text-blue-100">
                Identify common strengths, discover improvement areas
                and receive actionable recommendations for your team.
              </p>
            </div>

            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Users size={42} />
            </div>
          </div>

          <button
            onClick={handleGenerateInsights}
            disabled={generating}
            className="mt-7 flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-blue-700 shadow-lg transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {generating ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Sparkles size={18} />
            )}

            {generating
              ? "Analyzing team..."
              : insights
                ? "Regenerate Team Insights"
                : "Generate Team Insights"}
          </button>

        </section>

        {/* Analysis period */}
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <TrendingUp size={17} className="text-blue-600" />
          Analysis covers the latest three calendar months.
          {period && (
            <span className="font-semibold text-slate-700">
              ({period})
            </span>
          )}
        </div>

        {/* Error state */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {/* Loading state */}
        {generating && (
          <section className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <Loader2
              size={36}
              className="mx-auto animate-spin text-blue-600"
            />

            <h3 className="mt-5 font-bold">
              Analyzing team performance...
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Aggregating scores and identifying team-wide patterns.
            </p>
          </section>
        )}

        {/* AI results */}
        {insights && stats && !generating && (
          <div className="space-y-7">

            {/* KPI cards */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

              <StatCard
                title="Active employees"
                value={stats.activeEmployees}
                subtitle="Current active team members"
                icon={<Users size={20} />}
              />

              <StatCard
                title="Employees reviewed"
                value={stats.reviewedEmployees}
                subtitle="Employees with at least one review"
                icon={<CheckCircle2 size={20} />}
              />

              <StatCard
                title="Reviews analyzed"
                value={stats.totalReviews}
                subtitle="Reviews in the selected period"
                icon={<ClipboardList size={20} />}
              />

              <StatCard
                title="Review coverage"
                value={`${Math.round(
                  (stats.reviewedEmployees /
                    stats.activeEmployees) *
                    100
                )}%`}
                subtitle="Active employees reviewed"
                icon={<TrendingUp size={20} />}
              />

            </section>

            {/* Team score breakdown */}
            <InsightCard
              icon={<TrendingUp size={20} />}
              title="Team score breakdown"
            >
              <div className="space-y-6">

                <ScoreBar
                  label="Output Quality"
                  score={stats.outputQuality}
                />

                <ScoreBar
                  label="Attendance"
                  score={stats.attendance}
                />

                <ScoreBar
                  label="Teamwork"
                  score={stats.teamwork}
                />

              </div>

              <p className="mt-5 text-xs text-slate-400">
                Averages are calculated from all individual review
                records in the selected period.
              </p>
            </InsightCard>

            {/* Team summary */}
            <InsightCard
              icon={<Brain size={20} />}
              title="AI team performance summary"
            >
              <p className="text-sm leading-7 text-slate-600">
                {insights.teamSummary}
              </p>
            </InsightCard>

            {/* Strengths and improvement areas */}
            <section className="grid gap-5 lg:grid-cols-2">

              <InsightCard
                icon={<CheckCircle2 size={20} />}
                title="Common team strengths"
              >
                <BulletList items={insights.commonStrengths} />
              </InsightCard>

              <InsightCard
                icon={<Target size={20} />}
                title="Common improvement areas"
              >
                <BulletList
                  items={insights.commonImprovementAreas}
                />
              </InsightCard>

            </section>

            {/* Notable patterns */}
            <InsightCard
              icon={<TrendingUp size={20} />}
              title="Notable team patterns"
            >
              <BulletList items={insights.notablePatterns} />
            </InsightCard>

            {/* Manager actions */}
            <InsightCard
              icon={<Lightbulb size={20} />}
              title="Recommended management actions"
            >
              <div className="space-y-3">
                {insights.recommendedActions.map((item, index) => (
                  <div
                    key={index}
                    className="flex gap-3 rounded-xl bg-blue-50/70 p-4"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                      {index + 1}
                    </span>

                    <p className="pt-1 text-sm leading-6 text-slate-700">
                      {item}
                    </p>
                  </div>
                ))}
              </div>
            </InsightCard>

            {/* Manager focus */}
            <section className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-6">
              <div className="flex items-center gap-2 font-bold text-indigo-900">
                <Target size={20} className="text-indigo-600" />
                Manager's key focus
              </div>

              <p className="mt-3 text-sm leading-7 text-slate-700">
                {insights.managerFocus}
              </p>
            </section>

            <p className="text-center text-xs text-slate-400">
              AI-generated analysis is advisory and may contain
              inaccuracies. Review underlying evidence before
              making management decisions.
            </p>

            <div className="flex justify-center">
              <button
                onClick={handleGenerateInsights}
                disabled={generating}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw size={17} />
                Refresh analysis
              </button>
            </div>

          </div>
        )}

        {/* Initial empty state */}
        {!insights && !generating && !error && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Sparkles size={31} />
            </div>

            <h3 className="mt-5 font-bold text-slate-900">
              Ready to analyze your team?
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Generate an AI-powered overview of team performance,
              common strengths and development opportunities.
            </p>
          </div>
        )}

      </main>
    </div>
  );
}

// Reusable statistic card
function StatCard({
  title,
  value,
  subtitle,
  icon,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
          {icon}
        </div>
      </div>

      <p className="mt-5 text-3xl font-bold text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        {subtitle}
      </p>
    </div>
  );
}

// Reusable insight card
function InsightCard({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
          {icon}
        </div>

        <h3 className="font-bold text-slate-900">
          {title}
        </h3>
      </div>

      {children}
    </section>
  );
}

// Reusable score progress bar
function ScoreBar({
  label,
  score,
}: {
  label: string;
  score: number | null;
}) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span className="font-medium text-slate-700">
          {label}
        </span>

        <span className="font-bold text-slate-900">
          {score === null ? "N/A" : `${score.toFixed(2)} / 5`}
        </span>
      </div>

      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-blue-600 transition-all duration-500"
          style={{
            width: `${score === null ? 0 : (score / 5) * 100}%`,
          }}
        />
      </div>
    </div>
  );
}

// Reusable bullet list
function BulletList({ items }: { items: string[] }) {
  if (items.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No specific findings were returned.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {items.map((item, index) => (
        <li
          key={index}
          className="flex items-start gap-3 text-sm leading-6 text-slate-600"
        >
          <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
          {item}
        </li>
      ))}
    </ul>
  );
}
