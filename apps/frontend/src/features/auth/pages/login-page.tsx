import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import type { DemoAccountDto, Role } from '@challengeu/contracts';
import { HOME_PATH, useAuth } from '../../../shared/auth';
import { Button, Card, EmptyState, ErrorAlert, Spinner } from '../../../shared/ui';
import { useDemoAccounts } from '../hooks';

const ROLE_GROUPS: ReadonlyArray<{ role: Role; title: string }> = [
  { role: 'STUDENT', title: 'Students' },
  { role: 'COACH', title: 'Coaches' },
  { role: 'ENROLLMENT_STAFF', title: 'Enrollment team' },
];

/** Passwordless demo login: pick a demo account or type a registered email. */
export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const demoAccounts = useDemoAccounts();
  const [email, setEmail] = useState('');

  const loginMutation = useMutation({
    mutationFn: (accountEmail: string) => login(accountEmail),
    onSuccess: (loggedIn) => navigate(HOME_PATH[loggedIn.role], { replace: true }),
  });

  if (user && !loginMutation.isPending) return <Navigate to={HOME_PATH[user.role]} replace />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (email.trim()) loginMutation.mutate(email.trim());
  };
  const pendingEmail = loginMutation.isPending ? loginMutation.variables : undefined;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-900">ChallengeU</h1>
      <p className="mt-1 text-slate-600">Book coaching sessions. Choose a demo account to log in.</p>

      <ErrorAlert error={loginMutation.error} title="Could not log in" className="mt-6" />

      <div className="mt-6">
        {demoAccounts.isPending && <Spinner label="Loading demo accounts" />}
        <ErrorAlert error={demoAccounts.error} title="Could not load the demo accounts" />
        {demoAccounts.data?.length === 0 && <EmptyState title="No demo accounts" description="Run npm run db:seed." />}
        {demoAccounts.data &&
          ROLE_GROUPS.map(({ role, title }) => {
            const accounts = demoAccounts.data.filter((account) => account.role === role);
            if (accounts.length === 0) return null;
            return (
              <section key={role} className="mb-6" aria-labelledby={`group-${role}`}>
                <h2 id={`group-${role}`} className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                  {title}
                </h2>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {accounts.map((account) => (
                    <li key={account.email}>
                      <AccountCard
                        account={account}
                        pending={pendingEmail === account.email}
                        disabled={loginMutation.isPending}
                        onSelect={() => loginMutation.mutate(account.email)}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
      </div>

      <Card className="mt-4 max-w-md">
        <form onSubmit={submit} className="flex flex-col gap-2">
          <label htmlFor="login-email" className="text-sm font-medium text-slate-700">
            Or log in with an email
          </label>
          <div className="flex gap-2">
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@challengeu.test"
              className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <Button type="submit" loading={loginMutation.isPending && pendingEmail === email.trim()}>
              Log in
            </Button>
          </div>
        </form>
      </Card>
    </main>
  );
}

function AccountCard(props: { account: DemoAccountDto; pending: boolean; disabled: boolean; onSelect: () => void }) {
  const { account, pending, disabled, onSelect } = props;
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-label={`Log in as ${account.name}`}
      className="w-full rounded-lg border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-indigo-400 hover:shadow disabled:opacity-60"
    >
      <p className="font-medium text-slate-900">{account.name}</p>
      <p className="text-sm text-slate-600">{account.email}</p>
      <p className="mt-1 text-xs text-slate-500">{account.timezone}</p>
      {pending && <Spinner label="Logging in" className="mt-2" />}
    </button>
  );
}
