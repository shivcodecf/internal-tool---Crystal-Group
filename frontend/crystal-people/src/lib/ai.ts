
import { supabase } from "./supabase";

export interface AIReviewInput {
  reviewMonth: string;
  managerName: string;
  outputQuality: number;
  attendance: number;
  teamwork: number;
  feedback: string;
}

export interface PerformanceInsights {
  performanceSummary: string;
  trend: string;
  strengths: string[];
  improvementAreas: string[];
  recommendations: string[];
  suggestedFeedback: string;
}

interface AIResponse {
  success: boolean;
  employeeName: string;
  reviewCount: number;
  insights: PerformanceInsights;
  error?: string;
}

export async function generatePerformanceInsights(
  employeeName: string,
  reviews: AIReviewInput[]
): Promise<PerformanceInsights> {
  const { data, error } = await supabase.functions.invoke<AIResponse>(
    "performance-insights",
    {
      body: {
        employeeName,
        reviews,
      },
    }
  );

  if (error) {
    throw new Error(error.message);
  }

  if (!data?.success || !data.insights) {
    throw new Error(
      data?.error ?? "Unable to generate performance insights."
    );
  }

  return data.insights;
}
