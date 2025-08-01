
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import type { Payment, Order, User, CreatePaymentInput, PaymentStatus, UpdatePaymentStatusInput } from '../../../server/src/schema';

interface PaymentCenterProps {
  payments: Payment[];
  orders: Order[];
  currentUser: User | null;
  onPaymentsChange: (payments: Payment[]) => void;
}

const statusEmojis: Record<PaymentStatus, string> = {
  'pending': '⏳',
  'completed': '✅',
  'failed': '❌',
  'refunded': '↩️'
};

const statusColors: Record<PaymentStatus, string> = {
  'pending': 'bg-yellow-100 text-yellow-800',
  'completed': 'bg-green-100 text-green-800',
  'failed': 'bg-red-100 text-red-800',
  'refunded': 'bg-blue-100 text-blue-800'
};

export function PaymentCenter({ payments, orders, currentUser, onPaymentsChange }: PaymentCenterProps) {
  const [isCreatingPayment, setIsCreatingPayment] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [paymentData, setPaymentData] = useState<CreatePaymentInput>({
    order_id: 0,
    amount: 0,
    payment_method: 'credit_card'
  });

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setIsLoading(true);
    try {
      const response = await trpc.createPayment.mutate(paymentData);
      onPaymentsChange([...payments, response]);
      setIsCreatingPayment(false);
      // Reset form
      setPaymentData({
        order_id: 0,
        amount: 0,
        payment_method: 'credit_card'
      });
    } catch (error) {
      console.error('Failed to create payment:', error);
      // Stub: Add payment locally for demo
      const newPayment: Payment = {
        id: Date.now(),
        ...paymentData,
        status: 'pending',
        transaction_id: null,
        created_at: new Date(),
        updated_at: new Date()
      };
      onPaymentsChange([...payments, newPayment]);
      setIsCreatingPayment(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusUpdate = async (paymentId: number, newStatus: PaymentStatus, transactionId?: string) => {
    setIsLoading(true);
    try {
      const updateData: UpdatePaymentStatusInput = {
        id: paymentId,
        status: newStatus,
        transaction_id: transactionId || null
      };
      await trpc.updatePaymentStatus.mutate(updateData);
      
      const updatedPayments = payments.map((payment: Payment) =>
        payment.id === paymentId 
          ? { ...payment, status: newStatus, transaction_id: transactionId || payment.transaction_id, updated_at: new Date() }
          : payment
      );
      onPaymentsChange(updatedPayments);
    } catch (error) {
      console.error('Failed to update payment status:', error);
      // Stub: Update locally for demo
      const updatedPayments = payments.map((payment: Payment) =>
        payment.id === paymentId 
          ? { ...payment, status: newStatus, transaction_id: transactionId || payment.transaction_id, updated_at: new Date() }
          : payment
      );
      onPaymentsChange(updatedPayments);
    } finally {
      setIsLoading(false);
    }
  };

  // Get orders that need payment (user's orders that are confirmed but not paid)
  const userOrders = orders.filter((order: Order) => order.buyer_id === currentUser?.id);
  const unpaidOrders = userOrders.filter((order: Order) => 
    order.status === 'confirmed' && 
    !payments.some((payment: Payment) => payment.order_id === order.id && payment.status === 'completed')
  );

  // Filter payments related to current user
  const userPayments = payments.filter((payment: Payment) => {
    const relatedOrder = orders.find((order: Order) => order.id === payment.order_id);
    return relatedOrder &&
      (relatedOrder.buyer_id === currentUser?.id || relatedOrder.farmer_id === currentUser?.id);
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Payment Center</h2>
          <p className="text-gray-600">Manage payments and transactions securely</p>
        </div>
        {unpaidOrders.length > 0 && (
          <Dialog open={isCreatingPayment} onOpenChange={setIsCreatingPayment}>
            <DialogTrigger asChild>
              <Button className="bg-green-600 hover:bg-green-700">
                💳 Make Payment
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Process Payment</DialogTitle>
                <DialogDescription>
                  
                  Securely pay for your confirmed orders
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreatePayment} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="order_id">Select Order</Label>
                  <Select
                    value={paymentData.order_id > 0 ? paymentData.order_id.toString() : ''}
                    onValueChange={(value: string) =>
                      setPaymentData((prev: CreatePaymentInput) => {
                        const orderId = parseInt(value);
                        const order = orders.find(o => o.id === orderId);
                        return {
                          ...prev,
                          order_id: orderId,
                          amount: order?.total_amount || 0
                        };
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an order to pay for" />
                    </SelectTrigger>
                    <SelectContent>
                      {unpaidOrders.map((order: Order) => (
                        <SelectItem key={order.id} value={order.id.toString()}>
                          Order #{order.id} - ${order.total_amount.toFixed(2)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="payment_method">Payment Method</Label>
                  <Select
                    value={paymentData.payment_method}
                    onValueChange={(value: string) =>
                      setPaymentData((prev: CreatePaymentInput) => ({ ...prev, payment_method: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="credit_card">💳 Credit Card</SelectItem>
                      <SelectItem value="debit_card">💳 Debit Card</SelectItem>
                      <SelectItem value="bank_transfer">🏦 Bank Transfer</SelectItem>
                      <SelectItem value="paypal">📱 PayPal</SelectItem>
                      <SelectItem value="cash">💵 Cash on Delivery</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="amount">Amount ($)</Label>
                  <Input
                    id="amount"
                    type="number"
                    value={paymentData.amount}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setPaymentData((prev: CreatePaymentInput) => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))
                    }
                    step="0.01"
                    min="0"
                    required
                    readOnly
                  />
                </div>

                {paymentData.payment_method === 'credit_card' || paymentData.payment_method === 'debit_card' ? (
                  <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium">Card Details</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <Label>Card Number</Label>
                        <Input placeholder="1234 5678 9012 3456" />
                      </div>
                      <div>
                        <Label>Expiry Date</Label>
                        <Input placeholder="MM/YY" />
                      </div>
                      <div>
                        <Label>CVV</Label>
                        <Input placeholder="123" />
                      </div>
                    </div>
                    <div>
                      <Label>Cardholder Name</Label>
                      <Input placeholder="Full name on card" />
                    </div>
                  </div>
                ) : null}

                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex justify-between items-center text-lg font-semibold">
                    <span>Total to Pay:</span>
                    <span className="text-green-600">
                      ${paymentData.amount.toFixed(2)}
                    </span>
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsCreatingPayment(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isLoading || paymentData.order_id === 0} className="bg-green-600 hover:bg-green-700">
                    {isLoading ? 'Processing...' : 'Process Payment'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Unpaid Orders Alert */}
      {unpaidOrders.length > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <CardTitle className="text-orange-800 flex items-center space-x-2">
              <span>⚠️</span>
              <span>Payment Required</span>
            </CardTitle>
            <CardDescription className="text-orange-700">
              You have {unpaidOrders.length} confirmed order{unpaidOrders.length !== 1 ? 's' : ''} awaiting payment
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {unpaidOrders.map((order: Order) => (
                <div key={order.id} className="flex items-center justify-between p-2 bg-white rounded">
                  <span>Order #{order.id}</span>
                  <span className="font-semibold">${order.total_amount.toFixed(2)}</span>
                </div>
              ))}
            </div>
            <Button
              className="w-full mt-4 bg-orange-600 hover:bg-orange-700"
              onClick={() => setIsCreatingPayment(true)}
            >
              Pay Now
            </Button>
          </CardContent>
        </Card>
      )}

      {userPayments.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">💳</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No payments yet</h3>
          <p className="text-gray-600 mb-4">
            Your payment history and transactions will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {userPayments.map((payment: Payment) => {
            const relatedOrder = orders.find((order: Order) => order.id === payment.order_id);
            const isReceiver = relatedOrder?.farmer_id === currentUser?.id;

            return (
              <Card key={payment.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center space-x-2">
                        <span>Payment #{payment.id}</span>
                        <Badge className={statusColors[payment.status]}>
                          {statusEmojis[payment.status]} {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                        </Badge>
                      </CardTitle>
                      <CardDescription>
                        {isReceiver ? 'Payment received' : 'Payment made'} on {payment.created_at.toLocaleDateString()}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-green-600">
                        ${payment.amount.toFixed(2)}
                      </div>
                      <div className="text-sm text-gray-500">
                        {payment.payment_method.replace('_', ' ').toUpperCase()}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <strong>Order ID:</strong> {payment.order_id}
                    </div>
                    {payment.transaction_id && (
                      <div>
                        <strong>Transaction ID:</strong> {payment.transaction_id}
                      </div>
                    )}
                    <div>
                      <strong>Payment Method:</strong> {payment.payment_method.replace('_', ' ').toUpperCase()}
                    </div>
                    <div>
                      <strong>Last Updated:</strong> {payment.updated_at.toLocaleString()}
                    </div>

                    <Separator />

                    {/* Demo actions for farmers to update payment status */}
                    {isReceiver && currentUser?.role === 'farmer' && payment.status === 'pending' && (
                      <div className="flex space-x-2">
                        <span className="font-medium">Update Payment:</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleStatusUpdate(payment.id, 'completed', `TXN${Date.now()}`)}
                          disabled={isLoading}
                        >
                          ✅ Confirm Received
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleStatusUpdate(payment.id, 'failed')}
                          disabled={isLoading}
                        >
                          ❌ Mark as Failed
                        </Button>
                      </div>
                    )}

                    {payment.status === 'completed' && !isReceiver && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleStatusUpdate(payment.id, 'refunded')}
                        disabled={isLoading}
                      >
                        ↩️ Request Refund
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
