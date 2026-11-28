import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AcademicReportFilters, academicReportClientService } from "@/src/services/client/academicReport";
import { getErrorMessage } from "@/src/utils/error";
import { useToast } from "../useToast";

export const academicReportKeys = {
  all: ["academicReport"] as const,
  report: (filters: AcademicReportFilters) => [...academicReportKeys.all, filters] as const,
};

export const useAcademicReport = (filters: AcademicReportFilters) => {
  const { error: shoErrorMessage } = useToast()
  return useQuery({
    queryKey: academicReportKeys.report(filters),
    queryFn: async () => {
      try{
        return await academicReportClientService.get(filters)}
      catch (error) {
        const message = getErrorMessage(error)
        shoErrorMessage(message)
        return null;
      }
    },
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

}

export const useAdminStudentScores = (studentId: string, termId: string) => {
  const { error: shoErrorMessage } = useToast()
  return useQuery({
  queryKey: [...academicReportKeys.all, 'student-scores', studentId, termId],
  queryFn: async () =>{
    try{
      return await academicReportClientService.getStudentScores(studentId, termId)
    }
    catch(error){
      const message = getErrorMessage(error)
      shoErrorMessage(message)
      return null;
    }
  },
  enabled: !!studentId && !!termId,
});
}

export const useUpdateAdminStudentScores = (studentId: string, termId: string) => {
  const queryClient = useQueryClient();
  const { success, error: showError } = useToast();
  return useMutation({
    mutationFn: async (body: Parameters<typeof academicReportClientService.updateStudentScores>[2]) => {
      try{
        return academicReportClientService.updateStudentScores(studentId, termId, body)
      }
      catch(error){
        const message = getErrorMessage(error)
        showError(message)
        return null;
      }
    },
    onSuccess: async (data) => {
      if(!data) return;
      success(data.message);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [...academicReportKeys.all, 'student-scores', studentId, termId] }),
        queryClient.invalidateQueries({ queryKey: academicReportKeys.all }),
      ]);
    },
  });
};
