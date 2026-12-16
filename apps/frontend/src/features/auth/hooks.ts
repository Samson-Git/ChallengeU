import { useQuery } from '@tanstack/react-query';
import { fetchDemoAccounts } from './api';

export const useDemoAccounts = () =>
  useQuery({ queryKey: ['auth', 'demo-accounts'], queryFn: fetchDemoAccounts, staleTime: 5 * 60_000 });
