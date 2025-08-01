
import { db } from '../db';
import { paymentsTable, ordersTable } from '../db/schema';
import { type CreatePaymentInput, type Payment } from '../schema';
import { eq } from 'drizzle-orm';

export const createPayment = async (input: CreatePaymentInput): Promise<Payment> => {
  try {
    // Verify that the order exists
    const existingOrder = await db.select()
      .from(ordersTable)
      .where(eq(ordersTable.id, input.order_id))
      .execute();

    if (existingOrder.length === 0) {
      throw new Error(`Order with id ${input.order_id} not found`);
    }

    // Calculate total amount (using the order's total_amount as base)
    const totalAmount = input.amount;

    // Insert payment record
    const result = await db.insert(paymentsTable)
      .values({
        order_id: input.order_id,
        amount: input.amount.toString(), // Convert number to string for numeric column
        status: 'pending',
        payment_method: input.payment_method,
        transaction_id: null
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const payment = result[0];
    return {
      ...payment,
      amount: parseFloat(payment.amount) // Convert string back to number
    };
  } catch (error) {
    console.error('Payment creation failed:', error);
    throw error;
  }
};
