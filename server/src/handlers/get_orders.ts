
import { db } from '../db';
import { ordersTable } from '../db/schema';
import { type Order } from '../schema';
import { eq, and, SQL } from 'drizzle-orm';

export interface GetOrdersFilters {
  buyer_id?: number;
  farmer_id?: number;
  status?: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  product_id?: number;
}

export const getOrders = async (filters?: GetOrdersFilters): Promise<Order[]> => {
  try {
    const conditions: SQL<unknown>[] = [];

    if (filters?.buyer_id !== undefined) {
      conditions.push(eq(ordersTable.buyer_id, filters.buyer_id));
    }

    if (filters?.farmer_id !== undefined) {
      conditions.push(eq(ordersTable.farmer_id, filters.farmer_id));
    }

    if (filters?.status !== undefined) {
      conditions.push(eq(ordersTable.status, filters.status));
    }

    if (filters?.product_id !== undefined) {
      conditions.push(eq(ordersTable.product_id, filters.product_id));
    }

    const results = conditions.length > 0
      ? await db.select()
          .from(ordersTable)
          .where(conditions.length === 1 ? conditions[0] : and(...conditions))
          .execute()
      : await db.select()
          .from(ordersTable)
          .execute();

    // Convert numeric fields back to numbers
    return results.map(order => ({
      ...order,
      unit_price: parseFloat(order.unit_price),
      total_amount: parseFloat(order.total_amount)
    }));
  } catch (error) {
    console.error('Get orders failed:', error);
    throw error;
  }
};
