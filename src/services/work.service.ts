import api from './api';
import type {
  WorkTypeResponse,
  CreateWorkTypeDto,
  UpdateWorkTypeDto,
  WorkItemResponse,
  CreateWorkItemDto,
  UpdateWorkItemDto,
  WorkRecordResponse,
  CreateWorkRecordDto,
  UpdateWorkRecordDto,
  MonthlySalaryResponse,
  CalculateMonthlySalaryDto,
  WorkReport,
  WorkReportParams,
  PayrollPeriodReport,
  PayrollPeriodReportParams,
  TopPerformersReport,
  TopPerformersReportParams,
  YearSummaryReport,
  YearSummaryReportParams,
  YearSummarySettings,
  PaginationParams,
  OvertimeConfigResponse,
  CreateOvertimeConfigDto,
  UpdateOvertimeConfigDto,
  EmployeeProductAggregation,
} from '../types/work.types';

// Work Types
export const workTypeService = {
  getAllWorkTypes: async (department?: string): Promise<WorkTypeResponse[]> => {
    const params = department ? { department } : {};
    const response = await api.get('/work/types', { params });
    return response.data.data;
  },

  getWorkTypeById: async (id: string): Promise<WorkTypeResponse> => {
    const response = await api.get(`/work/types/${id}`);
    return response.data.data;
  },

  createWorkType: async (data: CreateWorkTypeDto): Promise<WorkTypeResponse> => {
    const response = await api.post('/work/types', data);
    return response.data.data;
  },

  updateWorkType: async (id: string, data: UpdateWorkTypeDto): Promise<WorkTypeResponse> => {
    const response = await api.put(`/work/types/${id}`, data);
    return response.data.data;
  },

  deleteWorkType: async (id: string): Promise<void> => {
    await api.delete(`/work/types/${id}`);
  },
};

// Work Items
export const workItemService = {
  getAllWorkItems: async (difficultyLevel?: string): Promise<WorkItemResponse[]> => {
    const params = difficultyLevel ? { difficulty_level: difficultyLevel } : {};
    const response = await api.get('/work/items', { params });
    return response.data.data;
  },

  getWorkItemById: async (id: string): Promise<WorkItemResponse> => {
    const response = await api.get(`/work/items/${id}`);
    return response.data.data;
  },

  getSequencesInMonth: async (year: number, month: number): Promise<Array<{
    sequence: number;
    sizes: string[];
    productCodes: string[];
    description?: string;
    shape?: string;
    fulfillmentType?: 'customer' | 'internal';
    customerId?: string;
  }>> => {
    const response = await api.get(`/work/items/sequences/${year}/${month}`);
    return response.data.data;
  },

  createWorkItem: async (data: CreateWorkItemDto): Promise<WorkItemResponse[]> => {
    const response = await api.post('/work/items', data);
    return response.data.data;
  },

  updateWorkItem: async (id: string, data: UpdateWorkItemDto): Promise<WorkItemResponse> => {
    const response = await api.put(`/work/items/${id}`, data);
    return response.data.data;
  },

  deleteWorkItem: async (id: string): Promise<void> => {
    await api.delete(`/work/items/${id}`);
  },
};

// Work Records
export const workRecordService = {
  getAllWorkRecords: async (
    filters: {
      employeeId?: string;
      dateFrom?: string;
      dateTo?: string;
      workTypeId?: string;
      workItemId?: string;
      status?: string;
    },
    pagination?: PaginationParams
  ): Promise<{ data: WorkRecordResponse[]; pagination: PaginationParams; aggregations?: { byEmployeeProduct: EmployeeProductAggregation[] } }> => {
    const params: any = {};
    // Convert camelCase to snake_case for backend
    if (filters.employeeId) params.employee_id = filters.employeeId;
    if (filters.dateFrom) params.date_from = filters.dateFrom;
    if (filters.dateTo) params.date_to = filters.dateTo;
    if (filters.workTypeId) params.work_type_id = filters.workTypeId;
    if (filters.workItemId) params.work_item_id = filters.workItemId;
    if (filters.status) params.status = filters.status;
    if (pagination) {
      params.page = pagination.page;
      params.page_size = pagination.pageSize;
    }
    const response = await api.get('/work/records', { params });
    return {
      data: response.data.data,
      pagination: {
        ...response.data.pagination,
        statistics: response.data.statistics,
      },
      aggregations: response.data.aggregations,
    };
  },

  getWorkRecordById: async (id: string): Promise<WorkRecordResponse> => {
    const response = await api.get(`/work/records/${id}`);
    return response.data.data;
  },

  createWorkRecord: async (data: CreateWorkRecordDto): Promise<WorkRecordResponse> => {
    const response = await api.post('/work/records', data);
    return response.data.data;
  },

  updateWorkRecord: async (id: string, data: UpdateWorkRecordDto): Promise<WorkRecordResponse> => {
    const response = await api.put(`/work/records/${id}`, data);
    return response.data.data;
  },

  deleteWorkRecord: async (id: string): Promise<void> => {
    await api.delete(`/work/records/${id}`);
  },

  getWorkRecordsByEmployeeAndMonth: async (
    employeeId: string,
    year: number,
    month: number
  ): Promise<WorkRecordResponse[]> => {
    const response = await api.get('/work/records/by-employee-month', {
      params: { employee_id: employeeId, year, month },
    });
    return response.data.data;
  },

  getWorkRecordsByMonthlySalaryId: async (
    monthlySalaryId: string
  ): Promise<WorkRecordResponse[]> => {
    const response = await api.get(`/work/records/by-monthly-salary/${monthlySalaryId}`);
    return response.data.data;
  },

  getTotalQuantityMadeByWorkItem: async (
    workItemId: string,
    excludeRecordId?: string
  ): Promise<{ totalQuantity: number; totalOvertimeQuantity: number }> => {
    const params = excludeRecordId ? { excludeRecordId } : {};
    const response = await api.get(`/work/items/${workItemId}/total-made`, { params });
    return {
      totalQuantity: response.data.data.totalQuantityMade,
      totalOvertimeQuantity: response.data.data.totalOvertimeQuantityMade ?? 0,
    };
  },

  getTotalHoursWorkedInDay: async (employeeId: string, workDate: string, excludeRecordId?: string): Promise<number> => {
    const params = excludeRecordId ? { excludeRecordId } : {};
    const response = await api.get(`/work/records/hours/${employeeId}/${workDate}`, { params });
    return response.data.data.totalHoursWorked;
  },
};

// Monthly Salaries
export const monthlySalaryService = {
  getAllMonthlySalaries: async (
    filters: {
      employeeId?: string;
      year?: number;
      month?: number;
      dateFrom?: string;
      dateTo?: string;
    },
    pagination?: PaginationParams
  ): Promise<{ data: MonthlySalaryResponse[]; pagination: PaginationParams }> => {
    const params: any = {};
    
    if (filters.employeeId) {
      params.employee_id = filters.employeeId;
    }
    if (filters.year) {
      params.year = filters.year;
    }
    if (filters.month) {
      params.month = filters.month;
    }
    if (filters.dateFrom) {
      params.date_from = filters.dateFrom;
    }
    if (filters.dateTo) {
      params.date_to = filters.dateTo;
    }
    
    if (pagination) {
      params.page = pagination.page;
      params.page_size = pagination.pageSize;
    }
    
    const response = await api.get('/work/monthly-salaries', { params });
    return {
      data: response.data.data,
      pagination: response.data.pagination,
    };
  },

  getMonthlySalaryById: async (id: string): Promise<MonthlySalaryResponse> => {
    const response = await api.get(`/work/monthly-salaries/${id}`);
    return response.data.data;
  },

  calculateMonthlySalary: async (data: CalculateMonthlySalaryDto): Promise<MonthlySalaryResponse> => {
    const response = await api.post('/work/calculate-monthly', data);
    return response.data.data;
  },

  calculateMonthlySalaryForAll: async (data: { dateFrom: string; dateTo: string }): Promise<{
    total: number;
    success: number;
    failed: number;
    results: Array<{ employeeId: string; employeeName: string; success: boolean; message?: string }>;
  }> => {
    const response = await api.post('/work/calculate-monthly-all', data);
    return response.data.data;
  },

  updateAllowances: async (id: string, allowances: number): Promise<MonthlySalaryResponse> => {
    const response = await api.put(`/work/monthly-salaries/${id}/allowances`, { allowances });
    return response.data.data;
  },

  updateAdvancePayment: async (id: string, advancePayment: number): Promise<MonthlySalaryResponse> => {
    const response = await api.put(`/work/monthly-salaries/${id}/advance-payment`, { advancePayment });
    return response.data.data;
  },

  payMonthlySalary: async (id: string): Promise<MonthlySalaryResponse> => {
    const response = await api.post(`/work/monthly-salaries/${id}/pay`);
    return response.data.data;
  },

  deleteMonthlySalary: async (id: string): Promise<void> => {
    await api.delete(`/work/monthly-salaries/${id}`);
  },
};

// Reports
export const workReportService = {
  getWeeklyReport: async (params: WorkReportParams): Promise<WorkReport> => {
    const response = await api.get('/work/reports/weekly', { params });
    return response.data.data;
  },

  getMonthlyReport: async (params: WorkReportParams): Promise<WorkReport> => {
    const response = await api.get('/work/reports/monthly', { params });
    return response.data.data;
  },

  getPayrollPeriodReport: async (params: PayrollPeriodReportParams): Promise<PayrollPeriodReport> => {
    const query: Record<string, string | number> = {
      granularity: params.granularity,
      year: params.year,
    };
    if (params.month !== undefined) query.month = params.month;
    if (params.quarter !== undefined) query.quarter = params.quarter;
    if (params.department) query.department = params.department;
    if (params.employeeId) query.employee_id = params.employeeId;
    const response = await api.get('/work/reports/payroll-period', { params: query });
    return response.data.data;
  },

  getTopPerformersReport: async (params: TopPerformersReportParams): Promise<TopPerformersReport> => {
    const query: Record<string, string | number> = {
      granularity: params.granularity,
      year: params.year,
    };
    if (params.month !== undefined) query.month = params.month;
    if (params.quarter !== undefined) query.quarter = params.quarter;
    if (params.department) query.department = params.department;
    if (params.top !== undefined) query.top = params.top;
    if (params.metrics?.length) query.metrics = params.metrics.join(',');
    if (params.onlyPaidEmployees) query.only_paid_employees = 'true';
    const response = await api.get('/work/reports/top-performers', { params: query });
    return response.data.data;
  },

  getYearSummaryReport: async (params: YearSummaryReportParams): Promise<YearSummaryReport> => {
    const query: Record<string, string | number> = {
      year: params.year,
    };
    if (params.department) query.department = params.department;
    if (params.employeeId) query.employee_id = params.employeeId;
    if (params.fullYear) query.full_year = 'true';
    const response = await api.get('/work/reports/year-summary', { params: query });
    return response.data.data;
  },

  getYearSummarySettings: async (): Promise<YearSummarySettings> => {
    const response = await api.get('/work/reports/year-summary/settings');
    return response.data.data;
  },

  updateYearSummarySettings: async (isPublished: boolean): Promise<YearSummarySettings> => {
    const response = await api.put('/work/reports/year-summary/settings', { isPublished });
    return response.data.data;
  },
};

// Overtime Config
export const overtimeConfigService = {
  getAllOvertimeConfigs: async (): Promise<OvertimeConfigResponse[]> => {
    const response = await api.get('/work/overtime-configs');
    return response.data.data;
  },

  getOvertimeConfigByWorkTypeId: async (workTypeId: string): Promise<OvertimeConfigResponse> => {
    const response = await api.get(`/work/overtime-configs/${workTypeId}`);
    return response.data.data;
  },

  createOvertimeConfig: async (data: CreateOvertimeConfigDto): Promise<OvertimeConfigResponse> => {
    const response = await api.post('/work/overtime-configs', data);
    return response.data.data;
  },

  updateOvertimeConfig: async (
    workTypeId: string,
    data: UpdateOvertimeConfigDto
  ): Promise<OvertimeConfigResponse> => {
    const response = await api.put(`/work/overtime-configs/${workTypeId}`, data);
    return response.data.data;
  },

  deleteOvertimeConfig: async (workTypeId: string): Promise<void> => {
    await api.delete(`/work/overtime-configs/${workTypeId}`);
  },
};
