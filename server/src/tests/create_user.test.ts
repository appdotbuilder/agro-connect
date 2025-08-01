
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { createUser } from '../handlers/create_user';
import { eq } from 'drizzle-orm';

// Simple test input
const testInput: CreateUserInput = {
  name: 'John Doe',
  email: 'john.doe@example.com',
  phone: '+1234567890',
  role: 'farmer',
  location: 'California'
};

describe('createUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a user', async () => {
    const result = await createUser(testInput);

    // Basic field validation
    expect(result.name).toEqual('John Doe');
    expect(result.email).toEqual('john.doe@example.com');
    expect(result.phone).toEqual('+1234567890');
    expect(result.role).toEqual('farmer');
    expect(result.location).toEqual('California');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save user to database', async () => {
    const result = await createUser(testInput);

    // Query using proper drizzle syntax
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].name).toEqual('John Doe');
    expect(users[0].email).toEqual('john.doe@example.com');
    expect(users[0].phone).toEqual('+1234567890');
    expect(users[0].role).toEqual('farmer');
    expect(users[0].location).toEqual('California');
    expect(users[0].created_at).toBeInstanceOf(Date);
    expect(users[0].updated_at).toBeInstanceOf(Date);
  });

  it('should create user with different roles', async () => {
    const buyerInput: CreateUserInput = {
      name: 'Jane Smith',
      email: 'jane.smith@example.com',
      phone: '+1987654321',
      role: 'buyer',
      location: 'New York'
    };

    const result = await createUser(buyerInput);

    expect(result.role).toEqual('buyer');
    expect(result.name).toEqual('Jane Smith');
    expect(result.email).toEqual('jane.smith@example.com');
  });

  it('should handle nullable fields', async () => {
    const minimalInput: CreateUserInput = {
      name: 'Minimal User',
      email: 'minimal@example.com',
      phone: null,
      role: 'consumer',
      location: null
    };

    const result = await createUser(minimalInput);

    expect(result.name).toEqual('Minimal User');
    expect(result.email).toEqual('minimal@example.com');
    expect(result.phone).toBeNull();
    expect(result.role).toEqual('consumer');
    expect(result.location).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should enforce unique email constraint', async () => {
    // Create first user
    await createUser(testInput);

    // Try to create another user with same email
    const duplicateInput: CreateUserInput = {
      name: 'Different Name',
      email: 'john.doe@example.com', // Same email
      phone: '+1111111111',
      role: 'buyer',
      location: 'Texas'
    };

    await expect(createUser(duplicateInput)).rejects.toThrow(/duplicate key value violates unique constraint/i);
  });
});
