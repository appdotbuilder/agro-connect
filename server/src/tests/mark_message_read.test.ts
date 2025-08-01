
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { messagesTable, usersTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type MarkMessageReadInput } from '../schema';
import { markMessageRead } from '../handlers/mark_message_read';

describe('markMessageRead', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should mark a message as read', async () => {
    // Create test users first
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Sender User',
          email: 'sender@test.com',
          role: 'farmer',
          phone: null,
          location: null
        },
        {
          name: 'Receiver User', 
          email: 'receiver@test.com',
          role: 'buyer',
          phone: null,
          location: null
        }
      ])
      .returning()
      .execute();

    // Create test message
    const messages = await db.insert(messagesTable)
      .values({
        sender_id: users[0].id,
        receiver_id: users[1].id,
        content: 'Test message content',
        is_read: false
      })
      .returning()
      .execute();

    const testInput: MarkMessageReadInput = {
      id: messages[0].id
    };

    const result = await markMessageRead(testInput);

    // Verify message is marked as read
    expect(result.id).toEqual(messages[0].id);
    expect(result.sender_id).toEqual(users[0].id);
    expect(result.receiver_id).toEqual(users[1].id);
    expect(result.content).toEqual('Test message content');
    expect(result.is_read).toBe(true);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update message in database', async () => {
    // Create test users first
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Sender User',
          email: 'sender@test.com',
          role: 'farmer',
          phone: null,
          location: null
        },
        {
          name: 'Receiver User',
          email: 'receiver@test.com', 
          role: 'buyer',
          phone: null,
          location: null
        }
      ])
      .returning()
      .execute();

    // Create test message
    const messages = await db.insert(messagesTable)
      .values({
        sender_id: users[0].id,
        receiver_id: users[1].id,
        content: 'Test message content',
        is_read: false
      })
      .returning()
      .execute();

    const testInput: MarkMessageReadInput = {
      id: messages[0].id
    };

    await markMessageRead(testInput);

    // Query database to verify update
    const updatedMessages = await db.select()
      .from(messagesTable)
      .where(eq(messagesTable.id, messages[0].id))
      .execute();

    expect(updatedMessages).toHaveLength(1);
    expect(updatedMessages[0].is_read).toBe(true);
    expect(updatedMessages[0].content).toEqual('Test message content');
  });

  it('should throw error when message not found', async () => {
    const testInput: MarkMessageReadInput = {
      id: 999 // Non-existent message ID
    };

    await expect(markMessageRead(testInput)).rejects.toThrow(/Message with id 999 not found/i);
  });

  it('should handle already read message', async () => {
    // Create test users first
    const users = await db.insert(usersTable)
      .values([
        {
          name: 'Sender User',
          email: 'sender@test.com',
          role: 'farmer',
          phone: null,
          location: null
        },
        {
          name: 'Receiver User',
          email: 'receiver@test.com',
          role: 'buyer', 
          phone: null,
          location: null
        }
      ])
      .returning()
      .execute();

    // Create test message that's already read
    const messages = await db.insert(messagesTable)
      .values({
        sender_id: users[0].id,
        receiver_id: users[1].id,
        content: 'Already read message',
        is_read: true
      })
      .returning()
      .execute();

    const testInput: MarkMessageReadInput = {
      id: messages[0].id
    };

    const result = await markMessageRead(testInput);

    // Should still work and return the message
    expect(result.id).toEqual(messages[0].id);
    expect(result.is_read).toBe(true);
    expect(result.content).toEqual('Already read message');
  });
});
