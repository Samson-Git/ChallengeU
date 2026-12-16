import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../shared/auth';
import { Badge, Button, cx } from '../shared/ui';
import { NAVIGATION, ROLE_LABEL } from './navigation';

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null; // RequireAuth guarantees a user

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <span className="text-lg font-bold text-indigo-700">ChallengeU</span>
          <nav aria-label="Main" className="flex flex-1 flex-wrap gap-1">
            {NAVIGATION[user.role].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cx(
                    'rounded-md px-3 py-1.5 text-sm font-medium',
                    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <div className="text-right">
              <p className="font-medium text-slate-900">
                {user.name} <Badge tone="info">{ROLE_LABEL[user.role]}</Badge>
              </p>
              <p className="text-xs text-slate-500">{user.timezone}</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                logout();
                navigate('/login', { replace: true });
              }}
            >
              Log out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
