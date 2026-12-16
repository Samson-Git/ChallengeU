import { Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage } from '../features/auth';
import { HOME_PATH, RequireAuth, RequireRole, useAuth } from '../shared/auth';
import { AppLayout } from './layout';
import { PlaceholderPage } from './placeholder-page';

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? HOME_PATH[user.role] : '/login'} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<HomeRedirect />} />

        <Route element={<RequireRole roles={['STUDENT']} />}>
          <Route path="/book" element={<PlaceholderPage title="Book a session" />} />
          <Route path="/sessions" element={<PlaceholderPage title="My sessions" />} />
        </Route>

        <Route element={<RequireRole roles={['COACH']} />}>
          <Route path="/coach/availability" element={<PlaceholderPage title="My availability" />} />
          <Route path="/coach/sessions" element={<PlaceholderPage title="My sessions" />} />
        </Route>

        <Route element={<RequireRole roles={['ENROLLMENT_STAFF']} />}>
          <Route path="/enrollment" element={<PlaceholderPage title="Students" />} />
        </Route>

        <Route path="/notifications" element={<PlaceholderPage title="Notifications" />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
