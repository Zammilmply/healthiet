const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../server');

describe('E2E: App Functions', () => {
  let server;
  let token;

  beforeAll(async (done) => {
    // Use a test database
    process.env.MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://localhost:27017/healthiet_e2e_test';
    await mongoose.disconnect();
    await mongoose.connect(process.env.MONGO_URI, {});
    server = app.listen(4000, done);
  });

  afterAll(async (done) => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
    server.close(done);
  });

  it('should register a new user', async () => {
    const res = await request(server)
      .post('/api/auth/register')
      .send({ email: 'e2euser@example.com', password: 'Test1234!' });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('user');
  });

  it('should not register with existing email', async () => {
    const res = await request(server)
      .post('/api/auth/register')
      .send({ email: 'e2euser@example.com', password: 'Test1234!' });
    expect(res.statusCode).toBe(400);
  });

  it('should login with correct credentials', async () => {
    const res = await request(server)
      .post('/api/auth/login')
      .send({ email: 'e2euser@example.com', password: 'Test1234!' });
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token');
    token = res.body.token;
  });

  it('should not login with wrong credentials', async () => {
    const res = await request(server)
      .post('/api/auth/login')
      .send({ email: 'e2euser@example.com', password: 'WrongPass' });
    expect(res.statusCode).toBe(401);
  });

  it('should access protected route with token', async () => {
    const res = await request(server)
      .get('/api/protected')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    // expect(res.body).toHaveProperty('data'); // Uncomment if your route returns data
  });

  // ...add more E2E tests for other functions/endpoints as needed...
});
