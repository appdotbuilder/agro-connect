
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { messagesTable, usersTable } from '../db/schema';
import { type CreateMessageInput } from '../schema';
import { createMessage } from '../handlers/create_message';
import { eq } from 'drizzle-orm';

describe('createMessage', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a message between users', async () => {
    // Create test users first
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'John Farmer',
          email: 'john@farm.com',
          role: 'farmer',
          phone: '123-456-7890',
          location: 'Farm Valley'
        },
        {
          name: 'Jane Buyer',
          email: 'jane@buyer.com',
          role: 'buyer',
          phone: '098-765-4321',
          location: 'City Center'
        }
      ])
      .returning()
      .execute();

    const testInput: CreateMessageInput = {
      sender_id: users[0].id,
      receiver_id: users[1].id,
      content: 'Hello, I am interested in your organic tomatoes!'
    };

    const result = await createMessage(testInput);

    // Basic field validation
    expect(result.sender_id).toEqual(users[0].id);
    expect(result.receiver_id).toEqual(users[1].id);
    expect(result.content).toEqual('Hello, I am interested in your organic tomatoes!');
    expect(result.is_read).toEqual(false);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save message to database', async () => {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Alice Farmer',
          email: 'alice@farm.com',
          role: 'farmer',
          phone: null,
          location: null
        },
        {
          name: 'Bob Consumer',
          email: 'bob@consumer.com',
          role: 'consumer',
          phone: null,
          location: null
        }
      ])
      .returning()
      .execute();

    const testInput: CreateMessageInput = {
      sender_id: users[0].id,
      receiver_id: users[1].id,
      content: 'Are your vegetables still available?'
    };

    const result = await createMessage(testInput);

    // Query database to verify message was saved
    const messages = await db.select()
      .from(messagesTable)
      .where(eq(messagesTable.id, result.id))
      .execute();

    expect(messages).toHaveLength(1);
    expect(messages[0].sender_id).toEqual(users[0].id);
    expect(messages[0].receiver_id).toEqual(users[1].id);
    expect(messages[0].content).toEqual('Are your vegetables still available?');
    expect(messages[0].is_read).toEqual(false);
    expect(messages[0].created_at).toBeInstanceOf(Date);
  });

  it('should throw error when sender does not exist', async () => {
    // Create only receiver user
    const receiver = await db.insert(usersTable)
      .values({
        name: 'Jane Buyer',
        email: 'jane@buyer.com',
        role: 'buyer',
        phone: null,
        location: null
      })
      .returning()
      .execute();

    const testInput: CreateMessageInput = {
      sender_id: 99999, // Non-existent sender
      receiver_id: receiver[0].id,
      content: 'This should fail'
    };

    await expect(createMessage(testInput)).rejects.toThrow(/sender.*not found/i);
  });

  it('should throw error when receiver does not exist', async () => {
    // Create only sender user
    const sender = await db.insert(usersTable)
      .values({
        name: 'John Farmer',
        email: 'john@farm.com',
        role: 'farmer',
        phone: null,
        location: null
      })
      .returning()
      .execute();

    const testInput: CreateMessageInput = {
      sender_id: sender[0].id,
      receiver_id: 99999, // Non-existent receiver
      content: 'This should fail'
    };

    await expect(createMessage(testInput)).rejects.toThrow(/receiver.*not found/i);
  });

  it('should allow messages between different user roles', async () => {
    // Create users with different roles
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Wholesale Mike',
          email: 'mike@wholesale.com',
          role: 'wholesaler',
          phone: '555-0123',
          location: 'Distribution Hub'
        },
        {
          name: 'Consumer Sarah',
          email: 'sarah@home.com',
          role: 'consumer',
          phone: '555-0124',
          location: 'Residential Area'
        }
      ])
      .returning()
      .execute();

    const testInput: CreateMessageInput = {
      sender_id: users[0].id,
      receiver_id: users[1].id,
      content: 'We have bulk discounts available for regular customers.'
    };

    const result = await createMessage(testInput);

    expect(result.sender_id).toEqual(users[0].id);
    expect(result.receiver_id).toEqual(users[1].id);
    expect(result.content).toEqual('We have bulk discounts available for regular customers.');
    expect(result.is_read).toEqual(false);
  });
});
