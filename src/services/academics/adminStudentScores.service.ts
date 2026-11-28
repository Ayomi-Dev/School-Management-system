import { NextRequest, NextResponse } from "next/server";
import z from "zod";
import { prisma } from "@/src/lib/prisma/client";
import { computeTotalAndGrade, resolveAssessmentConfig } from "@/src/utils/grading";

const updateSchema = z.object({
  action: z.enum(["save", "publish", "unpublish"]),
  scores: z.array(z.object({
    subjectId: z.string().min(1),
    caScore: z.number().min(0).nullable(),
    examScore: z.number().min(0).nullable(),
  })).optional(),
});

async function getStudentTermContext(schoolId: string, studentId: string, termId: string) {
  const term = await prisma.term.findFirst({
    where: { id: termId, academicYear: { schoolId } },
    select: { id: true, academicYearId: true, academicYear: { select: { id: true } } },
  });
  if (!term) return { error: "Term not found for this school." as const, status: 404 as const };

  const enrollment = await prisma.enrollment.findFirst({
    where: { studentId, academicYearId: term.academicYearId, student: { schoolId } },
    select: { classId: true, class: { select: { level: true } } },
  });
  if (!enrollment) return { error: "Student is not enrolled for this academic year." as const, status: 404 as const };

  const subjects = await prisma.subject.findMany({
    where: { classId: enrollment.classId, schoolId },
    select: { id: true, name: true, code: true },
    orderBy: { name: "asc" },
  });
  const assessmentConfig = await resolveAssessmentConfig(schoolId);
  const scores = subjects.length ? await prisma.score.findMany({
    where: { studentId, termId, subjectId: { in: subjects.map((subject) => subject.id) } },
    select: { id: true, subjectId: true, caScore: true, examScore: true, totalScore: true, grade: true, gradeRemark: true, isPublished: true },
  }) : [];
  const scoresBySubject = new Map(scores.map((score) => [score.subjectId, score]));
  return {
    studentId,
    termId,
    classId: enrollment.classId,
    className: enrollment.class.level,
    assessmentConfig,
    subjects: subjects.map((subject) => ({
      ...subject,
      score: scoresBySubject.get(subject.id) ?? null,
    })),
  };
}

export const adminStudentScoresService = {
  async get(schoolId: string, studentId: string, termId: string) {
    const context = await getStudentTermContext(schoolId, studentId, termId);
    if ("error" in context) return NextResponse.json({ error: context.error }, { status: context.status });
    return NextResponse.json({ data: context });
  },

  async update(req: NextRequest, schoolId: string, studentId: string, termId: string) {
    const context = await getStudentTermContext(schoolId, studentId, termId);
    if ("error" in context) return NextResponse.json({ error: context.error }, { status: context.status });

    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid score update." }, { status: 400 });

    const publishedCard = await prisma.reportCard.findUnique({
      where: { studentId_termId: { studentId, termId } },
      select: { status: true },
    });
    if (publishedCard?.status === "PUBLISHED") {
      return NextResponse.json({ error: "Unpublish the report card before changing these scores." }, { status: 409 });
    }

    const subjectIds = new Set(context.subjects.map((subject) => subject.id));
    if (parsed.data.action === "save") {
      const scores = parsed.data.scores ?? [];
      if (scores.length === 0 || scores.some((score) => !subjectIds.has(score.subjectId))) {
        return NextResponse.json({ error: "Scores must belong to a subject in the student's class." }, { status: 400 });
      }
      const { caMaxScore, examMaxScore } = await resolveAssessmentConfig(schoolId);
      if (scores.some((score) => (score.caScore != null && score.caScore > caMaxScore) || (score.examScore != null && score.examScore > examMaxScore))) {
        return NextResponse.json({ error: `Scores exceed the configured maximums (CA ${caMaxScore}, exam ${examMaxScore}).` }, { status: 400 });
      }

      for (const score of scores) {
        const existing = await prisma.score.findUnique({
          where: { studentId_subjectId_termId: { studentId, subjectId: score.subjectId, termId } },
          select: { id: true, isPublished: true },
        });
        if (existing?.isPublished) return NextResponse.json({ error: "Unpublish a score before editing it." }, { status: 409 });
        const computed = await computeTotalAndGrade(schoolId, score.caScore, score.examScore);
        await prisma.score.upsert({
          where: { studentId_subjectId_termId: { studentId, subjectId: score.subjectId, termId } },
          create: { studentId, subjectId: score.subjectId, termId, caScore: score.caScore, examScore: score.examScore, ...computed },
          update: { caScore: score.caScore, examScore: score.examScore, ...computed },
        });
      }
      return NextResponse.json({ message: "Student scores saved." });
    }

    const scoreRows = await prisma.score.findMany({
      where: { studentId, termId, subjectId: { in: [...subjectIds] } },
      select: { id: true, totalScore: true },
    });
    if (parsed.data.action === "publish" && !scoreRows.some((score) => score.totalScore != null)) {
      return NextResponse.json({ error: "Save at least one complete CA and exam score before publishing." }, { status: 400 });
    }
    const result = await prisma.score.updateMany({
      where: {
        studentId,
        termId,
        subjectId: { in: [...subjectIds] },
        ...(parsed.data.action === "publish" ? { totalScore: { not: null } } : {}),
      },
      data: {
        isPublished: parsed.data.action === "publish",
        publishedAt: parsed.data.action === "publish" ? new Date() : null,
      },
    });
    return NextResponse.json({ message: `Scores ${parsed.data.action}ed.`, data: { count: result.count } });
  },
};
