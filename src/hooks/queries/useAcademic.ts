'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import {
  classService,
  academicYearService,
  termService,
  enrollmentService,
} from '@/src/services/client/academic';
import { queryKeys, queryClient } from '@/src/lib/queryClient';
import {
  CreateTermRequest,
  UseStudentAcademicSummaryParams,
  StudentAcademicSummaryResponse,
} from '@/src/types/api';
import { useToast } from '../useToast';
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from '@/src/config/constants';
import { studentService } from '@/src/services/client/student';
import { getErrorMessage } from '@/src/utils/error';

// Classes
export const useClassesList = (schoolId: string, page = 1, limit = 20) => {
  const { error: toastError } = useToast();

  return useQuery({
    queryKey: queryKeys.classes.list(schoolId, { page, limit }),
    queryFn: async () => {
      try {
        return await classService.list(schoolId, page, limit);
      } catch (error: any) {
        toastError(error?.error || ERROR_MESSAGES.UNKNOWN_ERROR);
        throw error;
      }
    },
    enabled: !!schoolId,
  });
};

export const useClassDetail = (id: string) => {
  return useQuery({
    queryKey: queryKeys.classes.detail(id),
    queryFn: () => classService.get(id),
    enabled: !!id,
  });
};


// Academic Years


export const useAcademicYearsList = (page = 1, limit = 20) => {
  const { error: toastError } = useToast();

  return useQuery({
    queryKey: queryKeys.academicYears.list({page, limit}),
    queryFn: async () => {
      try {
        return await academicYearService.list( page, limit);
      } catch (error) {
        const message = getErrorMessage(error)
        toastError(message);
        return null;
      }
    },
  });
};

export const useActiveAcademicYear = () => {
  const { error: toastError } = useToast();
  return useQuery({
    queryKey: [...queryKeys.academicYears.all, 'active'],
    queryFn: async () => {
      try{
        return await academicYearService.getActive()
      }
      catch (error) {
        const message = getErrorMessage(error)
        toastError(message);
        return null;
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};


// Terms
export const useTermsList = (academicYearId: string, page = 1, limit = 20) => {
  return useQuery({
    queryKey: ['terms', academicYearId, page, limit],
    queryFn: () => termService.list(academicYearId, page, limit),
    enabled: !!academicYearId,
  });
};

export function useTerms() {
  const { error: showError } = useToast();
  return useQuery({
    queryKey: ['bursar-terms'],
    queryFn: async () => {
      try {
        return await termService.terms()
      } catch (error) {
        const message = getErrorMessage(error);
        showError(message);
        return null;
      }
    },
  });
}
 
export const useCurrentTerm = () => {
  const query = useTerms();
  const terms        = query.data ?? [];
  const currentTerm  = terms.find((t) => t.isCurrent) ?? terms[0] ?? null;
  const termId       = currentTerm?.id    ?? '';
  const termPeriod    = currentTerm
    ? `${currentTerm.period} — ${currentTerm.academicYear?.label}`
    : '';
  const academicYearId = currentTerm?.academicYear?.id ?? currentTerm?.academicYearId ?? '';
 
  return {
    ...query,           // isLoading, isError, etc.
    terms,
    currentTerm,
    termId,
    termPeriod,
    academicYearId,
  };
};
 



export const useCreateTermMutation = () => {
  const { success, error: toastError } = useToast();
  
  return useMutation({
    mutationFn: async(data: CreateTermRequest) => {
      try {
        console.log("term hook called")
        return await termService.create(data)
      } catch (error) {
        const message = getErrorMessage(error);
        toastError(message);
        return null
      }
    },
    onSuccess: (data) => {
      if(!data) return console.log("no data processed") 
      success(SUCCESS_MESSAGES.CREATED_SUCCESS);
      queryClient.invalidateQueries({ queryKey: ['terms'] });
    },
  });
};


export const useEnrollmentList = (schoolId: string, page = 1, limit = 20) => {
  return useQuery({
    queryKey: ['enrollments', schoolId, page, limit],  // schoolId in key so cache is per-school
    queryFn:  () => enrollmentService.list(schoolId, page, limit),
    enabled:  !!schoolId,
  });
};

export const useExtractEnrollment = (studentId: string, academicYearId: string) => {
  return useQuery({
    queryKey: queryKeys.enrollments.extract(studentId, academicYearId),
    queryFn: () => enrollmentService.extract(studentId, academicYearId),
    enabled: !!studentId && !!academicYearId,
  })
}


export function useStudentAcademicSummary({
  studentId,
  schoolId,
  termId,
}: UseStudentAcademicSummaryParams) {
  return useQuery<StudentAcademicSummaryResponse>({
    queryKey: ['student-academic-summary', studentId, schoolId, termId],
    queryFn:  () => studentService.getAcademicSummary(studentId, schoolId, termId),
    enabled:  Boolean(studentId && schoolId),
    staleTime: 1000 * 60 * 5,
  });
}
