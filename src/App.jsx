import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import BrandMark from './components/BrandMark.jsx';
import { ToastProvider } from './components/ToastProvider.jsx';
import LandingPage from './pages/LandingPage.jsx';
import WorkspacePage from './pages/WorkspacePage.jsx';

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F6] px-4 text-center">
      <BrandMark size={36} />
      <h1 className="font-editorial mt-4 text-3xl text-[#1C1917]">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-[#57534E]">
        The page you requested does not exist. Jump back to the landing page or open the CRM workspace.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          to="/"
          className="rounded-lg border border-[#E7E5E0] bg-white px-4 py-2 text-sm font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
        >
          Public Site
        </Link>
        <Link
          to="/workspace"
          className="rounded-lg bg-[#065F46] px-4 py-2 text-sm font-semibold text-white hover:bg-[#047857]"
        >
          Open Workspace
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/workspace" element={<WorkspacePage />} />
          <Route path="/admin" element={<WorkspacePage />} />
          <Route path="/admin.html" element={<Navigate to="/workspace" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
