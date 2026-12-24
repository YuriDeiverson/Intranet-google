import React from 'react';
import { IntranetProvider, useIntranet } from './context/IntranetContext';
import { PortalLayout } from './components/layout/PortalLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { ToastContainer } from './components/shared/ToastContainer';

import { PortalHome } from './components/portal/PortalHome';
import { MuralPage } from './components/portal/MuralPage';
import { SocialFeedPage } from './components/portal/SocialFeedPage';
import { ProfilePage } from './components/portal/ProfilePage';
import { DirectoryPage } from './components/portal/DirectoryPage';
import { DocumentsPage } from './components/portal/DocumentsPage';
import { AgendaPage } from './components/portal/AgendaPage';
import { CampaignsPage } from './components/portal/CampaignsPage';
import { SystemsPage } from './components/portal/SystemsPage';
import { ManagerAreaPage } from './components/portal/ManagerAreaPage';
import { MessagesPage } from './components/portal/MessagesPage';

import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminPublications } from './components/admin/AdminPublications';
import { AdminHomepageBuilder } from './components/admin/AdminHomepageBuilder';
import { AdminBanners } from './components/admin/AdminBanners';
import { AdminDocuments } from './components/admin/AdminDocuments';
import { AdminEmployees } from './components/admin/AdminEmployees';
import { AdminEvents } from './components/admin/AdminEvents';
import { AdminCampaigns } from './components/admin/AdminCampaigns';
import { AdminSystems } from './components/admin/AdminSystems';
import { AdminSettings } from './components/admin/AdminSettings';
import { AdminReports } from './components/admin/AdminReports';
import { AdminAudit } from './components/admin/AdminAudit';
import { LoginPage } from './components/auth/LoginPage';
import { CommandPalette } from './components/shared/CommandPalette';

const IntranetShell: React.FC = () => {
  const {
    workspace,
    portalPage,
    adminPage,
    isAuthenticated,
    activationPreviewToken,
    clearActivationPreview,
  } = useIntranet();

  const [urlActivationToken, setUrlActivationToken] = React.useState<string | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('ativar');
    } catch {
      return null;
    }
  });

  const activeToken = activationPreviewToken || urlActivationToken;

  const handleClearActivation = React.useCallback(() => {
    setUrlActivationToken(null);
    clearActivationPreview();
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('ativar')) {
        url.searchParams.delete('ativar');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      // Ignore history errors
    }
  }, [clearActivationPreview]);

  if (!isAuthenticated || activeToken) {
    return (
      <LoginPage
        activationToken={activeToken}
        onClearActivationToken={handleClearActivation}
      />
    );
  }

  if (workspace === 'admin') {
    const renderAdminPage = () => {
      switch (adminPage) {
        case 'dashboard':
          return <AdminDashboard />;
        case 'publicacoes':
          return <AdminPublications />;
        case 'personalizacao':
          return <AdminHomepageBuilder />;
        case 'banners':
          return <AdminBanners />;
        case 'documentos':
          return <AdminDocuments />;
        case 'colaboradores':
          return <AdminEmployees />;
        case 'eventos':
          return <AdminEvents />;
        case 'campanhas':
          return <AdminCampaigns />;
        case 'sistemas':
          return <AdminSystems />;
        case 'configuracoes':
          return <AdminSettings />;
        case 'relatorios':
          return <AdminReports />;
        case 'auditoria':
          return <AdminAudit />;
        default:
          return <AdminDashboard />;
      }
    };

    return (
      <AdminLayout>
        {renderAdminPage()}
      </AdminLayout>
    );
  }

  const renderPortalPage = () => {
    switch (portalPage) {
      case 'inicio':
        return <PortalHome />;
      case 'mural':
        return <MuralPage />;
      case 'social':
        return <SocialFeedPage />;
      case 'documentos':
        return <DocumentsPage />;
      case 'agenda':
        return <AgendaPage />;
      case 'colaboradores':
        return <DirectoryPage />;
      case 'campanhas':
        return <CampaignsPage />;
      case 'sistemas':
        return <SystemsPage />;
      case 'gestor':
        return <ManagerAreaPage />;
      case 'mensagens':
        return <MessagesPage />;
      case 'perfil':
        return <ProfilePage />;
      default:
        return <PortalHome />;
    }
  };

  return (
    <PortalLayout>
      {renderPortalPage()}
    </PortalLayout>
  );
};

export default function App() {
  return (
    <IntranetProvider>
      <IntranetShell />
      <ToastContainer />
      <CommandPalette />
    </IntranetProvider>
  );
}
