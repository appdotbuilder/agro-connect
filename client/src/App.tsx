
import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/utils/trpc';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ProductListings } from '@/components/ProductListings';
import { ProductSearch } from '@/components/ProductSearch';
import { OrderManagement } from '@/components/OrderManagement';
import { UserProfile } from '@/components/UserProfile';
import { MessagingCenter } from '@/components/MessagingCenter';
import { PaymentCenter } from '@/components/PaymentCenter';
import { Badge } from '@/components/ui/badge';
// Using type-only imports for better TypeScript compliance
import type { Product, User, Order, Message, Payment } from '../../server/src/schema';

function App() {
  // Current user state - in a real app this would come from authentication
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load initial data
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [productsData, usersData, ordersData, paymentsData] = await Promise.all([
        trpc.getProducts.query(),
        trpc.getUsers.query(),
        trpc.getOrders.query(),
        trpc.getPayments.query()
      ]);
      
      setProducts(productsData);
      setOrders(ordersData);
      setPayments(paymentsData);
      
      // Set first user as current user for demo purposes
      // Note: This is stub behavior - real app would use authentication
      if (usersData.length > 0) {
        setCurrentUser(usersData[0]);
        // Load messages for current user
        const messagesData = await trpc.getMessages.query({ userId: usersData[0].id });
        setMessages(messagesData);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      // Since backend is using stubs, we'll use demo data
      setCurrentUser({
        id: 1,
        name: 'Demo Farmer',
        email: 'demo@farm.com',
        phone: '+1234567890',
        role: 'farmer',
        location: 'California Valley',
        created_at: new Date(),
        updated_at: new Date()
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading AgriMarket...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-green-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-green-200">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-2xl">🌾</span>
              <h1 className="text-2xl font-bold text-green-800">AgriMarket</h1>
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                Connecting Agriculture
              </Badge>
            </div>
            {currentUser && (
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <span className="capitalize">{currentUser.role}</span>
                <span>•</span>
                <span className="font-medium">{currentUser.name}</span>
                <span>•</span>
                <span>{currentUser.location}</span>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="products" className="w-full">
          <TabsList className="grid w-full grid-cols-6 mb-6 bg-white">
            <TabsTrigger value="products" className="data-[state=active]:bg-green-100">
              🛒 Products
            </TabsTrigger>
            <TabsTrigger value="search" className="data-[state=active]:bg-green-100">
              🔍 Search
            </TabsTrigger>
            <TabsTrigger value="orders" className="data-[state=active]:bg-green-100">
              📦 Orders
            </TabsTrigger>
            <TabsTrigger value="messages" className="data-[state=active]:bg-green-100">
              💬 Messages
            </TabsTrigger>
            <TabsTrigger value="payments" className="data-[state=active]:bg-green-100">
              💳 Payments
            </TabsTrigger>
            <TabsTrigger value="profile" className="data-[state=active]:bg-green-100">
              👤 Profile
            </TabsTrigger>
          </TabsList>

          <TabsContent value="products" className="space-y-4">
            <ProductListings
              products={products}
              currentUser={currentUser}
              onProductsChange={setProducts}
            />
          </TabsContent>

          <TabsContent value="search" className="space-y-4">
            <ProductSearch
              onProductsFound={setProducts}
            />
          </TabsContent>

          <TabsContent value="orders" className="space-y-4">
            <OrderManagement
              orders={orders}
              currentUser={currentUser}
              onOrdersChange={setOrders}
            />
          </TabsContent>

          <TabsContent value="messages" className="space-y-4">
            <MessagingCenter
              messages={messages}
              currentUser={currentUser}
              onMessagesChange={setMessages}
            />
          </TabsContent>

          <TabsContent value="payments" className="space-y-4">
            <PaymentCenter
              payments={payments}
              orders={orders}
              currentUser={currentUser}
              onPaymentsChange={setPayments}
            />
          </TabsContent>

          <TabsContent value="profile" className="space-y-4">
            <UserProfile
              user={currentUser}
              onUserChange={setCurrentUser}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-green-200 mt-12">
        <div className="container mx-auto px-4 py-6 text-center text-sm text-gray-600">
          <p>🌱 AgriMarket - Connecting farmers, buyers, consumers, and wholesalers</p>
          <p className="mt-1">Supporting sustainable agriculture and fair trade</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
