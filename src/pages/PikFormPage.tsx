import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Send, ShieldAlert, Loader2 } from 'lucide-react';
import { formService } from '../services/formService';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

export const PikFormPage = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEdit = Boolean(id);
    const { addToast } = useToast();
    const { user } = useAuth();

    const [departments, setDepartments] = useState<any[]>([]);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);

    const [department, setDepartment] = useState('');
    const [contractorName, setContractorName] = useState('');
    const [projectName, setProjectName] = useState('');
    const [workLocation, setWorkLocation] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [picName, setPicName] = useState(user?.name || '');
    const [picPhone, setPicPhone] = useState('');
    const [workDescription, setWorkDescription] = useState('');

    useEffect(() => {
        formService.getDepartments().then(setDepartments).catch(() => setDepartments([]));
    }, []);

    useEffect(() => {
        if (!id) return;
        setLoading(true);
        formService
            .getSubmission(id)
            .then((sub) => {
                const p = sub.payload || {};
                setDepartment(sub.department || p.department || '');
                setContractorName(p.contractor_name || '');
                setProjectName(p.project_name || sub.title || '');
                setWorkLocation(p.work_location || '');
                setStartDate(p.start_date || '');
                setEndDate(p.end_date || '');
                setPicName(p.pic_name || '');
                setPicPhone(p.pic_phone || '');
                setWorkDescription(p.work_description || '');
            })
            .catch(() => {
                addToast('Gagal memuat data draft Form PIK.', 'error');
                navigate('/pik');
            })
            .finally(() => setLoading(false));
    }, [id]);

    const handleSave = async (shouldSubmit: boolean) => {
        if (shouldSubmit) {
            if (!department || !contractorName.trim() || !projectName.trim() || !workLocation.trim() || !startDate || !endDate || !picName.trim() || !workDescription.trim()) {
                addToast('Lengkapi semua field wajib bertanda (*) sebelum Submit.', 'error');
                return;
            }
        } else if (!projectName.trim()) {
            addToast('Isi minimal Nama Pekerjaan / Proyek untuk menyimpan Draft.', 'error');
            return;
        }

        const payload = {
            department,
            contractor_name: contractorName.trim(),
            project_name: projectName.trim(),
            work_location: workLocation.trim(),
            start_date: startDate,
            end_date: endDate,
            pic_name: picName.trim(),
            pic_phone: picPhone.trim(),
            work_description: workDescription.trim(),
        };

        setSaving(true);
        try {
            if (isEdit && id) {
                await formService.updateSubmission(id, {
                    title: projectName.trim(),
                    department,
                    payload,
                    submit: shouldSubmit,
                });
            } else {
                await formService.createSubmission({
                    module_code: 'PIK',
                    workflow_id: 15,
                    title: projectName.trim(),
                    department,
                    payload,
                    submit: shouldSubmit,
                });
            }
            addToast(
                shouldSubmit ? 'Form PIK berhasil disubmit ke Approval Hub.' : 'Draft Form PIK berhasil disimpan.',
                'success'
            );
            navigate('/pik');
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.response?.data?.detail || err?.message || 'Gagal memproses Form PIK.';
            addToast(msg, 'error');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="p-8 text-center text-slate-500">Memuat Form PIK...</div>;
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="space-y-1">
                <button
                    type="button"
                    onClick={() => navigate('/pik')}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800"
                >
                    <ArrowLeft size={14} /> Kembali ke Daftar Form PIK
                </button>
                <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                    <ShieldAlert className="text-indigo-600" size={24} />
                    {isEdit ? 'Edit Draft Form PIK' : 'Buat Form PIK Baru'}
                </h1>
                <p className="text-sm text-slate-500">
                    Pemberitahuan Izin Kerja (PIK). Setelah disetujui HR Manager, pengisian lanjutan JSEA / HWP / PIPA akan terbuka di Approval Hub.
                </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">
                            Target Department *
                        </label>
                        <select
                            value={department}
                            onChange={(e) => setDepartment(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        >
                            <option value="">-- Pilih Department --</option>
                            {departments.map((d) => (
                                <option key={d.id} value={d.name}>
                                    {d.name} ({d.code})
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">
                            Nama Kontraktor / Vendor *
                        </label>
                        <input
                            type="text"
                            value={contractorName}
                            onChange={(e) => setContractorName(e.target.value)}
                            placeholder="Contoh: PT Karya Mandiri"
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">
                            Nama Pekerjaan / Proyek *
                        </label>
                        <input
                            type="text"
                            value={projectName}
                            onChange={(e) => setProjectName(e.target.value)}
                            placeholder="Contoh: Perbaikan Pipa Chiller Line 2"
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">
                            Lokasi Kerja *
                        </label>
                        <input
                            type="text"
                            value={workLocation}
                            onChange={(e) => setWorkLocation(e.target.value)}
                            placeholder="Contoh: Gedung Produksi Lt. 2"
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">
                            Tanggal Mulai *
                        </label>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">
                            Tanggal Selesai *
                        </label>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">
                            PIC Lapangan / Project Leader *
                        </label>
                        <input
                            type="text"
                            value={picName}
                            onChange={(e) => setPicName(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">
                            No. HP PIC (Opsional)
                        </label>
                        <input
                            type="text"
                            value={picPhone}
                            onChange={(e) => setPicPhone(e.target.value)}
                            placeholder="08xxxxxxxxxx"
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-semibold text-slate-700 mb-1">
                            Uraian Pekerjaan *
                        </label>
                        <textarea
                            rows={3}
                            value={workDescription}
                            onChange={(e) => setWorkDescription(e.target.value)}
                            placeholder="Jelaskan ruang lingkup pekerjaan..."
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        />
                    </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSave(false)}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                        Save as Draft
                    </button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSave(true)}
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                        {saving ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                        Submit Form PIK
                    </button>
                </div>
            </div>
        </div>
    );
};

