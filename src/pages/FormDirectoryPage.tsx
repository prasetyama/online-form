import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, ShieldAlert, FileText, ArrowRight, PlusCircle, LayoutGrid } from 'lucide-react';
import { formService, FormDirectoryItem } from '../services/formService';
import { useAuth } from '../context/AuthContext';

const renderModuleIcon = (code: string) => {
    const upper = code.toUpperCase();
    if (upper.includes('PR')) return <ShoppingCart size={24} />;
    if (upper.includes('PIK')) return <ShieldAlert size={24} />;
    return <FileText size={24} />;
};

export const FormDirectoryPage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [items, setItems] = useState<FormDirectoryItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        formService
            .getDirectory()
            .then((data) => {
                if (mounted) setItems(data);
            })
            .catch(() => {
                if (mounted) {
                    setItems([
                        {
                            code: 'PR_NON_TRADE',
                            name: 'PR Non-Trade',
                            description: 'Pengajuan PR Non-Trade.',
                            icon: 'shopping-cart',
                            color: '#2563EB',
                            route: '/pr-non-trade',
                            create_route: '/pr-non-trade/create',
                            storage_type: 'dedicated',
                            draft_count: 0,
                            submitted_count: 0,
                        },
                        {
                            code: 'PIK',
                            name: 'Form PIK',
                            description: 'Pengajuan Pemberitahuan Izin Kerja (PIK) beserta JSEA, HWP, dan PIPA.',
                            icon: 'shield-alert',
                            color: '#4F46E5',
                            route: '/pik',
                            create_route: '/pik/create',
                            storage_type: 'generic',
                            draft_count: 0,
                            submitted_count: 0,
                        },
                    ]);
                }
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });
        return () => {
            mounted = false;
        };
    }, []);

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-5">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
                        <LayoutGrid className="text-blue-600" size={26} />
                        E-Form Directory
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Halo, <span className="font-semibold text-slate-700">{user?.name || user?.username}</span>. Pilih modul form yang tersedia untuk membuat atau memantau pengajuan Anda.
                    </p>
                </div>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2].map((n) => (
                        <div key={n} className="h-52 rounded-2xl bg-white border border-slate-200 animate-pulse p-6" />
                    ))}
                </div>
            ) : items.length === 0 ? (
                <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-slate-500">
                    Belum ada modul form yang di-assign ke akun Anda.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {items.map((item) => (
                        <div
                            key={item.code}
                            className="rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md transition-all p-6 flex flex-col justify-between gap-5"
                        >
                            <div className="space-y-3">
                                <div className="flex items-start justify-between">
                                    <div
                                        className="h-12 w-12 rounded-xl flex items-center justify-center text-white shadow-sm"
                                        style={{ backgroundColor: item.color || '#2563EB' }}
                                    >
                                        {renderModuleIcon(item.code)}
                                    </div>
                                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                                        {item.code}
                                    </span>
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900">{item.name}</h2>
                                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.description}</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="flex items-center gap-4 text-xs text-slate-600 border-t border-slate-100 pt-3">
                                    <div>
                                        Draft: <strong className="text-slate-900">{item.draft_count}</strong>
                                    </div>
                                    <div>
                                        Submitted: <strong className="text-slate-900">{item.submitted_count}</strong>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => navigate(item.route)}
                                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                    >
                                        Lihat Daftar <ArrowRight size={14} />
                                    </button>
                                    {!user?.is_approver && (
                                        <button
                                            type="button"
                                            onClick={() => navigate(item.create_route)}
                                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                                        >
                                            <PlusCircle size={14} /> Buat
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

