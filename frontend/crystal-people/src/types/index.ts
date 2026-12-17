export interface Role {
  id: string;
  name: "manager" | "employee";
}

export interface User {
  id: string;
  name: string;
  email: string;
  role_id: string;
  created_at: string;
  is_active: boolean;
  deactivated_at: string | null;
}

export interface Review {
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