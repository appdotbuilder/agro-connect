
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { getUsers } from '../handlers/get_users';

describe('getUsers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no users exist', async () => {
    const result = await getUsers();

    expect(result).toEqual([]);
  });

  it('should return all users', async () => {
    // Create test users
    const testUsers: CreateUserInput[] = [
      {
        name: 'John Farmer',
        email: 'john@farm.com',
        phone: '123-456-7890',
        role: 'farmer',
        location: 'Farm Valley'
      },
      {
        name: 'Jane Buyer',
        email: 'jane@buyer.com',
        phone: null,
        role: 'buyer',
        location: 'City Center'
      },
      {
        name: 'Bob Consumer',
        email: 'bob@consumer.com',
        phone: '987-654-3210',
        role: 'consumer',
        location: null
      }
    ];

    // Insert test users
    await db.insert(usersTable)
      .values(testUsers)
      .execute();

    const result = await getUsers();

    expect(result).toHaveLength(3);
    
    // Verify basic structure and required fields
    result.forEach(user => {
      expect(user.id).toBeDefined();
      expect(user.name).toBeDefined();
      expect(user.email).toBeDefined();
      expect(user.role).toBeDefined();
      expect(user.created_at).toBeInstanceOf(Date);
      expect(user.updated_at).toBeInstanceOf(Date);
    });

    // Verify specific user data
    const farmer = result.find(u => u.email === 'john@farm.com');
    expect(farmer).toBeDefined();
    expect(farmer!.name).toEqual('John Farmer');
    expect(farmer!.role).toEqual('farmer');
    expect(farmer!.location).toEqual('Farm Valley');

    const buyer = result.find(u => u.email === 'jane@buyer.com');
    expect(buyer).toBeDefined();
    expect(buyer!.name).toEqual('Jane Buyer');
    expect(buyer!.role).toEqual('buyer');
    expect(buyer!.phone).toBeNull();

    const consumer = result.find(u => u.email === 'bob@consumer.com');
    expect(consumer).toBeDefined();
    expect(consumer!.name).toEqual('Bob Consumer');
    expect(consumer!.role).toEqual('consumer');
    expect(consumer!.location).toBeNull();
  });

  it('should return users in order of creation', async () => {
    // Create users in specific order
    const firstUser = {
      name: 'First User',
      email: 'first@test.com',
      phone: null,
      role: 'farmer' as const,
      location: null
    };

    const secondUser = {
      name: 'Second User',
      email: 'second@test.com',
      phone: null,
      role: 'buyer' as const,
      location: null
    };

    // Insert first user
    await db.insert(usersTable)
      .values([firstUser])
      .execute();

    // Insert second user
    await db.insert(usersTable)
      .values([secondUser])
      .execute();

    const result = await getUsers();

    expect(result).toHaveLength(2);
    expect(result[0].name).toEqual('First User');
    expect(result[1].name).toEqual('Second User');
    expect(result[0].id).toBeLessThan(result[1].id);
  });
});
