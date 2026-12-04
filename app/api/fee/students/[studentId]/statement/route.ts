import { requireRoleForTenant } from "@/src/lib/tenant";
import { feeServices } from "@/src/services/fees/fee.service";
import { ParamsContext } from "@/src/types";
import { Role } from "@prisma/client";
import { canViewStudentFeeRecords } from "@/src/services/fees/feeAccess";
import { NextRequest, NextResponse } from "next/server";

export const GET = async (req: NextRequest, context: ParamsContext) => {
    const auth = await requireRoleForTenant(req, [Role.ADMIN, Role.BURSAR, Role.STUDENT, Role.PARENT])
    if(!auth.success){
        return NextResponse.json(
            { error: auth.error },
            { status: auth.status }
        )
    }
    const { searchParams } = new URL(req.url);
    const termId = searchParams.get("termId")?.trim() || undefined;
    const { studentId } = await context.params
    const { schoolId } = auth
    if (!schoolId || !studentId || !(await canViewStudentFeeRecords(auth.role, auth.userId, schoolId, studentId))) {
        return NextResponse.json({ error: "You are not allowed to view these fee records." }, { status: 403 });
    }
    const statement = await feeServices.getStudentFeeStatement(schoolId, studentId, termId)
    return statement;
}
