import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Send, ShieldAlert, Loader2, Plus, Copy, Trash2, Edit2, X, Users, Wrench } from 'lucide-react';
import { formService, PikWorkScope, ContractorItem, ContractorEmployeeItem } from '../services/formService';
import { DateTimePicker } from '../components/DateTimePicker';
import { useToast } from '../context/ToastContext';

interface EmployeeChecklistItem {
    nama_pekerja: string;
    nrp: string;
    hasil_mcu: string;
    hasil_training: string;
    no_loker: string;
    loker_start_date: string;
    loker_end_date: string;
}

interface ToolItem {
    nama_alat: string;
    kondisi: string;
    jumlah: string;
}

const EMPTY_EMPLOYEE: EmployeeChecklistItem = {
    nama_pekerja: '',
    nrp: '',
    hasil_mcu: 'Sehat',
    hasil_training: 'Lulus',
    no_loker: '',
    loker_start_date: '',
    loker_end_date: '',
};

const EMPTY_TOOL: ToolItem = {
    nama_alat: '',
    kondisi: 'Good',
    jumlah: '1',
};

const pad2 = (n: number) => String(n).padStart(2, '0');

const formatNowDisplay = () => {
    const d = new Date();
    return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

const toDateTimeLocal = (val?: string): string => {
    if (!val) return '';
    const trimmed = val.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return `${trimmed}T00:00`;
    return trimmed.replace(' ', 'T').slice(0, 16);
};

const formatDateTimeDisplay = (val?: string): string => {
    if (!val) return '-';
    const match = val.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}:\d{2}))?/);
    if (match) {
        const [, y, m, d, time] = match;
        return time ? `${d}-${m}-${y} ${time}` : `${d}-${m}-${y}`;
    }
    return val.replace('T', ' ');
};

export const PikFormPage = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEdit = Boolean(id);
    const { addToast } = useToast();

    const [departments, setDepartments] = useState<any[]>([]);
    const [scopesTree, setScopesTree] = useState<PikWorkScope[]>([]);
    const [contractors, setContractors] = useState<ContractorItem[]>([]);
    const [contractorEmployees, setContractorEmployees] = useState<ContractorEmployeeItem[]>([]);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);

    // Section 1: Review PIK
    const [department, setDepartment] = useState('');
    const [kontraktor, setKontraktor] = useState('');
    const [area, setArea] = useState('');
    const [scopePekerjaan, setScopePekerjaan] = useState('');
    const [kategoriPekerjaan, setKategoriPekerjaan] = useState('');
    const [subKategoriPekerjaan, setSubKategoriPekerjaan] = useState('');
    const [tanggalSubmitPik, setTanggalSubmitPik] = useState(formatNowDisplay);
    const [validFrom, setValidFrom] = useState('');
    const [validTo, setValidTo] = useState('');
    const [noWbs, setNoWbs] = useState('-');
    const [jumlahPekerja, setJumlahPekerja] = useState('1');

    // Section 2: Employee Checklist (PR Non-Trade Add New Item style)
    const [employees, setEmployees] = useState<EmployeeChecklistItem[]>([]);
    const [showEmpModal, setShowEmpModal] = useState(false);
    const [editingEmpIndex, setEditingEmpIndex] = useState<number | null>(null);
    const [empDraft, setEmpDraft] = useState<EmployeeChecklistItem>({ ...EMPTY_EMPLOYEE });

    // Section 3: Entry Tools Item
    const [tools, setTools] = useState<ToolItem[]>([{ ...EMPTY_TOOL }]);

    // Section 4: Roof / Area Atas
    const [isRoofArea, setIsRoofArea] = useState(false);

    useEffect(() => {
        formService.getDepartments().then(setDepartments).catch(() => setDepartments([]));
        formService.getPikWorkScopes().then(setScopesTree).catch(() => setScopesTree([]));
        formService.getContractors().then(setContractors).catch(() => setContractors([]));
    }, []);

    useEffect(() => {
        if (!kontraktor.trim()) {
            setContractorEmployees([]);
            return;
        }
        formService
            .getContractorEmployees(kontraktor.trim())
            .then(setContractorEmployees)
            .catch(() => setContractorEmployees([]));
    }, [kontraktor]);

    useEffect(() => {
        if (!id) return;
        setLoading(true);
        formService
            .getSubmission(id)
            .then((sub) => {
                const p = sub.payload || {};
                setDepartment(sub.department || p.department || '');
                setKontraktor(p.kontraktor || p.contractor_name || '');
                setArea(p.area || p.work_location || '');
                setScopePekerjaan(p.scope_pekerjaan || '');
                setKategoriPekerjaan(p.kategori_pekerjaan || '');
                setSubKategoriPekerjaan(p.sub_kategori_pekerjaan || '');
                setTanggalSubmitPik(p.tanggal_submit_pik || formatNowDisplay());
                setValidFrom(toDateTimeLocal(p.pekerjaan_valid_from || p.start_date));
                setValidTo(toDateTimeLocal(p.pekerjaan_valid_to || p.end_date));
                setNoWbs(p.no_wbs || '-');
                setJumlahPekerja(String(p.jumlah_pekerja ?? (Array.isArray(p.employee_checklist) ? p.employee_checklist.length : 1)));
                if (Array.isArray(p.employee_checklist)) {
                    setEmployees(
                        p.employee_checklist.map((emp: any) => ({
                            ...emp,
                            loker_start_date: toDateTimeLocal(emp.loker_start_date),
                            loker_end_date: toDateTimeLocal(emp.loker_end_date),
                        }))
                    );
                }
                if (Array.isArray(p.entry_tools_item) && p.entry_tools_item.length > 0) {
                    setTools(p.entry_tools_item.map((t: any) => ({
                        nama_alat: t.nama_alat || '',
                        kondisi: t.kondisi || 'Good',
                        jumlah: String(t.jumlah ?? '1'),
                    })));
                }
                setIsRoofArea(Boolean(p.is_roof_area));
            })
            .catch(() => {
                addToast('Gagal memuat data draft Form PIK.', 'error');
                navigate('/pik');
            })
            .finally(() => setLoading(false));
    }, [id]);

    const selectedScopeObj = scopesTree.find((s) => s.name === scopePekerjaan);
    const categoryOptions = selectedScopeObj?.categories || [];
    const selectedCategoryObj = categoryOptions.find((c) => c.name === kategoriPekerjaan);
    const subCategoryOptions = selectedCategoryObj?.sub_categories || [];

    const openAddEmployee = () => {
        setEditingEmpIndex(null);
        setEmpDraft({
            ...EMPTY_EMPLOYEE,
            loker_start_date: validFrom || '',
            loker_end_date: validTo || '',
        });
        setShowEmpModal(true);
    };

    const openEditEmployee = (idx: number) => {
        setEditingEmpIndex(idx);
        setEmpDraft({ ...employees[idx] });
        setShowEmpModal(true);
    };

    const saveEmployeeModal = () => {
        if (
            !empDraft.nama_pekerja.trim() ||
            !empDraft.nrp.trim() ||
            !empDraft.hasil_mcu.trim() ||
            !empDraft.hasil_training.trim() ||
            !empDraft.no_loker.trim() ||
            !empDraft.loker_start_date ||
            !empDraft.loker_end_date
        ) {
            addToast('Lengkapi seluruh field wajib (*) pada Employee Checklist.', 'error');
            return;
        }
        const cleaned = {
            ...empDraft,
            nama_pekerja: empDraft.nama_pekerja.trim(),
            nrp: empDraft.nrp.trim(),
            no_loker: empDraft.no_loker.trim(),
        };
        if (editingEmpIndex !== null) {
            setEmployees((prev) => prev.map((item, i) => (i === editingEmpIndex ? cleaned : item)));
        } else {
            setEmployees((prev) => {
                const next = [...prev, cleaned];
                setJumlahPekerja(String(next.length));
                return next;
            });
        }
        setShowEmpModal(false);
    };

    const handleSave = async (shouldSubmit: boolean) => {
        if (shouldSubmit) {
            if (!department || !area.trim() || !validFrom || !validTo || !noWbs.trim() || !jumlahPekerja) {
                addToast('Lengkapi semua field wajib (*) pada section Review PIK.', 'error');
                return;
            }
            if (employees.length === 0) {
                addToast('Tambahkan minimal 1 pekerja pada Employee Checklist.', 'error');
                return;
            }
            for (let i = 0; i < tools.length; i++) {
                const t = tools[i];
                if (!t.nama_alat.trim() || !t.kondisi.trim() || !t.jumlah || Number(t.jumlah) <= 0) {
                    addToast(`Lengkapi Entry Tools Item baris ${i + 1}.`, 'error');
                    return;
                }
            }
        } else if (!area.trim() && !kontraktor.trim() && !department) {
            addToast('Isi minimal Department, Kontraktor, atau Area untuk menyimpan Draft.', 'error');
            return;
        }

        const title = `${kontraktor.trim() || 'PIK'} - ${kategoriPekerjaan || scopePekerjaan || area.trim() || 'Work Permit'}`;
        const payload = {
            department,
            kontraktor: kontraktor.trim(),
            area: area.trim(),
            scope_pekerjaan: scopePekerjaan,
            kategori_pekerjaan: kategoriPekerjaan,
            sub_kategori_pekerjaan: subKategoriPekerjaan,
            tanggal_submit_pik: tanggalSubmitPik,
            pekerjaan_valid_from: validFrom,
            pekerjaan_valid_to: validTo,
            no_wbs: noWbs.trim() || '-',
            jumlah_pekerja: Number(jumlahPekerja) || employees.length || 1,
            employee_checklist: employees.map((emp, idx) => ({ row_number: idx + 1, ...emp })),
            entry_tools_item: tools.map((t, idx) => ({
                row_number: idx + 1,
                nama_alat: t.nama_alat.trim(),
                kondisi: t.kondisi,
                jumlah: Number(t.jumlah) || 1,
            })),
            is_roof_area: isRoofArea,
        };

        setSaving(true);
        try {
            if (isEdit && id) {
                await formService.updateSubmission(id, {
                    title,
                    department,
                    payload,
                    submit: shouldSubmit,
                });
            } else {
                await formService.createSubmission({
                    module_code: 'PIK',
                    workflow_id: import.meta.env.WORKFLOW_PIK,
                    title,
                    department,
                    payload,
                    submit: shouldSubmit,
                });
            }
            addToast(
                shouldSubmit ? 'Work Permit (PIK) berhasil disubmit ke Approval Hub.' : 'Draft Work Permit berhasil disimpan.',
                'success'
            );
            navigate('/pik');
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.response?.data?.detail || err?.message || 'Gagal memproses Work Permit.';
            addToast(msg, 'error');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="p-8 text-center text-slate-500">Memuat Work Permit (PIK)...</div>;
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-10">
            <div className="space-y-1">
                <button
                    type="button"
                    onClick={() => navigate('/pik')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                    <ArrowLeft size={14} /> Kembali ke Daftar Form PIK
                </button>
                <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                    <ShieldAlert className="text-indigo-600" size={24} />
                    {isEdit ? 'Edit Draft Work Permit (PIK)' : 'Work Permit (PIK)'}
                </h1>
            </div>

            {/* 1. Review PIK */}
            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
                <div className="bg-sky-50 border-b border-sky-100 px-5 py-3">
                    <h2 className="text-sm font-bold text-slate-800">Review PIK</h2>
                </div>
                <div className="p-5 space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                        <select
                            value={department}
                            onChange={(e) => setDepartment(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                        >
                            <option value="">-- Pilih Department --</option>
                            {departments.map((d) => (
                                <option key={d.id} value={d.name}>
                                    {d.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Kontraktor</label>
                            <select
                                value={kontraktor}
                                onChange={(e) => setKontraktor(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none bg-white"
                            >
                                <option value="">Pilih Kontraktor</option>
                                {kontraktor && !contractors.some((c) => c.name === kontraktor || c.code === kontraktor) && (
                                    <option value={kontraktor}>{kontraktor}</option>
                                )}
                                {contractors.map((c) => (
                                    <option key={c.id} value={c.name}>
                                        {c.name} ({c.code})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Area <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={area}
                                onChange={(e) => setArea(e.target.value)}
                                placeholder="Contoh: Mixer / Line 2"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Scope Pekerjaan</label>
                        <select
                            value={scopePekerjaan}
                            onChange={(e) => {
                                setScopePekerjaan(e.target.value);
                                setKategoriPekerjaan('');
                                setSubKategoriPekerjaan('');
                            }}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                        >
                            <option value="">-- Pilih Scope Pekerjaan --</option>
                            {scopesTree.map((s) => (
                                <option key={s.id} value={s.name}>
                                    {s.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori Pekerjaan</label>
                        <select
                            value={kategoriPekerjaan}
                            disabled={!scopePekerjaan}
                            onChange={(e) => {
                                setKategoriPekerjaan(e.target.value);
                                setSubKategoriPekerjaan('');
                            }}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:border-blue-500 focus:outline-none"
                        >
                            <option value="">-- Pilih Kategori Pekerjaan --</option>
                            {categoryOptions.map((c) => (
                                <option key={c.id} value={c.name}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Sub Kategori Pekerjaan</label>
                        <select
                            value={subKategoriPekerjaan}
                            disabled={!kategoriPekerjaan || subCategoryOptions.length === 0}
                            onChange={(e) => setSubKategoriPekerjaan(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:border-blue-500 focus:outline-none"
                        >
                            <option value="">
                                {subCategoryOptions.length === 0 && kategoriPekerjaan
                                    ? '(Tidak ada sub kategori)'
                                    : '-- Pilih Sub Kategori Pekerjaan --'}
                            </option>
                            {subCategoryOptions.map((sub) => (
                                <option key={sub.id} value={sub.name}>
                                    {sub.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Tanggal Submit PIK <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            readOnly
                            value={tanggalSubmitPik}
                            className="w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-700"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Pekerjaan Valid From <span className="text-red-500">*</span>
                            </label>
                            <DateTimePicker
                                value={validFrom}
                                onChange={setValidFrom}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Pekerjaan Valid To <span className="text-red-500">*</span>
                            </label>
                            <DateTimePicker
                                value={validTo}
                                onChange={setValidTo}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                No WBS <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={noWbs}
                                onChange={(e) => setNoWbs(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Jumlah Pekerja <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                min={1}
                                value={jumlahPekerja}
                                onChange={(e) => setJumlahPekerja(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. Employee Checklist (PR Non-Trade Add New Item Style) */}
            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
                <div className="bg-sky-50 border-b border-sky-100 px-5 py-3 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        <Users size={16} className="text-blue-600" /> Employee Checklist
                    </h2>
                    <button
                        type="button"
                        onClick={openAddEmployee}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                        <Plus size={14} /> Add New Employee
                    </button>
                </div>
                <div className="p-5">
                    {employees.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                            <strong>Add New Employee</strong>
                        </div>
                    ) : (
                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full text-xs">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                                    <tr>
                                        <th className="px-3 py-2.5 text-left">Row</th>
                                        <th className="px-3 py-2.5 text-left">Nama Pekerja</th>
                                        <th className="px-3 py-2.5 text-left">NRP</th>
                                        <th className="px-3 py-2.5 text-left">MCU</th>
                                        <th className="px-3 py-2.5 text-left">Training (GMP & K3L)</th>
                                        <th className="px-3 py-2.5 text-left">No. Loker</th>
                                        <th className="px-3 py-2.5 text-left">Loker Valid</th>
                                        <th className="px-3 py-2.5 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {employees.map((emp, idx) => (
                                        <tr key={idx} className="hover:bg-slate-50">
                                            <td className="px-3 py-2.5 font-semibold">{idx + 1}</td>
                                            <td className="px-3 py-2.5 font-medium text-slate-900">{emp.nama_pekerja}</td>
                                            <td className="px-3 py-2.5">{emp.nrp}</td>
                                            <td className="px-3 py-2.5">{emp.hasil_mcu}</td>
                                            <td className="px-3 py-2.5">{emp.hasil_training}</td>
                                            <td className="px-3 py-2.5">{emp.no_loker}</td>
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                {formatDateTimeDisplay(emp.loker_start_date)} s/d {formatDateTimeDisplay(emp.loker_end_date)}
                                            </td>
                                            <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditEmployee(idx)}
                                                    className="inline-flex p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                                                    title="Edit"
                                                >
                                                    <Edit2 size={13} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEmployees((prev) => [...prev, { ...emp }])}
                                                    className="inline-flex p-1.5 rounded-md border border-blue-200 text-blue-600 hover:bg-blue-50"
                                                    title="Duplicate"
                                                >
                                                    <Copy size={13} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEmployees((prev) => prev.filter((_, i) => i !== idx))}
                                                    className="inline-flex p-1.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={13} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* 3. Entry Tools Item */}
            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
                <div className="bg-sky-50 border-b border-sky-100 px-5 py-3">
                    <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        <Wrench size={16} className="text-blue-600" /> Entry Tools Item
                    </h2>
                </div>
                <div className="p-5 space-y-4">
                    {tools.map((tool, idx) => (
                        <div key={idx} className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/30">
                            <div className="flex items-center justify-between">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Row Number <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        readOnly
                                        value={idx + 1}
                                        className="w-20 rounded-lg border border-slate-300 bg-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700"
                                    />
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setTools((prev) => [...prev, { ...tool }])}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200 bg-white text-blue-600 hover:bg-blue-50"
                                        title="Duplicate Row"
                                    >
                                        <Copy size={14} />
                                    </button>
                                    {tools.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => setTools((prev) => prev.filter((_, i) => i !== idx))}
                                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                                            title="Delete Row"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Nama Peralatan / Mesin / Bahan Kimia <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={tool.nama_alat}
                                        onChange={(e) => setTools((prev) => prev.map((t, i) => (i === idx ? { ...t, nama_alat: e.target.value } : t)))}
                                        placeholder="Contoh: Obeng"
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Kondisi Peralatan / Mesin / Bahan Kimia <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={tool.kondisi}
                                        onChange={(e) => setTools((prev) => prev.map((t, i) => (i === idx ? { ...t, kondisi: e.target.value } : t)))}
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                                    >
                                        <option value="Good">Good</option>
                                        <option value="Fair">Fair</option>
                                        <option value="Damaged">Damaged</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Jumlah Alat <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min={1}
                                        value={tool.jumlah}
                                        onChange={(e) => setTools((prev) => prev.map((t, i) => (i === idx ? { ...t, jumlah: e.target.value } : t)))}
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                                    />
                                </div>
                            </div>
                        </div>
                    ))}

                    <button
                        type="button"
                        onClick={() => setTools((prev) => [...prev, { ...EMPTY_TOOL }])}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                    >
                        Add new row
                    </button>
                </div>
            </div>

            {/* 4. Roof Top Checklist */}
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
                <p className="text-sm font-bold text-slate-800">Apakah pekerjaan dilakukan di area atas/roof ?</p>
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        role="switch"
                        aria-checked={isRoofArea}
                        onClick={() => setIsRoofArea((v) => !v)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isRoofArea ? 'bg-blue-600' : 'bg-slate-300'
                            }`}
                    >
                        <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isRoofArea ? 'translate-x-6' : 'translate-x-1'
                                }`}
                        />
                    </button>
                    <span className="text-xs font-semibold text-slate-700">{isRoofArea ? 'Yes' : 'No'}</span>
                </div>
                <p className="text-xs text-slate-500">
                    *) Jika Ya, maka Kontraktor wajib melakukan cleaning area tersebut setiap hari di akhir kerja dan memastikan area bebas dari sampah yang bisa menyebabkan mampat jalur drainase dan kerusakan material roof
                </p>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3">
                <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSave(false)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                    {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                    Save as Draft
                </button>
                <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSave(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                    {saving ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                    Submit
                </button>
            </div>

            {/* Add / Edit Employee Modal (PR Non-Trade Add New Item Style) */}
            {showEmpModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl space-y-5">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h3 className="text-base font-bold text-slate-900">
                                {editingEmpIndex !== null ? 'Edit Employee Checklist' : 'Add New Employee'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowEmpModal(false)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Nama Pekerja <span className="text-red-500">*</span>
                                </label>
                                {contractorEmployees.length > 0 ? (
                                    <select
                                        value={empDraft.nama_pekerja}
                                        onChange={(e) => {
                                            const selectedName = e.target.value;
                                            const match = contractorEmployees.find((ce) => ce.display_name === selectedName);
                                            setEmpDraft((p) => ({
                                                ...p,
                                                nama_pekerja: selectedName,
                                                nrp: match ? match.employee_id : p.nrp,
                                            }));
                                        }}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none bg-white"
                                    >
                                        <option value="">Pilih Nama Pekerja</option>
                                        {empDraft.nama_pekerja &&
                                            !contractorEmployees.some((ce) => ce.display_name === empDraft.nama_pekerja) && (
                                                <option value={empDraft.nama_pekerja}>{empDraft.nama_pekerja}</option>
                                            )}
                                        {contractorEmployees.map((ce) => (
                                            <option key={ce.id} value={ce.display_name}>
                                                {ce.display_name} ({ce.employee_id})
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <input
                                        type="text"
                                        value={empDraft.nama_pekerja}
                                        onChange={(e) => setEmpDraft((p) => ({ ...p, nama_pekerja: e.target.value }))}
                                        placeholder="Nama lengkap pekerja"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                                    />
                                )}
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    NRP <span className="text-red-500">*</span>
                                </label>
                                {contractorEmployees.length > 0 ? (
                                    <select
                                        value={empDraft.nrp}
                                        onChange={(e) => {
                                            const selectedNrp = e.target.value;
                                            const match = contractorEmployees.find(
                                                (ce) =>
                                                    ce.employee_id === selectedNrp &&
                                                    (!empDraft.nama_pekerja || ce.display_name === empDraft.nama_pekerja)
                                            ) || contractorEmployees.find((ce) => ce.employee_id === selectedNrp);
                                            setEmpDraft((p) => ({
                                                ...p,
                                                nrp: selectedNrp,
                                                nama_pekerja: match ? match.display_name : p.nama_pekerja,
                                            }));
                                        }}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none bg-white"
                                    >
                                        <option value="">Pilih NRP</option>
                                        {empDraft.nrp &&
                                            !contractorEmployees.some((ce) => ce.employee_id === empDraft.nrp) && (
                                                <option value={empDraft.nrp}>{empDraft.nrp}</option>
                                            )}
                                        {contractorEmployees.map((ce) => (
                                            <option key={ce.id} value={ce.employee_id}>
                                                {ce.employee_id} - {ce.display_name}
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <input
                                        type="text"
                                        value={empDraft.nrp}
                                        onChange={(e) => setEmpDraft((p) => ({ ...p, nrp: e.target.value }))}
                                        placeholder="Contoh: 50031"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                                    />
                                )}
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Hasil MCU <span className="text-red-500">*</span>
                                </label>
                                <select
                                    value={empDraft.hasil_mcu}
                                    onChange={(e) => setEmpDraft((p) => ({ ...p, hasil_mcu: e.target.value }))}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                                >
                                    <option value="Sehat">Sehat</option>
                                    <option value="Tidak Sehat">Tidak Sehat</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Hasil Training (GMP & K3L) <span className="text-red-500">*</span>
                                </label>
                                <select
                                    value={empDraft.hasil_training}
                                    onChange={(e) => setEmpDraft((p) => ({ ...p, hasil_training: e.target.value }))}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                                >
                                    <option value="Lulus">Lulus</option>
                                    <option value="Tidak Lulus">Tidak Lulus</option>
                                </select>
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    No. Loker Sepatu Sanitas <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={empDraft.no_loker}
                                    onChange={(e) => setEmpDraft((p) => ({ ...p, no_loker: e.target.value }))}
                                    placeholder="Nomor loker"
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Tanggal Loker Mulai Digunakan <span className="text-red-500">*</span>
                                </label>
                                <DateTimePicker
                                    value={empDraft.loker_start_date}
                                    onChange={(val) => setEmpDraft((p) => ({ ...p, loker_start_date: val }))}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Tanggal Loker Selesai Digunakan <span className="text-red-500">*</span>
                                </label>
                                <DateTimePicker
                                    value={empDraft.loker_end_date}
                                    onChange={(val) => setEmpDraft((p) => ({ ...p, loker_end_date: val }))}
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                            <button
                                type="button"
                                onClick={() => setShowEmpModal(false)}
                                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={saveEmployeeModal}
                                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                                {editingEmpIndex !== null ? 'Simpan Perubahan' : 'Tambahkan Pekerja'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
