import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Search, ExternalLink, Edit2, ShieldAlert, ArrowLeft } from 'lucide-react';
import { formService, FormSubmissionItem } from '../services/formService';
import { useAuth } from '../context/AuthContext';

const STATUS_BADGE: Record<string, string> = {
    DRAFT: 'bg-slate-100 text-slate-700',
    IN_PROGRESS: 'bg-blue-100 text-blue-700',
    SUBMITTED: 'bg-blue-100 text-blue-700',
    APPROVED: 'bg-emerald-100 text-emerald-700',
    REJECTED: 'bg-rose-100 text-rose-700',
    REVISED: 'bg-amber-100 text-amber-700',
};

export const PikListPage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const approvalUrl = import.meta.env.VITE_APPROVAL_URL;

    const [items, setItems] = useState<FormSubmissionItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    const fetchList = () => {
        setLoading(true);
        formService
            .listSubmissions({
                module_code: 'PIK',
                status: statusFilter || undefined,
                search: search || undefined,
                page_size: 50,
            })
            .then((res: any) => {
                setItems(res?.results || res?.data || []);
            })
            .catch(() => setItems([]))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        const timer = setTimeout(fetchList, 300);
        return () => clearTimeout(timer);
    }, [search, statusFilter]);

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
                    >
                        <ArrowLeft size={14} /> Kembali ke Form Directory
                    </button>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <ShieldAlert className="text-indigo-600" size={24} />
                        Daftar Form PIK
                    </h1>
                    <p className="text-sm text-slate-500">
                        Pantau pengajuan Form PIK yang masih Draft maupun yang sudah disubmit ke Approval Hub.
                    </p>
                </div>

                {!user?.is_approver && (
                    <button
                        type="button"
                        onClick={() => navigate('/pik/create')}
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm"
                    >
                        <PlusCircle size={16} /> Buat Form PIK
                    </button>
                )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-2xl border border-slate-200">
                <div className="relative flex-1">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari nomor transaksi, judul pekerjaan, atau departemen..."
                        className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                </div>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
                >
                    <option value="">Semua Status</option>
                    <option value="DRAFT">Draft</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REVISED">Revised</option>
                    <option value="REJECTED">Rejected</option>
                </select>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-4 py-3 text-left font-semibold">No. Transaksi</th>
                                <th className="px-4 py-3 text-left font-semibold">Judul / Proyek</th>
                                <th className="px-4 py-3 text-left font-semibold">Department</th>
                                <th className="px-4 py-3 text-left font-semibold">Status</th>
                                <th className="px-4 py-3 text-left font-semibold">Tanggal</th>
                                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                                        Memuat data Form PIK...
                                    </td>
                                </tr>
                            ) : items.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                                        Belum ada pengajuan Form PIK.
                                    </td>
                                </tr>
                            ) : (
                                items.map((item) => {
                                    const badgeClass = STATUS_BADGE[item.display_status] || 'bg-slate-100 text-slate-700';
                                    return (
                                        <tr key={item.id} className="hover:bg-slate-50/60">
                                            <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                                                {item.transaction_id}
                                            </td>
                                            <td className="px-4 py-3 font-medium text-slate-900">{item.title}</td>
                                            <td className="px-4 py-3 text-slate-600">{item.department || '-'}</td>
                                            <td className="px-4 py-3">
                                                <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeClass}`}>
                                                    {item.display_status}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-500">
                                                {new Date(item.created_at).toLocaleDateString('id-ID')}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                {item.display_status === 'DRAFT' ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate(`/pik/${item.id}/edit`)}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                                    >
                                                        <Edit2 size={13} /> Edit Draft
                                                    </button>
                                                ) : item.approval_request ? (
                                                    <a
                                                        href={`${approvalUrl}/requests/${item.approval_request}`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                                                    >
                                                        Approval Hub <ExternalLink size={13} />
                                                    </a>
                                                ) : (
                                                    <span className="text-xs text-slate-400">-</span>
                                                )}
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
    );
};

