
import { db } from '../db';
import { ordersTable, usersTable, productsTable } from '../db/schema';
import { type CreateOrderInput, type Order } from '../schema';
import { eq } from 'drizzle-orm';

export const createOrder = async (input: CreateOrderInput): Promise<Order> => {
  try {
    // Validate buyer exists
    const buyer = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.buyer_id))
      .execute();
    
    if (buyer.length === 0) {
      throw new Error('Buyer not found');
    }

    // Validate farmer exists
    const farmer = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.farmer_id))
      .execute();
    
    if (farmer.length === 0) {
      throw new Error('Farmer not found');
    }

    // Validate product exists and get current quantity
    const product = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, input.product_id))
      .execute();
    
    if (product.length === 0) {
      throw new Error('Product not found');
    }

    // Check product availability
    if (product[0].quantity < input.quantity) {
      throw new Error('Insufficient product quantity available');
    }

    // Calculate total amount
    const totalAmount = input.unit_price * input.quantity;

    // Create order
    const result = await db.insert(ordersTable)
      .values({
        buyer_id: input.buyer_id,
        farmer_id: input.farmer_id,
        product_id: input.product_id,
        quantity: input.quantity,
        unit_price: input.unit_price.toString(), // Convert number to string for numeric column
        total_amount: totalAmount.toString(), // Convert number to string for numeric column
        status: 'pending',
        delivery_address: input.delivery_address,
        notes: input.notes
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const order = result[0];
    return {
      ...order,
      unit_price: parseFloat(order.unit_price), // Convert string back to number
      total_amount: parseFloat(order.total_amount) // Convert string back to number
    };
  } catch (error) {
    console.error('Order creation failed:', error);
    throw error;
  }
};
