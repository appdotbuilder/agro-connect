
import { db } from '../db';
import { messagesTable } from '../db/schema';
import { type Message } from '../schema';
import { or, eq, desc } from 'drizzle-orm';

export const getMessages = async (userId: number): Promise<Message[]> => {
  try {
    const results = await db.select()
      .from(messagesTable)
      .where(
        or(
          eq(messagesTable.sender_id, userId),
          eq(messagesTable.receiver_id, userId)
        )
      )
      .orderBy(desc(messagesTable.created_at))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch messages:', error);
    throw error;
  }
};
