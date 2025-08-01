
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, messagesTable } from '../db/schema';
import { type CreateUserInput, type CreateMessageInput } from '../schema';
import { getMessages } from '../handlers/get_messages';

// Test user inputs
const testUser1: CreateUserInput = {
  name: 'John Farmer',
  email: 'john@example.com',
  phone: '+1234567890',
  role: 'farmer',
  location: 'Farm Valley'
};

const testUser2: CreateUserInput = {
  name: 'Jane Buyer',
  email: 'jane@example.com',
  phone: '+0987654321',
  role: 'buyer',
  location: 'City Center'
};

const testUser3: CreateUserInput = {
  name: 'Bob Consumer',
  email: 'bob@example.com',
  phone: null,
  role: 'consumer',
  location: null
};

describe('getMessages', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no messages exist', async () => {
    // Create a user
    const userResult = await db.insert(usersTable)
      .values(testUser1)
      .returning()
      .execute();
    const userId = userResult[0].id;

    const result = await getMessages(userId);

    expect(result).toEqual([]);
  });

  it('should return messages where user is sender', async () => {
    // Create users
    const [user1, user2] = await db.insert(usersTable)
      .values([testUser1, testUser2])
      .returning()
      .execute();

    // Create message where user1 is sender
    const messageInput: CreateMessageInput = {
      sender_id: user1.id,
      receiver_id: user2.id,
      content: 'Hello from farmer'
    };

    await db.insert(messagesTable)
      .values(messageInput)
      .execute();

    const result = await getMessages(user1.id);

    expect(result).toHaveLength(1);
    expect(result[0].sender_id).toEqual(user1.id);
    expect(result[0].receiver_id).toEqual(user2.id);
    expect(result[0].content).toEqual('Hello from farmer');
    expect(result[0].is_read).toEqual(false);
    expect(result[0].created_at).toBeInstanceOf(Date);
  });

  it('should return messages where user is receiver', async () => {
    // Create users
    const [user1, user2] = await db.insert(usersTable)
      .values([testUser1, testUser2])
      .returning()
      .execute();

    // Create message where user2 is receiver
    const messageInput: CreateMessageInput = {
      sender_id: user1.id,
      receiver_id: user2.id,
      content: 'Message for buyer'
    };

    await db.insert(messagesTable)
      .values(messageInput)
      .execute();

    const result = await getMessages(user2.id);

    expect(result).toHaveLength(1);
    expect(result[0].sender_id).toEqual(user1.id);
    expect(result[0].receiver_id).toEqual(user2.id);
    expect(result[0].content).toEqual('Message for buyer');
  });

  it('should return both sent and received messages', async () => {
    // Create users
    const [user1, user2, user3] = await db.insert(usersTable)
      .values([testUser1, testUser2, testUser3])
      .returning()
      .execute();

    // Create multiple messages involving user1
    const messages: CreateMessageInput[] = [
      {
        sender_id: user1.id,
        receiver_id: user2.id,
        content: 'Message from user1 to user2'
      },
      {
        sender_id: user2.id,
        receiver_id: user1.id,
        content: 'Reply from user2 to user1'
      },
      {
        sender_id: user3.id,
        receiver_id: user1.id,
        content: 'Message from user3 to user1'
      },
      {
        sender_id: user2.id,
        receiver_id: user3.id,
        content: 'Message not involving user1'
      }
    ];

    await db.insert(messagesTable)
      .values(messages)
      .execute();

    const result = await getMessages(user1.id);

    // Should return 3 messages (2 involving user1 as sender/receiver, 1 not involving user1 should be excluded)
    expect(result).toHaveLength(3);
    
    // Check that all returned messages involve user1
    result.forEach(message => {
      expect(
        message.sender_id === user1.id || message.receiver_id === user1.id
      ).toBe(true);
    });
  });

  it('should return messages ordered by creation date descending', async () => {
    // Create users
    const [user1, user2] = await db.insert(usersTable)
      .values([testUser1, testUser2])
      .returning()
      .execute();

    // Create messages with different content to identify them
    const messages: CreateMessageInput[] = [
      {
        sender_id: user1.id,
        receiver_id: user2.id,
        content: 'First message'
      },
      {
        sender_id: user2.id,
        receiver_id: user1.id,
        content: 'Second message'
      },
      {
        sender_id: user1.id,
        receiver_id: user2.id,
        content: 'Third message'
      }
    ];

    // Insert messages one by one to ensure different timestamps
    for (const message of messages) {
      await db.insert(messagesTable).values(message).execute();
      // Small delay to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    const result = await getMessages(user1.id);

    expect(result).toHaveLength(3);
    
    // Should be ordered by created_at descending (newest first)
    expect(result[0].content).toEqual('Third message');
    expect(result[1].content).toEqual('Second message');
    expect(result[2].content).toEqual('First message');

    // Verify timestamps are in descending order
    expect(result[0].created_at >= result[1].created_at).toBe(true);
    expect(result[1].created_at >= result[2].created_at).toBe(true);
  });

  it('should not return messages for other users only', async () => {
    // Create users
    const [user1, user2, user3] = await db.insert(usersTable)
      .values([testUser1, testUser2, testUser3])
      .returning()
      .execute();

    // Create message between user2 and user3 (not involving user1)
    const messageInput: CreateMessageInput = {
      sender_id: user2.id,
      receiver_id: user3.id,
      content: 'Private conversation'
    };

    await db.insert(messagesTable)
      .values(messageInput)
      .execute();

    const result = await getMessages(user1.id);

    expect(result).toHaveLength(0);
  });
});
