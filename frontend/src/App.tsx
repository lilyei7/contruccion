import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DashboardLayout } from './layouts/DashboardLayout';
import { Dashboard } from './pages/Dashboard';
import { Projects } from './pages/Projects';
import { Login } from './pages/Login';
import { ProjectDetails } from './pages/ProjectDetails';
import { ProjectOverview } from './pages/project/Overview';
import { ProjectBudget } from './pages/project/Budget';
import { ProjectExpenses } from './pages/project/Expenses';
import { Documents } from './pages/Documents';
import { Contractors } from './pages/Contractors';
import { Progress } from './pages/Progress';
import { Users } from './pages/Users';
import { Notifications } from './pages/Notifications';
import { Audit } from './pages/Audit';
import { Catalog } from './pages/Catalog';

const queryClient = new QueryClient();

// ProtectedRoute component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/" element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Dashboard />} />
            <Route path="projects" element={<Projects />} />
            
            {/* Project Details Routes */}
            <Route path="projects/:id" element={<ProjectDetails />}>
              <Route index element={<ProjectOverview />} />
              <Route path="budget" element={<ProjectBudget />} />
              <Route path="expenses" element={<ProjectExpenses />} />
              <Route path="documents" element={<div className="p-4">Documentos del Proyecto (En construcción)</div>} />
              <Route path="contractors" element={<div className="p-4">Contratistas (En construcción)</div>} />
            </Route>

            {/* Global Routes */}
            <Route path="documents" element={<Documents />} />
            <Route path="contractors" element={<Contractors />} />
            <Route path="progress" element={<Progress />} />
            <Route path="users" element={<Users />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="audit" element={<Audit />} />
            <Route path="catalog" element={<Catalog />} />
            <Route path="settings" element={<div className="p-4">Configuración (En construcción)</div>} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
