// Register the jest-dom matchers here rather than through '@testing-library/jest-dom/vitest':
// that file lives in node_modules, so Node caches it once per worker and the matchers were
// missing on the fresh `expect` of later isolated test files (order-dependent "Invalid Chai property").
// This setup file belongs to the project, so Vitest re-runs it for every test file.
import type {} from '@testing-library/jest-dom/vitest';
import * as matchers from '@testing-library/jest-dom/matchers';
import { expect } from 'vitest';

expect.extend(matchers);
