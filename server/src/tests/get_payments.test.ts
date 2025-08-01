
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, productsTable, ordersTable, paymentsTable } from '../db/schema';
import { getPayments } from '../handlers/get_payments';

describe('getPayments', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no payments exist', async () => {
    const result = await getPayments();
    expect(result).toEqual([]);
  });

  it('should return all payments', async () => {
    // Create test user (farmer)
    const farmer = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    // Create test user (buyer)
    const buyer = await db.insert(usersTable)
      .values({
        name: 'Test Buyer',
        email: 'buyer@test.com',
        role: 'buyer'
      })
      .returning()
      .execute();

    // Create test product
    const product = await db.insert(productsTable)
      .values({
        title: 'Test Product',
        category: 'fresh_produce',
        price: '19.99',
        quantity: 100,
        unit: 'kg',
        farmer_id: farmer[0].id,
        is_organic: false
      })
      .returning()
      .execute();

    // Create test order
    const order = await db.insert(ordersTable)
      .values({
        buyer_id: buyer[0].id,
        farmer_id: farmer[0].id,
        product_id: product[0].id,
        quantity: 5,
        unit_price: '19.99',
        total_amount: '99.95',
        delivery_address: '123 Test St'
      })
      .returning()
      .execute();

    // Create test payments
    const payment1 = await db.insert(paymentsTable)
      .values({
        order_id: order[0].id,
        amount: '99.95',
        status: 'completed',
        payment_method: 'credit_card'
      })
      .returning()
      .execute();

    const payment2 = await db.insert(paymentsTable)
      .values({
        order_id: order[0].id,
        amount: '50.00',
        status: 'pending',
        payment_method: 'bank_transfer'
      })
      .returning()
      .execute();

    const result = await getPayments();

    expect(result).toHaveLength(2);
    
    // Check first payment
    const firstPayment = result.find(p => p.id === payment1[0].id);
    expect(firstPayment).toBeDefined();
    expect(firstPayment!.order_id).toEqual(order[0].id);
    expect(firstPayment!.amount).toEqual(99.95);
    expect(typeof firstPayment!.amount).toBe('number');
    expect(firstPayment!.status).toEqual('completed');
    expect(firstPayment!.payment_method).toEqual('credit_card');
    expect(firstPayment!.created_at).toBeInstanceOf(Date);
    expect(firstPayment!.updated_at).toBeInstanceOf(Date);

    // Check second payment
    const secondPayment = result.find(p => p.id === payment2[0].id);
    expect(secondPayment).toBeDefined();
    expect(secondPayment!.order_id).toEqual(order[0].id);
    expect(secondPayment!.amount).toEqual(50.00);
    expect(typeof secondPayment!.amount).toBe('number');
    expect(secondPayment!.status).toEqual('pending');
    expect(secondPayment!.payment_method).toEqual('bank_transfer');
    expect(secondPayment!.transaction_id).toBeNull();
  });

  it('should handle payments with transaction_id', async () => {
    // Create prerequisite data
    const farmer = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    const buyer = await db.insert(usersTable)
      .values({
        name: 'Test Buyer',
        email: 'buyer@test.com',
        role: 'buyer'
      })
      .returning()
      .execute();

    const product = await db.insert(productsTable)
      .values({
        title: 'Test Product',
        category: 'fresh_produce',
        price: '29.99',
        quantity: 50,
        unit: 'kg',
        farmer_id: farmer[0].id,
        is_organic: true
      })
      .returning()
      .execute();

    const order = await db.insert(ordersTable)
      .values({
        buyer_id: buyer[0].id,
        farmer_id: farmer[0].id,
        product_id: product[0].id,
        quantity: 2,
        unit_price: '29.99',
        total_amount: '59.98',
        delivery_address: '456 Test Ave'
      })
      .returning()
      .execute();

    // Create payment with transaction_id
    await db.insert(paymentsTable)
      .values({
        order_id: order[0].id,
        amount: '59.98',
        status: 'completed',
        payment_method: 'paypal',
        transaction_id: 'TXN123456'
      })
      .execute();

    const result = await getPayments();

    expect(result).toHaveLength(1);
    expect(result[0].transaction_id).toEqual('TXN123456');
    expect(result[0].amount).toEqual(59.98);
    expect(typeof result[0].amount).toBe('number');
  });
});
