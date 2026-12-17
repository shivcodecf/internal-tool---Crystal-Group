
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Star,
    Loader2,
    Send,
    CheckCircle2,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { getStoredUser } from "../../lib/demoAuth";

interface Employee {
    id: string;
    name: string;
    email: string;
}

type Score = 1 | 2 | 3 | 4 | 5;

const dimensions = [
    {
        key: "output_quality",
        label: "Output Quality",
        description: "Quality, accuracy and consistency of work.",
    },
    {
        key: "attendance",
        label: "Attendance",
        description: "Punctuality and consistency in attendance.",
    },
    {
        key: "teamwork",
        label: "Teamwork",
        description: "Collaboration and communication with others.",
    },
] as const;

function getCurrentMonth() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");

    return `${now.getFullYear()}-${month}`;
}

export default function CreateReview() {
    const navigate = useNavigate();
    const currentUser = getStoredUser();

    const [employees, setEmployees] = useState<Employee[]>([]);
    const [employeeId, setEmployeeId] = useState("");

    const [scores, setScores] = useState<{
        output_quality: Score;
        attendance: Score;
        teamwork: Score;
    }>({
        output_quality: 3,
        attendance: 3,
        teamwork: 3,
    });

    const [comment, setComment] = useState("");
    const [reviewMonth, setReviewMonth] = useState(getCurrentMonth());

    const [loadingEmployees, setLoadingEmployees] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    // Fetch active employees
    useEffect(() => {
        async function fetchEmployees() {
            try {
                const { data: employeeRole, error: roleError } =
                    await supabase
                        .from("roles")
                        .select("id")
                        .eq("name", "employee")
                        .single();

                if (roleError) throw roleError;

                const { data, error: employeeError } = await supabase
                    .from("users")
                    .select("id, name, email")
                    .eq("role_id", employeeRole.id)
                    .eq("is_active", true)
                    .order("name");

                if (employeeError) throw employeeError;

                setEmployees(data ?? []);
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to fetch employees"
                );
            } finally {
                setLoadingEmployees(false);
            }
        }

        fetchEmployees();
    }, []);

    // Update individual score
    function handleScoreChange(
        key: keyof typeof scores,
        value: Score
    ) {
        setScores((previous) => ({
            ...previous,
            [key]: value,
        }));
    }

    // Average score
    const averageScore =
        (
            scores.output_quality +
            scores.attendance +
            scores.teamwork
        ) / 3;

    // Submit review
    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        setError("");
        setSuccess(false);

        if (!currentUser || currentUser.role !== "manager") {
            setError("Only managers can submit reviews.");
            return;
        }

        if (!employeeId) {
            setError("Please select an employee.");
            return;
        }

        if (!comment.trim()) {
            setError("Please provide written feedback.");
            return;
        }

        if (!reviewMonth) {
            setError("Please select a review month.");
            return;
        }

        setSubmitting(true);

        try {
            const { error: insertError } = await supabase
                .from("reviews")
                .insert({
                    employee_id: employeeId,
                    manager_id: currentUser.id,
                    output_quality: scores.output_quality,
                    attendance: scores.attendance,
                    teamwork: scores.teamwork,
                    comment: comment.trim(),
                    review_month: `${reviewMonth}-01`,
                });

            if (insertError) throw insertError;

            setSuccess(true);

            // Reset form
            setEmployeeId("");
            setComment("");

            setScores({
                output_quality: 3,
                attendance: 3,
                teamwork: 3,
            });

            // Redirect to dashboard with success message
            navigate("/manager", {
                state: {
                    successMessage: "Performance review submitted successfully!",
                },
            });



        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to submit review"
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-5 sm:px-8">
                    <button
                        onClick={() => navigate("/manager")}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50"
                    >
                        <ArrowLeft size={19} />
                    </button>

                    <div>
                        <h1 className="text-xl font-bold text-slate-900">
                            Create Performance Review
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Evaluate an employee's monthly performance.
                        </p>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
                {success && (
                    <div className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                        <CheckCircle2 size={20} />
                        Performance review submitted successfully!
                    </div>
                )}

                {error && (
                    <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Employee selection */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h2 className="font-bold text-slate-900">
                            Employee Information
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Select the employee you want to review.
                        </p>

                        <div className="mt-5 grid gap-5 sm:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">
                                    Select Employee
                                </label>

                                <select
                                    value={employeeId}
                                    onChange={(e) => setEmployeeId(e.target.value)}
                                    disabled={loadingEmployees}
                                    required
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                >
                                    <option value="">
                                        {loadingEmployees
                                            ? "Loading employees..."
                                            : "Choose an employee"}
                                    </option>

                                    {employees.map((employee) => (
                                        <option key={employee.id} value={employee.id}>
                                            {employee.name} ({employee.email})
                                        </option>
                                    ))}
                                </select>

                                {!loadingEmployees && employees.length === 0 && (
                                    <p className="mt-2 text-xs text-amber-600">
                                        No active employees found.
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">
                                    Review Month
                                </label>

                                <input
                                    type="month"
                                    value={reviewMonth}
                                    onChange={(e) => setReviewMonth(e.target.value)}
                                    required
                                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>
                        </div>
                    </section>

                    {/* Performance scores */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                                <h2 className="font-bold text-slate-900">
                                    Performance Assessment
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Rate the employee across three dimensions.
                                </p>
                            </div>

                            <div className="rounded-xl bg-blue-50 px-4 py-2">
                                <p className="text-xs font-medium text-blue-600">
                                    Average score
                                </p>
                                <p className="text-xl font-bold text-blue-700">
                                    {averageScore.toFixed(1)} / 5
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 space-y-7">
                            {dimensions.map((dimension) => (
                                <div key={dimension.key}>
                                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                        <h3 className="text-sm font-semibold text-slate-800">
                                            {dimension.label}
                                        </h3>

                                        <p className="text-xs text-slate-500">
                                            {dimension.description}
                                        </p>
                                    </div>

                                    <div className="mt-4 flex flex-wrap gap-3">
                                        {([1, 2, 3, 4, 5] as Score[]).map((value) => {
                                            const selected =
                                                scores[dimension.key] === value;

                                            return (
                                                <button
                                                    key={value}
                                                    type="button"
                                                    onClick={() =>
                                                        handleScoreChange(dimension.key, value)
                                                    }
                                                    aria-pressed={selected}
                                                    className={`flex h-12 w-12 items-center justify-center gap-1 rounded-xl border text-sm font-bold transition ${selected
                                                            ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-100"
                                                            : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50"
                                                        }`}
                                                >
                                                    {value}
                                                    {selected && <Star size={12} fill="currentColor" />}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-7 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-5 text-xs text-slate-500">
                            <span>1 = Poor</span>
                            <span>2 = Below expectations</span>
                            <span>3 = Meets expectations</span>
                            <span>4 = Very good</span>
                            <span>5 = Excellent</span>
                        </div>
                    </section>

                    {/* Written feedback */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h2 className="font-bold text-slate-900">
                            Manager Feedback
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Provide constructive feedback for the employee.
                        </p>

                        <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Describe the employee's achievements, strengths, areas for improvement and suggestions..."
                            rows={5}
                            maxLength={2000}
                            required
                            className="mt-5 w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />

                        <p className="mt-2 text-right text-xs text-slate-400">
                            {comment.length}/2000 characters
                        </p>
                    </section>

                    {/* Submit */}
                    <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
                        <button
                            type="button"
                            onClick={() => navigate("/manager")}
                            className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={
                                submitting ||
                                loadingEmployees ||
                                employees.length === 0
                            }
                            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-100 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {submitting ? (
                                <Loader2 size={18} className="animate-spin" />
                            ) : (
                                <Send size={17} />
                            )}

                            {submitting ? "Submitting..." : "Submit Review"}
                        </button>
                    </div>
                </form>
            </main>
        </div>
    );
}
