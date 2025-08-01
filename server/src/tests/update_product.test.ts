
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, productsTable } from '../db/schema';
import { type UpdateProductInput, type CreateUserInput } from '../schema';
import { updateProduct } from '../handlers/update_product';
import { eq } from 'drizzle-orm';

// Test user data
const testFarmer: CreateUserInput = {
  name: 'Test Farmer',
  email: 'farmer@test.com',
  phone: '123-456-7890',
  role: 'farmer',
  location: 'Test Farm'
};

// Test product data
const testProductData = {
  title: 'Original Product',
  description: 'Original description',
  category: 'fresh_produce' as const,
  price: '15.99',
  quantity: 50,
  unit: 'kg',
  location: 'Original Location',
  images: ['original.jpg'],
  is_organic: false,
  harvest_date: new Date('2024-01-15')
};

describe('updateProduct', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update a product with all fields', async () => {
    // Create farmer first
    const farmerResult = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();
    const farmerId = farmerResult[0].id;

    // Create product
    const productResult = await db.insert(productsTable)
      .values({
        ...testProductData,
        farmer_id: farmerId
      })
      .returning()
      .execute();
    const productId = productResult[0].id;

    // Update input
    const updateInput: UpdateProductInput = {
      id: productId,
      title: 'Updated Product',
      description: 'Updated description',
      category: 'seeds',
      price: 25.99,
      quantity: 75,
      unit: 'bags',
      location: 'Updated Location',
      images: ['updated1.jpg', 'updated2.jpg'],
      is_organic: true,
      harvest_date: new Date('2024-02-20')
    };

    const result = await updateProduct(updateInput);

    // Verify all fields updated
    expect(result.id).toEqual(productId);
    expect(result.title).toEqual('Updated Product');
    expect(result.description).toEqual('Updated description');
    expect(result.category).toEqual('seeds');
    expect(result.price).toEqual(25.99);
    expect(result.quantity).toEqual(75);
    expect(result.unit).toEqual('bags');
    expect(result.location).toEqual('Updated Location');
    expect(result.images).toEqual(['updated1.jpg', 'updated2.jpg']);
    expect(result.is_organic).toEqual(true);
    expect(result.harvest_date).toEqual(new Date('2024-02-20'));
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.farmer_id).toEqual(farmerId);
  });

  it('should update only specified fields', async () => {
    // Create farmer first
    const farmerResult = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();
    const farmerId = farmerResult[0].id;

    // Create product
    const productResult = await db.insert(productsTable)
      .values({
        ...testProductData,
        farmer_id: farmerId
      })
      .returning()
      .execute();
    const productId = productResult[0].id;

    // Update only title and price
    const updateInput: UpdateProductInput = {
      id: productId,
      title: 'Partially Updated Product',
      price: 30.50
    };

    const result = await updateProduct(updateInput);

    // Verify only specified fields updated
    expect(result.title).toEqual('Partially Updated Product');
    expect(result.price).toEqual(30.50);
    
    // Verify other fields unchanged
    expect(result.description).toEqual('Original description');
    expect(result.category).toEqual('fresh_produce');
    expect(result.quantity).toEqual(50);
    expect(result.unit).toEqual('kg');
    expect(result.location).toEqual('Original Location');
    expect(result.images).toEqual(['original.jpg']);
    expect(result.is_organic).toEqual(false);
    expect(result.harvest_date).toEqual(new Date('2024-01-15'));
  });

  it('should save updated product to database', async () => {
    // Create farmer first
    const farmerResult = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();
    const farmerId = farmerResult[0].id;

    // Create product
    const productResult = await db.insert(productsTable)
      .values({
        ...testProductData,
        farmer_id: farmerId
      })
      .returning()
      .execute();
    const productId = productResult[0].id;

    // Update product
    const updateInput: UpdateProductInput = {
      id: productId,
      title: 'Database Updated Product',
      price: 40.25
    };

    await updateProduct(updateInput);

    // Verify changes persisted in database
    const products = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, productId))
      .execute();

    expect(products).toHaveLength(1);
    expect(products[0].title).toEqual('Database Updated Product');
    expect(parseFloat(products[0].price)).toEqual(40.25);
    expect(products[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle null values correctly', async () => {
    // Create farmer first
    const farmerResult = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();
    const farmerId = farmerResult[0].id;

    // Create product
    const productResult = await db.insert(productsTable)
      .values({
        ...testProductData,
        farmer_id: farmerId
      })
      .returning()
      .execute();
    const productId = productResult[0].id;

    // Update with null values
    const updateInput: UpdateProductInput = {
      id: productId,
      description: null,
      location: null,
      images: null,
      harvest_date: null
    };

    const result = await updateProduct(updateInput);

    expect(result.description).toBeNull();
    expect(result.location).toBeNull();
    expect(result.images).toBeNull();
    expect(result.harvest_date).toBeNull();
  });

  it('should throw error for non-existent product', async () => {
    const updateInput: UpdateProductInput = {
      id: 999999,
      title: 'Non-existent Product'
    };

    expect(updateProduct(updateInput)).rejects.toThrow(/product not found/i);
  });

  it('should update the updated_at timestamp', async () => {
    // Create farmer first
    const farmerResult = await db.insert(usersTable)
      .values(testFarmer)
      .returning()
      .execute();
    const farmerId = farmerResult[0].id;

    // Create product
    const productResult = await db.insert(productsTable)
      .values({
        ...testProductData,
        farmer_id: farmerId
      })
      .returning()
      .execute();
    const productId = productResult[0].id;
    const originalUpdatedAt = productResult[0].updated_at;

    // Wait a small amount to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    // Update product
    const updateInput: UpdateProductInput = {
      id: productId,
      title: 'Timestamp Test Product'
    };

    const result = await updateProduct(updateInput);

    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
  });
});
