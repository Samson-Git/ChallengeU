import { AppProviders } from './providers';
import { AppRoutes } from './router';

/** Composition only: providers + routes. BrowserRouter lives in main.tsx. */
export function App() {
  return (
    <AppProviders>
      <AppRoutes />
    </AppProviders>
  );
}

export default App;
