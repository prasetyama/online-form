import api from './api';

export interface FormDirectoryItem {
    code: string;
    name: string;
    description: string;
    icon: string;
    color: string;
    route: string;
    create_route: string;
    storage_type: 'dedicated' | 'generic';
    draft_count: number;
    submitted_count: number;
    form_schema?: any;
}

export interface FormSubmissionItem {
    id: number;
    module: number;
    module_code: string;
    module_name: string;
    workflow: number | null;
    approval_request: number | null;
    approval_status: string | null;
    current_step: number | null;
    transaction_id: string;
    requester: number;
    requester_name: string;
    requester_email: string;
    title: string;
    department: string;
    status: string;
    display_status: string;
    payload: Record<string, any>;
    created_at: string;
    updated_at: string;
}

export interface PikWorkScope {
    id: number;
    name: string;
    categories: {
        id: number;
        name: string;
        sub_categories: { id: number; name: string }[];
    }[];
}

export interface ContractorItem {
    id: number;
    code: string;
    name: string;
    last_update: string | null;
}

export interface ContractorEmployeeItem {
    id: number;
    contractor_id: number;
    contractor_code: string;
    contractor_name: string;
    employee_id: string;
    display_name: string;
}

export const formService = {
    getDirectory: async (): Promise<FormDirectoryItem[]> => {
        const res: any = await api.get('/form-directory/');
        return res?.data || [];
    },
    getPikWorkScopes: async (): Promise<PikWorkScope[]> => {
        const res: any = await api.get('/pik-work-scopes/');
        return res?.data || [];
    },
    getContractors: async (search?: string): Promise<ContractorItem[]> => {
        const res: any = await api.get('/contractors/', { params: search ? { search } : {} });
        return res?.data || [];
    },
    getContractorEmployees: async (contractor?: string, search?: string): Promise<ContractorEmployeeItem[]> => {
        const params: Record<string, string> = {};
        if (contractor) params.contractor = contractor;
        if (search) params.search = search;
        const res: any = await api.get('/contractor-employees/', { params });
        return res?.data || [];
    },
    getDepartments: async (): Promise<any[]> => {
        const res: any = await api.get('/admin/departments', { params: { page_size: 500 } });
        return res?.results || res?.data || (Array.isArray(res) ? res : []);
    },
    listSubmissions: async (params: { module_code?: string; status?: string; search?: string; page?: number; page_size?: number } = {}) => {
        const res: any = await api.get('/form-submissions/', { params });
        return res;
    },
    getSubmission: async (id: number | string): Promise<FormSubmissionItem> => {
        return api.get(`/form-submissions/${id}/`);
    },
    createSubmission: async (data: {
        module_code: string;
        workflow_id?: number;
        title: string;
        department?: string;
        payload: Record<string, any>;
        submit?: boolean;
    }) => {
        return api.post('/form-submissions/', data);
    },
    updateSubmission: async (
        id: number | string,
        data: {
            title?: string;
            department?: string;
            payload?: Record<string, any>;
            submit?: boolean;
        }
    ) => {
        return api.patch(`/form-submissions/${id}/`, data);
    },
    submitSubmission: async (id: number | string) => {
        return api.post(`/form-submissions/${id}/submit/`);
    },
};

