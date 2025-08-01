
import { z } from 'zod';

// Enums
export const userRoleEnum = z.enum(['farmer', 'buyer', 'consumer', 'wholesaler']);
export const productCategoryEnum = z.enum(['fresh_produce', 'livestock', 'seeds', 'equipment']);
export const orderStatusEnum = z.enum(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']);
export const paymentStatusEnum = z.enum(['pending', 'completed', 'failed', 'refunded']);

export type UserRole = z.infer<typeof userRoleEnum>;
export type ProductCategory = z.infer<typeof productCategoryEnum>;
export type OrderStatus = z.infer<typeof orderStatusEnum>;
export type PaymentStatus = z.infer<typeof paymentStatusEnum>;

// User schema
export const userSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  role: userRoleEnum,
  location: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type User = z.infer<typeof userSchema>;

export const createUserInputSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().nullable(),
  role: userRoleEnum,
  location: z.string().nullable()
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;

export const updateUserInputSchema = z.object({
  id: z.number(),
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().nullable().optional(),
  location: z.string().nullable().optional()
});

export type UpdateUserInput = z.infer<typeof updateUserInputSchema>;

// Product schema
export const productSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().nullable(),
  category: productCategoryEnum,
  price: z.number(),
  quantity: z.number().int(),
  unit: z.string(),
  location: z.string().nullable(),
  farmer_id: z.number(),
  images: z.array(z.string()).nullable(),
  is_organic: z.boolean(),
  harvest_date: z.coerce.date().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Product = z.infer<typeof productSchema>;

export const createProductInputSchema = z.object({
  title: z.string().min(1),
  description: z.string().nullable(),
  category: productCategoryEnum,
  price: z.number().positive(),
  quantity: z.number().int().nonnegative(),
  unit: z.string(),
  location: z.string().nullable(),
  farmer_id: z.number(),
  images: z.array(z.string()).nullable(),
  is_organic: z.boolean().default(false),
  harvest_date: z.coerce.date().nullable()
});

export type CreateProductInput = z.infer<typeof createProductInputSchema>;

export const updateProductInputSchema = z.object({
  id: z.number(),
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  category: productCategoryEnum.optional(),
  price: z.number().positive().optional(),
  quantity: z.number().int().nonnegative().optional(),
  unit: z.string().optional(),
  location: z.string().nullable().optional(),
  images: z.array(z.string()).nullable().optional(),
  is_organic: z.boolean().optional(),
  harvest_date: z.coerce.date().nullable().optional()
});

export type UpdateProductInput = z.infer<typeof updateProductInputSchema>;

export const searchProductsInputSchema = z.object({
  query: z.string().optional(),
  category: productCategoryEnum.optional(),
  location: z.string().optional(),
  min_price: z.number().optional(),
  max_price: z.number().optional(),
  is_organic: z.boolean().optional()
});

export type SearchProductsInput = z.infer<typeof searchProductsInputSchema>;

// Order schema
export const orderSchema = z.object({
  id: z.number(),
  buyer_id: z.number(),
  farmer_id: z.number(),
  product_id: z.number(),
  quantity: z.number().int(),
  unit_price: z.number(),
  total_amount: z.number(),
  status: orderStatusEnum,
  delivery_address: z.string(),
  notes: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Order = z.infer<typeof orderSchema>;

export const createOrderInputSchema = z.object({
  buyer_id: z.number(),
  farmer_id: z.number(),
  product_id: z.number(),
  quantity: z.number().int().positive(),
  unit_price: z.number().positive(),
  delivery_address: z.string().min(1),
  notes: z.string().nullable()
});

export type CreateOrderInput = z.infer<typeof createOrderInputSchema>;

export const updateOrderStatusInputSchema = z.object({
  id: z.number(),
  status: orderStatusEnum
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusInputSchema>;

// Message schema
export const messageSchema = z.object({
  id: z.number(),
  sender_id: z.number(),
  receiver_id: z.number(),
  content: z.string(),
  is_read: z.boolean(),
  created_at: z.coerce.date()
});

export type Message = z.infer<typeof messageSchema>;

export const createMessageInputSchema = z.object({
  sender_id: z.number(),
  receiver_id: z.number(),
  content: z.string().min(1)
});

export type CreateMessageInput = z.infer<typeof createMessageInputSchema>;

export const markMessageReadInputSchema = z.object({
  id: z.number()
});

export type MarkMessageReadInput = z.infer<typeof markMessageReadInputSchema>;

// Payment schema
export const paymentSchema = z.object({
  id: z.number(),
  order_id: z.number(),
  amount: z.number(),
  status: paymentStatusEnum,
  payment_method: z.string(),
  transaction_id: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Payment = z.infer<typeof paymentSchema>;

export const createPaymentInputSchema = z.object({
  order_id: z.number(),
  amount: z.number().positive(),
  payment_method: z.string()
});

export type CreatePaymentInput = z.infer<typeof createPaymentInputSchema>;

export const updatePaymentStatusInputSchema = z.object({
  id: z.number(),
  status: paymentStatusEnum,
  transaction_id: z.string().nullable()
});

export type UpdatePaymentStatusInput = z.infer<typeof updatePaymentStatusInputSchema>;
