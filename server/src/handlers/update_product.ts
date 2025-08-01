
import { db } from '../db';
import { productsTable } from '../db/schema';
import { type UpdateProductInput, type Product } from '../schema';
import { eq } from 'drizzle-orm';

export const updateProduct = async (input: UpdateProductInput): Promise<Product> => {
  try {
    // First, verify the product exists
    const existingProduct = await db.select()
      .from(productsTable)
      .where(eq(productsTable.id, input.id))
      .execute();

    if (existingProduct.length === 0) {
      throw new Error('Product not found');
    }

    // Build update object with only provided fields
    const updateData: any = {};
    
    if (input.title !== undefined) updateData.title = input.title;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.category !== undefined) updateData.category = input.category;
    if (input.price !== undefined) updateData.price = input.price.toString();
    if (input.quantity !== undefined) updateData.quantity = input.quantity;
    if (input.unit !== undefined) updateData.unit = input.unit;
    if (input.location !== undefined) updateData.location = input.location;
    if (input.images !== undefined) updateData.images = input.images;
    if (input.is_organic !== undefined) updateData.is_organic = input.is_organic;
    if (input.harvest_date !== undefined) updateData.harvest_date = input.harvest_date;
    
    // Always update the updated_at timestamp
    updateData.updated_at = new Date();

    // Update the product
    const result = await db.update(productsTable)
      .set(updateData)
      .where(eq(productsTable.id, input.id))
      .returning()
      .execute();

    // Convert numeric fields back to numbers and handle images type casting
    const product = result[0];
    return {
      ...product,
      price: parseFloat(product.price),
      images: product.images as string[] | null
    };
  } catch (error) {
    console.error('Product update failed:', error);
    throw error;
  }
};
