
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    ClipboardList,
    Sparkles,
    LogOut,
    Search,
    RefreshCw,
    CalendarDays,
    TrendingUp,
    CheckCircle2,
    Clock3,
    Star,
    Menu,
    X,
    Plus
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import {
    getStoredUser,
    logoutDemoUser,
} from "../../lib/demoAuth";

type Employee = {
    id: string;
    name: string;
    email: string;
    is_active: boolean;
};

type DbReview = {
    id: string;
    employee_id: string;
    manager_id: string;
    output_quality: number;
    attendance: number;
    teamwork: number;
    review_month: string;
    created_at: string;
};

type EmployeeSummary = Employee & {
    reviewCount: number;
    myReviewCount: number;
    averageScore: number | null;
    latestReview: string | null;
};

type StatusFilter =
    | "all"
    | "reviewedByMe"
    | "pendingForMe";


function getMonthRange() {
    const now = new Date();

    const pad = (value: number) =>
        String(value).padStart(2, "0");

    const start = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;

    const nextMonth = new Date(
        now.getFullYear(),
        now.getMonth() + 1,
        1
    );

    const end = `${nextMonth.getFullYear()}-${pad(
        nextMonth.getMonth() + 1
    )}-01`;

    return { start, end };
}

function formatDate(value: string | null) {
    if (!value) return "No review yet";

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









export default function ManagerDashboard() {
    const navigate = useNavigate();
    const currentUser = getStoredUser();

    const [employees, setEmployees] = useState<Employee[]>([]);
    const [reviews, setReviews] = useState<DbReview[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] =
        useState<StatusFilter>("all");


    //         const [toastMessage, setToastMessage] =
    //   useState<string | null>(null);

    const [refreshKey, setRefreshKey] = useState(0);
    const [sidebarOpen, setSidebarOpen] = useState(false);


    const location = useLocation();

    const [toastMessage, setToastMessage] =
        useState<string | null>(null);

    const monthLabel = new Intl.DateTimeFormat("en-IN", {
        month: "long",
        year: "numeric",
    }).format(new Date());




    // Receive success message from CreateReview page
    useEffect(() => {
        const state = location.state as {
            successMessage?: string;
        } | null;

        if (state?.successMessage) {
            setToastMessage(state.successMessage);

            // Clear navigation state to prevent duplicate popup on refresh
            navigate("/manager", {
                replace: true,
                state: null,
            });
        }
    }, [location.state, navigate]);

    // Automatically dismiss toast after 4 seconds
    useEffect(() => {
        if (!toastMessage) return;

        const timer = window.setTimeout(() => {
            setToastMessage(null);
        }, 4000);

        return () => window.clearTimeout(timer);
    }, [toastMessage]);

    useEffect(() => {
        let cancelled = false;

        async function fetchDashboardData() {
            setLoading(true);
            setError("");

            try {
                // Step 1: Get employee role ID
                const { data: employeeRole, error: roleError } =
                    await supabase
                        .from("roles")
                        .select("id")
                        .eq("name", "employee")
                        .single();

                if (roleError) throw roleError;

                // Step 2: Fetch active employees
                const { data: employeeData, error: employeeError } =
                    await supabase
                        .from("users")
                        .select("id, name, email, is_active")
                        .eq("role_id", employeeRole.id)
                        .eq("is_active", true)
                        .order("name", { ascending: true });

                if (employeeError) throw employeeError;

                // Step 3: Fetch current month's reviews
                const { start, end } = getMonthRange();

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
              review_month,
              created_at
            `)
                        .gte("review_month", start)
                        .lt("review_month", end)
                        .order("created_at", { ascending: false });

                if (reviewError) throw reviewError;

                if (!cancelled) {
                    setEmployees((employeeData ?? []) as Employee[]);
                    setReviews((reviewData ?? []) as DbReview[]);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Unable to load dashboard data"
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        fetchDashboardData();

        return () => {
            cancelled = true;
        };
    }, [refreshKey]);

    // Calculate individual employee performance
    const employeeSummaries = useMemo<EmployeeSummary[]>(() => {
        return employees.map((employee) => {
            const employeeReviews = reviews.filter(
                (review) => review.employee_id === employee.id
            );

            // Reviews submitted by the currently logged-in manager
            const myReviews = employeeReviews.filter(
                (review) => review.manager_id === currentUser?.id
            );

            const totalScore = employeeReviews.reduce(
                (sum, review) =>
                    sum +
                    review.output_quality +
                    review.attendance +
                    review.teamwork,
                0
            );

            const averageScore =
                employeeReviews.length > 0
                    ? totalScore / (employeeReviews.length * 3)
                    : null;

            return {
                ...employee,
                reviewCount: employeeReviews.length,
                myReviewCount: myReviews.length,
                averageScore,
                latestReview: employeeReviews[0]?.created_at ?? null,
            };
        });
    }, [employees, reviews, currentUser?.id]);

    // Dashboard statistics
    const reviewedEmployees = employeeSummaries.filter(
        (employee) => employee.reviewCount > 0
    ).length;

    const pendingEmployees =
        employees.length - reviewedEmployees;

    const averageTeamScore =
        reviews.length > 0
            ? reviews.reduce(
                (sum, review) =>
                    sum +
                    review.output_quality +
                    review.attendance +
                    review.teamwork,
                0
            ) / (reviews.length * 3)
            : null;

    // Search and filter
    const filteredEmployees = employeeSummaries.filter(
        (employee) => {
            const matchesSearch =
                employee.name
                    .toLowerCase()
                    .includes(search.toLowerCase()) ||
                employee.email
                    .toLowerCase()
                    .includes(search.toLowerCase());

            const matchesStatus =
                statusFilter === "all" ||
                (statusFilter === "reviewedByMe" &&
                    employee.myReviewCount > 0) ||
                (statusFilter === "pendingForMe" &&
                    employee.myReviewCount === 0);

            return matchesSearch && matchesStatus;
        }
    );

    const handleLogout = () => {
        logoutDemoUser();
        navigate("/", { replace: true });
    };

    const navigationItems = [
        { label: "Dashboard", icon: LayoutDashboard, href: "#overview" },
        { label: "Employees", icon: Users, href: "#employees" },
        { label: "Reviews", icon: ClipboardList, href: "#reviews" },
    ];

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            {/* Mobile overlay */}


            {/* Success Toast */}
            {toastMessage && (
                <div
                    role="status"
                    aria-live="polite"
                    className="fixed right-5 top-5 z-[100] flex w-[calc(100%-40px)] max-w-md items-center gap-4 rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xl shadow-emerald-900/10"
                >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                        <CheckCircle2
                            size={27}
                            className="text-emerald-600"
                        />
                    </div>

                    <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-slate-900">
                            Review Submitted!
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                            {toastMessage}
                        </p>
                    </div>

                    <button
                        onClick={() => setToastMessage(null)}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Dismiss notification"
                    >
                        <X size={18} />
                    </button>
                </div>
            )}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-300 ${sidebarOpen
                    ? "translate-x-0"
                    : "-translate-x-full lg:translate-x-0"
                    }`}
            >
                <div className="flex h-20 items-center justify-between border-b border-slate-100 px-6">
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900">
                            Crystal<span className="text-blue-600">People</span>
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Performance management
                        </p>
                    </div>

                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
                        aria-label="Close menu"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="px-4 py-6">
                    <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Workspace
                    </p>

                    <nav className="space-y-1">
                        {navigationItems.map((item, index) => {
                            const Icon = item.icon;

                            return (
                                <a
                                    key={item.label}
                                    href={item.href}
                                    onClick={() => setSidebarOpen(false)}
                                    className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${index === 0
                                        ? "bg-blue-50 text-blue-700"
                                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                        }`}
                                >
                                    <Icon size={19} />
                                    {item.label}
                                </a>
                            );
                        })}

                        <div className="flex items-center justify-between rounded-xl px-0 py-3 text-sm font-medium text-slate-400">
                            <button
                                onClick={() => {
                                    setSidebarOpen(false);
                                    navigate("/manager/ai-insights");
                                }}
                                className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                            >
                                <span className="flex items-center gap-3">
                                    <Sparkles size={19} />
                                    AI Insights
                                </span>

                                <span className="rounded-full bg-blue-100 px-2 py-1 text-[10px] font-semibold text-blue-700">
                                    AI
                                </span>
                            </button>
                        </div>

                        <button
                            onClick={() => {
                                setSidebarOpen(false);
                                navigate("/manager/team-insights");
                            }}
                            className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                        >
                            <span className="flex items-center gap-3">
                                <Users size={19} />
                                Team AI Insights
                            </span>

                            <span className="rounded-full bg-indigo-100 px-2 py-1 text-[10px] font-semibold text-indigo-700">
                                AI
                            </span>
                        </button>
                    </nav>
                </div>

                <div className="mt-auto border-t border-slate-100 p-4">
                    <div className="mb-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                            {getInitials(currentUser?.name ?? "Manager")}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">
                                {currentUser?.name ?? "Manager"}
                            </p>
                            <p className="text-xs text-slate-500">
                                Manager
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

            {/* Main content */}
            <main className="min-h-screen lg:pl-64">
                {/* Top header */}
                <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-8">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                            aria-label="Open menu"
                        >
                            <Menu size={22} />
                        </button>

                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                Dashboard
                            </h2>
                            <p className="hidden text-xs text-slate-500 sm:block">
                                Your team's performance at a glance
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="hidden items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 sm:flex">
                            <CalendarDays size={16} />
                            {monthLabel}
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
                    </div>
                </header>

                <div
                    id="overview"
                    className="mx-auto max-w-7xl space-y-8 p-4 sm:p-8"
                >
                    {/* Welcome section */}
                    <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <p className="text-sm font-medium text-blue-600">
                                Manager workspace
                            </p>

                            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                                Good morning, {currentUser?.name?.split(" ")[0] ?? "Manager"}!
                            </h1>

                            <p className="mt-2 text-sm text-slate-500">
                                Here's what's happening with your team this month.
                            </p>
                        </div>

                        <button
                            onClick={() => navigate("/manager/reviews/new")}
                            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-100 transition hover:bg-blue-700"
                        >
                            <Plus size={18} />
                            Create Review
                        </button>
                    </section>

                    {/* Error state */}
                    {error && (
                        <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm text-red-700">
                                {error}
                            </p>

                            <button
                                onClick={() => setRefreshKey((value) => value + 1)}
                                className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    {/* KPI cards */}
                    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <StatCard
                            title="Active employees"
                            value={loading ? "..." : employees.length}
                            subtitle="Currently active team members"
                            icon={<Users size={20} />}
                            color="blue"
                        />

                        <StatCard
                            title="Reviews submitted"
                            value={loading ? "..." : reviews.length}
                            subtitle="Reviews submitted this month"
                            icon={<ClipboardList size={20} />}
                            color="violet"
                        />

                        <StatCard
                            title="Review completion"
                            value={
                                loading
                                    ? "..."
                                    : `${employees.length
                                        ? Math.round(
                                            (reviewedEmployees / employees.length) * 100
                                        )
                                        : 0}%`
                            }
                            subtitle={`${reviewedEmployees} employees reviewed`}
                            icon={<CheckCircle2 size={20} />}
                            color="emerald"
                        />

                        <StatCard
                            title="Team average"
                            value={
                                loading
                                    ? "..."
                                    : averageTeamScore === null
                                        ? "N/A"
                                        : `${averageTeamScore.toFixed(1)}/5`
                            }
                            subtitle="Average across all submitted reviews"
                            icon={<TrendingUp size={20} />}
                            color="amber"
                        />
                    </section>

                    {/* Monthly overview */}
                    <section
                        id="reviews"
                        className="grid grid-cols-1 gap-4 lg:grid-cols-3"
                    >
                        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="font-bold text-slate-900">
                                        Monthly review overview
                                    </h3>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Team review progress for {monthLabel}
                                    </p>
                                </div>

                                <ClipboardList
                                    size={21}
                                    className="text-blue-600"
                                />
                            </div>

                            <div className="mt-7">
                                <div className="mb-2 flex items-center justify-between text-sm">
                                    <span className="font-medium text-slate-600">
                                        Employees reviewed
                                    </span>

                                    <span className="font-bold text-slate-900">
                                        {loading
                                            ? "..."
                                            : `${reviewedEmployees} / ${employees.length}`}
                                    </span>
                                </div>

                                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                                    <div
                                        className="h-full rounded-full bg-blue-600 transition-all duration-500"
                                        style={{
                                            width: `${employees.length
                                                ? (reviewedEmployees / employees.length) * 100
                                                : 0
                                                }%`,
                                        }}
                                    />
                                </div>

                                <div className="mt-5 grid grid-cols-2 gap-4">
                                    <div className="rounded-xl bg-emerald-50 p-4">
                                        <p className="flex items-center gap-2 text-sm text-emerald-700">
                                            <CheckCircle2 size={16} />
                                            Reviewed
                                        </p>
                                        <p className="mt-2 text-2xl font-bold text-emerald-800">
                                            {loading ? "..." : reviewedEmployees}
                                        </p>
                                    </div>

                                    <div className="rounded-xl bg-amber-50 p-4">
                                        <p className="flex items-center gap-2 text-sm text-amber-700">
                                            <Clock3 size={16} />
                                            Pending
                                        </p>
                                        <p className="mt-2 text-2xl font-bold text-amber-800">
                                            {loading ? "..." : pendingEmployees}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-6 text-white shadow-lg shadow-blue-100">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                                <Star size={22} />
                            </div>

                            <p className="mt-5 text-sm font-medium text-blue-100">
                                Team performance
                            </p>

                            <p className="mt-2 text-4xl font-bold">
                                {loading
                                    ? "..."
                                    : averageTeamScore === null
                                        ? "--"
                                        : averageTeamScore.toFixed(1)}
                                <span className="ml-1 text-lg font-medium text-blue-200">
                                    / 5
                                </span>
                            </p>

                            <p className="mt-3 text-sm leading-6 text-blue-100">
                                Average score across Output Quality, Attendance and Teamwork.
                            </p>
                        </div>
                    </section>

                    {/* Employee directory */}
                    <section id="employees" className="space-y-5">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                            <div>
                                <h3 className="text-xl font-bold text-slate-900">
                                    Employee directory
                                </h3>
                                <p className="mt-1 text-sm text-slate-500">
                                    Monitor employee reviews and performance.
                                </p>
                            </div>

                            <span className="text-sm text-slate-500">
                                {employees.length} active employees
                            </span>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                            {/* Search and filters */}
                            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="relative w-full sm:max-w-sm">
                                    <Search
                                        size={18}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Search employee..."
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>

                                <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
                                    {([
                                        { value: "all", label: "All" },
                                        { value: "reviewedByMe", label: "Reviewed by me" },
                                        { value: "pendingForMe", label: "Pending for me" },
                                    ] as const).map((filter) => (
                                        <button
                                            key={filter.value}
                                            onClick={() => setStatusFilter(filter.value)}
                                            className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${statusFilter === filter.value
                                                    ? "bg-white text-blue-700 shadow-sm"
                                                    : "text-slate-500 hover:text-slate-900"
                                                }`}
                                        >
                                            {filter.label}
                                        </button>
                                    ))}
                                </div>


                            </div>

                            {/* Employee table */}
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[760px] text-left">
                                    <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                                        <tr>
                                            <th className="px-6 py-4 font-semibold">
                                                Employee
                                            </th>
                                            <th className="px-6 py-4 font-semibold">
                                                Monthly score
                                            </th>
                                            <th className="px-6 py-4 font-semibold">
                                                Reviews
                                            </th>
                                            <th className="px-6 py-4 font-semibold">
                                                Last reviewed
                                            </th>
                                            <th className="px-6 py-4 font-semibold">
                                                Status
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-slate-100">
                                        {loading ? (
                                            <tr>
                                                <td
                                                    colSpan={5}
                                                    className="px-6 py-12 text-center text-sm text-slate-500"
                                                >
                                                    Loading employees...
                                                </td>
                                            </tr>
                                        ) : filteredEmployees.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={5}
                                                    className="px-6 py-12 text-center text-sm text-slate-500"
                                                >
                                                    No employees found.
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredEmployees.map((employee) => (
                                                <tr
                                                    key={employee.id}
                                                    className="transition hover:bg-slate-50/70"
                                                >
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">
                                                                {getInitials(employee.name)}
                                                            </div>

                                                            <div>
                                                                <p className="text-sm font-semibold text-slate-900">
                                                                    {employee.name}
                                                                </p>
                                                                <p className="mt-0.5 text-xs text-slate-500">
                                                                    {employee.email}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td className="px-6 py-4">
                                                        {employee.averageScore === null ? (
                                                            <span className="text-sm text-slate-400">
                                                                --
                                                            </span>
                                                        ) : (
                                                            <span className="font-semibold text-slate-800">
                                                                {employee.averageScore.toFixed(1)}
                                                                <span className="ml-1 text-xs font-normal text-slate-400">
                                                                    / 5
                                                                </span>
                                                            </span>
                                                        )}
                                                    </td>

                                                    <td className="px-6 py-4 text-sm text-slate-600">
                                                        {employee.reviewCount}
                                                    </td>

                                                    <td className="px-6 py-4 text-sm text-slate-500">
                                                        {formatDate(employee.latestReview)}
                                                    </td>



                                                    <td className="px-6 py-4">
                                                        {employee.myReviewCount > 0 ? (
                                                            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                                                                {employee.reviewCount > employee.myReviewCount
                                                                    ? "Reviewed by you + others"
                                                                    : "Reviewed by you"}
                                                            </span>
                                                        ) : employee.reviewCount > 0 ? (
                                                            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                                                                Reviewed by another manager
                                                            </span>
                                                        ) : (
                                                            <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                                                                Pending
                                                            </span>
                                                        )}
                                                    </td>


                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <div className="border-t border-slate-100 px-6 py-4">
                                <p className="text-xs text-slate-500">
                                    Showing {filteredEmployees.length} of{" "}
                                    {employees.length} active employees.
                                </p>
                            </div>
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
}

// Reusable KPI card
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
    icon: React.ReactNode;
    color: "blue" | "violet" | "emerald" | "amber";
}) {
    const styles = {
        blue: "bg-blue-50 text-blue-600",
        violet: "bg-violet-50 text-violet-600",
        emerald: "bg-emerald-50 text-emerald-600",
        amber: "bg-amber-50 text-amber-600",
    };

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">

            {/* {toastMessage && (
                <div
                    role="status"
                    aria-live="polite"
                    className="fixed right-5 top-5 z-[100] flex w-[calc(100%-40px)] max-w-md items-center gap-4 rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xl shadow-emerald-900/10"
                >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                        <CheckCircle2
                            size={27}
                            className="text-emerald-600"
                        />
                    </div>

                    <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-slate-900">
                            Review Submitted!
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                            {toastMessage}
                        </p>
                    </div>

                    <button
                        onClick={() => setToastMessage(null)}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Dismiss notification"
                    >
                        <X size={18} />
                    </button>
                </div>
            )} */}



            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                    {title}
                </p>

                <div className={`rounded-xl p-2.5 ${styles[color]}`}>
                    {icon}
                </div>
            </div>

            <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
                {value}
            </p>

            <p className="mt-1 text-xs text-slate-500">
                {subtitle}
            </p>
        </div>
    );
}
