
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, productsTable, ordersTable } from '../db/schema';
import { type UpdateOrderStatusInput, type CreateUserInput, type CreateProductInput, type CreateOrderInput } from '../schema';
import { updateOrderStatus } from '../handlers/update_order_status';
import { eq } from 'drizzle-orm';

describe('updateOrderStatus', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update order status', async () => {
    // Create prerequisite data
    const farmer = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer',
        phone: null,
        location: null
      })
      .returning()
      .execute();

    const buyer = await db.insert(usersTable)
      .values({
        name: 'Test Buyer',
        email: 'buyer@test.com',
        role: 'buyer',
        phone: null,
        location: null
      })
      .returning()
      .execute();

    const product = await db.insert(productsTable)
      .values({
        title: 'Test Product',
        description: 'A test product',
        category: 'fresh_produce',
        price: '10.50',
        quantity: 100,
        unit: 'kg',
        location: 'Test Farm',
        farmer_id: farmer[0].id,
        images: null,
        is_organic: false,
        harvest_date: null
      })
      .returning()
      .execute();

    const order = await db.insert(ordersTable)
      .values({
        buyer_id: buyer[0].id,
        farmer_id: farmer[0].id,
        product_id: product[0].id,
        quantity: 5,
        unit_price: '10.50',
        total_amount: '52.50',
        status: 'pending',
        delivery_address: '123 Test Street',
        notes: null
      })
      .returning()
      .execute();

    const testInput: UpdateOrderStatusInput = {
      id: order[0].id,
      status: 'confirmed'
    };

    const result = await updateOrderStatus(testInput);

    // Validate returned order
    expect(result.id).toEqual(order[0].id);
    expect(result.status).toEqual('confirmed');
    expect(result.buyer_id).toEqual(buyer[0].id);
    expect(result.farmer_id).toEqual(farmer[0].id);
    expect(result.product_id).toEqual(product[0].id);
    expect(result.quantity).toEqual(5);
    expect(typeof result.unit_price).toBe('number');
    expect(result.unit_price).toEqual(10.50);
    expect(typeof result.total_amount).toBe('number');
    expect(result.total_amount).toEqual(52.50);
    expect(result.delivery_address).toEqual('123 Test Street');
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save updated status to database', async () => {
    // Create prerequisite data
    const farmer = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer',
        phone: null,
        location: null
      })
      .returning()
      .execute();

    const buyer = await db.insert(usersTable)
      .values({
        name: 'Test Buyer',
        email: 'buyer@test.com',
        role: 'buyer',
        phone: null,
        location: null
      })
      .returning()
      .execute();

    const product = await db.insert(productsTable)
      .values({
        title: 'Test Product',
        description: 'A test product',
        category: 'fresh_produce',
        price: '10.50',
        quantity: 100,
        unit: 'kg',
        location: 'Test Farm',
        farmer_id: farmer[0].id,
        images: null,
        is_organic: false,
        harvest_date: null
      })
      .returning()
      .execute();

    const order = await db.insert(ordersTable)
      .values({
        buyer_id: buyer[0].id,
        farmer_id: farmer[0].id,
        product_id: product[0].id,
        quantity: 5,
        unit_price: '10.50',
        total_amount: '52.50',
        status: 'pending',
        delivery_address: '123 Test Street',
        notes: null
      })
      .returning()
      .execute();

    const testInput: UpdateOrderStatusInput = {
      id: order[0].id,
      status: 'shipped'
    };

    await updateOrderStatus(testInput);

    // Verify database was updated
    const orders = await db.select()
      .from(ordersTable)
      .where(eq(ordersTable.id, order[0].id))
      .execute();

    expect(orders).toHaveLength(1);
    expect(orders[0].status).toEqual('shipped');
    expect(orders[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle different status transitions', async () => {
    // Create prerequisite data
    const farmer = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer',
        phone: null,
        location: null
      })
      .returning()
      .execute();

    const buyer = await db.insert(usersTable)
      .values({
        name: 'Test Buyer',
        email: 'buyer@test.com',
        role: 'buyer',
        phone: null,
        location: null
      })
      .returning()
      .execute();

    const product = await db.insert(productsTable)
      .values({
        title: 'Test Product',
        description: 'A test product',
        category: 'fresh_produce',
        price: '15.75',
        quantity: 50,
        unit: 'kg',
        location: 'Test Farm',
        farmer_id: farmer[0].id,
        images: null,
        is_organic: true,
        harvest_date: null
      })
      .returning()
      .execute();

    const order = await db.insert(ordersTable)
      .values({
        buyer_id: buyer[0].id,
        farmer_id: farmer[0].id,
        product_id: product[0].id,
        quantity: 3,
        unit_price: '15.75',
        total_amount: '47.25',
        status: 'confirmed',
        delivery_address: '456 Another Street',
        notes: 'Handle with care'
      })
      .returning()
      .execute();

    // Test transition to delivered
    const deliveredInput: UpdateOrderStatusInput = {
      id: order[0].id,
      status: 'delivered'
    };

    const result = await updateOrderStatus(deliveredInput);

    expect(result.status).toEqual('delivered');
    expect(result.notes).toEqual('Handle with care');
    expect(typeof result.unit_price).toBe('number');
    expect(result.unit_price).toEqual(15.75);
    expect(typeof result.total_amount).toBe('number');
    expect(result.total_amount).toEqual(47.25);
  });

  it('should throw error for non-existent order', async () => {
    const testInput: UpdateOrderStatusInput = {
      id: 999999,
      status: 'confirmed'
    };

    await expect(updateOrderStatus(testInput)).rejects.toThrow(/Order with id 999999 not found/i);
  });
});
