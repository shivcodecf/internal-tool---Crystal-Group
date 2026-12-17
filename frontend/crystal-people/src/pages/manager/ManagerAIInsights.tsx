
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Sparkles,
  Brain,
  TrendingUp,
  Target,
  Lightbulb,
  MessageSquare,
  Copy,
  Check,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { getStoredUser } from "../../lib/demoAuth";

import {
  generatePerformanceInsights,
  type PerformanceInsights,
  type AIReviewInput,
} from "../../lib/ai";

interface Employee {
  id: string;
  name: string;
  email: string;
}

interface ReviewRow {
  id: string;
  employee_id: string;
  manager_id: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  review_month: string;
}

interface Manager {
  id: string;
  name: string;
}

export default function ManagerAIInsights() {
  const navigate = useNavigate();
  const currentUser = getStoredUser();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [insights, setInsights] = useState<PerformanceInsights | null>(null);

  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  // Fetch active employees
  useEffect(() => {
    let cancelled = false;

    async function fetchEmployees() {
      try {
        const { data: role, error: roleError } = await supabase
          .from("roles")
          .select("id")
          .eq("name", "employee")
          .single();

        if (roleError) throw roleError;

        const { data, error: employeeError } = await supabase
          .from("users")
          .select("id, name, email")
          .eq("role_id", role.id)
          .eq("is_active", true)
          .order("name");

        if (employeeError) throw employeeError;

        if (!cancelled) {
          setEmployees(data ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load employees."
          );
        }
      } finally {
        if (!cancelled) setLoadingEmployees(false);
      }
    }

    fetchEmployees();

    return () => {
      cancelled = true;
    };
  }, []);

  // Generate employee insights
  async function handleGenerate() {
    if (!selectedEmployee) {
      setError("Please select an employee.");
      return;
    }

    if (!currentUser || currentUser.role !== "manager") {
      setError("Only managers can generate these insights.");
      return;
    }

    setGenerating(true);
    setError("");
    setInsights(null);

    try {
      // Fetch latest 12 reviews for the selected employee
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
            review_month
          `)
          .eq("employee_id", selectedEmployee)
          .order("review_month", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(12);

      if (reviewError) throw reviewError;

      const rows = (reviewData ?? []) as ReviewRow[];

      if (rows.length === 0) {
        throw new Error(
          "This employee has no performance reviews yet."
        );
      }

      // Fetch manager names
      const managerIds = [
        ...new Set(rows.map((review) => review.manager_id)),
      ];

      const { data: managers, error: managerError } =
        await supabase
          .from("users")
          .select("id, name")
          .in("id", managerIds);

      if (managerError) throw managerError;

      const managerMap = new Map(
        (managers as Manager[]).map((manager) => [
          manager.id,
          manager.name,
        ])
      );

      // Prepare compact input for Gemini
      const aiReviews: AIReviewInput[] = rows
        .reverse()
        .map((review) => ({
          reviewMonth: review.review_month,
          managerName:
            managerMap.get(review.manager_id) ?? "Unknown Manager",
          outputQuality: review.output_quality,
          attendance: review.attendance,
          teamwork: review.teamwork,
          feedback: review.comment,
        }));

      const employee = employees.find(
        (item) => item.id === selectedEmployee
      );

      const result = await generatePerformanceInsights(
        employee?.name ?? "Employee",
        aiReviews
      );

      setInsights(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate insights."
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleCopyFeedback() {
    if (!insights) return;

    try {
      await navigator.clipboard.writeText(
        insights.suggestedFeedback
      );

      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy feedback.");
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
              <Sparkles size={19} className="text-blue-600" />

              <h1 className="text-xl font-bold">
                AI Performance Insights
              </h1>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Understand team performance with AI-powered analysis.
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-8">

        {/* Selection panel */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Brain size={23} />
            </div>

            <div>
              <h2 className="font-bold">
                Analyze employee performance
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                AI will analyze historical reviews and manager feedback.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <select
              value={selectedEmployee}
              onChange={(e) => {
                setSelectedEmployee(e.target.value);
                setInsights(null);
                setError("");
              }}
              disabled={loadingEmployees || generating}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">
                {loadingEmployees
                  ? "Loading employees..."
                  : "Select an employee"}
              </option>

              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name} — {employee.email}
                </option>
              ))}
            </select>

            <button
              onClick={handleGenerate}
              disabled={
                !selectedEmployee ||
                generating ||
                loadingEmployees
              }
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-100 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generating ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Sparkles size={18} />
              )}

              {generating ? "Analyzing..." : "Generate Insights"}
            </button>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            Uses up to the latest 12 reviews. AI results should be reviewed
            by a manager before being acted upon.
          </p>
        </section>

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {/* Loading */}
        {generating && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <Loader2
              size={35}
              className="mx-auto animate-spin text-blue-600"
            />

            <h3 className="mt-4 font-bold">
              Analyzing performance...
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Reviewing scores, feedback and historical patterns.
            </p>
          </div>
        )}

        {/* AI Results */}
        {insights && !generating && (
          <div className="space-y-6">

            {/* Summary and trend */}
            <section className="grid gap-5 lg:grid-cols-2">
              <InsightCard
                icon={<Brain size={20} />}
                title="Performance summary"
              >
                <p className="text-sm leading-7 text-slate-600">
                  {insights.performanceSummary}
                </p>
              </InsightCard>

              <InsightCard
                icon={<TrendingUp size={20} />}
                title="Performance trend"
              >
                <p className="text-sm leading-7 text-slate-600">
                  {insights.trend}
                </p>
              </InsightCard>
            </section>

            {/* Strengths and improvement areas */}
            <section className="grid gap-5 lg:grid-cols-2">
              <InsightCard
                icon={<Check size={20} />}
                title="Identified strengths"
              >
                <BulletList items={insights.strengths} />
              </InsightCard>

              <InsightCard
                icon={<Target size={20} />}
                title="Areas for improvement"
              >
                <BulletList items={insights.improvementAreas} />
              </InsightCard>
            </section>

            {/* Recommendations */}
            <InsightCard
              icon={<Lightbulb size={20} />}
              title="Recommended actions"
            >
              <div className="space-y-3">
                {insights.recommendations.map((item, index) => (
                  <div
                    key={index}
                    className="flex gap-3 rounded-xl bg-slate-50 p-4"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                      {index + 1}
                    </span>

                    <p className="text-sm leading-6 text-slate-600">
                      {item}
                    </p>
                  </div>
                ))}
              </div>
            </InsightCard>

            {/* AI feedback draft */}
            <section className="rounded-2xl border border-blue-200 bg-blue-50/50 p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <MessageSquare size={20} className="text-blue-600" />

                    <h3 className="font-bold text-slate-900">
                      AI Feedback Assistant
                    </h3>
                  </div>

                  <p className="mt-1 text-sm text-slate-500">
                    Suggested feedback for the manager to review and edit.
                  </p>
                </div>

                <button
                  onClick={handleCopyFeedback}
                  className="flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? "Copied" : "Copy feedback"}
                </button>
              </div>

              <p className="mt-5 whitespace-pre-wrap rounded-xl border border-blue-100 bg-white p-5 text-sm leading-7 text-slate-700">
                {insights.suggestedFeedback}
              </p>

              <p className="mt-3 text-xs text-slate-400">
                This is an AI-generated draft, not an approved performance review.
              </p>
            </section>

            <p className="text-center text-xs text-slate-400">
              AI-generated insights may contain inaccuracies. Managers
              must independently review the underlying evidence.
            </p>
          </div>
        )}

      </main>
    </div>
  );
}

function InsightCard({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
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

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item, index) => (
        <li key={index} className="flex gap-3 text-sm leading-6 text-slate-600">
          <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
          {item}
        </li>
      ))}
    </ul>
  );
}
