import { render, screen } from '@testing-library/react';

import App from './app';

describe('App', () => {
  it('should display the ChallengeU title', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: 'ChallengeU' }),
    ).toBeInTheDocument();
  });
});
