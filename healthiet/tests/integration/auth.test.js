const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../server');
const User = require('../../models/User');

beforeAll(async () => {
  process.env.MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://localhost:27017/healthiet_test_db';
  await mongoose.disconnect(); // Ensure previous connections are closed
  await mongoose.connect(process.env.MONGO_URI, {
    // useNewUrlParser and useUnifiedTopology are not required in Mongoose 6+
  });
});

afterEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Auth API - User Registration', () => {
  it('should register a new user successfully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'testuser@example.com',
        password: 'password123'
      });

    expect(res.statusCode).toEqual(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toHaveProperty('email', 'testuser@example.com');
    expect(res.body.user).toHaveProperty('role', 'Mentee');

    const user = await User.findOne({ email: 'testuser@example.com' });
    expect(user).toBeDefined();
    expect(user.email).toEqual('testuser@example.com');
  });

  it('should return 400 if email already exists', async () => {
    await User.create({ email: 'existing@example.com', password: 'password123' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'existing@example.com',
        password: 'newpassword'
      });

    expect(res.statusCode).toEqual(400);
    expect(res.body).toHaveProperty('message', 'Email already registered.');
  });

  it('should return 400 if email or password is missing', async () => {
    const res1 = await request(app)
      .post('/api/auth/register')
      .send({ email: 'no_password@example.com' });
    expect(res1.statusCode).toEqual(400);
    expect(res1.body).toHaveProperty('message', 'Email and password are required.');

    const res2 = await request(app)
      .post('/api/auth/register')
      .send({ password: 'no_email' });
    expect(res2.statusCode).toEqual(400);
    expect(res2.body).toHaveProperty('message', 'Email and password are required.');
  });
});
