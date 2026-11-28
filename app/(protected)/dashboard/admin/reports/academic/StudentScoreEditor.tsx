'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader } from '@/src/components/ui/Loader';
import { Button } from '@/src/components/ui/Button';
import { useAdminStudentScores, useUpdateAdminStudentScores } from '@/src/hooks/queries/useAcademicReport';

interface Props {
  studentId: string;
  studentName: string;
  termId: string;
  onClose: () => void;
}

type Draft = Record<string, { caScore: string; examScore: string }>;
const parseScore = (value: string | undefined) => value == null || value.trim() === '' ? null : Number(value);

export function StudentScoreEditor({ studentId, studentName, termId, onClose }: Props) {
  const query = useAdminStudentScores(studentId, termId);
  const update = useUpdateAdminStudentScores(studentId, termId);
  const [draft, setDraft] = useState<Draft>({});
  const data = query.data;

  useEffect(() => {
    if (!data) return;
    setDraft(Object.fromEntries(data.subjects.map(({ id, score }) => [id, {
      caScore: score?.caScore == null ? '' : String(score.caScore),
      examScore: score?.examScore == null ? '' : String(score.examScore),
    }])));
  }, [data]);

  const hasPublishedScores = data?.subjects.some((subject) => subject.score?.isPublished) ?? false;
  const hasCompleteDraft = useMemo(() => data?.subjects.some(({ id }) => {
    const values = draft[id];
    return values?.caScore !== '' && values?.examScore !== '';
  }) ?? false, [data, draft]);

  const save = () => {
    if (!data) return;
    update.mutate({
      action: 'save',
      scores: data.subjects.map(({ id }) => ({
        subjectId: id,
        caScore: parseScore(draft[id]?.caScore),
        examScore: parseScore(draft[id]?.examScore),
      })),
    });
  };

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div role="dialog" aria-modal="true" aria-labelledby="student-score-editor-title" className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-xl">
      <div className="flex items-start justify-between border-b border-gray-100 p-5">
        <div>
          <h2 id="student-score-editor-title" className="text-lg font-bold text-gray-900">Scores for {studentName}</h2>
          <p className="mt-1 text-sm text-gray-500">{data?.className ?? 'Class'} · Edit subject scores, then publish them for academic reports.</p>
        </div>
        <button onClick={onClose} className="rounded-lg px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100">Close</button>
      </div>

      {query.isLoading ? <div className="flex h-48 items-center justify-center"><Loader /></div> : query.isError ? <p className="p-8 text-center text-sm text-red-700">Could not load this student's scores.</p> : (
        <>
          <div className="max-h-[55vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-gray-50 text-left text-xs uppercase text-gray-500"><tr><th className="px-4 py-3">Subject</th><th className="px-4 py-3">CA / {data?.assessmentConfig.caMaxScore}</th><th className="px-4 py-3">Exam / {data?.assessmentConfig.examMaxScore}</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Status</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {data?.subjects.map(({ id, name, code, score }) => <tr key={id}>
                  <td className="px-4 py-3 font-medium text-gray-800">{name}{code ? <span className="ml-1 text-xs text-gray-400">({code})</span> : null}</td>
                  <td className="px-4 py-3"><input aria-label={`${name} CA score`} type="number" min="0" max={data.assessmentConfig.caMaxScore} step="0.1" disabled={score?.isPublished} value={draft[id]?.caScore ?? ''} onChange={(event) => setDraft((previous) => ({ ...previous, [id]: { ...previous[id], caScore: event.target.value } }))} className="w-24 rounded-lg border border-gray-300 px-2.5 py-2 disabled:bg-gray-100" /></td>
                  <td className="px-4 py-3"><input aria-label={`${name} exam score`} type="number" min="0" max={data.assessmentConfig.examMaxScore} step="0.1" disabled={score?.isPublished} value={draft[id]?.examScore ?? ''} onChange={(event) => setDraft((previous) => ({ ...previous, [id]: { ...previous[id], examScore: event.target.value } }))} className="w-24 rounded-lg border border-gray-300 px-2.5 py-2 disabled:bg-gray-100" /></td>
                  <td className="px-4 py-3">{score?.totalScore ?? '—'}{score?.grade ? ` · ${score.grade}` : ''}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${score?.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>{score?.isPublished ? 'Published' : 'Draft'}</span></td>
                </tr>)}
              </tbody>
            </table>
            {!data?.subjects.length && <p className="p-8 text-center text-sm text-gray-500">No subjects are assigned to this class.</p>}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 p-5">
            {hasPublishedScores ? <Button variant="outline" disabled={update.isPending} onClick={() => update.mutate({ action: 'unpublish' })}>{update.isPending ? 'Updating…' : 'Unpublish scores to edit'}</Button> : <span className="text-xs text-gray-500">Published scores are locked until unpublished.</span>}
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>Done</Button>
              <Button variant="outline" disabled={update.isPending || !data?.subjects.length || hasPublishedScores} onClick={save}>{update.isPending ? 'Saving…' : 'Save scores'}</Button>
              {hasPublishedScores
                ? null
                : <Button disabled={update.isPending || !hasCompleteDraft} onClick={() => update.mutate({ action: 'publish' })}>{update.isPending ? 'Updating…' : 'Publish scores'}</Button>}
            </div>
          </div>
        </>
      )}
    </div>
  </div>;
}
