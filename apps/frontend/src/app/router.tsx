import { Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage } from '../features/auth';
import { CoachAvailabilityPage } from '../features/availability';
import { BookSessionPage, CoachSessionsPage, MySessionsPage } from '../features/bookings';
import { EnrollmentPage } from '../features/enrollment';
import { NotificationsPage } from '../features/notifications';
import { HOME_PATH, RequireAuth, RequireRole, useAuth } from '../shared/auth';
import { AppLayout } from './layout';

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
          <Route path="/book" element={<BookSessionPage />} />
          <Route path="/sessions" element={<MySessionsPage />} />
        </Route>

        <Route element={<RequireRole roles={['COACH']} />}>
          <Route path="/coach/availability" element={<CoachAvailabilityPage />} />
          <Route path="/coach/sessions" element={<CoachSessionsPage />} />
        </Route>

        <Route element={<RequireRole roles={['ENROLLMENT_STAFF']} />}>
          <Route path="/enrollment" element={<EnrollmentPage />} />
        </Route>

        <Route path="/notifications" element={<NotificationsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
