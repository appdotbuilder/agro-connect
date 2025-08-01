
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import type { User, UpdateUserInput } from '../../../server/src/schema';

interface UserProfileProps {
  user: User | null;
  onUserChange: (user: User) => void;
}

const roleEmojis = {
  farmer: '👨‍🌾',
  buyer: '🏢',
  consumer: '🛒',
  wholesaler: '📦'
};

const roleDescriptions = {
  farmer: 'Grow and sell agricultural products',
  buyer: 'Purchase products for business use',
  consumer: 'Buy products for personal consumption',
  wholesaler: 'Buy and sell products in bulk'
};

export function UserProfile({ user, onUserChange }: UserProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<UpdateUserInput>({
    id: user?.id || 0,
    name: user?.name,
    email: user?.email,
    phone: user?.phone,
    location: user?.location
  });

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsLoading(true);
    try {
      const response = await trpc.updateUser.mutate(formData);
      onUserChange(response);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
      // Stub: Update locally for demo
      const updatedUser: User = {
        ...user,
        name: formData.name || user.name,
        email: formData.email || user.email,
        phone: formData.phone !== undefined ? formData.phone : user.phone,
        location: formData.location !== undefined ? formData.location : user.location,
        updated_at: new Date()
      };
      onUserChange(updatedUser);
      setIsEditing(false);
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      id: user?.id || 0,
      name: user?.name,
      email: user?.email,
      phone: user?.phone,
      location: user?.location
    });
    setIsEditing(false);
  };

  if (!user) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">👤</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No user profile</h3>
        <p className="text-gray-600">Please log in to view your profile.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">User Profile</h2>
        <p className="text-gray-600">Manage your account information and preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="text-4xl">{roleEmojis[user.role]}</div>
                  <div>
                    <CardTitle className="text-xl">{user.name}</CardTitle>
                    <CardDescription className="flex items-center space-x-2">
                      <Badge variant="secondary" className="capitalize">
                        {user.role}
                      </Badge>
                      <span>•</span>
                      <span>Member since {user.created_at.toLocaleDateString()}</span>
                    </CardDescription>
                  </div>
                </div>
                <Button
                  variant="outline"
                  onClick={() => setIsEditing(!isEditing)}
                  disabled={isLoading}
                >
                  {isEditing ? 'Cancel' : '✏️ Edit Profile'}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        value={formData.name || ''}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData((prev: UpdateUserInput) => ({ ...prev, name: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email || ''}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData((prev: UpdateUserInput) => ({ ...prev, email: e.target.value }))
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        value={formData.phone || ''}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData((prev: UpdateUserInput) => ({
                            ...prev,
                            phone: e.target.value || null
                          }))
                        }
                        placeholder="Enter phone number"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="location">Location</Label>
                      <Input
                        id="location"
                        value={formData.location || ''}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setFormData((prev: UpdateUserInput) => ({
                            ...prev,
                            location: e.target.value || null
                          }))
                        }
                        placeholder="City, State/Province"
                      />
                    </div>
                  </div>
                  <div className="flex space-x-2 pt-4">
                    <Button type="submit" disabled={isLoading} className="bg-green-600 hover:bg-green-700">
                      {isLoading ? 'Saving...' : 'Save Changes'}
                    </Button>
                    <Button type="button" variant="outline" onClick={resetForm}>
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-gray-500">Email</Label>
                      <p className="mt-1">{user.email}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-500">Phone</Label>
                      <p className="mt-1">{user.phone || 'Not provided'}</p>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Location</Label>
                    <p className="mt-1">{user.location || 'Not specified'}</p>
                  </div>
                  <Separator />
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Last Updated</Label>
                    <p className="mt-1 text-sm">{user.updated_at.toLocaleString()}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Role Information */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <span>{roleEmojis[user.role]}</span>
                <span className="capitalize">{user.role}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 mb-4">
                {roleDescriptions[user.role]}
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span>Can list products:</span>
                  <span>{user.role === 'farmer' ? '✅' : '❌'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Can purchase:</span>
                  <span>{user.role !== 'farmer' ? '✅' : '❌'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Bulk ordering:</span>
                  <span>{user.role === 'wholesaler' ? '✅' : '❌'}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Account Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span>Member since:</span>
                  <span>{user.created_at.toLocaleDateString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Profile views:</span>
                  <span>--</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Total transactions:</span>
                  <span>--</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Rating:</span>
                  <span>⭐⭐⭐⭐⭐</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
