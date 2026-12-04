'use client';

import { Card } from '@/src/components/ui/Card';
import { DollarSign } from 'lucide-react';
import { useProfileStore } from '@/src/stores/profileStore';
import { useStudentStatement } from '@/src/hooks/queries/useFees';
import { StudentFeeRecords } from '@/src/components/fees/StudentFeeRecords';

export default function FeesPage() {
  const profile = useProfileStore((state) => state.profile);
  const studentId = (profile as { id?: string } | null)?.id ?? '';
  const statementQuery = useStudentStatement(studentId, undefined, true);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-bold text-gray-800"><DollarSign /> Fees</h1>
        <p className="mt-1 text-sm text-gray-500">Your fee balances and recorded payments across all terms.</p>
      </div>
      {studentId
        ? <StudentFeeRecords statement={statementQuery.data} isLoading={statementQuery.isLoading} isError={statementQuery.isError} />
        : <Card><p className="py-6 text-center text-sm text-gray-500">Student profile is not available.</p></Card>}
    </div>
  );
}
