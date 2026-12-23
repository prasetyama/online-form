import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AuthGuard, NonApproverGuard } from './components/organisms/AuthGuard';
import { MainLayout } from './components/organisms/MainLayout';
import { PRNonTradeListPage } from './pages/PRNonTradeListPage';
import { PRNonTradeFormPage } from './pages/PRNonTradeFormPage';
import { PRDetailPage } from './pages/PRDetailPage';
import { FormDirectoryPage } from './pages/FormDirectoryPage';
import { PikListPage } from './pages/PikListPage';
import { PikFormPage } from './pages/PikFormPage';

const AppRoutes = () => {
    return (
        <Routes>
            <Route
                path="/"
                element={
                    <AuthGuard>
                        <MainLayout />
                    </AuthGuard>
                }
            >
                {/* Portal Homepage: Form Directory */}
                <Route index element={<FormDirectoryPage />} />

                {/* PR Non-Trade List & Form (aw_pr_non_trade) */}
                <Route path="pr-non-trade" element={<PRNonTradeListPage />} />

                {/* Form PIK List (aw_form_submission) */}
                <Route path="pik" element={<PikListPage />} />

                {/* Create & Edit Form (Non-Approver Only) */}
                <Route element={<NonApproverGuard />}>
                    <Route path="create" element={<PRNonTradeFormPage />} />
                    <Route path="pr-non-trade/create" element={<PRNonTradeFormPage />} />
                    <Route path="pr/create" element={<PRNonTradeFormPage />} />

                    <Route path=":id/edit" element={<PRNonTradeFormPage />} />
                    <Route path="pr-non-trade/:id/edit" element={<PRNonTradeFormPage />} />
                    <Route path="pr/:id/edit" element={<PRNonTradeFormPage />} />

                    <Route path="pik/create" element={<PikFormPage />} />
                    <Route path="pik/:id/edit" element={<PikFormPage />} />
                </Route>

                {/* Detail View */}
                <Route path="detail/:id" element={<PRDetailPage />} />
                <Route path="pr-non-trade/:id" element={<PRDetailPage />} />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
        </Routes>
    );
};

export default function App() {
    return (
        <ToastProvider>
            <AuthProvider>
                <AppRoutes />
            </AuthProvider>
        </ToastProvider>
    );
}
