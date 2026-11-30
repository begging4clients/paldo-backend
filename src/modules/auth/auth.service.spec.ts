import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';

type Args = ConstructorParameters<typeof AuthService>;

describe('AuthService.login', () => {
  let password_hash: string;
  const findOne = jest.fn();
  const unused = {} as never;
  const service = new AuthService(
    unused,
    unused,
    unused,
    unused,
    { findOne } as unknown as Args[4],
    unused,
  );

  beforeAll(async () => {
    password_hash = await bcrypt.hash('Correct123', 4);
  });

  const login = (password: string) =>
    service.login({ identity: 'alex', password }, {});

  it('rejects an unknown user', async () => {
    findOne.mockResolvedValue(null);
    await expect(login('Correct123')).rejects.toMatchObject({
      status: 401,
      response: { code: 'INVALID_CREDENTIALS' },
    });
  });

  it('rejects a wrong password', async () => {
    findOne.mockResolvedValue({ password_hash, status: 'active' });
    await expect(login('Wrong1234')).rejects.toMatchObject({
      status: 401,
      response: { code: 'INVALID_CREDENTIALS' },
    });
  });

  it('blocks a locked account', async () => {
    findOne.mockResolvedValue({ password_hash, status: 'locked' });
    await expect(login('Correct123')).rejects.toMatchObject({
      status: 423,
      response: { code: 'ACCOUNT_LOCKED' },
    });
  });
});
