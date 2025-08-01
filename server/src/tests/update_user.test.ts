
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput, type UpdateUserInput } from '../schema';
import { updateUser } from '../handlers/update_user';
import { eq } from 'drizzle-orm';

// Test input for creating a user
const createUserInput: CreateUserInput = {
  name: 'Original Name',
  email: 'original@example.com',
  phone: '123-456-7890',
  role: 'farmer',
  location: 'Original Location'
};

describe('updateUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update user with all fields', async () => {
    // Create a user first
    const createdUser = await db.insert(usersTable)
      .values(createUserInput)
      .returning()
      .execute();

    const userId = createdUser[0].id;

    const updateInput: UpdateUserInput = {
      id: userId,
      name: 'Updated Name',
      email: 'updated@example.com',
      phone: '987-654-3210',
      location: 'Updated Location'
    };

    const result = await updateUser(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(userId);
    expect(result.name).toEqual('Updated Name');
    expect(result.email).toEqual('updated@example.com');
    expect(result.phone).toEqual('987-654-3210');
    expect(result.location).toEqual('Updated Location');
    expect(result.role).toEqual('farmer'); // Role should remain unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update user with partial fields', async () => {
    // Create a user first
    const createdUser = await db.insert(usersTable)
      .values(createUserInput)
      .returning()
      .execute();

    const userId = createdUser[0].id;

    const updateInput: UpdateUserInput = {
      id: userId,
      name: 'Partially Updated Name'
    };

    const result = await updateUser(updateInput);

    // Verify only name was updated
    expect(result.id).toEqual(userId);
    expect(result.name).toEqual('Partially Updated Name');
    expect(result.email).toEqual('original@example.com'); // Should remain unchanged
    expect(result.phone).toEqual('123-456-7890'); // Should remain unchanged
    expect(result.location).toEqual('Original Location'); // Should remain unchanged
    expect(result.role).toEqual('farmer'); // Should remain unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save updated user to database', async () => {
    // Create a user first
    const createdUser = await db.insert(usersTable)
      .values(createUserInput)
      .returning()
      .execute();

    const userId = createdUser[0].id;

    const updateInput: UpdateUserInput = {
      id: userId,
      name: 'Database Updated Name',
      email: 'database@example.com'
    };

    await updateUser(updateInput);

    // Query database to verify changes were persisted
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].name).toEqual('Database Updated Name');
    expect(users[0].email).toEqual('database@example.com');
    expect(users[0].phone).toEqual('123-456-7890'); // Should remain unchanged
    expect(users[0].location).toEqual('Original Location'); // Should remain unchanged
    expect(users[0].updated_at).toBeInstanceOf(Date);
  });

  it('should update nullable fields to null', async () => {
    // Create a user first
    const createdUser = await db.insert(usersTable)
      .values(createUserInput)
      .returning()
      .execute();

    const userId = createdUser[0].id;

    const updateInput: UpdateUserInput = {
      id: userId,
      phone: null,
      location: null
    };

    const result = await updateUser(updateInput);

    // Verify nullable fields were set to null
    expect(result.id).toEqual(userId);
    expect(result.phone).toBeNull();
    expect(result.location).toBeNull();
    expect(result.name).toEqual('Original Name'); // Should remain unchanged
    expect(result.email).toEqual('original@example.com'); // Should remain unchanged
  });

  it('should throw error for non-existent user', async () => {
    const updateInput: UpdateUserInput = {
      id: 99999,
      name: 'Non-existent User'
    };

    expect(updateUser(updateInput)).rejects.toThrow(/User with id 99999 not found/i);
  });

  it('should preserve role when updating other fields', async () => {
    // Create users with different roles
    const buyerUser = await db.insert(usersTable)
      .values({
        ...createUserInput,
        role: 'buyer'
      })
      .returning()
      .execute();

    const updateInput: UpdateUserInput = {
      id: buyerUser[0].id,
      name: 'Updated Buyer Name'
    };

    const result = await updateUser(updateInput);

    // Verify role is preserved
    expect(result.role).toEqual('buyer');
    expect(result.name).toEqual('Updated Buyer Name');
  });
});
