// Phone-sized window: the sidebar gives way to the Android app's layout (tab bar with the round +,
// floating Scan receipt button). jsdom has no layout, so the window size is faked with matchMedia.
import { screen, within } from '@testing-library/react';

import { renderApp, setupDb } from '@/test/renderApp';

function fakeWindow(phone: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: phone,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
}

beforeEach(async () => {
  await setupDb();
});

afterEach(() => {
  // @ts-expect-error jsdom has no matchMedia; remove the fake again.
  delete window.matchMedia;
});

it('shows the tab bar, round Add and camera button on a phone', async () => {
  fakeWindow(true);
  const { user } = renderApp('/entries');
  expect(screen.queryByRole('complementary')).not.toBeInTheDocument();

  const tabs = screen.getByRole('navigation', { name: 'Main' });
  expect(
    within(tabs)
      .getAllByRole('link')
      .map((l) => l.textContent),
  ).toEqual(['Overview', 'History', 'Entries', 'Settings']);
  expect(within(tabs).getByRole('link', { name: 'Entries' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  await user.click(within(tabs).getByRole('button', { name: 'Add expense' }));
  expect(screen.getByRole('dialog', { name: 'New expense' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Close' }));

  await user.click(screen.getByRole('button', { name: 'Scan receipt' }));
  expect(screen.getByRole('dialog', { name: 'Scan receipt' })).toBeInTheDocument();
});

it('keeps Settings selected on the pages it links to', () => {
  fakeWindow(true);
  renderApp('/recurring');
  const tabs = screen.getByRole('navigation', { name: 'Main' });
  expect(within(tabs).getByRole('link', { name: 'Settings' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

it('keeps the sidebar on a desktop window', () => {
  fakeWindow(false);
  renderApp('/');
  expect(screen.getByRole('complementary')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Trips' })).toBeInTheDocument();
});
