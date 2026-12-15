import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider } from 'antd';
import frFR from 'antd/locale/fr_FR';
import enUS from 'antd/locale/en_US';
import { useTranslation } from 'react-i18next';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { queryClient } from './lib/queryClient';
import { DashboardLayout } from './layouts/DashboardLayout';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';
import { RolesManagement } from './pages/RolesManagement';
import { UsersManagement } from './pages/UsersManagement';
import { EcclesiasticalUnitsManagement } from './pages/EcclesiasticalUnitsManagement';
import { CelebrationsManagement } from './pages/CelebrationsManagement';
import { ActivitiesManagement } from './pages/ActivitiesManagement';
import { AnnouncementsManagement } from './pages/AnnouncementsManagement';
import { ConfessionsManagement } from './pages/ConfessionsManagement';
import { HolyPlacesManagement } from './pages/HolyPlacesManagement';
import { SacredObjectsManagement } from './pages/SacredObjectsManagement';
import { LanguagesManagement } from './pages/LanguagesManagement';
import { ReadingsManagement } from './pages/ReadingsManagement';
import { SubscriptionsManagement } from './pages/SubscriptionsManagement';
import { QrCodes } from './pages/QrCodes';
import { AuditLog } from './pages/AuditLog';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthChecker } from './components/AuthChecker';

const THEME = { token: { colorPrimary: '#4f46e5' } };

function ComingSoon({ nameKey }: { nameKey: string }) {
  const { t } = useTranslation();
  return <div className="text-2xl font-bold">{t('common.comingSoon', { name: t(nameKey) })}</div>;
}

/** Keeps Ant Design's locale in sync with the UI language and refetches localized data on switch. */
function LocalizedConfig({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage === 'en' ? 'en' : 'fr';
  const previous = useRef(lang);
  const locale = lang === 'en' ? enUS : frFR;
  useEffect(() => {
    if (previous.current !== lang) {
      previous.current = lang;
      queryClient.invalidateQueries();
    }
    // Static message/Modal.confirm render outside the tree: give them the same locale & theme.
    ConfigProvider.config({
      holderRender: (node) => (
        <ConfigProvider locale={locale} theme={THEME}>
          {node}
        </ConfigProvider>
      ),
    });
  }, [lang, locale]);
  return (
    <ConfigProvider locale={locale} theme={THEME}>
      {children}
    </ConfigProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LocalizedConfig>
      <BrowserRouter>
        <AuthChecker />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Dashboard />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <UsersManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/roles"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <RolesManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/ecclesiastical-units"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <EcclesiasticalUnitsManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/celebrations"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <CelebrationsManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/activities"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <ActivitiesManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/announcements"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <AnnouncementsManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/confessions"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <ConfessionsManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/holy-places"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <HolyPlacesManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/sacred-objects"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <SacredObjectsManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/languages"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <LanguagesManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/readings"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <ReadingsManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/subscriptions"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <SubscriptionsManagement />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/qr-codes"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <QrCodes />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/audit"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <AuditLog />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/events"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <ComingSoon nameKey="nav.events" />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/masses"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <ComingSoon nameKey="nav.celebrations" />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/ministries"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <ComingSoon nameKey="nav.ministries" />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/donations"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <ComingSoon nameKey="nav.donations" />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <ComingSoon nameKey="nav.settings" />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          {/* Catch all route - redirect to dashboard or login */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </LocalizedConfig>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

export default App;
