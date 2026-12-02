// F13: the ♥ on Overview opens the donation dialog: QR code and the same payment as text.
import { screen, within } from '@testing-library/react';

import { renderApp, setupDb } from '@/test/renderApp';

beforeEach(async () => {
  await setupDb();
});

it('opens Support the app with the IPS code and the account', async () => {
  const { user } = renderApp('/');
  await user.click(screen.getByRole('button', { name: 'Support the app' }));
  const dialog = screen.getByRole('dialog', { name: 'Support the app' });
  expect(
    within(dialog).getByRole('img', { name: 'NBS IPS QR code: donate 200 RSD' }),
  ).toBeVisible();
  expect(within(dialog).getByText('160-5400101500515-24')).toBeInTheDocument();
  expect(within(dialog).getByText('Dusan Nikolic')).toBeInTheDocument();
  expect(within(dialog).getByText('200 RSD')).toBeInTheDocument();
});
