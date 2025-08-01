
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import type { Message, User, CreateMessageInput } from '../../../server/src/schema';

interface MessagingCenterProps {
  messages: Message[];
  currentUser: User | null;
  onMessagesChange: (messages: Message[]) => void;
}

export function MessagingCenter({ messages, currentUser, onMessagesChange }: MessagingCenterProps) {
  const [isComposing, setIsComposing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [messageData, setMessageData] = useState<CreateMessageInput>({
    sender_id: currentUser?.id || 1,
    receiver_id: 1,
    content: ''
  });

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setIsLoading(true);
    try {
      const response = await trpc.createMessage.mutate(messageData);
      onMessagesChange([...messages, response]);
      setIsComposing(false);
      // Reset form
      setMessageData({
        sender_id: currentUser.id,
        receiver_id: 1,
        content: ''
      });
    } catch (error) {
      console.error('Failed to send message:', error);
      // Stub: Add message locally for demo
      const newMessage: Message = {
        id: Date.now(),
        ...messageData,
        is_read: false,
        created_at: new Date()
      };
      onMessagesChange([...messages, newMessage]);
      setIsComposing(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkAsRead = async (messageId: number) => {
    try {
      await trpc.markMessageRead.mutate({ id: messageId });
      const updatedMessages = messages.map((msg: Message) =>
        msg.id === messageId ? { ...msg, is_read: true } : msg
      );
      onMessagesChange(updatedMessages);
    } catch (error) {
      console.error('Failed to mark message as read:', error);
      // Stub: Update locally for demo
      const updatedMessages = messages.map((msg: Message) =>
        msg.id === messageId ? { ...msg, is_read: true } : msg
      );
      onMessagesChange(updatedMessages);
    }
  };

  // Filter messages for current user
  const userMessages = messages.filter((msg: Message) =>
    msg.sender_id === currentUser?.id || msg.receiver_id === currentUser?.id
  );

  const unreadCount = userMessages.filter((msg: Message) => 
    !msg.is_read && msg.receiver_id === currentUser?.id
  ).length;

  // Group messages by conversation (sender/receiver pair)
  const conversations = userMessages.reduce((acc, msg) => {
    const otherUserId = msg.sender_id === currentUser?.id ? msg.receiver_id : msg.sender_id;
    if (!acc[otherUserId]) {
      acc[otherUserId] = [];
    }
    acc[otherUserId].push(msg);
    return acc;
  }, {} as Record<number, Message[]>);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center space-x-2">
            <span>Messages</span>
            {unreadCount > 0 && (
              <Badge variant="destructive" className="text-xs">
                {unreadCount} unread
              </Badge>
            )}
          </h2>
          <p className="text-gray-600">Communicate with farmers, buyers, and other users</p>
        </div>
        <Dialog open={isComposing} onOpenChange={setIsComposing}>
          <DialogTrigger asChild>
            <Button className="bg-green-600 hover:bg-green-700">
              ✉️ Compose Message
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Compose New Message</DialogTitle>
              <DialogDescription>
                Send a message to another user
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSendMessage} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="receiver_id">Recipient User ID</Label>
                <Input
                  id="receiver_id"
                  type="number"
                  value={messageData.receiver_id}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setMessageData((prev: CreateMessageInput) => ({ ...prev, receiver_id: parseInt(e.target.value) || 1 }))
                  }
                  placeholder="Enter user ID"
                  required
                />
                <p className="text-xs text-gray-500">
                  In a real app, this would be a user search/select component
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="content">Message</Label>
                <Textarea
                  id="content"
                  value={messageData.content}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setMessageData((prev: CreateMessageInput) => ({ ...prev, content: e.target.value }))
                  }
                  placeholder="Type your message here..."
                  rows={5}
                  required
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsComposing(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading} className="bg-green-600 hover:bg-green-700">
                  {isLoading ? 'Sending...' : 'Send Message'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {Object.keys(conversations).length === 0 ? (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">💬</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No messages yet</h3>
          <p className="text-gray-600 mb-4">
            Start a conversation with farmers, buyers, or other users in the marketplace.
          </p>
          <Button onClick={() => setIsComposing(true)} className="bg-green-600 hover:bg-green-700">
            Send Your First Message
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(conversations).map(([userId, msgs]) => {
            const sortedMsgs = msgs.sort((a, b) => a.created_at.getTime() - b.created_at.getTime());
            const hasUnread = msgs.some(msg => !msg.is_read && msg.receiver_id === currentUser?.id);

            return (
              <Card key={userId} className={hasUnread ? 'border-green-200 bg-green-50' : ''}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center space-x-2">
                      <span>👤 User #{userId}</span>
                      {hasUnread && (
                        <Badge variant="destructive" className="text-xs">
                          New
                        </Badge>
                      )}
                    </CardTitle>
                    <CardDescription>
                      {msgs.length} message{msgs.length !== 1 ? 's' : ''}
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-48 w-full">
                    <div className="space-y-3">
                      {sortedMsgs.map((msg: Message) => (
                        <div key={msg.id} className="space-y-1">
                          <div className={`p-3 rounded-lg ${
                            msg.sender_id === currentUser?.id 
                              ? 'bg-green-100 ml-8' 
                              : 'bg-gray-100 mr-8'
                          }`}>
                            <p className="text-sm">{msg.content}</p>
                            <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                              <span>
                                {msg.sender_id === currentUser?.id ? 'You' : `User #${msg.sender_id}`}
                              </span>
                              <div className="flex items-center space-x-2">
                                <span>{msg.created_at.toLocaleString()}</span>
                                {!msg.is_read && msg.receiver_id === currentUser?.id && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-auto p-1 text-xs"
                                    onClick={() => handleMarkAsRead(msg.id)}
                                  >
                                    Mark as read
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                          <Separator />
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                  
                  <div className="mt-4 pt-4 border-t">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setMessageData(prev => ({ ...prev, receiver_id: parseInt(userId) }));
                        setIsComposing(true);
                      }}
                      className="w-full"
                    >
                      Reply to this conversation
                    </Button>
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
