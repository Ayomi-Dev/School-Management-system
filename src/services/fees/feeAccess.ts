import { Role } from "@prisma/client";
import { prisma } from "@/src/lib/prisma/client";
import { resolveGuardian } from "@/src/utils/resolvers";

export async function canViewStudentFeeRecords(
  role: Role,
  userId: string,
  schoolId: string,
  studentId: string,
) {
  if (role === Role.STUDENT) {
    const student = await prisma.studentProfile.findFirst({
      where: { id: studentId, userId, schoolId },
      select: { id: true },
    });
    return Boolean(student);
  }
  if (role === Role.PARENT) {
    const guardianId = await resolveGuardian(userId);
    if (!guardianId) return false;
    const student = await prisma.studentProfile.findFirst({
      where: { id: studentId, guardianId, schoolId },
      select: { id: true },
    });
    return Boolean(student);
  }
  return role === Role.ADMIN || role === Role.BURSAR;
}
