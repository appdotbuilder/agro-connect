
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, productsTable } from '../db/schema';
import { type SearchProductsInput } from '../schema';
import { searchProducts } from '../handlers/search_products';

describe('searchProducts', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all products when no filters are provided', async () => {
    // Create test user first
    const [farmer] = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    // Create test products
    await db.insert(productsTable)
      .values([
        {
          title: 'Fresh Tomatoes',
          description: 'Red ripe tomatoes',
          category: 'fresh_produce',
          price: '5.99',
          quantity: 100,
          unit: 'kg',
          farmer_id: farmer.id,
          is_organic: true
        },
        {
          title: 'Organic Carrots',
          description: 'Sweet organic carrots',
          category: 'fresh_produce',
          price: '3.50',
          quantity: 50,
          unit: 'kg',
          farmer_id: farmer.id,
          is_organic: true
        }
      ])
      .execute();

    const input: SearchProductsInput = {};
    const results = await searchProducts(input);

    expect(results).toHaveLength(2);
    expect(results[0].price).toEqual(5.99);
    expect(typeof results[0].price).toBe('number');
  });

  it('should filter products by text query in title', async () => {
    // Create test user first
    const [farmer] = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    await db.insert(productsTable)
      .values([
        {
          title: 'Fresh Tomatoes',
          description: 'Red ripe tomatoes',
          category: 'fresh_produce',
          price: '5.99',
          quantity: 100,
          unit: 'kg',
          farmer_id: farmer.id
        },
        {
          title: 'Organic Carrots',
          description: 'Sweet carrots',
          category: 'fresh_produce',
          price: '3.50',
          quantity: 50,
          unit: 'kg',
          farmer_id: farmer.id
        }
      ])
      .execute();

    const input: SearchProductsInput = {
      query: 'tomato'
    };
    const results = await searchProducts(input);

    expect(results).toHaveLength(1);
    expect(results[0].title).toEqual('Fresh Tomatoes');
  });

  it('should filter products by text query in description', async () => {
    // Create test user first
    const [farmer] = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    await db.insert(productsTable)
      .values([
        {
          title: 'Fresh Vegetables',
          description: 'Red ripe tomatoes from our farm',
          category: 'fresh_produce',
          price: '5.99',
          quantity: 100,
          unit: 'kg',
          farmer_id: farmer.id
        },
        {
          title: 'Root Vegetables',
          description: 'Sweet carrots and potatoes',
          category: 'fresh_produce',
          price: '3.50',
          quantity: 50,
          unit: 'kg',
          farmer_id: farmer.id
        }
      ])
      .execute();

    const input: SearchProductsInput = {
      query: 'tomatoes'
    };
    const results = await searchProducts(input);

    expect(results).toHaveLength(1);
    expect(results[0].description).toContain('tomatoes');
  });

  it('should filter products by category', async () => {
    // Create test user first
    const [farmer] = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    await db.insert(productsTable)
      .values([
        {
          title: 'Fresh Tomatoes',
          category: 'fresh_produce',
          price: '5.99',
          quantity: 100,
          unit: 'kg',
          farmer_id: farmer.id
        },
        {
          title: 'Farming Equipment',
          category: 'equipment',
          price: '299.99',
          quantity: 1,
          unit: 'piece',
          farmer_id: farmer.id
        }
      ])
      .execute();

    const input: SearchProductsInput = {
      category: 'fresh_produce'
    };
    const results = await searchProducts(input);

    expect(results).toHaveLength(1);
    expect(results[0].category).toEqual('fresh_produce');
  });

  it('should filter products by location', async () => {
    // Create test user first
    const [farmer] = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    await db.insert(productsTable)
      .values([
        {
          title: 'California Tomatoes',
          category: 'fresh_produce',
          price: '5.99',
          quantity: 100,
          unit: 'kg',
          location: 'California, USA',
          farmer_id: farmer.id
        },
        {
          title: 'Texas Carrots',
          category: 'fresh_produce',
          price: '3.50',
          quantity: 50,
          unit: 'kg',
          location: 'Texas, USA',
          farmer_id: farmer.id
        }
      ])
      .execute();

    const input: SearchProductsInput = {
      location: 'California'
    };
    const results = await searchProducts(input);

    expect(results).toHaveLength(1);
    expect(results[0].location).toContain('California');
  });

  it('should filter products by price range', async () => {
    // Create test user first
    const [farmer] = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    await db.insert(productsTable)
      .values([
        {
          title: 'Cheap Carrots',
          category: 'fresh_produce',
          price: '2.99',
          quantity: 50,
          unit: 'kg',
          farmer_id: farmer.id
        },
        {
          title: 'Premium Tomatoes',
          category: 'fresh_produce',
          price: '8.99',
          quantity: 30,
          unit: 'kg',
          farmer_id: farmer.id
        },
        {
          title: 'Regular Lettuce',
          category: 'fresh_produce',
          price: '4.50',
          quantity: 25,
          unit: 'kg',
          farmer_id: farmer.id
        }
      ])
      .execute();

    const input: SearchProductsInput = {
      min_price: 3.00,
      max_price: 6.00
    };
    const results = await searchProducts(input);

    expect(results).toHaveLength(1);
    expect(results[0].title).toEqual('Regular Lettuce');
    expect(results[0].price).toEqual(4.50);
  });

  it('should filter products by organic certification', async () => {
    // Create test user first
    const [farmer] = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    await db.insert(productsTable)
      .values([
        {
          title: 'Organic Tomatoes',
          category: 'fresh_produce',
          price: '7.99',
          quantity: 50,
          unit: 'kg',
          farmer_id: farmer.id,
          is_organic: true
        },
        {
          title: 'Regular Carrots',
          category: 'fresh_produce',
          price: '3.50',
          quantity: 100,
          unit: 'kg',
          farmer_id: farmer.id,
          is_organic: false
        }
      ])
      .execute();

    const input: SearchProductsInput = {
      is_organic: true
    };
    const results = await searchProducts(input);

    expect(results).toHaveLength(1);
    expect(results[0].is_organic).toBe(true);
    expect(results[0].title).toEqual('Organic Tomatoes');
  });

  it('should combine multiple filters', async () => {
    // Create test user first
    const [farmer] = await db.insert(usersTable)
      .values({
        name: 'Test Farmer',
        email: 'farmer@test.com',
        role: 'farmer'
      })
      .returning()
      .execute();

    await db.insert(productsTable)
      .values([
        {
          title: 'Organic California Tomatoes',
          description: 'Premium organic tomatoes',
          category: 'fresh_produce',
          price: '6.99',
          quantity: 50,
          unit: 'kg',
          location: 'California, USA',
          farmer_id: farmer.id,
          is_organic: true
        },
        {
          title: 'Regular Texas Tomatoes',
          description: 'Fresh tomatoes',
          category: 'fresh_produce',
          price: '4.99',
          quantity: 100,
          unit: 'kg',
          location: 'Texas, USA',
          farmer_id: farmer.id,
          is_organic: false
        },
        {
          title: 'Organic California Carrots',
          description: 'Sweet organic carrots',
          category: 'fresh_produce',
          price: '5.50',
          quantity: 30,
          unit: 'kg',
          location: 'California, USA',
          farmer_id: farmer.id,
          is_organic: true
        }
      ])
      .execute();

    const input: SearchProductsInput = {
      query: 'tomatoes',
      location: 'California',
      is_organic: true,
      min_price: 5.00
    };
    const results = await searchProducts(input);

    expect(results).toHaveLength(1);
    expect(results[0].title).toEqual('Organic California Tomatoes');
    expect(results[0].is_organic).toBe(true);
    expect(results[0].location).toContain('California');
    expect(results[0].price).toBeGreaterThanOrEqual(5.00);
  });
});
