import Token from '#src/models/token.js';

test('stub test', () => {
  const token: Token = {
    eveAccessToken: 'some-eve-access-token',
    eveRefreshToken: 'some-eve-refresh-token',
    iskprinterAccessToken: 'some-iskprinter-access-token',
    iskprinterRefreshToken: 'some-iskprinter-refresh-token',
  };
  expect(token).toBeTruthy();
});
