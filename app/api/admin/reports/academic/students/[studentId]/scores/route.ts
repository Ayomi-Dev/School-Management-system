import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireRoleForTenant } from "@/src/lib/tenant";
import { adminStudentScoresService } from "@/src/services/academics/adminStudentScores.service";

type Context = { params: Promise<{ studentId: string }> };

async function authorize(req: NextRequest) {
  const auth = await requireRoleForTenant(req, [Role.ADMIN]);
  if (!auth.success) return { response: NextResponse.json({ error: auth.error }, { status: auth.status }) };
  return { auth };
}

export async function GET(req: NextRequest, context: Context) {
  const authorized = await authorize(req);
  if ("response" in authorized) return authorized.response;
  const termId = req.nextUrl.searchParams.get("termId");
  if (!termId) return NextResponse.json({ error: "Term is required." }, { status: 400 });
  const { studentId } = await context.params;
  return adminStudentScoresService.get(authorized.auth.schoolId as string, studentId, termId);
}

export async function PATCH(req: NextRequest, context: Context) {
  const authorized = await authorize(req);
  if ("response" in authorized) return authorized.response;
  const termId = req.nextUrl.searchParams.get("termId");
  if (!termId) return NextResponse.json({ error: "Term is required." }, { status: 400 });
  const { studentId } = await context.params;
  return adminStudentScoresService.update(req, authorized.auth.schoolId as string, studentId, termId);
}
