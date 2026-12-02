import { describeOpenError, isLockedByAnotherTab, TabReleasedError } from '../openError';

describe('describeOpenError', () => {
  it('explains missing isolation headers on web', () => {
    expect(describeOpenError(new Error('Failed to run the query'), false).title).toBe(
      'This site can’t store data yet',
    );
  });

  it('explains a second tab holding the database', () => {
    const error = new Error(
      "Failed to execute 'createSyncAccessHandle' on 'FileSystemFileHandle': Access Handles cannot be created",
    );
    expect(isLockedByAnotherTab(error)).toBe(true);
    expect(describeOpenError(error, true)).toMatchObject({
      title: 'Already open in another tab',
      otherTab: true,
    });
  });

  it('explains a tab that handed the database to another one', () => {
    expect(describeOpenError(new TabReleasedError(), true)).toMatchObject({
      title: 'Open in another tab',
      otherTab: true,
    });
  });

  it('shows anything else as is', () => {
    expect(isLockedByAnotherTab(new Error('disk full'))).toBe(false);
    expect(describeOpenError(new Error('disk full'))).toEqual({
      title: 'Could not open the database',
      message: 'disk full',
      otherTab: false,
    });
  });
});
