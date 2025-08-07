const User = require('../../models/User');
const bcrypt = require('bcryptjs');

jest.mock('bcryptjs', () => ({
  compare: jest.fn(),
  hash: jest.fn((password, salt) => Promise.resolve('hashedPassword123'))
}));

describe('User Model - password matching', () => {
  beforeEach(() => {
    bcrypt.compare.mockReset();
    bcrypt.hash.mockReset();
  });

  it('should return true for a correct password', async () => {
    bcrypt.compare.mockImplementation((enteredPassword, hashedPassword) =>
      Promise.resolve(enteredPassword === 'password123' && hashedPassword === 'someHashedPassword')
    );
    const user = {
      password: 'someHashedPassword',
      matchPassword: User.schema.methods.matchPassword
    };
    const isMatch = await user.matchPassword('password123');
    expect(isMatch).toBe(true);
    expect(bcrypt.compare).toHaveBeenCalledWith('password123', 'someHashedPassword');
  });

  it('should return false for an incorrect password', async () => {
    bcrypt.compare.mockImplementation(() => Promise.resolve(false));
    const user = {
      password: 'someHashedPassword',
      matchPassword: User.schema.methods.matchPassword
    };
    const isMatch = await user.matchPassword('wrongpassword');
    expect(isMatch).toBe(false);
    expect(bcrypt.compare).toHaveBeenCalledWith('wrongpassword', 'someHashedPassword');
  });
});
