
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { ordersTable, usersTable, productsTable } from '../db/schema';
import { type CreateOrderInput } from '../schema';
import { createOrder } from '../handlers/create_order';
import { eq } from 'drizzle-orm';

describe('createOrder', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let buyerId: number;
  let farmerId: number;
  let productId: number;

  beforeEach(async () => {
    // Create buyer
    const buyerResult = await db.insert(usersTable)
      .values({
        name: 'Test Buyer',
        email: 'buyer@test.com',
        role: 'buyer',
        phone: null,
        location: null
      })
      .returning()
      .execute();
    buyerId = buyerResult[0].id;

    // Create farmer
    const farmerResult = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer',
        phone: null,
        location: null
      })
      .returning()
      .execute();
    farmerId = farmerResult[0].id;

    // Create product
    const productResult = await db.insert(productsTable)
      .values({
        title: 'Test Tomatoes',
        description: 'Fresh tomatoes',
        category: 'fresh_produce',
        price: '5.99',
        quantity: 100,
        unit: 'kg',
        farmer_id: farmerId,
        location: null,
        images: null,
        is_organic: false,
        harvest_date: null
      })
      .returning()
      .execute();
    productId = productResult[0].id;
  });

  const testInput: CreateOrderInput = {
    buyer_id: 0, // Will be set in tests
    farmer_id: 0, // Will be set in tests
    product_id: 0, // Will be set in tests
    quantity: 10,
    unit_price: 5.99,
    delivery_address: '123 Test Street, Test City',
    notes: 'Please deliver in the morning'
  };

  it('should create an order successfully', async () => {
    const input = {
      ...testInput,
      buyer_id: buyerId,
      farmer_id: farmerId,
      product_id: productId
    };

    const result = await createOrder(input);

    // Basic field validation
    expect(result.buyer_id).toEqual(buyerId);
    expect(result.farmer_id).toEqual(farmerId);
    expect(result.product_id).toEqual(productId);
    expect(result.quantity).toEqual(10);
    expect(result.unit_price).toEqual(5.99);
    expect(typeof result.unit_price).toBe('number');
    expect(result.total_amount).toEqual(59.9);
    expect(typeof result.total_amount).toBe('number');
    expect(result.status).toEqual('pending');
    expect(result.delivery_address).toEqual('123 Test Street, Test City');
    expect(result.notes).toEqual('Please deliver in the morning');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save order to database', async () => {
    const input = {
      ...testInput,
      buyer_id: buyerId,
      farmer_id: farmerId,
      product_id: productId
    };

    const result = await createOrder(input);

    // Query database to verify order was saved
    const orders = await db.select()
      .from(ordersTable)
      .where(eq(ordersTable.id, result.id))
      .execute();

    expect(orders).toHaveLength(1);
    expect(orders[0].buyer_id).toEqual(buyerId);
    expect(orders[0].farmer_id).toEqual(farmerId);
    expect(orders[0].product_id).toEqual(productId);
    expect(orders[0].quantity).toEqual(10);
    expect(parseFloat(orders[0].unit_price)).toEqual(5.99);
    expect(parseFloat(orders[0].total_amount)).toEqual(59.9);
    expect(orders[0].status).toEqual('pending');
    expect(orders[0].delivery_address).toEqual('123 Test Street, Test City');
    expect(orders[0].notes).toEqual('Please deliver in the morning');
    expect(orders[0].created_at).toBeInstanceOf(Date);
    expect(orders[0].updated_at).toBeInstanceOf(Date);
  });

  it('should calculate total amount correctly', async () => {
    const input = {
      ...testInput,
      buyer_id: buyerId,
      farmer_id: farmerId,
      product_id: productId,
      quantity: 25,
      unit_price: 3.50
    };

    const result = await createOrder(input);

    expect(result.total_amount).toEqual(87.5);
    expect(typeof result.total_amount).toBe('number');
  });

  it('should throw error when buyer does not exist', async () => {
    const input = {
      ...testInput,
      buyer_id: 99999,
      farmer_id: farmerId,
      product_id: productId
    };

    await expect(createOrder(input)).rejects.toThrow(/buyer not found/i);
  });

  it('should throw error when farmer does not exist', async () => {
    const input = {
      ...testInput,
      buyer_id: buyerId,
      farmer_id: 99999,
      product_id: productId
    };

    await expect(createOrder(input)).rejects.toThrow(/farmer not found/i);
  });

  it('should throw error when product does not exist', async () => {
    const input = {
      ...testInput,
      buyer_id: buyerId,
      farmer_id: farmerId,
      product_id: 99999
    };

    await expect(createOrder(input)).rejects.toThrow(/product not found/i);
  });

  it('should throw error when insufficient product quantity', async () => {
    const input = {
      ...testInput,
      buyer_id: buyerId,
      farmer_id: farmerId,
      product_id: productId,
      quantity: 150 // More than the available 100
    };

    await expect(createOrder(input)).rejects.toThrow(/insufficient product quantity/i);
  });

  it('should allow order with exact available quantity', async () => {
    const input = {
      ...testInput,
      buyer_id: buyerId,
      farmer_id: farmerId,
      product_id: productId,
      quantity: 100 // Exactly the available quantity
    };

    const result = await createOrder(input);

    expect(result.quantity).toEqual(100);
    expect(result.total_amount).toEqual(599);
  });
});
