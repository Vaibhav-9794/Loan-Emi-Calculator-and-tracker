# LoanPilot – Loan EMI Calculator & Tracker

LoanPilot is a modern, frontend-only personal loan management application built with Next.js (App Router), TypeScript, Tailwind CSS, Recharts, and browser LocalStorage. It calculates reducing-balance EMIs, generates complete month-by-month amortization schedules, tracks individual installment payments, and keeps all data locally in the browser.

## Features

- **Dashboard (`/`)**: Dynamic summary cards (Total Loan Amount, Outstanding Principal, Monthly EMI, Total Interest, Active Loans, Upcoming EMI), overall repayment progress bar, monthly EMI bar chart, principal vs. interest pie chart, upcoming/overdue EMI quick-pay list, recent payment history, and active loan summary.
- **EMI Calculator (`/calculator`)**: Interactive reducing-balance EMI calculator supporting Months/Years tenure toggle, zero-interest loans, sliders and numeric inputs, principal vs. interest breakdown chart, and full monthly amortization schedule.
- **My Loans (`/loans`)**: Add, edit, and delete loans with confirmation, search by loan name/type/lender, filter by Active or Completed status, and view per-loan progress cards.
- **Loan Details (`/loans/[id]`)**: Complete loan breakdown, installment counts (total, paid, pending), repayment progress, and full amortization schedule with live Paid/Pending/Overdue status badges.
- **Payment Tracker (`/payments`)**: Filter installments by All, Paid, Pending, and Overdue; search by loan name; record actual payment dates; prevent duplicate payments; and automatically recalculate outstanding principal using only the principal component of paid installments.
- **Settings (`/settings`)**: INR (`₹`) display confirmation, JSON backup export, validated JSON import, sample demo data restore, and full data reset with confirmation.

## Technology Stack

- **Framework**: Next.js (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Charts**: Recharts
- **Dates**: `date-fns`
- **Persistence**: Browser `localStorage` (`loanpilot_loans_v1`, `loanpilot_payments_v1`)

## Project Structure

```text
├── app/
│   ├── calculator/page.tsx      # Interactive EMI Calculator
│   ├── loans/
│   │   ├── page.tsx             # My Loans management
│   │   └── [id]/page.tsx        # Loan details & amortization table
│   ├── payments/page.tsx        # Installment Payment Tracker
│   ├── settings/page.tsx        # JSON Export/Import & Reset
│   ├── globals.css              # Global Tailwind CSS styles
│   ├── layout.tsx               # Root layout & providers
│   └── page.tsx                 # Dashboard
├── components/
│   ├── AmortizationTable.tsx    # Monthly schedule table
│   ├── AppShell.tsx             # Responsive sidebar/navbar shell
│   ├── Charts.tsx               # Recharts pie & bar charts
│   ├── ConfirmationDialog.tsx   # Delete/reset confirmation modal
│   ├── EMIInput.tsx             # Input with optional slider
│   ├── EmptyState.tsx           # Empty & not-found states
│   ├── LoadingState.tsx         # Hydration loading skeleton
│   ├── LoanCard.tsx             # Loan summary card
│   ├── LoanForm.tsx             # Add/Edit loan modal form
│   ├── Navbar.tsx               # Top bar with title & current date
│   ├── PaymentTable.tsx         # Installments table & mark-paid action
│   ├── RepaymentProgress.tsx    # Progress bar component
│   ├── Sidebar.tsx              # Desktop & mobile drawer navigation
│   └── StatCard.tsx             # Dashboard KPI card
├── context/
│   ├── LoanContext.tsx          # Shared loan & payment state + LocalStorage
│   └── ToastContext.tsx         # Success/error/info notifications
├── hooks/
│   └── useLoanData.ts           # Custom hook wrapping LoanContext
├── lib/
│   ├── amortization.ts          # Amortization & principal reduction engine
│   ├── demoData.ts              # First-launch sample loans & installments
│   ├── emi.ts                   # Reducing-balance & 0% EMI calculations
│   ├── format.ts                # INR currency, dates, status helpers
│   └── storage.ts               # Versioned LocalStorage & JSON validation
└── types/
    └── loan.ts                  # TypeScript interfaces
```

## Installation & Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Production Build

```bash
npm run build
npm run start
```
