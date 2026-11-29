import { Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import TopBar from './components/TopBar';
import { UiProvider, useUi } from './components/UiProvider';
import ContactPage from './pages/ContactPage';
import Contacts from './pages/Contacts';
import DealPage from './pages/DealPage';
import Deals from './pages/Deals';
import OrganizationPage from './pages/OrganizationPage';
import Organizations from './pages/Organizations';
import Dashboard from './pages/Dashboard';
import Pipeline from './pages/Pipeline';
import Placeholder from './pages/Placeholder';

function Shell() {
  const ui = useUi();
  return (
    <>
      <TopBar onAddDeal={() => ui.openForm({ kind: 'deal' })} />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/organizations" element={<Organizations />} />
        <Route path="/organizations/:id" element={<OrganizationPage />} />
        <Route path="/contacts" element={<Contacts />} />
        <Route path="/contacts/:id" element={<ContactPage />} />
        <Route path="/deals" element={<Deals />} />
        <Route path="/deals/:id" element={<DealPage />} />
        <Route path="/pipeline" element={<Pipeline />} />
        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <UiProvider>
        <Shell />
      </UiProvider>
    </ToastProvider>
  );
}
