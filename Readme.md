# Crystal People Lite

### AI-Powered Employee Performance Management System

[![Live Demo](https://img.shields.io/badge/Live-Demo-blue?style=for-the-badge)](https://internal-tool-crystal-group.vercel.app/)
[![React](https://img.shields.io/badge/React-TypeScript-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Supabase](https://img.shields.io/badge/Database-Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![AI](https://img.shields.io/badge/AI-Google%20Gemini-8E75B2?style=for-the-badge)](https://ai.google.dev/)

**Live Application:** https://internal-tool-crystal-group.vercel.app/

**GitHub Repository:** https://github.com/shivcodecf/internal-tool---Crystal-Group

---

## Overview

Crystal People Lite is an internal employee performance management application designed to simplify monthly performance evaluations for managers and employees.

Managers can evaluate employees across three performance dimensions: Output Quality, Attendance and Teamwork, using a rating scale of 1–5. They can also provide written feedback.

Employees can view their personal performance history, average scores and feedback received from multiple managers through a timeline-based dashboard.

The application also integrates Google Gemini AI to transform performance reviews into actionable insights and personalized development recommendations.

## Features

### Manager Dashboard
- View team performance statistics and employee directory.
- Search and filter employees.
- Monitor monthly review completion.
- Submit monthly performance reviews with three ratings (1–5).
- Add written feedback for employees.
- Support multiple managers reviewing the same employee in the same month.
- Track personal review submission status.

### Employee Dashboard
- View personal performance history.
- Monitor average performance scores.
- View individual scores for Output Quality, Attendance and Teamwork.
- Access monthly review timelines.
- Read feedback from multiple managers.

### AI-Powered Features

**1. AI Performance Analyst**
- Analyzes historical employee performance reviews.
- Identifies strengths and improvement areas.
- Highlights performance trends.
- Provides actionable recommendations.

**2. AI Feedback Assistant**
- Generates constructive manager feedback.
- Uses previous review history and current performance scores.
- Allows managers to edit AI-generated suggestions before submission.

**3. Personal Growth Coach**
- Provides employees with personalized development recommendations.
- Summarizes strengths and growth opportunities.
- Suggests practical improvement actions.

**4. Team Performance Intelligence**
- Analyzes anonymized team-level performance data.
- Identifies common strengths and improvement areas.
- Highlights team performance patterns.
- Generates actionable management recommendations.

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Routing | React Router |
| Icons | Lucide React |
| Database | Supabase PostgreSQL |
| Backend | Supabase Edge Functions |
| AI Integration | Google Gemini API |
| Deployment | Vercel |

## Database Schema

The application uses three primary relational tables.

**1. Roles**
- `id`: UUID, Primary Key
- `name`: TEXT, Unique (manager / employee)

**2. Users**
- `id`: UUID, Primary Key
- `name`: TEXT
- `email`: TEXT, Unique
- `role_id`: UUID, Foreign Key referencing `roles.id`
- `is_active`: BOOLEAN
- `deactivated_at`: TIMESTAMPTZ
- `created_at`: TIMESTAMPTZ

**3. Reviews**
- `id`: UUID, Primary Key
- `employee_id`: UUID, Foreign Key referencing `users.id`
- `manager_id`: UUID, Foreign Key referencing `users.id`
- `output_quality`: INTEGER (1–5)
- `attendance`: INTEGER (1–5)
- `teamwork`: INTEGER (1–5)
- `comment`: TEXT
- `review_month`: DATE
- `created_at`: TIMESTAMPTZ

**Database Relationships:**
- One role can be assigned to multiple users.
- One employee can receive multiple reviews.
- One manager can submit multiple reviews.
- Multiple managers can review the same employee during the same month.
- Historical reviews are preserved when an account is deactivated.

## Application Architecture

```text
                 React + TypeScript
                         |
                 React Router
                         |
             +-----------+-----------+
             |                       |
       Manager Dashboard       Employee Dashboard
             |                       |
       Review Management       Performance Timeline
             |                       |
             +-----------+-----------+
                         |
                  Supabase Client
                         |
                 Supabase PostgreSQL
                         |
                 Supabase Edge Functions
                         |
                    Gemini API
                         |
                Structured AI Insights
```

### AI Integration Architecture

The Gemini API is accessed through Supabase Edge Functions rather than directly from the frontend.

Two Edge Functions are implemented:

- `performance-insights` — Individual employee performance analysis and feedback generation.
- `team-performance-insights` — Anonymized team-level performance analysis.

The Gemini API key is stored securely using Supabase Edge Function Secrets.

## Demo Login Credentials

The application includes hardcoded demo accounts for testing both user roles.

**Common Password for all accounts:**

`Crystal@123`

### Manager Accounts

| Name | Email |
|---|---|
| Rahul Sharma | rahul@crystal.com |
| Priya Singh | priya@crystal.com |

### Employee Accounts

| Name | Email |
|---|---|
| Shivam Yadav | shivam@crystal.com |
| Amit Kumar | amit@crystal.com |
| Neha Verma | neha@crystal.com |

### Suggested Testing Workflow

1. Log in as Rahul Sharma to explore the Manager Dashboard.
2. Select an employee and submit a monthly performance review.
3. Try the AI Feedback Assistant while creating a review.
4. Open AI Performance Insights to analyze individual performance.
5. Open Team AI Insights to analyze overall team performance.
6. Log out and sign in as Shivam Yadav.
7. Explore the Employee Dashboard and Personal Growth Coach.

## Local Development Setup

### Prerequisites
- Node.js (LTS recommended)
- npm
- Supabase project
- Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/shivcodecf/internal-tool---Crystal-Group.git
```

### 2. Navigate to the frontend directory

```bash
cd frontend/crystal-people
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the frontend project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Get these values from your Supabase project settings.

### 5. Run the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

`http://localhost:5173`

### 6. Build for production

```bash
npm run build
```

## Supabase Configuration

1. Create a Supabase project.
2. Create the `roles`, `users` and `reviews` tables using the documented database schema.
3. Configure primary keys, foreign keys and score constraints.
4. Insert the `manager` and `employee` roles and sample user records.
5. Configure the required database permissions and Row Level Security policies for the demo.
6. Create and deploy the following Edge Functions:
   - `performance-insights`
   - `team-performance-insights`
7. Configure the Gemini API key in Supabase Edge Function Secrets:

```text
GEMINI_API_KEY=your_gemini_api_key
```

Do not expose the Gemini API key or Supabase secret/service-role keys in frontend code.

## Deployment

The frontend is deployed on Vercel, while Supabase hosts the PostgreSQL database and Edge Functions.

**Vercel environment variables:**

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Configure the frontend project root directory as:

`frontend/crystal-people`

Build command:

```bash
npm run build
```

Output directory:

```text
dist
```

## Security Considerations

- Database constraints and Row Level Security are configured for the prototype.
- Gemini API credentials are stored in Supabase Edge Function Secrets.
- Demo accounts use hardcoded credentials and frontend role checks.
- The current anonymous Supabase policies permit access to synthetic demo records and do not provide production-grade user isolation.

**Important:** This application is a hiring-assignment prototype. Before production use with real employee data, hardcoded login should be replaced with Supabase Auth, and authenticated, user-specific RLS policies should be implemented.

---

## Future Improvements

- Implement Supabase Auth with secure role-based authorization.
- Add manager-specific and employee-specific database access policies.
- Introduce review editing and administrative controls.
- Add richer historical performance visualizations.
- Support exporting performance reports.
- Improve AI recommendations with measurable development goals.

---

## Acknowledgement

Developed as part of the Crystal Group Developer Hiring Assignment (Crystal People Lite).

**Built with React, TypeScript, Supabase and Google Gemini AI.**