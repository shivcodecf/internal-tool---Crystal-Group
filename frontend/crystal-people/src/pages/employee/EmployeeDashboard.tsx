
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    ClipboardList,
    Sparkles,
    LogOut,
    CalendarDays,
    Star,
    TrendingUp,
    Clock3,
    RefreshCw,
    User,
    MessageSquare,
    Menu,
    X,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import {
    getStoredUser,
    logoutDemoUser,
} from "../../lib/demoAuth";

interface Review {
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

interface ReviewWithManager extends Review {
    managerName: string;
}

function formatMonth(value: string) {
    return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString(
        "en-IN",
        {
            month: "long",
            year: "numeric",
        }
    );
}

function formatDate(value: string) {
    return new Date(value).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function getInitials(name: string) {
    return name
        .split(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
}

export default function EmployeeDashboard() {
    const navigate = useNavigate();
    const currentUser = getStoredUser();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [reviews, setReviews] = useState<ReviewWithManager[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    // Fetch personal reviews and manager details

    useEffect(() => {
        let cancelled = false;

        async function fetchEmployeeReviews() {
            if (!currentUser || currentUser.role !== "employee") {
                setError("Employee account not found.");
                setLoading(false);
                return;
            }

            setLoading(true);
            setError("");

            try {
                // Step 1: Fetch reviews for the logged-in employee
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
                        .order("created_at", { ascending: false });

                if (reviewError) throw reviewError;

                const employeeReviews = (reviewData ?? []) as Review[];

                // Step 2: Find managers associated with these reviews
                const managerIds = [
                    ...new Set(
                        employeeReviews.map((review) => review.manager_id)
                    ),
                ];

                let managers: Manager[] = [];

                if (managerIds.length > 0) {
                    const { data: managerData, error: managerError } =
                        await supabase
                            .from("users")
                            .select("id, name")
                            .in("id", managerIds);

                    if (managerError) throw managerError;

                    managers = managerData ?? [];
                }

                // Step 3: Attach manager names to each review
                const managerMap = new Map(
                    managers.map((manager) => [manager.id, manager.name])
                );

                const result: ReviewWithManager[] = employeeReviews.map(
                    (review) => ({
                        ...review,
                        managerName:
                            managerMap.get(review.manager_id) ?? "Unknown Manager",
                    })
                );

                if (!cancelled) {
                    setReviews(result);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Unable to load performance history"
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        fetchEmployeeReviews();

        return () => {
            cancelled = true;
        };
    }, [currentUser?.id, currentUser?.role, refreshKey]);

    // Calculate overall performance statistics
    const statistics = useMemo(() => {
        if (reviews.length === 0) {
            return {
                totalReviews: 0,
                averageScore: null as number | null,
                outputQuality: null as number | null,
                attendance: null as number | null,
                teamwork: null as number | null,
                latestReview: null as string | null,
            };
        }

        const total = reviews.reduce(
            (sum, review) =>
                sum +
                review.output_quality +
                review.attendance +
                review.teamwork,
            0
        );

        return {
            totalReviews: reviews.length,
            averageScore: total / (reviews.length * 3),

            outputQuality:
                reviews.reduce((sum, r) => sum + r.output_quality, 0) /
                reviews.length,

            attendance:
                reviews.reduce((sum, r) => sum + r.attendance, 0) /
                reviews.length,

            teamwork:
                reviews.reduce((sum, r) => sum + r.teamwork, 0) /
                reviews.length,

            latestReview: reviews[0]?.created_at ?? null,
        };
    }, [reviews]);

    const handleLogout = () => {
        logoutDemoUser();
        navigate("/", { replace: true });
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">

            {/* Mobile sidebar backdrop */}
            {sidebarOpen && (
                <button
                    type="button"
                    aria-label="Close navigation menu"
                    className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Responsive sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-300 ease-in-out lg:shadow-none ${
                    sidebarOpen
                        ? "translate-x-0"
                        : "-translate-x-full lg:translate-x-0"
                }`}
                aria-label="Employee navigation"
            >
                <div className="flex h-20 shrink-0 items-center justify-between border-b border-slate-100 px-6">
                    <div>
                        <h1 className="text-xl font-bold tracking-tight">
                            Crystal<span className="text-blue-600">People</span>
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Employee workspace
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setSidebarOpen(false)}
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 lg:hidden"
                        aria-label="Close sidebar"
                    >
                        <X size={20} />
                    </button>
                </div>

                <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-6">
                    <a
                        href="#overview"
                        onClick={() => setSidebarOpen(false)}
                        className="flex items-center gap-3 rounded-xl bg-blue-50 px-3 py-3 text-sm font-medium text-blue-700"
                    >
                        <LayoutDashboard size={19} />
                        Dashboard
                    </a>

                    <a
                        href="#timeline"
                        onClick={() => setSidebarOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                    >
                        <ClipboardList size={19} />
                        My Reviews
                    </a>

                    <button
                        onClick={() => {
                            setSidebarOpen(false);
                            navigate("/employee/ai-growth");
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-2 py-3 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                    >
                        <span className="flex items-center gap-3">
                            <Sparkles size={19} />
                            Personal Growth Coach
                        </span>

                        <span className="rounded-full bg-blue-100 px-2 py-1 text-[10px] font-semibold text-blue-700">
                            AI
                        </span>
                    </button>


                </nav>

                <div className="mt-auto shrink-0 border-t border-slate-100 p-4">
                    <div className="mb-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                            {getInitials(currentUser?.name ?? "Employee")}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">
                                {currentUser?.name}
                            </p>
                            <p className="text-xs text-slate-500">
                                Employee
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-600"
                    >
                        <LogOut size={18} />
                        Logout
                    </button>
                </div>
            </aside>

            {/* Main section */}
            <main className="min-h-screen lg:pl-64">

                {/* Header */}
                <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        {/* Mobile menu button */}
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="shrink-0 rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
                            aria-label="Open navigation menu"
                            aria-expanded={sidebarOpen}
                        >
                            <Menu size={22} />
                        </button>

                        <div className="min-w-0">
                            <h2 className="text-lg font-bold">
                                My Dashboard
                            </h2>
                            <p className="truncate text-xs text-slate-500">
                                Track your performance and feedback.
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={() => setRefreshKey((value) => value + 1)}
                        disabled={loading}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />
                        <span className="hidden sm:inline">Refresh</span>
                    </button>
                </header>

                <div id="overview" className="mx-auto max-w-7xl space-y-8 p-4 sm:p-8">

                    {/* Welcome */}
                    <section>
                        <p className="text-sm font-medium text-blue-600">
                            Employee workspace
                        </p>

                        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                            Welcome back, {currentUser?.name?.split(" ")[0]}!
                        </h1>

                        <p className="mt-2 text-sm text-slate-500">
                            Here's an overview of your performance and manager feedback.
                        </p>
                    </section>

                    {/* Error */}
                    {error && (
                        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            {error}

                            <button
                                onClick={() => setRefreshKey((value) => value + 1)}
                                className="font-semibold underline"
                            >
                                Retry
                            </button>
                        </div>
                    )}

                    {/* KPI cards */}
                    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                        <StatCard
                            title="Total reviews"
                            value={loading ? "..." : statistics.totalReviews}
                            subtitle="Reviews received from managers"
                            icon={<ClipboardList size={20} />}
                            color="blue"
                        />

                        <StatCard
                            title="Average performance"
                            value={
                                loading
                                    ? "..."
                                    : statistics.averageScore === null
                                        ? "N/A"
                                        : `${statistics.averageScore.toFixed(1)}/5`
                            }
                            subtitle="Across all your reviews"
                            icon={<Star size={20} />}
                            color="violet"
                        />

                        <StatCard
                            title="Latest review"
                            value={
                                loading
                                    ? "..."
                                    : statistics.latestReview
                                        ? new Date(statistics.latestReview).toLocaleDateString(
                                            "en-IN",
                                            { day: "numeric", month: "short" }
                                        )
                                        : "N/A"
                            }
                            subtitle="Most recent submission"
                            icon={<CalendarDays size={20} />}
                            color="emerald"
                        />

                        <StatCard
                            title="Managers"
                            value={
                                loading
                                    ? "..."
                                    : new Set(reviews.map((r) => r.manager_id)).size
                            }
                            subtitle="Managers who reviewed you"
                            icon={<User size={20} />}
                            color="amber"
                        />

                    </section>

                    {/* Performance breakdown */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="font-bold text-slate-900">
                                    Performance breakdown
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Average scores across all manager reviews.
                                </p>
                            </div>

                            <TrendingUp size={21} className="text-blue-600" />
                        </div>

                        <div className="mt-7 space-y-6">
                            <ScoreBar
                                label="Output Quality"
                                score={statistics.outputQuality}
                                loading={loading}
                            />

                            <ScoreBar
                                label="Attendance"
                                score={statistics.attendance}
                                loading={loading}
                            />

                            <ScoreBar
                                label="Teamwork"
                                score={statistics.teamwork}
                                loading={loading}
                            />
                        </div>

                        {!loading && statistics.totalReviews === 0 && (
                            <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                                Your performance scores will appear here once your managers submit reviews.
                            </p>
                        )}
                    </section>

                    {/* Review timeline */}
                    <section id="timeline" className="space-y-5">
                        <div>
                            <h2 className="text-xl font-bold">
                                Performance history
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                Your monthly reviews and manager feedback.
                            </p>
                        </div>

                        {loading ? (
                            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                                Loading your performance history...
                            </div>
                        ) : reviews.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50">
                                    <ClipboardList
                                        size={25}
                                        className="text-blue-600"
                                    />
                                </div>

                                <h3 className="mt-4 font-bold text-slate-900">
                                    No reviews yet
                                </h3>

                                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                                    Your performance reviews and manager feedback will appear here once submitted.
                                </p>
                            </div>
                        ) : (
                            <div className="relative space-y-5">
                                {reviews.map((review) => {
                                    const average =
                                        (
                                            review.output_quality +
                                            review.attendance +
                                            review.teamwork
                                        ) / 3;

                                    return (
                                        <article
                                            key={review.id}
                                            className="relative rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6"
                                        >
                                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                                <div className="flex items-start gap-3">
                                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                                        <CalendarDays size={21} />
                                                    </div>

                                                    <div>
                                                        <h3 className="font-bold text-slate-900">
                                                            {formatMonth(review.review_month)}
                                                        </h3>

                                                        <p className="mt-1 text-sm text-slate-500">
                                                            Reviewed by{" "}
                                                            <span className="font-semibold text-slate-700">
                                                                {review.managerName}
                                                            </span>
                                                        </p>

                                                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                                                            <Clock3 size={13} />
                                                            Submitted on {formatDate(review.created_at)}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="rounded-xl bg-blue-50 px-4 py-3 sm:text-right">
                                                    <p className="text-xs font-medium text-blue-600">
                                                        Overall score
                                                    </p>
                                                    <p className="mt-1 text-2xl font-bold text-blue-700">
                                                        {average.toFixed(1)}
                                                        <span className="text-sm font-medium">/5</span>
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Individual scores */}
                                            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                                                <ScoreItem
                                                    label="Output Quality"
                                                    score={review.output_quality}
                                                />

                                                <ScoreItem
                                                    label="Attendance"
                                                    score={review.attendance}
                                                />

                                                <ScoreItem
                                                    label="Teamwork"
                                                    score={review.teamwork}
                                                />
                                            </div>

                                            {/* Feedback */}
                                            <div className="mt-5 rounded-xl bg-slate-50 p-4">
                                                <p className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                                                    <MessageSquare size={16} className="text-blue-600" />
                                                    Manager feedback
                                                </p>

                                                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                                                    {review.comment}
                                                </p>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                </div>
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
    color,
}: {
    title: string;
    value: string | number;
    subtitle: string;
    icon: ReactNode;
    color: "blue" | "violet" | "emerald" | "amber";
}) {
    const styles = {
        blue: "bg-blue-50 text-blue-600",
        violet: "bg-violet-50 text-violet-600",
        emerald: "bg-emerald-50 text-emerald-600",
        amber: "bg-amber-50 text-amber-600",
    };

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                    {title}
                </p>
                <div className={`rounded-xl p-2.5 ${styles[color]}`}>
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

// Reusable score progress bar
function ScoreBar({
    label,
    score,
    loading,
}: {
    label: string;
    score: number | null;
    loading: boolean;
}) {
    return (
        <div>
            <div className="mb-2 flex justify-between text-sm">
                <span className="font-medium text-slate-700">
                    {label}
                </span>

                <span className="font-bold text-slate-900">
                    {loading
                        ? "..."
                        : score === null
                            ? "N/A"
                            : `${score.toFixed(1)} / 5`}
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

// Individual review score
function ScoreItem({
    label,
    score,
}: {
    label: string;
    score: number;
}) {
    return (
        <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">
                {label}
            </p>

            <div className="mt-2 flex items-center gap-2">
                <Star
                    size={17}
                    className="fill-amber-400 text-amber-400"
                />

                <span className="text-lg font-bold text-slate-900">
                    {score}/5
                </span>
            </div>
        </div>
    );
}
