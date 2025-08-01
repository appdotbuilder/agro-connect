
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { paymentsTable, ordersTable, usersTable, productsTable } from '../db/schema';
import { type UpdatePaymentStatusInput } from '../schema';
import { updatePaymentStatus } from '../handlers/update_payment_status';
import { eq } from 'drizzle-orm';

describe('updatePaymentStatus', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update payment status', async () => {
    // Create prerequisite data
    const [user] = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    const [buyer] = await db.insert(usersTable)
      .values({
        name: 'Test Buyer',
        email: 'buyer@test.com',
        role: 'buyer'
      })
      .returning()
      .execute();

    const [product] = await db.insert(productsTable)
      .values({
        title: 'Test Product',
        category: 'fresh_produce',
        price: '19.99',
        quantity: 100,
        unit: 'kg',
        farmer_id: user.id,
        is_organic: false
      })
      .returning()
      .execute();

    const [order] = await db.insert(ordersTable)
      .values({
        buyer_id: buyer.id,
        farmer_id: user.id,
        product_id: product.id,
        quantity: 5,
        unit_price: '19.99',
        total_amount: '99.95',
        delivery_address: '123 Test St',
        status: 'pending'
      })
      .returning()
      .execute();

    const [payment] = await db.insert(paymentsTable)
      .values({
        order_id: order.id,
        amount: '99.95',
        payment_method: 'credit_card',
        status: 'pending'
      })
      .returning()
      .execute();

    const input: UpdatePaymentStatusInput = {
      id: payment.id,
      status: 'completed',
      transaction_id: 'txn_123456789'
    };

    const result = await updatePaymentStatus(input);

    // Basic field validation
    expect(result.id).toEqual(payment.id);
    expect(result.status).toEqual('completed');
    expect(result.transaction_id).toEqual('txn_123456789');
    expect(result.amount).toEqual(99.95);
    expect(typeof result.amount).toBe('number');
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save updated payment to database', async () => {
    // Create prerequisite data
    const [user] = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    const [buyer] = await db.insert(usersTable)
      .values({
        name: 'Test Buyer',
        email: 'buyer@test.com',
        role: 'buyer'
      })
      .returning()
      .execute();

    const [product] = await db.insert(productsTable)
      .values({
        title: 'Test Product',
        category: 'fresh_produce',
        price: '19.99',
        quantity: 100,
        unit: 'kg',
        farmer_id: user.id,
        is_organic: false
      })
      .returning()
      .execute();

    const [order] = await db.insert(ordersTable)
      .values({
        buyer_id: buyer.id,
        farmer_id: user.id,
        product_id: product.id,
        quantity: 5,
        unit_price: '19.99',
        total_amount: '99.95',
        delivery_address: '123 Test St',
        status: 'pending'
      })
      .returning()
      .execute();

    const [payment] = await db.insert(paymentsTable)
      .values({
        order_id: order.id,
        amount: '99.95',
        payment_method: 'credit_card',
        status: 'pending'
      })
      .returning()
      .execute();

    const input: UpdatePaymentStatusInput = {
      id: payment.id,
      status: 'completed',
      transaction_id: 'txn_123456789'
    };

    await updatePaymentStatus(input);

    // Query database to verify update
    const payments = await db.select()
      .from(paymentsTable)
      .where(eq(paymentsTable.id, payment.id))
      .execute();

    expect(payments).toHaveLength(1);
    expect(payments[0].status).toEqual('completed');
    expect(payments[0].transaction_id).toEqual('txn_123456789');
    expect(payments[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle refund status update', async () => {
    // Create prerequisite data
    const [user] = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    const [buyer] = await db.insert(usersTable)
      .values({
        name: 'Test Buyer',
        email: 'buyer@test.com',
        role: 'buyer'
      })
      .returning()
      .execute();

    const [product] = await db.insert(productsTable)
      .values({
        title: 'Test Product',
        category: 'fresh_produce',
        price: '19.99',
        quantity: 100,
        unit: 'kg',
        farmer_id: user.id,
        is_organic: false
      })
      .returning()
      .execute();

    const [order] = await db.insert(ordersTable)
      .values({
        buyer_id: buyer.id,
        farmer_id: user.id,
        product_id: product.id,
        quantity: 5,
        unit_price: '19.99',
        total_amount: '99.95',
        delivery_address: '123 Test St',
        status: 'pending'
      })
      .returning()
      .execute();

    const [payment] = await db.insert(paymentsTable)
      .values({
        order_id: order.id,
        amount: '99.95',
        payment_method: 'credit_card',
        status: 'completed',
        transaction_id: 'original_txn_123'
      })
      .returning()
      .execute();

    const input: UpdatePaymentStatusInput = {
      id: payment.id,
      status: 'refunded',
      transaction_id: 'refund_txn_456'
    };

    const result = await updatePaymentStatus(input);

    expect(result.status).toEqual('refunded');
    expect(result.transaction_id).toEqual('refund_txn_456');
  });

  it('should throw error for non-existent payment', async () => {
    const input: UpdatePaymentStatusInput = {
      id: 999999,
      status: 'completed',
      transaction_id: 'txn_123'
    };

    await expect(updatePaymentStatus(input)).rejects.toThrow(/payment with id 999999 not found/i);
  });

  it('should handle null transaction_id', async () => {
    // Create prerequisite data
    const [user] = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    const [buyer] = await db.insert(usersTable)
      .values({
        name: 'Test Buyer',
        email: 'buyer@test.com',
        role: 'buyer'
      })
      .returning()
      .execute();

    const [product] = await db.insert(productsTable)
      .values({
        title: 'Test Product',
        category: 'fresh_produce',
        price: '19.99',
        quantity: 100,
        unit: 'kg',
        farmer_id: user.id,
        is_organic: false
      })
      .returning()
      .execute();

    const [order] = await db.insert(ordersTable)
      .values({
        buyer_id: buyer.id,
        farmer_id: user.id,
        product_id: product.id,
        quantity: 5,
        unit_price: '19.99',
        total_amount: '99.95',
        delivery_address: '123 Test St',
        status: 'pending'
      })
      .returning()
      .execute();

    const [payment] = await db.insert(paymentsTable)
      .values({
        order_id: order.id,
        amount: '99.95',
        payment_method: 'credit_card',
        status: 'pending'
      })
      .returning()
      .execute();

    const input: UpdatePaymentStatusInput = {
      id: payment.id,
      status: 'failed',
      transaction_id: null
    };

    const result = await updatePaymentStatus(input);

    expect(result.status).toEqual('failed');
    expect(result.transaction_id).toBeNull();
  });
});
