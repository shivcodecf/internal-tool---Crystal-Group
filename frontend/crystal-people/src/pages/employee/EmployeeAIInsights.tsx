
import { useEffect, useState, type ReactNode} from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Sparkles,
  Brain,
  TrendingUp,
  Target,
  Lightbulb,
  CheckCircle2,
  Loader2,
  RefreshCw,
  AlertCircle,
  CalendarDays,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { getStoredUser } from "../../lib/demoAuth";

import {
  generatePerformanceInsights,
  type AIReviewInput,
  type PerformanceInsights,
} from "../../lib/ai";

interface ReviewRow {
  id: string;
  employee_id: string;
  manager_id: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  review_month: string;
  created_at: string;
}

interface Manager {
  id: string;
  name: string;
}

function formatMonth(value: string) {
  return new Date(
    `${value.slice(0, 10)}T00:00:00`
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

export default function EmployeeAIInsights() {
  const navigate = useNavigate();
  const currentUser = getStoredUser();

  const [insights, setInsights] =
    useState<PerformanceInsights | null>(null);

  const [reviewCount, setReviewCount] = useState(0);
  const [latestReviewMonth, setLatestReviewMonth] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Generate personalized growth insights
  async function handleGenerateInsights() {
    if (!currentUser || currentUser.role !== "employee") {
      setError("An employee account is required.");
      return;
    }

    setLoading(true);
    setError("");
    setInsights(null);

    try {
      // Step 1: Fetch only this employee's review history
      const { data: reviewData, error: reviewError } =
        await supabase
          .from("reviews")
          .select(`
            id,
            employee_id,
            manager_id,
            output_quality,
            attendance,
            teamwork,
            comment,
            review_month,
            created_at
          `)
          .eq("employee_id", currentUser.id)
          .order("review_month", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(12);

      if (reviewError) throw reviewError;

      const rows = (reviewData ?? []) as ReviewRow[];

      if (rows.length === 0) {
        throw new Error(
          "No performance reviews are available yet. Ask your manager to submit your first review."
        );
      }

      // Step 2: Fetch the managers who reviewed this employee
      const managerIds = [
        ...new Set(rows.map((review) => review.manager_id)),
      ];

      const { data: managerData, error: managerError } =
        await supabase
          .from("users")
          .select("id, name")
          .in("id", managerIds);

      if (managerError) throw managerError;

      const managers = (managerData ?? []) as Manager[];

      const managerMap = new Map(
        managers.map((manager) => [
          manager.id,
          manager.name,
        ])
      );

      // Step 3: Prepare chronological review history
      const aiReviews: AIReviewInput[] = [...rows]
        .reverse()
        .map((review) => ({
          reviewMonth: formatMonth(review.review_month),

          managerName:
            managerMap.get(review.manager_id) ?? "Unknown Manager",

          outputQuality: review.output_quality,
          attendance: review.attendance,
          teamwork: review.teamwork,
          feedback: review.comment,
        }));

      // Step 4: Generate insights using existing AI service
      const result = await generatePerformanceInsights(
        currentUser.name,
        aiReviews
      );

      setInsights(result);
      setReviewCount(rows.length);
      setLatestReviewMonth(
        formatMonth(rows[0].review_month)
      );

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate your growth insights."
      );
    } finally {
      setLoading(false);
    }
  }

  // Automatically generate insights when page opens
  useEffect(() => {
    if (currentUser?.role === "employee") {
      handleGenerateInsights();
    }
    // Generate once when the page mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-5 sm:px-8">

          <button
            onClick={() => navigate("/employee")}
            className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50"
            aria-label="Back to dashboard"
          >
            <ArrowLeft size={19} />
          </button>

          <div className="flex-1">
            <div className="flex items-center gap-2">
              <Sparkles size={20} className="text-blue-600" />

              <h1 className="text-xl font-bold">
                Personal Growth Coach
              </h1>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Personalized insights to help you grow professionally.
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-8">

        {/* Welcome panel */}
        <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-6 text-white shadow-lg shadow-blue-100 sm:p-8">

          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
                <Sparkles size={14} />
                AI-powered personal development
              </div>

              <h2 className="mt-5 text-2xl font-bold sm:text-3xl">
                Keep learning. Keep improving.
              </h2>

              <p className="mt-3 text-sm leading-7 text-blue-100">
                Hi {currentUser?.name?.split(" ")[0]}, understand your
                performance patterns, recognize your strengths and
                discover practical ways to improve.
              </p>
            </div>

            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Brain size={43} />
            </div>
          </div>
        </section>

        {/* Data information */}
        {insights && (
          <section className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">

            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">

              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-emerald-600" />
                {reviewCount} reviews analyzed
              </span>

              <span className="flex items-center gap-2">
                <CalendarDays size={17} className="text-blue-600" />
                Latest: {latestReviewMonth}
              </span>

            </div>

            <button
              onClick={handleGenerateInsights}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Regenerate insights
            </button>
          </section>
        )}

        {/* Error state */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">

            <AlertCircle
              size={19}
              className="mt-0.5 shrink-0 text-red-600"
            />

            <div className="flex-1">
              <p className="text-sm text-red-700">
                {error}
              </p>

              <button
                onClick={handleGenerateInsights}
                disabled={loading}
                className="mt-2 text-sm font-semibold text-red-700 underline disabled:opacity-50"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <section className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50">
              <Loader2
                size={34}
                className="animate-spin text-blue-600"
              />
            </div>

            <h3 className="mt-5 font-bold text-slate-900">
              Analyzing your performance
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Reviewing your scores, feedback and progress.
            </p>
          </section>
        )}

        {/* AI results */}
        {insights && !loading && (

          <div className="space-y-6">

            {/* Performance summary and trend */}
            <section className="grid gap-5 lg:grid-cols-2">

              <InsightCard
                icon={<Brain size={20} />}
                title="Your performance summary"
              >
                <p className="text-sm leading-7 text-slate-600">
                  {insights.performanceSummary}
                </p>
              </InsightCard>

              <InsightCard
                icon={<TrendingUp size={20} />}
                title="Your progress"
              >
                <p className="text-sm leading-7 text-slate-600">
                  {insights.trend}
                </p>
              </InsightCard>

            </section>

            {/* Strengths and growth areas */}
            <section className="grid gap-5 lg:grid-cols-2">

              <InsightCard
                icon={<CheckCircle2 size={20} />}
                title="Your strengths"
              >
                <BulletList items={insights.strengths} />
              </InsightCard>

              <InsightCard
                icon={<Target size={20} />}
                title="Growth opportunities"
              >
                <BulletList items={insights.improvementAreas} />
              </InsightCard>

            </section>

            {/* Recommendations */}
            <InsightCard
              icon={<Lightbulb size={20} />}
              title="Your personal action plan"
            >

              <p className="mb-5 text-sm text-slate-500">
                Practical steps suggested from your review history.
              </p>

              <div className="space-y-3">
                {insights.recommendations.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 rounded-xl bg-blue-50/70 p-4"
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

            <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-5">
              <div className="flex items-center gap-2 font-semibold text-slate-800">
                <Sparkles size={18} className="text-blue-600" />
                A note about your growth
              </div>

              <p className="mt-2 text-sm leading-7 text-slate-600">
                These suggestions are intended to help you reflect
                on your development. Your manager's feedback and
                your own experience remain important when deciding
                which actions to take.
              </p>
            </div>

            <p className="text-center text-xs text-slate-400">
              AI-generated insights may contain inaccuracies.
              These suggestions are advisory, not formal performance decisions.
            </p>

          </div>
        )}

      </main>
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

// Reusable bullet list
function BulletList({ items }: { items: string[] }) {
  if (items.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No specific findings were returned for this category.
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
