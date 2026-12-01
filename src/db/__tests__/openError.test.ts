import { describeOpenError } from '../openError';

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
    expect(describeOpenError(error, true).title).toBe('Already open in another tab');
  });

  it('shows anything else as is', () => {
    expect(describeOpenError(new Error('disk full'))).toEqual({
      title: 'Could not open the database',
      message: 'disk full',
    });
  });
});
