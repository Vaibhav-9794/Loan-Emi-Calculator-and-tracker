import type { Metadata } from 'next';
import './globals.css';
import { ToastProvider } from '@/context/ToastContext';
import { LoanProvider } from '@/context/LoanContext';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'LoanPilot – Loan EMI Calculator & Tracker',
  description:
    'Personal loan management, reducing-balance EMI calculator, amortization schedules, and installment payment tracking.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <ToastProvider>
          <LoanProvider>
            <AppShell>{children}</AppShell>
          </LoanProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
