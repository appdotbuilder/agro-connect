
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productsTable, usersTable } from '../db/schema';
import { type CreateProductInput } from '../schema';
import { createProduct } from '../handlers/create_product';
import { eq } from 'drizzle-orm';

// Test farmer user
const testFarmer = {
  name: 'Test Farmer',
  email: 'farmer@test.com',
  phone: '123-456-7890',
  role: 'farmer' as const,
  location: 'Test Farm'
};

// Test non-farmer user
const testBuyer = {
  name: 'Test Buyer',
  email: 'buyer@test.com',
  phone: '098-765-4321',
  role: 'buyer' as const,
  location: 'Test City'
};

// Simple test input
const testInput: CreateProductInput = {
  title: 'Fresh Tomatoes',
  description: 'Organic red tomatoes',
  category: 'fresh_produce',
  price: 5.99,
  quantity: 100,
  unit: 'kg',
  location: 'Farm Location',
  farmer_id: 1, // Will be set dynamically
  images: ['image1.jpg', 'image2.jpg'],
  is_organic: true,
  harvest_date: new Date('2024-01-15')
};

describe('createProduct', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a product with valid farmer', async () => {
    // Create test farmer
    const farmerResult = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();
    
    const input = {
      ...testInput,
      farmer_id: farmerResult[0].id
    };

    const result = await createProduct(input);

    // Basic field validation
    expect(result.title).toEqual('Fresh Tomatoes');
    expect(result.description).toEqual('Organic red tomatoes');
    expect(result.category).toEqual('fresh_produce');
    expect(result.price).toEqual(5.99);
    expect(typeof result.price).toEqual('number');
    expect(result.quantity).toEqual(100);
    expect(result.unit).toEqual('kg');
    expect(result.location).toEqual('Farm Location');
    expect(result.farmer_id).toEqual(farmerResult[0].id);
    expect(result.images).toEqual(['image1.jpg', 'image2.jpg']);
    expect(result.is_organic).toEqual(true);
    expect(result.harvest_date).toBeInstanceOf(Date);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save product to database correctly', async () => {
    // Create test farmer
    const farmerResult = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();
    
    const input = {
      ...testInput,
      farmer_id: farmerResult[0].id
    };

    const result = await createProduct(input);

    // Query using proper drizzle syntax
    const products = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, result.id))
      .execute();

    expect(products).toHaveLength(1);
    const savedProduct = products[0];
    expect(savedProduct.title).toEqual('Fresh Tomatoes');
    expect(savedProduct.description).toEqual('Organic red tomatoes');
    expect(savedProduct.category).toEqual('fresh_produce');
    expect(parseFloat(savedProduct.price)).toEqual(5.99);
    expect(savedProduct.quantity).toEqual(100);
    expect(savedProduct.unit).toEqual('kg');
    expect(savedProduct.location).toEqual('Farm Location');
    expect(savedProduct.farmer_id).toEqual(farmerResult[0].id);
    expect(savedProduct.images).toEqual(['image1.jpg', 'image2.jpg']);
    expect(savedProduct.is_organic).toEqual(true);
    expect(savedProduct.harvest_date).toBeInstanceOf(Date);
    expect(savedProduct.created_at).toBeInstanceOf(Date);
    expect(savedProduct.updated_at).toBeInstanceOf(Date);
  });

  it('should create product with minimal fields', async () => {
    // Create test farmer
    const farmerResult = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();

    const minimalInput: CreateProductInput = {
      title: 'Simple Product',
      description: null,
      category: 'seeds',
      price: 10.50,
      quantity: 50,
      unit: 'packets',
      location: null,
      farmer_id: farmerResult[0].id,
      images: null,
      is_organic: false, // Default value
      harvest_date: null
    };

    const result = await createProduct(minimalInput);

    expect(result.title).toEqual('Simple Product');
    expect(result.description).toBeNull();
    expect(result.category).toEqual('seeds');
    expect(result.price).toEqual(10.50);
    expect(result.location).toBeNull();
    expect(result.images).toBeNull();
    expect(result.is_organic).toEqual(false);
    expect(result.harvest_date).toBeNull();
    expect(result.id).toBeDefined();
  });

  it('should throw error when farmer does not exist', async () => {
    const input = {
      ...testInput,
      farmer_id: 999 // Non-existent farmer ID
    };

    expect(createProduct(input)).rejects.toThrow(/farmer not found/i);
  });

  it('should throw error when user is not a farmer', async () => {
    // Create test buyer (non-farmer)
    const buyerResult = await db.insert(usersTable)
      .values(testBuyer)
      .returning()
      .execute();
    
    const input = {
      ...testInput,
      farmer_id: buyerResult[0].id
    };

    expect(createProduct(input)).rejects.toThrow(/must have farmer role/i);
  });

  it('should handle different product categories', async () => {
    // Create test farmer
    const farmerResult = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();

    const categories = ['fresh_produce', 'livestock', 'seeds', 'equipment'] as const;
    
    for (const category of categories) {
      const input = {
        ...testInput,
        title: `Test ${category}`,
        category,
        farmer_id: farmerResult[0].id
      };

      const result = await createProduct(input);
      expect(result.category).toEqual(category);
      expect(result.title).toEqual(`Test ${category}`);
    }
  });
});
