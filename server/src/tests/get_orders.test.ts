
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, productsTable, ordersTable } from '../db/schema';
import { type CreateUserInput, type CreateProductInput, type CreateOrderInput } from '../schema';
import { getOrders, type GetOrdersFilters } from '../handlers/get_orders';

// Test data
const testBuyer: CreateUserInput = {
  name: 'Test Buyer',
  email: 'buyer@test.com',
  phone: '123-456-7890',
  role: 'buyer',
  location: 'Test City'
};

const testFarmer: CreateUserInput = {
  name: 'Test Farmer',
  email: 'farmer@test.com',
  phone: '098-765-4321',
  role: 'farmer',
  location: 'Farm Town'
};

const testProduct: CreateProductInput = {
  title: 'Test Tomatoes',
  description: 'Fresh organic tomatoes',
  category: 'fresh_produce',
  price: 5.99,
  quantity: 100,
  unit: 'kg',
  location: 'Farm Location',
  farmer_id: 0, // Will be set after farmer creation
  images: ['image1.jpg', 'image2.jpg'],
  is_organic: true,
  harvest_date: new Date()
};

describe('getOrders', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no orders exist', async () => {
    const result = await getOrders();
    expect(result).toEqual([]);
  });

  it('should return all orders when no filters provided', async () => {
    // Create test users
    const [buyer] = await db.insert(usersTable)
      .values(testBuyer)
      .returning()
      .execute();

    const [farmer] = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();

    // Create test product
    const [product] = await db.insert(productsTable)
      .values({
        ...testProduct,
        farmer_id: farmer.id,
        price: testProduct.price.toString()
      })
      .returning()
      .execute();

    // Create test orders
    const orderData1: CreateOrderInput = {
      buyer_id: buyer.id,
      farmer_id: farmer.id,
      product_id: product.id,
      quantity: 10,
      unit_price: 5.99,
      delivery_address: '123 Test St',
      notes: 'First order'
    };

    const orderData2: CreateOrderInput = {
      buyer_id: buyer.id,
      farmer_id: farmer.id,
      product_id: product.id,
      quantity: 5,
      unit_price: 5.99,
      delivery_address: '456 Test Ave',
      notes: 'Second order'
    };

    await db.insert(ordersTable)
      .values([
        {
          ...orderData1,
          unit_price: orderData1.unit_price.toString(),
          total_amount: (orderData1.quantity * orderData1.unit_price).toString()
        },
        {
          ...orderData2,
          unit_price: orderData2.unit_price.toString(),
          total_amount: (orderData2.quantity * orderData2.unit_price).toString()
        }
      ])
      .execute();

    const result = await getOrders();

    expect(result).toHaveLength(2);
    expect(result[0].buyer_id).toEqual(buyer.id);
    expect(result[0].farmer_id).toEqual(farmer.id);
    expect(result[0].product_id).toEqual(product.id);
    expect(result[0].quantity).toEqual(10);
    expect(result[0].unit_price).toEqual(5.99);
    expect(result[0].total_amount).toEqual(59.9);
    expect(result[0].status).toEqual('pending');
    expect(result[0].delivery_address).toEqual('123 Test St');
    expect(result[0].notes).toEqual('First order');
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should filter orders by buyer_id', async () => {
    // Create test users
    const [buyer1] = await db.insert(usersTable)
      .values(testBuyer)
      .returning()
      .execute();

    const [buyer2] = await db.insert(usersTable)
      .values({
        ...testBuyer,
        email: 'buyer2@test.com',
        name: 'Test Buyer 2'
      })
      .returning()
      .execute();

    const [farmer] = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();

    // Create test product
    const [product] = await db.insert(productsTable)
      .values({
        ...testProduct,
        farmer_id: farmer.id,
        price: testProduct.price.toString()
      })
      .returning()
      .execute();

    // Create orders for different buyers
    await db.insert(ordersTable)
      .values([
        {
          buyer_id: buyer1.id,
          farmer_id: farmer.id,
          product_id: product.id,
          quantity: 10,
          unit_price: '5.99',
          total_amount: '59.90',
          delivery_address: '123 Test St',
          notes: 'Buyer 1 order'
        },
        {
          buyer_id: buyer2.id,
          farmer_id: farmer.id,
          product_id: product.id,
          quantity: 5,
          unit_price: '5.99',
          total_amount: '29.95',
          delivery_address: '456 Test Ave',
          notes: 'Buyer 2 order'
        }
      ])
      .execute();

    const filters: GetOrdersFilters = { buyer_id: buyer1.id };
    const result = await getOrders(filters);

    expect(result).toHaveLength(1);
    expect(result[0].buyer_id).toEqual(buyer1.id);
    expect(result[0].notes).toEqual('Buyer 1 order');
  });

  it('should filter orders by farmer_id', async () => {
    // Create test users
    const [buyer] = await db.insert(usersTable)
      .values(testBuyer)
      .returning()
      .execute();

    const [farmer1] = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();

    const [farmer2] = await db.insert(usersTable)
      .values({
        ...testFarmer,
        email: 'farmer2@test.com',
        name: 'Test Farmer 2'
      })
      .returning()
      .execute();

    // Create test products for different farmers
    const [product1] = await db.insert(productsTable)
      .values({
        ...testProduct,
        farmer_id: farmer1.id,
        price: testProduct.price.toString()
      })
      .returning()
      .execute();

    const [product2] = await db.insert(productsTable)
      .values({
        ...testProduct,
        title: 'Test Carrots',
        farmer_id: farmer2.id,
        price: testProduct.price.toString()
      })
      .returning()
      .execute();

    // Create orders for different farmers
    await db.insert(ordersTable)
      .values([
        {
          buyer_id: buyer.id,
          farmer_id: farmer1.id,
          product_id: product1.id,
          quantity: 10,
          unit_price: '5.99',
          total_amount: '59.90',
          delivery_address: '123 Test St',
          notes: 'Farmer 1 order'
        },
        {
          buyer_id: buyer.id,
          farmer_id: farmer2.id,
          product_id: product2.id,
          quantity: 5,
          unit_price: '5.99',
          total_amount: '29.95',
          delivery_address: '456 Test Ave',
          notes: 'Farmer 2 order'
        }
      ])
      .execute();

    const filters: GetOrdersFilters = { farmer_id: farmer2.id };
    const result = await getOrders(filters);

    expect(result).toHaveLength(1);
    expect(result[0].farmer_id).toEqual(farmer2.id);
    expect(result[0].notes).toEqual('Farmer 2 order');
  });

  it('should filter orders by status', async () => {
    // Create test users
    const [buyer] = await db.insert(usersTable)
      .values(testBuyer)
      .returning()
      .execute();

    const [farmer] = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();

    // Create test product
    const [product] = await db.insert(productsTable)
      .values({
        ...testProduct,
        farmer_id: farmer.id,
        price: testProduct.price.toString()
      })
      .returning()
      .execute();

    // Create orders with different statuses
    await db.insert(ordersTable)
      .values([
        {
          buyer_id: buyer.id,
          farmer_id: farmer.id,
          product_id: product.id,
          quantity: 10,
          unit_price: '5.99',
          total_amount: '59.90',
          status: 'pending',
          delivery_address: '123 Test St',
          notes: 'Pending order'
        },
        {
          buyer_id: buyer.id,
          farmer_id: farmer.id,
          product_id: product.id,
          quantity: 5,
          unit_price: '5.99',
          total_amount: '29.95',
          status: 'confirmed',
          delivery_address: '456 Test Ave',
          notes: 'Confirmed order'
        }
      ])
      .execute();

    const filters: GetOrdersFilters = { status: 'confirmed' };
    const result = await getOrders(filters);

    expect(result).toHaveLength(1);
    expect(result[0].status).toEqual('confirmed');
    expect(result[0].notes).toEqual('Confirmed order');
  });

  it('should filter orders by product_id', async () => {
    // Create test users
    const [buyer] = await db.insert(usersTable)
      .values(testBuyer)
      .returning()
      .execute();

    const [farmer] = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();

    // Create test products
    const [product1] = await db.insert(productsTable)
      .values({
        ...testProduct,
        farmer_id: farmer.id,
        price: testProduct.price.toString()
      })
      .returning()
      .execute();

    const [product2] = await db.insert(productsTable)
      .values({
        ...testProduct,
        title: 'Test Carrots',
        farmer_id: farmer.id,
        price: testProduct.price.toString()
      })
      .returning()
      .execute();

    // Create orders for different products
    await db.insert(ordersTable)
      .values([
        {
          buyer_id: buyer.id,
          farmer_id: farmer.id,
          product_id: product1.id,
          quantity: 10,
          unit_price: '5.99',
          total_amount: '59.90',
          delivery_address: '123 Test St',
          notes: 'Product 1 order'
        },
        {
          buyer_id: buyer.id,
          farmer_id: farmer.id,
          product_id: product2.id,
          quantity: 5,
          unit_price: '5.99',
          total_amount: '29.95',
          delivery_address: '456 Test Ave',
          notes: 'Product 2 order'
        }
      ])
      .execute();

    const filters: GetOrdersFilters = { product_id: product2.id };
    const result = await getOrders(filters);

    expect(result).toHaveLength(1);
    expect(result[0].product_id).toEqual(product2.id);
    expect(result[0].notes).toEqual('Product 2 order');
  });

  it('should filter orders with multiple conditions', async () => {
    // Create test users
    const [buyer1] = await db.insert(usersTable)
      .values(testBuyer)
      .returning()
      .execute();

    const [buyer2] = await db.insert(usersTable)
      .values({
        ...testBuyer,
        email: 'buyer2@test.com',
        name: 'Test Buyer 2'
      })
      .returning()
      .execute();

    const [farmer] = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();

    // Create test product
    const [product] = await db.insert(productsTable)
      .values({
        ...testProduct,
        farmer_id: farmer.id,
        price: testProduct.price.toString()
      })
      .returning()
      .execute();

    // Create orders with different combinations
    await db.insert(ordersTable)
      .values([
        {
          buyer_id: buyer1.id,
          farmer_id: farmer.id,
          product_id: product.id,
          quantity: 10,
          unit_price: '5.99',
          total_amount: '59.90',
          status: 'pending',
          delivery_address: '123 Test St',
          notes: 'Buyer1 pending'
        },
        {
          buyer_id: buyer1.id,
          farmer_id: farmer.id,
          product_id: product.id,
          quantity: 5,
          unit_price: '5.99',
          total_amount: '29.95',
          status: 'confirmed',
          delivery_address: '456 Test Ave',
          notes: 'Buyer1 confirmed'
        },
        {
          buyer_id: buyer2.id,
          farmer_id: farmer.id,
          product_id: product.id,
          quantity: 3,
          unit_price: '5.99',
          total_amount: '17.97',
          status: 'pending',
          delivery_address: '789 Test Blvd',
          notes: 'Buyer2 pending'
        }
      ])
      .execute();

    const filters: GetOrdersFilters = { 
      buyer_id: buyer1.id, 
      status: 'confirmed' 
    };
    const result = await getOrders(filters);

    expect(result).toHaveLength(1);
    expect(result[0].buyer_id).toEqual(buyer1.id);
    expect(result[0].status).toEqual('confirmed');
    expect(result[0].notes).toEqual('Buyer1 confirmed');
  });

  it('should return numeric types correctly', async () => {
    // Create test users
    const [buyer] = await db.insert(usersTable)
      .values(testBuyer)
      .returning()
      .execute();

    const [farmer] = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();

    // Create test product
    const [product] = await db.insert(productsTable)
      .values({
        ...testProduct,
        farmer_id: farmer.id,
        price: testProduct.price.toString()
      })
      .returning()
      .execute();

    // Create test order
    await db.insert(ordersTable)
      .values({
        buyer_id: buyer.id,
        farmer_id: farmer.id,
        product_id: product.id,
        quantity: 10,
        unit_price: '5.99',
        total_amount: '59.90',
        delivery_address: '123 Test St',
        notes: 'Test order'
      })
      .execute();

    const result = await getOrders();

    expect(result).toHaveLength(1);
    expect(typeof result[0].unit_price).toBe('number');
    expect(typeof result[0].total_amount).toBe('number');
    expect(result[0].unit_price).toEqual(5.99);
    expect(result[0].total_amount).toEqual(59.9);
  });
});
