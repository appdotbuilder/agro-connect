
import { db } from '../db';
import { productsTable } from '../db/schema';
import { type SearchProductsInput, type Product } from '../schema';
import { and, or, ilike, gte, lte, eq, SQL } from 'drizzle-orm';

export const searchProducts = async (input: SearchProductsInput): Promise<Product[]> => {
  try {
    const conditions: SQL<unknown>[] = [];

    // Text search in title and description
    if (input.query) {
      const searchPattern = `%${input.query}%`;
      conditions.push(
        or(
          ilike(productsTable.title, searchPattern),
          ilike(productsTable.description, searchPattern)
        )!
      );
    }

    // Category filtering
    if (input.category) {
      conditions.push(eq(productsTable.category, input.category));
    }

    // Location filtering
    if (input.location) {
      conditions.push(ilike(productsTable.location, `%${input.location}%`));
    }

    // Price range filtering
    if (input.min_price !== undefined) {
      conditions.push(gte(productsTable.price, input.min_price.toString()));
    }

    if (input.max_price !== undefined) {
      conditions.push(lte(productsTable.price, input.max_price.toString()));
    }

    // Organic certification filtering
    if (input.is_organic !== undefined) {
      conditions.push(eq(productsTable.is_organic, input.is_organic));
    }

    // Build final query
    const results = conditions.length > 0
      ? await db.select()
          .from(productsTable)
          .where(conditions.length === 1 ? conditions[0] : and(...conditions))
          .execute()
      : await db.select()
          .from(productsTable)
          .execute();

    // Convert numeric fields back to numbers and handle nullable arrays
    return results.map(product => ({
      ...product,
      price: parseFloat(product.price),
      images: product.images as string[] | null
    }));
  } catch (error) {
    console.error('Product search failed:', error);
    throw error;
  }
};
