
import { serial, text, pgTable, timestamp, numeric, integer, boolean, pgEnum, jsonb } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Define enums
export const userRoleEnum = pgEnum('user_role', ['farmer', 'buyer', 'consumer', 'wholesaler']);
export const productCategoryEnum = pgEnum('product_category', ['fresh_produce', 'livestock', 'seeds', 'equipment']);
export const orderStatusEnum = pgEnum('order_status', ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']);
export const paymentStatusEnum = pgEnum('payment_status', ['pending', 'completed', 'failed', 'refunded']);

// Users table
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone'),
  role: userRoleEnum('role').notNull(),
  location: text('location'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Products table
export const productsTable = pgTable('products', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  category: productCategoryEnum('category').notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  quantity: integer('quantity').notNull(),
  unit: text('unit').notNull(),
  location: text('location'),
  farmer_id: integer('farmer_id').notNull().references(() => usersTable.id),
  images: jsonb('images'), // Array of image URLs
  is_organic: boolean('is_organic').default(false).notNull(),
  harvest_date: timestamp('harvest_date'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Orders table
export const ordersTable = pgTable('orders', {
  id: serial('id').primaryKey(),
  buyer_id: integer('buyer_id').notNull().references(() => usersTable.id),
  farmer_id: integer('farmer_id').notNull().references(() => usersTable.id),
  product_id: integer('product_id').notNull().references(() => productsTable.id),
  quantity: integer('quantity').notNull(),
  unit_price: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
  total_amount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
  status: orderStatusEnum('status').default('pending').notNull(),
  delivery_address: text('delivery_address').notNull(),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Messages table
export const messagesTable = pgTable('messages', {
  id: serial('id').primaryKey(),
  sender_id: integer('sender_id').notNull().references(() => usersTable.id),
  receiver_id: integer('receiver_id').notNull().references(() => usersTable.id),
  content: text('content').notNull(),
  is_read: boolean('is_read').default(false).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Payments table
export const paymentsTable = pgTable('payments', {
  id: serial('id').primaryKey(),
  order_id: integer('order_id').notNull().references(() => ordersTable.id),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  status: paymentStatusEnum('status').default('pending').notNull(),
  payment_method: text('payment_method').notNull(),
  transaction_id: text('transaction_id'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(usersTable, ({ many }) => ({
  products: many(productsTable),
  orders_as_buyer: many(ordersTable, { relationName: 'buyer_orders' }),
  orders_as_farmer: many(ordersTable, { relationName: 'farmer_orders' }),
  sent_messages: many(messagesTable, { relationName: 'sent_messages' }),
  received_messages: many(messagesTable, { relationName: 'received_messages' }),
}));

export const productsRelations = relations(productsTable, ({ one, many }) => ({
  farmer: one(usersTable, {
    fields: [productsTable.farmer_id],
    references: [usersTable.id],
  }),
  orders: many(ordersTable),
}));

export const ordersRelations = relations(ordersTable, ({ one, many }) => ({
  buyer: one(usersTable, {
    fields: [ordersTable.buyer_id],
    references: [usersTable.id],
    relationName: 'buyer_orders',
  }),
  farmer: one(usersTable, {
    fields: [ordersTable.farmer_id],
    references: [usersTable.id],
    relationName: 'farmer_orders',
  }),
  product: one(productsTable, {
    fields: [ordersTable.product_id],
    references: [productsTable.id],
  }),
  payments: many(paymentsTable),
}));

export const messagesRelations = relations(messagesTable, ({ one }) => ({
  sender: one(usersTable, {
    fields: [messagesTable.sender_id],
    references: [usersTable.id],
    relationName: 'sent_messages',
  }),
  receiver: one(usersTable, {
    fields: [messagesTable.receiver_id],
    references: [usersTable.id],
    relationName: 'received_messages',
  }),
}));

export const paymentsRelations = relations(paymentsTable, ({ one }) => ({
  order: one(ordersTable, {
    fields: [paymentsTable.order_id],
    references: [ordersTable.id],
  }),
}));

// Export all tables
export const tables = {
  users: usersTable,
  products: productsTable,
  orders: ordersTable,
  messages: messagesTable,
  payments: paymentsTable,
};
