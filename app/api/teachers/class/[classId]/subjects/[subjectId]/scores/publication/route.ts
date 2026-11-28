import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireRoleForTenant } from "@/src/lib/tenant";
import { teacherServices } from "@/src/services/teacher/teacher.service";
import type { ClassParamsContext } from "@/src/types";

export async function PATCH(req: NextRequest, context: ClassParamsContext) {
  const auth = await requireRoleForTenant(req, [Role.TEACHER]);
  if (!auth.success) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { classId, subjectId } = await context.params;
  return teacherServices.setScorePublication(req, auth.userId, classId as string, subjectId as string);
}
