
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import { 
  createUserInputSchema, 
  updateUserInputSchema,
  createProductInputSchema,
  updateProductInputSchema,
  searchProductsInputSchema,
  createOrderInputSchema,
  updateOrderStatusInputSchema,
  createMessageInputSchema,
  markMessageReadInputSchema,
  createPaymentInputSchema,
  updatePaymentStatusInputSchema
} from './schema';

// Import handlers
import { createUser } from './handlers/create_user';
import { getUsers } from './handlers/get_users';
import { updateUser } from './handlers/update_user';
import { createProduct } from './handlers/create_product';
import { getProducts } from './handlers/get_products';
import { searchProducts } from './handlers/search_products';
import { updateProduct } from './handlers/update_product';
import { createOrder } from './handlers/create_order';
import { getOrders } from './handlers/get_orders';
import { updateOrderStatus } from './handlers/update_order_status';
import { createMessage } from './handlers/create_message';
import { getMessages } from './handlers/get_messages';
import { markMessageRead } from './handlers/mark_message_read';
import { createPayment } from './handlers/create_payment';
import { updatePaymentStatus } from './handlers/update_payment_status';
import { getPayments } from './handlers/get_payments';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // User management
  createUser: publicProcedure
    .input(createUserInputSchema)
    .mutation(({ input }) => createUser(input)),
  
  getUsers: publicProcedure
    .query(() => getUsers()),
  
  updateUser: publicProcedure
    .input(updateUserInputSchema)
    .mutation(({ input }) => updateUser(input)),

  // Product management
  createProduct: publicProcedure
    .input(createProductInputSchema)
    .mutation(({ input }) => createProduct(input)),
  
  getProducts: publicProcedure
    .query(() => getProducts()),
  
  searchProducts: publicProcedure
    .input(searchProductsInputSchema)
    .query(({ input }) => searchProducts(input)),
  
  updateProduct: publicProcedure
    .input(updateProductInputSchema)
    .mutation(({ input }) => updateProduct(input)),

  // Order management
  createOrder: publicProcedure
    .input(createOrderInputSchema)
    .mutation(({ input }) => createOrder(input)),
  
  getOrders: publicProcedure
    .query(() => getOrders()),
  
  updateOrderStatus: publicProcedure
    .input(updateOrderStatusInputSchema)
    .mutation(({ input }) => updateOrderStatus(input)),

  // Messaging system
  createMessage: publicProcedure
    .input(createMessageInputSchema)
    .mutation(({ input }) => createMessage(input)),
  
  getMessages: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getMessages(input.userId)),
  
  markMessageRead: publicProcedure
    .input(markMessageReadInputSchema)
    .mutation(({ input }) => markMessageRead(input)),

  // Payment processing
  createPayment: publicProcedure
    .input(createPaymentInputSchema)
    .mutation(({ input }) => createPayment(input)),
  
  updatePaymentStatus: publicProcedure
    .input(updatePaymentStatusInputSchema)
    .mutation(({ input }) => updatePaymentStatus(input)),
  
  getPayments: publicProcedure
    .query(() => getPayments()),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
}

start();
