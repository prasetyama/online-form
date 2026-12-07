import api from './api';

export interface PRNonTradeItem {
    id?: number;
    item_order?: number;
    goods_code: string;
    description: string;
    unit: string;
    quantity: number;
    remark: string;
}

export interface PRNonTradeData {
    id?: number;
    transaction_id?: string;
    transaction_date?: string;
    requestor_name?: string;
    requester_department?: string;
    requester_company?: string;
    purpose: string;
    goods_service_type: 'lumpsum' | 'not_lumpsum';
    purchase_type: 'asset' | 'non_asset';
    car_tbr_no?: string;
    asset_type: 'non_wbs' | 'wbs' | '';
    asset_no?: string;
    wbs_no?: string;
    equipment_name?: string;
    submission_remark?: string;
    status?: 'DRAFT' | 'SUBMITTED' | 'IN_PROGRESS' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | string;
    approval_status?: string;
    approval_request?: number;
    created_at?: string;
    updated_at?: string;
    items: PRNonTradeItem[];
}

export interface MasterItem {
    id: number;
    code: string;
    name?: string;
    description?: string;
    unit?: string;
    category?: string;
    sloc?: string;
    plant?: string;
    project_name?: string;
}

export interface PRNonTradeListParams {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
}

export interface PRNonTradeListResponse {
    count?: number;
    next?: string | null;
    previous?: string | null;
    results?: PRNonTradeData[];
    total_all?: number;
    draft_count?: number;
    submitted_count?: number;
    approved_count?: number;
    rejected_count?: number;
    revised_count?: number;
}

export interface PRTradeItem {
    id?: number;
    item_order?: number;
    sku: string;
    description: string;
    unit?: string;
    brand?: string;
    order_request: number;
    price: number;
    total?: number;
}

export interface PRTradeAttachment {
    id?: number;
    item_order?: number;
    file_name: string;
    file_size: number;
    file_type: string;
    file_url?: string;
    drive_file_id?: string;
    file_data?: string;
    remark: string;
}

export interface PRTradeData {
    id?: number;
    transaction_id?: string;
    transaction_date?: string;
    requestor_name?: string;
    requester_department?: string;
    requester_company?: string;
    purpose: string;
    container_count?: number | null;
    container_type?: string;
    etd?: string | null;
    eta?: string | null;
    lead_time?: string;
    submission_remark?: string;
    status?: 'DRAFT' | 'SUBMITTED' | 'IN_PROGRESS' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | string;
    approval_status?: string;
    approval_request?: number;
    created_at?: string;
    updated_at?: string;
    items: PRTradeItem[];
    attachments?: PRTradeAttachment[];
}

export const prTradeService = {
    getList: async (params?: PRNonTradeListParams): Promise<{ count?: number; results?: PRTradeData[]; total_all?: number; draft_count?: number; submitted_count?: number; approved_count?: number; rejected_count?: number; revised_count?: number } | PRTradeData[]> => {
        return api.get('/pr-trade/', { params });
    },

    getDetail: async (id: number | string): Promise<PRTradeData> => {
        return api.get(`/pr-trade/${id}/`);
    },

    saveDraft: async (data: PRTradeData): Promise<{ success: boolean; message: string; data: PRTradeData }> => {
        return api.post('/pr-trade/save-draft/', data);
    },

    submitPR: async (data: PRTradeData): Promise<{ success: boolean; message: string; data: PRTradeData; approval_request_id?: number }> => {
        return api.post('/pr-trade/submit/', data);
    },

    deleteDraft: async (id: number | string): Promise<void> => {
        return api.delete(`/pr-trade/${id}/`);
    },

    uploadAttachment: async (file: File, prId?: number | string): Promise<{ success: boolean; url: string; drive_file_id: string; name: string; size: number; type: string }> => {
        const formData = new FormData();
        formData.append('file', file);
        if (prId) {
            formData.append('pr_id', String(prId));
        }
        return api.post('/pr-trade/upload-attachment/', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
    },

    deleteAttachment: async (fileId: string): Promise<void> => {
        return api.delete('/pr-trade/upload-attachment/', { params: { file_id: fileId } });
    },
};

export const prNonTradeService = {
    getList: async (params?: PRNonTradeListParams): Promise<PRNonTradeListResponse | PRNonTradeData[]> => {
        return api.get('/pr-non-trade/', { params });
    },

    getDetail: async (id: number | string): Promise<PRNonTradeData> => {
        return api.get(`/pr-non-trade/${id}/`);
    },

    saveDraft: async (data: PRNonTradeData): Promise<{ success: boolean; message: string; data: PRNonTradeData }> => {
        return api.post('/pr-non-trade/save-draft/', data);
    },

    submitPR: async (data: PRNonTradeData): Promise<{ success: boolean; message: string; data: PRNonTradeData; approval_request_id?: number }> => {
        return api.post('/pr-non-trade/submit/', data);
    },

    deleteDraft: async (id: number | string): Promise<void> => {
        return api.delete(`/pr-non-trade/${id}/`);
    },

    // Master Data Search APIs
    searchAssets: async (q: string = '', page: number = 1, pageSize: number = 10): Promise<{ count?: number; results?: MasterItem[] } | MasterItem[]> => {
        return api.get(`/master/assets/`, { params: { search: q, page, page_size: pageSize } });
    },

    searchWBS: async (q: string = '', page: number = 1, pageSize: number = 10): Promise<{ count?: number; results?: MasterItem[] } | MasterItem[]> => {
        return api.get(`/master/wbs/`, { params: { search: q, page, page_size: pageSize } });
    },

    searchEquipments: async (q: string = '', page: number = 1, pageSize: number = 10): Promise<{ count?: number; results?: MasterItem[] } | MasterItem[]> => {
        return api.get(`/master/equipments/`, { params: { search: q, page, page_size: pageSize } });
    },

    searchGoods: async (q: string = '', page: number = 1, pageSize: number = 10): Promise<{ count?: number; results?: MasterItem[] } | MasterItem[]> => {
        return api.get(`/master/goods/`, { params: { search: q, page, page_size: pageSize } });
    },

    searchCarNumbers: async (q: string = '', page: number = 1, pageSize: number = 10): Promise<{ count?: number; results?: MasterItem[] } | MasterItem[]> => {
        return api.get(`/master/car-numbers/`, { params: { search: q, page, page_size: pageSize } });
    },

    searchTradeSKUs: async (q: string = '', page: number = 1, pageSize: number = 10): Promise<{ count?: number; results?: MasterItem[] } | MasterItem[]> => {
        return api.get(`/master/trade-skus/`, { params: { search: q, page, page_size: pageSize } });
    },
};
