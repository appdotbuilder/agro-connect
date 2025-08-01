
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, productsTable } from '../db/schema';
import { type CreateUserInput, type CreateProductInput } from '../schema';
import { getProducts } from '../handlers/get_products';

// Test user data
const testUser: CreateUserInput = {
  name: 'Test Farmer',
  email: 'farmer@test.com',
  phone: '1234567890',
  role: 'farmer',
  location: 'Test Farm'
};

// Test product data
const testProduct1: CreateProductInput = {
  title: 'Fresh Tomatoes',
  description: 'Organic vine-ripened tomatoes',
  category: 'fresh_produce',
  price: 5.99,
  quantity: 100,
  unit: 'kg',
  location: 'California',
  farmer_id: 1, // Will be set after user creation
  images: ['tomato1.jpg', 'tomato2.jpg'],
  is_organic: true,
  harvest_date: new Date('2024-01-15')
};

const testProduct2: CreateProductInput = {
  title: 'Organic Carrots',
  description: 'Fresh carrots from our farm',
  category: 'fresh_produce',
  price: 3.50,
  quantity: 50,
  unit: 'kg',
  location: 'Oregon',
  farmer_id: 1, // Will be set after user creation
  images: null,
  is_organic: true,
  harvest_date: null
};

describe('getProducts', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no products exist', async () => {
    const result = await getProducts();
    expect(result).toEqual([]);
  });

  it('should return all products with correct field types', async () => {
    // Create user first
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Create products
    await db.insert(productsTable)
      .values([
        {
          ...testProduct1,
          farmer_id: userId,
          price: testProduct1.price.toString()
        },
        {
          ...testProduct2,
          farmer_id: userId,
          price: testProduct2.price.toString()
        }
      ])
      .execute();

    const result = await getProducts();

    expect(result).toHaveLength(2);

    // Check first product
    const product1 = result.find(p => p.title === 'Fresh Tomatoes');
    expect(product1).toBeDefined();
    expect(product1!.title).toEqual('Fresh Tomatoes');
    expect(product1!.description).toEqual('Organic vine-ripened tomatoes');
    expect(product1!.category).toEqual('fresh_produce');
    expect(product1!.price).toEqual(5.99);
    expect(typeof product1!.price).toBe('number');
    expect(product1!.quantity).toEqual(100);
    expect(product1!.unit).toEqual('kg');
    expect(product1!.location).toEqual('California');
    expect(product1!.farmer_id).toEqual(userId);
    expect(product1!.images).toEqual(['tomato1.jpg', 'tomato2.jpg']);
    expect(product1!.is_organic).toBe(true);
    expect(product1!.harvest_date).toBeInstanceOf(Date);
    expect(product1!.created_at).toBeInstanceOf(Date);
    expect(product1!.updated_at).toBeInstanceOf(Date);

    // Check second product
    const product2 = result.find(p => p.title === 'Organic Carrots');
    expect(product2).toBeDefined();
    expect(product2!.price).toEqual(3.50);
    expect(typeof product2!.price).toBe('number');
    expect(product2!.images).toBeNull();
    expect(product2!.harvest_date).toBeNull();
  });

  it('should return products ordered by creation date (newest first)', async () => {
    // Create user first
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Create first product
    const firstProduct = await db.insert(productsTable)
      .values({
        ...testProduct1,
        farmer_id: userId,
        price: testProduct1.price.toString()
      })
      .returning()
      .execute();

    // Wait a bit to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    // Create second product
    const secondProduct = await db.insert(productsTable)
      .values({
        ...testProduct2,
        farmer_id: userId,
        price: testProduct2.price.toString()
      })
      .returning()
      .execute();

    const result = await getProducts();

    expect(result).toHaveLength(2);
    // Second product should be first (newer)
    expect(result[0].title).toEqual('Organic Carrots');
    expect(result[1].title).toEqual('Fresh Tomatoes');
    
    // Verify timestamps are ordered correctly
    expect(result[0].created_at.getTime()).toBeGreaterThanOrEqual(result[1].created_at.getTime());
  });

  it('should handle products with minimal required fields', async () => {
    // Create user first
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Create product with minimal fields
    const minimalProduct: CreateProductInput = {
      title: 'Basic Product',
      description: null,
      category: 'seeds',
      price: 10.00,
      quantity: 25,
      unit: 'packet',
      location: null,
      farmer_id: userId,
      images: null,
      is_organic: false,
      harvest_date: null
    };

    await db.insert(productsTable)
      .values({
        ...minimalProduct,
        price: minimalProduct.price.toString()
      })
      .execute();

    const result = await getProducts();

    expect(result).toHaveLength(1);
    expect(result[0].title).toEqual('Basic Product');
    expect(result[0].description).toBeNull();
    expect(result[0].location).toBeNull();
    expect(result[0].images).toBeNull();
    expect(result[0].is_organic).toBe(false);
    expect(result[0].harvest_date).toBeNull();
    expect(result[0].price).toEqual(10.00);
    expect(typeof result[0].price).toBe('number');
  });
});
