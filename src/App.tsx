import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Providers
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ProjectProvider } from './context/ProjectContext';

// Layout
import { AppShell } from './components/layout/AppShell';

// Auth Pages
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';

// Feature Pages
import { DashboardPage } from './features/dashboard/DashboardPage';
import { ProjectListPage } from './features/projects/ProjectListPage';
import { ProjectDetailPage } from './features/projects/ProjectDetailPage';
import { TargetListPage } from './features/targets/TargetListPage';
import { SecurityTestCatalogPage } from './features/security-tests/SecurityTestCatalogPage';
import { SecurityTestRunnerPage } from './features/security-tests/SecurityTestRunnerPage';
import { TestRunListPage } from './features/test-runs/TestRunListPage';
import { TestRunDetailPage } from './features/test-runs/TestRunDetailPage';
import { FindingListPage } from './features/findings/FindingListPage';
import { FindingDetailPage } from './features/findings/FindingDetailPage';
import { ReportListPage } from './features/reports/ReportListPage';
import { ReportDetailPage } from './features/reports/ReportDetailPage';
import { EvidenceFilesPage } from './features/files/EvidenceFilesPage';
import { AuditLogPage } from './features/audit/AuditLogPage';
import { ProfileSettingsPage } from './features/profile/ProfileSettingsPage';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ProjectProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Authentication Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Protected Application Routes */}
              <Route element={<AppShell />}>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/projects" element={<ProjectListPage />} />
                <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
                <Route path="/targets" element={<TargetListPage />} />
                <Route path="/security-tests" element={<SecurityTestCatalogPage />} />
                <Route path="/test-runner" element={<SecurityTestRunnerPage />} />
                <Route path="/test-runs" element={<TestRunListPage />} />
                <Route path="/test-runs/:runId" element={<TestRunDetailPage />} />
                <Route path="/findings" element={<FindingListPage />} />
                <Route path="/findings/:findingId" element={<FindingDetailPage />} />
                <Route path="/reports" element={<ReportListPage />} />
                <Route path="/reports/:reportId" element={<ReportDetailPage />} />
                <Route path="/files" element={<EvidenceFilesPage />} />
                <Route path="/audit-logs" element={<AuditLogPage />} />
                <Route path="/profile" element={<ProfileSettingsPage />} />
                <Route path="/settings" element={<ProfileSettingsPage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </ProjectProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
