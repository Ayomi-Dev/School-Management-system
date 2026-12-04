'use client';

import { CreditCard, Receipt, Wallet } from 'lucide-react';
import { Card } from '@/src/components/ui/Card';
import { Loader } from '@/src/components/ui/Loader';
import type { StudentFeeStatement } from '@/src/types/fees';

const money = (value: number) => new Intl.NumberFormat('en-NG', {
  style: 'currency', currency: 'NGN', maximumFractionDigits: 2,
}).format(value);

const date = (value: string) => new Date(value).toLocaleDateString('en-NG', { dateStyle: 'medium' });

export function StudentFeeRecords({
  statement,
  isLoading,
  isError,
}: {
  statement?: StudentFeeStatement;
  isLoading: boolean;
  isError: boolean;
}) {
  if (isLoading) return <div className="flex min-h-64 items-center justify-center"><Loader /></div>;
  if (isError || !statement) return <Card><p className="py-8 text-center text-sm text-red-700">Could not load fee and payment records.</p></Card>;

  const feeNames = new Map(statement.balances.map((balance) => [balance.feeStructureId, balance.feeStructure.name]));
  const summary = [
    { label: 'Total fees due', value: statement.totalDue, icon: <Wallet size={17} />, color: 'text-blue-700', bg: 'bg-blue-50' },
    { label: 'Payments recorded', value: statement.totalPaid, icon: <CreditCard size={17} />, color: 'text-emerald-700', bg: 'bg-emerald-50' },
    { label: 'Outstanding', value: statement.outstanding, icon: <Receipt size={17} />, color: 'text-amber-700', bg: 'bg-amber-50' },
  ];

  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-3">
      {summary.map((item) => <Card key={item.label} className="p-4">
        <div className="flex items-center gap-2 text-sm text-gray-500">{item.icon}{item.label}</div>
        <p className={`mt-2 text-xl font-bold ${item.color}`}>{money(item.value)}</p>
      </Card>)}
    </div>

    <Card className="overflow-hidden p-0">
      <div className="border-b border-gray-100 px-5 py-4">
        <h3 className="font-semibold text-gray-900">Fee balances</h3>
        <p className="mt-1 text-xs text-gray-500">Assigned fees and the amount paid toward each fee.</p>
      </div>
      {statement.balances.length ? <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500"><tr>
            <th className="px-5 py-3">Fee</th><th className="px-5 py-3">Term</th><th className="px-5 py-3 text-right">Due</th><th className="px-5 py-3 text-right">Paid</th><th className="px-5 py-3 text-right">Balance</th>
          </tr></thead>
          <tbody className="divide-y divide-gray-100">
            {statement.balances.map((balance) => <tr key={balance.id}>
              <td className="px-5 py-3 font-medium text-gray-800">{balance.feeStructure.name}{balance.feeStructure.isOptional && <span className="ml-2 text-xs font-normal text-gray-400">Optional</span>}</td>
              <td className="px-5 py-3 text-gray-500">{balance.feeStructure.term ? `${balance.feeStructure.term.period} · ${balance.feeStructure.term.academicYear.label}` : '—'}</td>
              <td className="px-5 py-3 text-right">{money(balance.amountDue)}</td>
              <td className="px-5 py-3 text-right text-emerald-700">{money(balance.amountPaid)}</td>
              <td className="px-5 py-3 text-right font-semibold">{money(Math.max(0, balance.amountDue - balance.amountPaid))}</td>
            </tr>)}
          </tbody>
        </table>
      </div> : <p className="p-8 text-center text-sm text-gray-500">No fee balances have been assigned yet.</p>}
    </Card>

    <Card className="overflow-hidden p-0">
      <div className="border-b border-gray-100 px-5 py-4">
        <h3 className="font-semibold text-gray-900">Payment records</h3>
        <p className="mt-1 text-xs text-gray-500">{statement.payments.length} recorded payment{statement.payments.length === 1 ? '' : 's'} across all terms.</p>
      </div>
      {statement.payments.length ? <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500"><tr>
            <th className="px-5 py-3">Date / Receipt</th><th className="px-5 py-3">Term</th><th className="px-5 py-3">Fee</th><th className="px-5 py-3">Method</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Amount</th>
          </tr></thead>
          <tbody className="divide-y divide-gray-100">
            {statement.payments.map((payment) => <tr key={payment.id}>
              <td className="whitespace-nowrap px-5 py-3"><span className="block text-gray-800">{date(payment.paymentDate)}</span><span className="text-xs text-gray-400">{payment.receiptNumber}</span></td>
              <td className="whitespace-nowrap px-5 py-3 text-gray-500">{payment.term.period}{payment.term.academicYear?.label ? ` · ${payment.term.academicYear.label}` : ''}</td>
              <td className="px-5 py-3 text-gray-600">{payment.feeStructureId ? feeNames.get(payment.feeStructureId) ?? 'Applied fee' : 'General payment'}</td>
              <td className="whitespace-nowrap px-5 py-3 text-gray-600">{payment.paymentMethod.replaceAll('_', ' ')}</td>
              <td className="px-5 py-3"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">{payment.status.replaceAll('_', ' ')}</span></td>
              <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-gray-900">{money(payment.amount)}</td>
            </tr>)}
          </tbody>
        </table>
      </div> : <p className="p-8 text-center text-sm text-gray-500">No payments have been recorded.</p>}
    </Card>
  </div>;
}
