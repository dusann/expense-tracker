import { parseIps, SUPPORT_IPS } from '../ips';

it('reads the support payment', () => {
  expect(parseIps(SUPPORT_IPS)).toEqual({
    account: '160-5400101500515-24',
    recipient: 'Dusan Nikolic',
    currency: 'RSD',
    amountMinor: 20000,
  });
});

it('allows a payment without an amount, and refuses other texts', () => {
  expect(parseIps('K:PR|V:01|C:1|R:160000000000000000|N:Someone|SF:289')?.amountMinor).toBeNull();
  expect(parseIps('K:PR|V:01|C:1|R:1600|N:Someone')).toBeNull();
  expect(parseIps('https://example.com')).toBeNull();
});
