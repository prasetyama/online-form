import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import {
    User, Building, Landmark, Calendar,
    Plus, Trash2, Edit2, Save, X, Search, Send,
    Package, Layers, Paperclip, Eye, Clock, Info, Loader2, ExternalLink
} from 'lucide-react';
import { MasterSearchModal } from './MasterSearchModal';
import {
    MasterItem,
    prNonTradeService,
    prTradeService,
    PRTradeData,
} from '../../services/prNonTradeService';

interface PRTradeSKUItem {
    sku: string;
    description: string;
    unit: string;
    brand: string;
    order_request: number | '';
    price: number | '';
}

interface PRTradeAttachmentItem {
    file_name: string;
    file_size: number;
    file_type: string;
    file_url?: string;
    drive_file_id?: string;
    file_data?: string;
    remark: string;
    isExisting?: boolean;
}

interface PRTradeFormProps {
    user: any;
    prId?: string;
    onBack?: () => void;
}

const emptySkuForm: PRTradeSKUItem = {
    sku: '',
    description: '',
    unit: '',
    brand: '',
    order_request: '',
    price: '',
};

const emptyAttachmentForm: PRTradeAttachmentItem = {
    file_name: '',
    file_size: 0,
    file_type: '',
    file_url: '',
    drive_file_id: '',
    file_data: '',
    remark: '',
};

const formatFileSize = (bytes: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const computeTotal = (qty: number | '', price: number | ''): number => {
    const q = Number(qty) || 0;
    const p = Number(price) || 0;
    return q * p;
};

const toDatetimeLocal = (iso?: string | null): string => {
    if (!iso) return '';
    return iso.slice(0, 16);
};

export const PRTradeForm: React.FC<PRTradeFormProps> = ({ user, prId, onBack }) => {
    const navigate = useNavigate();
    const toast = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const todayDate = new Date().toISOString().split('T')[0];

    const [loading, setLoading] = useState(false);
    const [savingDraft, setSavingDraft] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // 1. Requestor Information
    const [transactionId, setTransactionId] = useState('');
    const [transactionDate, setTransactionDate] = useState(todayDate);
    const [requestorName, setRequestorName] = useState(
        user?.name || `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || user?.username || ''
    );
    const [requesterDepartment, setRequesterDepartment] = useState(user?.department || '');
    const [requesterCompany, setRequesterCompany] = useState((user as any)?.company || '');

    // 2. General Data
    const [purpose, setPurpose] = useState('');

    // 3. Goods Detail
    const [containerCount, setContainerCount] = useState('');
    const [containerType, setContainerType] = useState('');
    const [etd, setEtd] = useState('');
    const [eta, setEta] = useState('');
    const [leadTime, setLeadTime] = useState('');

    // 4. SKU Detail Information
    const [skuItems, setSkuItems] = useState<PRTradeSKUItem[]>([]);
    const [editingSkuIndex, setEditingSkuIndex] = useState<number | null>(null);
    const [skuLocked, setSkuLocked] = useState(false);
    const [skuForm, setSkuForm] = useState<PRTradeSKUItem>({ ...emptySkuForm });
    const [isSkuModalOpen, setIsSkuModalOpen] = useState(false);
    const [detailSkuItem, setDetailSkuItem] = useState<PRTradeSKUItem | null>(null);

    // 5. Attachment
    const [attachments, setAttachments] = useState<PRTradeAttachmentItem[]>([]);
    const [selectedAttIdx, setSelectedAttIdx] = useState<number | null>(null);
    const [attMode, setAttMode] = useState<'idle' | 'add' | 'edit'>('add');
    const [attForm, setAttForm] = useState<PRTradeAttachmentItem>({ ...emptyAttachmentForm });
    const [uploadingAttachment, setUploadingAttachment] = useState(false);

    // 6. Submission Remark
    const [submissionRemark, setSubmissionRemark] = useState('');

    useEffect(() => {
        if (user && !prId) {
            if (!requestorName) {
                setRequestorName(user.name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username || '');
            }
            if (!requesterDepartment && user.department) setRequesterDepartment(user.department);
            if (!requesterCompany && (user as any).company) setRequesterCompany((user as any).company);
        }
    }, [user, prId]);

    useEffect(() => {
        if (!prId) return;
        const loadDetail = async () => {
            setLoading(true);
            try {
                const data = await prTradeService.getDetail(prId);
                setTransactionId(data.transaction_id || '');
                setTransactionDate(data.transaction_date || todayDate);
                setRequestorName(data.requestor_name || '');
                setRequesterDepartment(data.requester_department || '');
                setRequesterCompany(data.requester_company || '');
                setPurpose(data.purpose || '');
                setContainerCount(data.container_count != null ? String(data.container_count) : '');
                setContainerType(data.container_type || '');
                setEtd(toDatetimeLocal(data.etd));
                setEta(toDatetimeLocal(data.eta));
                setLeadTime(data.lead_time || '');
                setSubmissionRemark(data.submission_remark || '');
                setSkuItems(
                    (data.items || []).map((it) => ({
                        sku: it.sku || '',
                        description: it.description || '',
                        unit: it.unit || '',
                        brand: it.brand || '',
                        order_request: Number(it.order_request) || '',
                        price: it.price != null ? Number(it.price) : '',
                    }))
                );
                setAttachments(
                    (data.attachments || []).map((att) => ({
                        file_name: att.file_name || '',
                        file_size: att.file_size || 0,
                        file_type: att.file_type || '',
                        file_url: att.file_url || '',
                        drive_file_id: att.drive_file_id || '',
                        file_data: att.file_data || '',
                        remark: att.remark || '',
                        isExisting: true,
                    }))
                );
            } catch (err) {
                toast.error('Failed to load PR Trade details.');
            } finally {
                setLoading(false);
            }
        };
        loadDetail();
    }, [prId]);

    const updateLeadTimeFromDates = (nextEtd: string, nextEta: string) => {
        if (!nextEtd || !nextEta) return;
        const start = new Date(nextEtd).getTime();
        const end = new Date(nextEta).getTime();
        if (Number.isNaN(start) || Number.isNaN(end) || end < start) return;
        const diffHours = Math.round((end - start) / (1000 * 60 * 60));
        const days = Math.floor(diffHours / 24);
        const hours = diffHours % 24;
        setLeadTime(hours > 0 ? `${days} day(s) ${hours} hour(s)` : `${days} day(s)`);
    };

    const handleAddOrSaveSku = () => {
        if (!skuForm.sku.trim()) {
            toast.error('SKU wajib dipilih / diisi.');
            return;
        }
        if (!skuForm.description.trim()) {
            toast.error('Description wajib diisi.');
            return;
        }
        if (!skuForm.order_request || Number(skuForm.order_request) <= 0) {
            toast.error('Order Request wajib lebih dari 0.');
            return;
        }

        if (editingSkuIndex !== null) {
            setSkuItems((prev) => prev.map((it, idx) => (idx === editingSkuIndex ? { ...skuForm } : it)));
            setEditingSkuIndex(null);
            toast.success('SKU item updated.');
        } else {
            setSkuItems((prev) => [...prev, { ...skuForm }]);
            toast.success('SKU item added.');
        }

        setSkuLocked(false);
        setSkuForm({ ...emptySkuForm });
    };

    const handleEditSku = (idx: number) => {
        setEditingSkuIndex(idx);
        setSkuForm({ ...skuItems[idx] });
        setSkuLocked(false);
    };

    const handleDeleteSku = (idx: number) => {
        setSkuItems((prev) => prev.filter((_, i) => i !== idx));
        if (editingSkuIndex === idx) {
            setEditingSkuIndex(null);
            setSkuLocked(false);
            setSkuForm({ ...emptySkuForm });
        }
        toast.info('SKU item removed.');
    };

    const handleCancelSkuEdit = () => {
        setEditingSkuIndex(null);
        setSkuLocked(false);
        setSkuForm({ ...emptySkuForm });
    };

    const handleSelectMasterSKU = (item: MasterItem) => {
        setSkuForm((prev) => ({
            ...prev,
            sku: item.code,
            description: item.description || item.name || '',
            unit: item.unit || '',
            brand: item.category || '',
        }));
        setSkuLocked(true);
    };

    const handleAttachmentFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        setUploadingAttachment(true);
        try {
            const res: any = await prTradeService.uploadAttachment(file, prId);
            const uploaded = res?.url ? res : res?.data;
            if (!uploaded?.url) {
                throw new Error('Drive URL tidak ditemukan pada response upload.');
            }
            setAttForm((prev) => ({
                ...prev,
                file_name: uploaded.name || file.name,
                file_size: Number(uploaded.size ?? file.size) || 0,
                file_type: uploaded.type || file.type,
                file_url: uploaded.url,
                drive_file_id: uploaded.drive_file_id || '',
                file_data: '',
                isExisting: false,
            }));
            toast.success('File berhasil diunggah ke Google Shared Drive.');
        } catch (err: any) {
            const msg = err?.response?.data?.detail || err?.message || 'Gagal mengunggah attachment ke Google Drive.';
            toast.error(msg);
        } finally {
            setUploadingAttachment(false);
        }
    };

    const handleAttToolbarAdd = () => {
        setAttMode('add');
        setSelectedAttIdx(null);
        setAttForm({ ...emptyAttachmentForm });
    };

    const handleAttToolbarEdit = () => {
        if (selectedAttIdx === null || !attachments[selectedAttIdx]) {
            toast.info('Pilih baris attachment yang ingin diubah terlebih dahulu.');
            return;
        }
        setAttMode('edit');
        setAttForm({ ...attachments[selectedAttIdx] });
    };

    const handleAttToolbarDelete = () => {
        if (selectedAttIdx === null) {
            toast.info('Pilih baris attachment yang ingin dihapus terlebih dahulu.');
            return;
        }
        const target = attachments[selectedAttIdx];
        setAttachments((prev) => prev.filter((_, idx) => idx !== selectedAttIdx));
        if (target?.drive_file_id && !target.isExisting) {
            prTradeService.deleteAttachment(target.drive_file_id).catch(() => {});
        }
        setSelectedAttIdx(null);
        setAttMode('add');
        setAttForm({ ...emptyAttachmentForm });
        toast.info('Attachment removed.');
    };

    const handleAttToolbarSave = () => {
        if (!attForm.file_name) {
            toast.error('Silakan pilih file attachment terlebih dahulu.');
            return;
        }
        if (attMode === 'edit' && selectedAttIdx !== null) {
            setAttachments((prev) => prev.map((it, idx) => (idx === selectedAttIdx ? { ...attForm } : it)));
            toast.success('Attachment updated.');
        } else {
            setAttachments((prev) => [...prev, { ...attForm }]);
            toast.success('Attachment added.');
        }
        setSelectedAttIdx(null);
        setAttMode('add');
        setAttForm({ ...emptyAttachmentForm });
    };

    const handleAttToolbarCancel = () => {
        setSelectedAttIdx(null);
        setAttMode('add');
        setAttForm({ ...emptyAttachmentForm });
    };

    const buildPayload = (): PRTradeData => ({
        id: prId ? Number(prId) : undefined,
        transaction_date: transactionDate,
        requestor_name: requestorName,
        requester_department: requesterDepartment,
        requester_company: requesterCompany,
        purpose: purpose.trim(),
        container_count: containerCount !== '' ? Number(containerCount) : null,
        container_type: containerType.trim(),
        etd: etd || null,
        eta: eta || null,
        lead_time: leadTime.trim(),
        submission_remark: submissionRemark.trim(),
        items: skuItems.map((it) => ({
            sku: it.sku,
            description: it.description,
            unit: it.unit,
            brand: it.brand,
            order_request: Number(it.order_request) || 1,
            price: Number(it.price) || 0,
            total: computeTotal(it.order_request, it.price),
        })),
        attachments,
    });

    const handleSaveDraft = async () => {
        setSavingDraft(true);
        try {
            const res = await prTradeService.saveDraft(buildPayload());
            toast.success(res.message || 'PR Trade draft saved successfully.');
            if (res.data?.transaction_id) {
                setTransactionId(res.data.transaction_id);
            }
            if (!prId && res.data?.id) {
                navigate(`/pr-trade/${res.data.id}/edit`, { replace: true });
            }
        } catch (err: any) {
            const msg = err?.response?.data?.detail || err?.response?.data?.message || 'Failed to save PR Trade draft.';
            toast.error(msg);
        } finally {
            setSavingDraft(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!purpose.trim()) {
            toast.error('Purpose wajib diisi.');
            return;
        }
        if (skuItems.length === 0) {
            toast.error('Minimal 1 SKU Detail wajib ditambahkan.');
            return;
        }

        setSubmitting(true);
        try {
            const res = await prTradeService.submitPR(buildPayload());
            toast.success(res.message || 'PR Trade submitted successfully.');
            navigate('/');
        } catch (err: any) {
            const msg = err?.response?.data?.detail || err?.response?.data?.message || 'Failed to submit PR Trade.';
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const currentFormTotal = computeTotal(skuForm.order_request, skuForm.price);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center py-24 text-slate-500 gap-3">
                <Loader2 className="animate-spin text-indigo-600" size={32} />
                <span className="text-sm font-medium">Loading PR Trade form...</span>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <form onSubmit={handleSubmit} className="space-y-6">

                {/* 1. REQUESTOR INFORMATION */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2.5 text-slate-800 font-bold text-base">
                        <User size={19} className="text-indigo-600" />
                        <span>Requestor Information</span>
                    </div>

                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                Transaction ID
                            </label>
                            <input
                                type="text"
                                value={transactionId || '(Auto-generated upon submit)'}
                                readOnly
                                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold text-indigo-700 cursor-default"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                Transaction Date
                            </label>
                            <div className="relative">
                                <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                                <input
                                    type="date"
                                    value={transactionDate}
                                    onChange={(e) => setTransactionDate(e.target.value)}
                                    className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                Requestor Name
                            </label>
                            <div className="relative">
                                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                                <input
                                    type="text"
                                    value={requestorName}
                                    readOnly
                                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 cursor-default"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                Requestor Department
                            </label>
                            <div className="relative">
                                <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                                <input
                                    type="text"
                                    value={requesterDepartment}
                                    readOnly
                                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 cursor-default"
                                />
                            </div>
                        </div>

                        <div className="md:col-span-2 lg:col-span-2">
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                Requestor Company
                            </label>
                            <div className="relative">
                                <Landmark className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                                <input
                                    type="text"
                                    value={requesterCompany}
                                    readOnly
                                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 cursor-default"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. GENERAL DATA */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2.5 text-slate-800 font-bold text-base">
                        <Layers size={19} className="text-indigo-600" />
                        <span>General Data</span>
                    </div>

                    <div className="p-6">
                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                            Purpose <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            required
                            value={purpose}
                            onChange={(e) => setPurpose(e.target.value)}
                            placeholder="Type a value"
                            className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 shadow-sm"
                        />
                    </div>
                </div>

                {/* 3. GOODS DETAIL */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2.5 text-slate-800 font-bold text-base">
                        <Package size={19} className="text-indigo-600" />
                        <span>Goods Detail</span>
                    </div>

                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                Container Count
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={containerCount}
                                onChange={(e) => setContainerCount(e.target.value)}
                                placeholder="Type a value"
                                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                Container Type
                            </label>
                            <input
                                type="text"
                                value={containerType}
                                onChange={(e) => setContainerType(e.target.value)}
                                placeholder="Type a value"
                                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                Lead Time
                            </label>
                            <div className="relative">
                                <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                <input
                                    type="text"
                                    value={leadTime}
                                    onChange={(e) => setLeadTime(e.target.value)}
                                    placeholder="Type a value"
                                    className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                Estimate Time Departure
                            </label>
                            <input
                                type="datetime-local"
                                value={etd}
                                onChange={(e) => {
                                    setEtd(e.target.value);
                                    updateLeadTimeFromDates(e.target.value, eta);
                                }}
                                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                Estimate Time Arrival
                            </label>
                            <input
                                type="datetime-local"
                                value={eta}
                                onChange={(e) => {
                                    setEta(e.target.value);
                                    updateLeadTimeFromDates(etd, e.target.value);
                                }}
                                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                            />
                        </div>
                    </div>
                </div>

                {/* 4. SKU DETAIL INFORMATION */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                        <div className="flex items-center gap-2.5 text-slate-800 font-bold text-base">
                            <Package size={20} className="text-blue-600" />
                            <span>SKU Detail Information</span>
                            <span className="text-sm px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 font-semibold">
                                {skuItems.length} items
                            </span>
                        </div>
                    </div>

                    <div className="p-6 space-y-6">
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
                            <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                <Plus size={18} className="text-blue-600" />
                                <span>{editingSkuIndex !== null ? 'Edit SKU Line' : 'Add New SKU'}</span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                <div className="md:col-span-3">
                                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                        SKU <span className="text-red-500">*</span>
                                    </label>
                                    <div className="flex gap-1.5">
                                        <input
                                            type="text"
                                            readOnly={skuLocked}
                                            placeholder="SKU code..."
                                            value={skuForm.sku}
                                            onChange={(e) => setSkuForm({ ...skuForm, sku: e.target.value })}
                                            className={`w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-sm ${skuLocked ? 'bg-slate-100 text-slate-700 cursor-not-allowed' : 'bg-white'}`}
                                        />
                                        {skuLocked && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSkuForm((prev) => ({ ...prev, sku: '', description: '', unit: '', brand: '' }));
                                                    setSkuLocked(false);
                                                }}
                                                className="px-2.5 py-2 bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer shrink-0 flex items-center justify-center"
                                                title="Clear selection"
                                            >
                                                <X size={16} />
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => setIsSkuModalOpen(true)}
                                            className="px-3 py-2 bg-blue-100 text-blue-800 hover:bg-blue-200 rounded-xl text-sm font-medium transition-colors cursor-pointer shrink-0"
                                            title="Search SKU from Eorder_ProdMaster"
                                        >
                                            <Search size={16} />
                                        </button>
                                    </div>
                                </div>

                                <div className="md:col-span-5">
                                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                        Description <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        readOnly={skuLocked}
                                        placeholder="Material description..."
                                        value={skuForm.description}
                                        onChange={(e) => setSkuForm({ ...skuForm, description: e.target.value })}
                                        className={`w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-sm ${skuLocked ? 'bg-slate-100 text-slate-700 cursor-not-allowed' : 'bg-white'}`}
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                        Order Request <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        step="any"
                                        placeholder="0"
                                        value={skuForm.order_request}
                                        onChange={(e) =>
                                            setSkuForm({
                                                ...skuForm,
                                                order_request: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                                            })
                                        }
                                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-sm"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                        Price
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        step="0.01"
                                        placeholder="0.00"
                                        value={skuForm.price}
                                        onChange={(e) =>
                                            setSkuForm({
                                                ...skuForm,
                                                price: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)),
                                            })
                                        }
                                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-sm"
                                    />
                                </div>

                                <div className="md:col-span-9">
                                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                        Total
                                    </label>
                                    <input
                                        type="text"
                                        readOnly
                                        value={currentFormTotal.toLocaleString('en-US', {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2,
                                        })}
                                        className="w-full px-3.5 py-2 bg-slate-100 border border-slate-300 rounded-xl text-sm font-mono font-bold text-slate-800 cursor-default shadow-sm"
                                    />
                                </div>

                                <div className="md:col-span-3 flex items-end gap-2">
                                    <button
                                        type="button"
                                        onClick={handleAddOrSaveSku}
                                        className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors cursor-pointer"
                                    >
                                        <Save size={16} />
                                        <span>{editingSkuIndex !== null ? 'Save SKU' : 'Add SKU'}</span>
                                    </button>
                                    {editingSkuIndex !== null && (
                                        <button
                                            type="button"
                                            onClick={handleCancelSkuEdit}
                                            className="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-sm font-medium transition-colors cursor-pointer"
                                        >
                                            <X size={16} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                            <table className="w-full text-left text-sm text-slate-700">
                                <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 uppercase text-sm tracking-wider">
                                    <tr>
                                        <th className="py-3.5 px-4 w-12 text-center">#</th>
                                        <th className="py-3.5 px-4">SKU</th>
                                        <th className="py-3.5 px-4">Description</th>
                                        <th className="py-3.5 px-4 text-right">Order Request</th>
                                        <th className="py-3.5 px-4 text-right">Price</th>
                                        <th className="py-3.5 px-4 text-right">Total</th>
                                        <th className="py-3.5 px-4 text-center w-32">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                    {skuItems.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="py-8 text-center text-slate-500 text-sm">
                                                No SKU items added yet. Use the form above to add items.
                                            </td>
                                        </tr>
                                    ) : (
                                        skuItems.map((item, idx) => {
                                            const rowTotal = computeTotal(item.order_request, item.price);
                                            return (
                                                <tr key={`${item.sku}-${idx}`} className="hover:bg-slate-50 transition-colors">
                                                    <td className="py-3.5 px-4 text-center font-mono text-slate-500 text-sm">{idx + 1}</td>
                                                    <td className="py-3.5 px-4 font-mono font-bold text-blue-700 text-sm">{item.sku}</td>
                                                    <td className="py-3.5 px-4 font-medium text-slate-800 text-sm">{item.description || '-'}</td>
                                                    <td className="py-3.5 px-4 text-right font-semibold text-slate-800 text-sm">
                                                        {Number(item.order_request).toLocaleString('en-US')}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-right font-mono text-slate-700 text-sm">
                                                        {Number(item.price || 0).toLocaleString('en-US', {
                                                            minimumFractionDigits: 2,
                                                            maximumFractionDigits: 2,
                                                        })}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 text-sm">
                                                        {rowTotal.toLocaleString('en-US', {
                                                            minimumFractionDigits: 2,
                                                            maximumFractionDigits: 2,
                                                        })}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-center">
                                                        <div className="flex items-center justify-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => setDetailSkuItem(item)}
                                                                className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                                                                title="View detail"
                                                            >
                                                                <Eye size={16} />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleEditSku(idx)}
                                                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                                                title="Edit item"
                                                            >
                                                                <Edit2 size={16} />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteSku(idx)}
                                                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                                                title="Delete item"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* 5. ATTACHMENT */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                        <div className="flex items-center gap-2.5 text-slate-800 font-bold text-base">
                            <Paperclip size={19} className="text-indigo-600" />
                            <span>Attachment</span>
                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold">
                                {attachments.length}
                            </span>
                        </div>
                    </div>

                    <div className="px-6 py-2.5 bg-slate-50/60 border-b border-slate-200 flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={handleAttToolbarAdd}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
                        >
                            <Plus size={15} className="text-emerald-600" />
                            <span>Add</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleAttToolbarEdit}
                            disabled={selectedAttIdx === null}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-200/70 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                            <Edit2 size={14} className="text-indigo-600" />
                            <span>Edit</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleAttToolbarDelete}
                            disabled={selectedAttIdx === null}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                            <Trash2 size={14} className="text-red-600" />
                            <span>Delete</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleAttToolbarSave}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                        >
                            <Save size={14} />
                            <span>Save</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleAttToolbarCancel}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
                        >
                            <X size={15} className="text-rose-600" />
                            <span>Cancel</span>
                        </button>
                    </div>

                    <input
                        ref={fileInputRef}
                        type="file"
                        onChange={handleAttachmentFileChange}
                        className="hidden"
                    />

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-700 border-collapse">
                            <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase text-xs tracking-wider">
                                <tr>
                                    <th className="py-3 px-4 w-1/2">ATTACHMENT</th>
                                    <th className="py-3 px-4 w-1/2">REMARK</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                                <tr className="bg-indigo-50/30">
                                    <td className="py-2.5 px-4">
                                        <button
                                            type="button"
                                            disabled={uploadingAttachment}
                                            onClick={() => fileInputRef.current?.click()}
                                            className="w-full px-4 py-2 bg-white border border-dashed border-slate-300 hover:border-indigo-400 rounded-lg text-sm text-slate-500 hover:text-indigo-600 transition-colors text-center cursor-pointer disabled:opacity-60 disabled:cursor-wait flex items-center justify-center gap-2"
                                        >
                                            {uploadingAttachment ? (
                                                <>
                                                    <Loader2 size={15} className="animate-spin text-indigo-600" />
                                                    <span>Uploading to Google Drive...</span>
                                                </>
                                            ) : attForm.file_name ? (
                                                `${attForm.file_name} (${formatFileSize(attForm.file_size)})`
                                            ) : (
                                                'Click here to attach a file'
                                            )}
                                        </button>
                                    </td>
                                    <td className="py-2.5 px-4">
                                        <input
                                            type="text"
                                            value={attForm.remark}
                                            onChange={(e) => setAttForm({ ...attForm, remark: e.target.value })}
                                            placeholder="Type a value"
                                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                                        />
                                    </td>
                                </tr>

                                {attachments.map((att, idx) => {
                                    const isSelected = selectedAttIdx === idx;
                                    return (
                                        <tr
                                            key={`${att.file_name}-${idx}`}
                                            onClick={() => setSelectedAttIdx(isSelected ? null : idx)}
                                            className={`cursor-pointer transition-colors ${isSelected ? 'bg-indigo-50' : 'hover:bg-slate-50'}`}
                                        >
                                            <td className="py-3 px-4 font-medium text-indigo-700">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span>{att.file_name}</span>
                                                    <span className="text-xs text-slate-400">
                                                        ({formatFileSize(att.file_size)})
                                                    </span>
                                                    {att.file_url && (
                                                        <a
                                                            href={att.file_url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            onClick={(e) => e.stopPropagation()}
                                                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                                                        >
                                                            <ExternalLink size={12} />
                                                            Drive
                                                        </a>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 text-slate-700">{att.remark || '-'}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* 6. SUBMISSION REMARK */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-2">
                    <label className="block text-sm font-bold text-slate-800">
                        Submission Remark
                    </label>
                    <textarea
                        rows={2}
                        placeholder="Type a value"
                        value={submissionRemark}
                        onChange={(e) => setSubmissionRemark(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 transition-all shadow-sm"
                    />
                </div>

                {/* 7. ACTION BUTTONS (matching PR Non-Trade footer) */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-5 flex flex-col sm:flex-row items-center justify-between gap-4 sticky bottom-4 z-20">
                    <div className="text-sm text-slate-600 flex items-center gap-2">
                        <Info size={18} className="text-blue-600 shrink-0" />
                        <span>This form can be saved as a Draft first before being submitted to the approval workflow.</span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto shrink-0">
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                            <button
                                type="button"
                                onClick={handleSaveDraft}
                                disabled={savingDraft || submitting || uploadingAttachment}
                                className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-sm font-bold shadow-sm disabled:opacity-50 transition-colors cursor-pointer"
                            >
                                {savingDraft ? (
                                    <><Loader2 size={18} className="animate-spin" /> Saving Draft...</>
                                ) : (
                                    <><Save size={18} /> Save as Draft</>
                                )}
                            </button>

                            <button
                                type="submit"
                                disabled={submitting || savingDraft || uploadingAttachment}
                                className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md hover:shadow-lg disabled:opacity-50 transition-all cursor-pointer"
                            >
                                {submitting ? (
                                    <><Loader2 size={18} className="animate-spin" /> Submitting...</>
                                ) : (
                                    <><Send size={18} /> Submit</>
                                )}
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={onBack}
                            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 transition-colors cursor-pointer text-center"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            </form>

            {/* SKU Search Modal (Eorder_ProdMaster) */}
            <MasterSearchModal
                isOpen={isSkuModalOpen}
                title="Search SKU (Eorder_ProdMaster)"
                onClose={() => setIsSkuModalOpen(false)}
                onSelect={handleSelectMasterSKU}
                fetchData={(q, page, pageSize) => prNonTradeService.searchTradeSKUs(q, page, pageSize)}
            />

            {/* SKU View Detail Modal */}
            {detailSkuItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden">
                        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                            <h3 className="font-bold text-slate-800">SKU Detail</h3>
                            <button
                                type="button"
                                onClick={() => setDetailSkuItem(null)}
                                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="p-5 space-y-3 text-sm">
                            <div className="flex justify-between gap-4">
                                <span className="text-slate-500">Material Code (SKU)</span>
                                <span className="font-mono font-bold text-indigo-700">{detailSkuItem.sku}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                                <span className="text-slate-500">Material Description</span>
                                <span className="font-semibold text-slate-800 text-right">{detailSkuItem.description || '-'}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                                <span className="text-slate-500">UOM / Brand</span>
                                <span className="text-slate-700">{[detailSkuItem.unit, detailSkuItem.brand].filter(Boolean).join(' / ') || '-'}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                                <span className="text-slate-500">Order Request</span>
                                <span className="font-semibold text-slate-800">{detailSkuItem.order_request || 0}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                                <span className="text-slate-500">Price</span>
                                <span className="font-mono text-slate-800">
                                    {Number(detailSkuItem.price || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                </span>
                            </div>
                            <div className="flex justify-between gap-4 pt-2 border-t border-slate-200">
                                <span className="font-bold text-slate-700">Total</span>
                                <span className="font-mono font-bold text-indigo-700">
                                    {computeTotal(detailSkuItem.order_request, detailSkuItem.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                </span>
                            </div>
                        </div>
                        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setDetailSkuItem(null)}
                                className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

