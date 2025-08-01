
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import type { Order, User, CreateOrderInput, OrderStatus, UpdateOrderStatusInput } from '../../../server/src/schema';

interface OrderManagementProps {
  orders: Order[];
  currentUser: User | null;
  onOrdersChange: (orders: Order[]) => void;
}

const statusEmojis: Record<OrderStatus, string> = {
  'pending': '⏳',
  'confirmed': '✅',
  'shipped': '🚚',
  'delivered': '📦',
  'cancelled': '❌'
};

const statusColors: Record<OrderStatus, string> = {
  'pending': 'bg-yellow-100 text-yellow-800',
  'confirmed': 'bg-blue-100 text-blue-800',
  'shipped': 'bg-purple-100 text-purple-800',
  'delivered': 'bg-green-100 text-green-800',
  'cancelled': 'bg-red-100 text-red-800'
};

export function OrderManagement({ orders, currentUser, onOrdersChange }: OrderManagementProps) {
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [orderData, setOrderData] = useState<CreateOrderInput>({
    buyer_id: currentUser?.id || 1,
    farmer_id: 1,
    product_id: 1,
    quantity: 1,
    unit_price: 0,
    delivery_address: '',
    notes: null
  });

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setIsLoading(true);
    try {
      const response = await trpc.createOrder.mutate(orderData);
      onOrdersChange([...orders, response]);
      setIsCreatingOrder(false);
      // Reset form
      setOrderData({
        buyer_id: currentUser.id,
        farmer_id: 1,
        product_id: 1,
        quantity: 1,
        unit_price: 0,
        delivery_address: '',
        notes: null
      });
    } catch (error) {
      console.error('Failed to create order:', error);
      // Stub: Add order locally for demo
      const newOrder: Order = {
        id: Date.now(),
        ...orderData,
        total_amount: orderData.quantity * orderData.unit_price,
        status: 'pending',
        created_at: new Date(),
        updated_at: new Date()
      };
      onOrdersChange([...orders, newOrder]);
      setIsCreatingOrder(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusUpdate = async (orderId: number, newStatus: OrderStatus) => {
    setIsLoading(true);
    try {
      const updateData: UpdateOrderStatusInput = { id: orderId, status: newStatus };
      await trpc.updateOrderStatus.mutate(updateData);
      
      // Update local state
      const updatedOrders = orders.map((order: Order) =>
        order.id === orderId ? { ...order, status: newStatus, updated_at: new Date() } : order
      );
      onOrdersChange(updatedOrders);
    } catch (error) {
      console.error('Failed to update order status:', error);
      // Stub: Update locally for demo
      const updatedOrders = orders.map((order: Order) =>
        order.id === orderId ? { ...order, status: newStatus, updated_at: new Date() } : order
      );
      onOrdersChange(updatedOrders);
    } finally {
      setIsLoading(false);
    }
  };

  // Early return if no current user
  if (!currentUser) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">📦</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Please log in</h3>
        <p className="text-gray-600">You need to be logged in to view and manage orders.</p>
      </div>
    );
  }

  // Filter orders based on user role
  const userOrders = orders.filter((order: Order) => {
    if (currentUser.role === 'farmer') {
      return order.farmer_id === currentUser.id;
    } else {
      return order.buyer_id === currentUser.id;
    }
  });

  const canCreateOrders = currentUser.role !== 'farmer';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Order Management</h2>
          <p className="text-gray-600">
            {currentUser.role === 'farmer' 
              ? 'Manage incoming orders from buyers'
              : 'Track your orders and purchase history'
            }
          </p>
        </div>
        {canCreateOrders && (
          <Dialog open={isCreatingOrder} onOpenChange={setIsCreatingOrder}>
            <DialogTrigger asChild>
              <Button className="bg-green-600 hover:bg-green-700">
                📦 New Order
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Order</DialogTitle>
                <DialogDescription>
                  Place an order for agricultural products
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateOrder} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="farmer_id">Farmer ID</Label>
                    <Input
                      id="farmer_id"
                      type="number"
                      value={orderData.farmer_id}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setOrderData((prev: CreateOrderInput) => ({ ...prev, farmer_id: parseInt(e.target.value) || 1 }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="product_id">Product ID</Label>
                    <Input
                      id="product_id"
                      type="number"
                      value={orderData.product_id}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setOrderData((prev: CreateOrderInput) => ({ ...prev, product_id: parseInt(e.target.value) || 1 }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantity</Label>
                    <Input
                      id="quantity"
                      type="number"
                      value={orderData.quantity}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setOrderData((prev: CreateOrderInput) => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))
                      }
                      min="1"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="unit_price">Unit Price ($)</Label>
                    <Input
                      id="unit_price"
                      type="number"
                      value={orderData.unit_price}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setOrderData((prev: CreateOrderInput) => ({ ...prev, unit_price: parseFloat(e.target.value) || 0 }))
                      }
                      step="0.01"
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="delivery_address">Delivery Address</Label>
                  <Textarea
                    id="delivery_address"
                    value={orderData.delivery_address}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                      setOrderData((prev: CreateOrderInput) => ({ ...prev, delivery_address: e.target.value }))
                    }
                    placeholder="Enter full delivery address"
                    rows={3}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    value={orderData.notes || ''}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                      setOrderData((prev: CreateOrderInput) => ({
                        ...prev,
                        notes: e.target.value || null
                      }))
                    }
                    placeholder="Special instructions or requirements"
                    rows={2}
                  />
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between items-center text-lg font-semibold">
                    <span>Total Amount:</span>
                    <span className="text-green-600">
                      ${(orderData.quantity * orderData.unit_price).toFixed(2)}
                    </span>
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsCreatingOrder(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isLoading} className="bg-green-600 hover:bg-green-700">
                    {isLoading ? 'Creating...' : 'Create Order'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {userOrders.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📦</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No orders yet</h3>
          <p className="text-gray-600 mb-4">
            {currentUser.role === 'farmer'
              ? 'Orders from buyers will appear here.'
              : 'Start browsing products to place your first order.'
            }
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {userOrders.map((order: Order) => (
            <Card key={order.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center space-x-2">
                      <span>Order #{order.id}</span>
                      <Badge className={statusColors[order.status]}>
                        {statusEmojis[order.status]} {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </Badge>
                    </CardTitle>
                    <CardDescription>
                      Placed on {order.created_at.toLocaleDateString()}
                    </CardDescription>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-green-600">
                      ${order.total_amount.toFixed(2)}
                    </div>
                    <div className="text-sm text-gray-500">
                      {order.quantity} items × ${order.unit_price.toFixed(2)}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <strong>Product ID:</strong> {order.product_id}
                  </div>
                  <div>
                    <strong>Delivery Address:</strong>
                    <p className="mt-1 text-gray-600">{order.delivery_address}</p>
                  </div>
                  {order.notes && (
                    <div>
                      <strong>Notes:</strong>
                      <p className="mt-1 text-gray-600">{order.notes}</p>
                    </div>
                  )}
                  
                  <Separator />
                  
                  {currentUser.role === 'farmer' && order.status !== 'delivered' && order.status !== 'cancelled' && (
                    <div className="flex space-x-2">
                      <span className="font-medium">Update Status:</span>
                      {order.status === 'pending' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStatusUpdate(order.id, 'confirmed')}
                            disabled={isLoading}
                          >
                            ✅ Confirm
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStatusUpdate(order.id, 'cancelled')}
                            disabled={isLoading}
                          >
                            ❌ Cancel
                          </Button>
                        </>
                      )}
                      {order.status === 'confirmed' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleStatusUpdate(order.id, 'shipped')}
                          disabled={isLoading}
                        >
                          🚚 Mark as Shipped
                        </Button>
                      )}
                      {order.status === 'shipped' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleStatusUpdate(order.id, 'delivered')}
                          disabled={isLoading}
                        >
                          📦 Mark as Delivered
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
