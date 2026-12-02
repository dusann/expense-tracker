// jest-expo stubs native modules; back expo-crypto's UUIDs with Node's implementation.
jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<{ randomUUID: () => string }>('crypto').randomUUID(),
}));
