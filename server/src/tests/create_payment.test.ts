
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { paymentsTable, usersTable, productsTable, ordersTable } from '../db/schema';
import { type CreatePaymentInput } from '../schema';
import { createPayment } from '../handlers/create_payment';
import { eq } from 'drizzle-orm';

describe('createPayment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a payment', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test User',
        email: 'test@example.com',
        role: 'farmer',
        phone: '+1234567890',
        location: 'Test Location'
      })
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        title: 'Test Product',
        description: 'A test product',
        category: 'fresh_produce',
        price: '19.99',
        quantity: 100,
        unit: 'kg',
        farmer_id: userId,
        location: 'Test Farm',
        images: null,
        is_organic: false,
        harvest_date: null
      })
      .returning()
      .execute();
    const productId = productResult[0].id;

    // Create test order
    const orderResult = await db.insert(ordersTable)
      .values({
        buyer_id: userId,
        farmer_id: userId,
        product_id: productId,
        quantity: 5,
        unit_price: '19.99',
        total_amount: '99.95',
        status: 'pending',
        delivery_address: '123 Test Street',
        notes: 'Test order'
      })
      .returning()
      .execute();
    const orderId = orderResult[0].id;

    const testInput: CreatePaymentInput = {
      order_id: orderId,
      amount: 99.95,
      payment_method: 'credit_card'
    };

    const result = await createPayment(testInput);

    // Basic field validation
    expect(result.order_id).toEqual(orderId);
    expect(result.amount).toEqual(99.95);
    expect(typeof result.amount).toBe('number');
    expect(result.status).toEqual('pending');
    expect(result.payment_method).toEqual('credit_card');
    expect(result.transaction_id).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save payment to database', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test User',
        email: 'test@example.com',
        role: 'farmer',
        phone: '+1234567890',
        location: 'Test Location'
      })
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        title: 'Test Product',
        description: 'A test product',
        category: 'fresh_produce',
        price: '19.99',
        quantity: 100,
        unit: 'kg',
        farmer_id: userId,
        location: 'Test Farm',
        images: null,
        is_organic: false,
        harvest_date: null
      })
      .returning()
      .execute();
    const productId = productResult[0].id;

    // Create test order
    const orderResult = await db.insert(ordersTable)
      .values({
        buyer_id: userId,
        farmer_id: userId,
        product_id: productId,
        quantity: 5,
        unit_price: '19.99',
        total_amount: '99.95',
        status: 'pending',
        delivery_address: '123 Test Street',
        notes: 'Test order'
      })
      .returning()
      .execute();
    const orderId = orderResult[0].id;

    const testInput: CreatePaymentInput = {
      order_id: orderId,
      amount: 99.95,
      payment_method: 'credit_card'
    };

    const result = await createPayment(testInput);

    // Query using proper drizzle syntax
    const payments = await db.select()
      .from(paymentsTable)
      .where(eq(paymentsTable.id, result.id))
      .execute();

    expect(payments).toHaveLength(1);
    expect(payments[0].order_id).toEqual(orderId);
    expect(parseFloat(payments[0].amount)).toEqual(99.95);
    expect(payments[0].status).toEqual('pending');
    expect(payments[0].payment_method).toEqual('credit_card');
    expect(payments[0].transaction_id).toBeNull();
    expect(payments[0].created_at).toBeInstanceOf(Date);
    expect(payments[0].updated_at).toBeInstanceOf(Date);
  });

  it('should throw error when order does not exist', async () => {
    const testInput: CreatePaymentInput = {
      order_id: 999, // Non-existent order ID
      amount: 99.95,
      payment_method: 'credit_card'
    };

    await expect(createPayment(testInput)).rejects.toThrow(/Order with id 999 not found/i);
  });

  it('should handle different payment methods', async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        name: 'Test User',
        email: 'test@example.com',
        role: 'farmer',
        phone: '+1234567890',
        location: 'Test Location'
      })
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Create test product
    const productResult = await db.insert(productsTable)
      .values({
        title: 'Test Product',
        description: 'A test product',
        category: 'fresh_produce',
        price: '19.99',
        quantity: 100,
        unit: 'kg',
        farmer_id: userId,
        location: 'Test Farm',
        images: null,
        is_organic: false,
        harvest_date: null
      })
      .returning()
      .execute();
    const productId = productResult[0].id;

    // Create test order
    const orderResult = await db.insert(ordersTable)
      .values({
        buyer_id: userId,
        farmer_id: userId,
        product_id: productId,
        quantity: 5,
        unit_price: '19.99',
        total_amount: '99.95',
        status: 'pending',
        delivery_address: '123 Test Street',
        notes: 'Test order'
      })
      .returning()
      .execute();
    const orderId = orderResult[0].id;

    const testInput: CreatePaymentInput = {
      order_id: orderId,
      amount: 50.00,
      payment_method: 'paypal'
    };

    const result = await createPayment(testInput);

    expect(result.payment_method).toEqual('paypal');
    expect(result.amount).toEqual(50.00);
    expect(result.status).toEqual('pending');
  });
});
