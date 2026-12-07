import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PRTradeForm } from '../components/organisms/PRTradeForm';

export const PRTradeFormPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();

    return (
        <div className="max-w-6xl mx-auto py-6 px-4 space-y-6 font-poppins">
            {/* Header / Banner */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 text-slate-800 p-6 rounded-2xl shadow-md border border-slate-200">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-white bg-indigo-600">
                        <Store size={24} />
                    </div>
                    <div>
                        <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                            {id ? 'Edit PR Trade Form' : 'PR Trade Form'}
                        </h1>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-semibold border border-slate-700 transition-colors w-fit cursor-pointer"
                >
                    <ArrowLeft size={18} />
                    Back
                </button>
            </div>

            <PRTradeForm user={user} prId={id} onBack={() => navigate(-1)} />
        </div>
    );
};
