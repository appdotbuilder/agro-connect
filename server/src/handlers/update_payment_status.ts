
import { db } from '../db';
import { paymentsTable } from '../db/schema';
import { type UpdatePaymentStatusInput, type Payment } from '../schema';
import { eq } from 'drizzle-orm';

export const updatePaymentStatus = async (input: UpdatePaymentStatusInput): Promise<Payment> => {
  try {
    // Update payment record
    const result = await db.update(paymentsTable)
      .set({
        status: input.status,
        transaction_id: input.transaction_id,
        updated_at: new Date()
      })
      .where(eq(paymentsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Payment with id ${input.id} not found`);
    }

    // Convert numeric fields back to numbers before returning
    const payment = result[0];
    return {
      ...payment,
      amount: parseFloat(payment.amount) // Convert string back to number
    };
  } catch (error) {
    console.error('Payment status update failed:', error);
    throw error;
  }
};
