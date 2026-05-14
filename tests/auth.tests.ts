import {test, expect} from 'bun:test';


test('signup in AuthRouter', async () => {
  const response = await fetch('http://localhost:25000/signup', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: 'test@example.com',
      password: 'password123',
    }),
  });

  const result = await response.json();
    expect(response.status).toBe(201);
});