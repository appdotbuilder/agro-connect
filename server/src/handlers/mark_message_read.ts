
import { db } from '../db';
import { messagesTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type MarkMessageReadInput, type Message } from '../schema';

export const markMessageRead = async (input: MarkMessageReadInput): Promise<Message> => {
  try {
    // Update message to mark as read
    const result = await db.update(messagesTable)
      .set({ 
        is_read: true 
      })
      .where(eq(messagesTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Message with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Mark message read failed:', error);
    throw error;
  }
};
