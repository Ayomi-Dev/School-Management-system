import { requireRoleForTenant } from "@/src/lib/tenant";
import { feeServices } from "@/src/services/fees/fee.service";
import { ParamsContext } from "@/src/types";
import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { canViewStudentFeeRecords } from "@/src/services/fees/feeAccess";

export const GET = async (req: NextRequest, context: ParamsContext) => {
    const auth = await requireRoleForTenant(req, [Role.ADMIN, Role.BURSAR, Role.PARENT, Role.STUDENT])
    if(!auth.success){
         return NextResponse.json(
            {error: auth.error},
            {status: auth.status}
         )
    }
    const { schoolId } = auth
    const { studentId } = await context.params
    if (!schoolId || !studentId || !(await canViewStudentFeeRecords(auth.role, auth.userId, schoolId, studentId))) {
        return NextResponse.json({ error: "You are not allowed to view these fee records." }, { status: 403 });
    }
    const termId = new URL(req.url).searchParams.get('termId')?.trim() || undefined;
    const paymentHistory = await feeServices.getStudentPaymentHistory(schoolId, studentId, termId)
    return paymentHistory
}
