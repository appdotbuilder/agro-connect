
import { db } from '../db';
import { productsTable, usersTable } from '../db/schema';
import { type CreateProductInput, type Product } from '../schema';
import { eq } from 'drizzle-orm';

export const createProduct = async (input: CreateProductInput): Promise<Product> => {
  try {
    // Verify that the farmer exists and has the correct role
    const farmer = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.farmer_id))
      .execute();

    if (farmer.length === 0) {
      throw new Error('Farmer not found');
    }

    if (farmer[0].role !== 'farmer') {
      throw new Error('User must have farmer role to create products');
    }

    // Calculate total amount
    const total_amount = input.quantity * input.price;

    // Insert product record
    const result = await db.insert(productsTable)
      .values({
        title: input.title,
        description: input.description,
        category: input.category,
        price: input.price.toString(), // Convert number to string for numeric column
        quantity: input.quantity,
        unit: input.unit,
        location: input.location,
        farmer_id: input.farmer_id,
        images: input.images,
        is_organic: input.is_organic,
        harvest_date: input.harvest_date
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const product = result[0];
    return {
      ...product,
      price: parseFloat(product.price), // Convert string back to number
      images: product.images as string[] | null // Type assertion for jsonb field
    };
  } catch (error) {
    console.error('Product creation failed:', error);
    throw error;
  }
};
