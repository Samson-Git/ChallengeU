import type { DemoAccountDto } from '@challengeu/contracts';
import { apiFetch } from '../../shared/api';

export const fetchDemoAccounts = () => apiFetch<DemoAccountDto[]>('/auth/demo-accounts');
