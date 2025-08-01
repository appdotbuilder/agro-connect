
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { trpc } from '@/utils/trpc';
import type { Product, User, CreateProductInput, ProductCategory } from '../../../server/src/schema';

interface ProductListingsProps {
  products: Product[];
  currentUser: User | null;
  onProductsChange: (products: Product[]) => void;
}

const categoryEmojis: Record<ProductCategory, string> = {
  'fresh_produce': '🥬',
  'livestock': '🐄',
  'seeds': '🌱',
  'equipment': '🚜'
};

export function ProductListings({ products, currentUser, onProductsChange }: ProductListingsProps) {
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<CreateProductInput>({
    title: '',
    description: null,
    category: 'fresh_produce',
    price: 0,
    quantity: 0,
    unit: '',
    location: null,
    farmer_id: currentUser?.id || 1,
    images: null,
    is_organic: false,
    harvest_date: null
  });

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setIsLoading(true);
    try {
      const response = await trpc.createProduct.mutate(formData);
      onProductsChange([...products, response]);
      setIsAddingProduct(false);
      // Reset form
      setFormData({
        title: '',
        description: null,
        category: 'fresh_produce',
        price: 0,
        quantity: 0,
        unit: '',
        location: null,
        farmer_id: currentUser.id,
        images: null,
        is_organic: false,
        harvest_date: null
      });
    } catch (error) {
      console.error('Failed to create product:', error);
      // Stub: Add product locally for demo
      const newProduct: Product = {
        id: Date.now(),
        ...formData,
        created_at: new Date(),
        updated_at: new Date()
      };
      onProductsChange([...products, newProduct]);
      setIsAddingProduct(false);
    } finally {
      setIsLoading(false);
    }
  };

  const canAddProducts = currentUser?.role === 'farmer';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Product Listings</h2>
          <p className="text-gray-600">Browse fresh produce, livestock, seeds, and equipment</p>
        </div>
        {canAddProducts && (
          <Dialog open={isAddingProduct} onOpenChange={setIsAddingProduct}>
            <DialogTrigger asChild>
              <Button className="bg-green-600 hover:bg-green-700">
                ➕ Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add New Product</DialogTitle>
                <DialogDescription>
                  List your agricultural product for buyers to discover
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddProduct} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Product Title</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData((prev: CreateProductInput) => ({ ...prev, title: e.target.value }))
                      }
                      placeholder="e.g., Fresh Organic Tomatoes"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Select
                      value={formData.category || 'fresh_produce'}
                      onValueChange={(value: ProductCategory) =>
                        setFormData((prev: CreateProductInput) => ({ ...prev, category: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fresh_produce">🥬 Fresh Produce</SelectItem>
                        <SelectItem value="livestock">🐄 Livestock</SelectItem>
                        <SelectItem value="seeds">🌱 Seeds</SelectItem>
                        <SelectItem value="equipment">🚜 Equipment</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description || ''}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                      setFormData((prev: CreateProductInput) => ({
                        ...prev,
                        description: e.target.value || null
                      }))
                    }
                    placeholder="Describe your product, growing methods, quality, etc."
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="price">Price</Label>
                    <Input
                      id="price"
                      type="number"
                      value={formData.price}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData((prev: CreateProductInput) => ({ ...prev, price: parseFloat(e.target.value) || 0 }))
                      }
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantity</Label>
                    <Input
                      id="quantity"
                      type="number"
                      value={formData.quantity}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData((prev: CreateProductInput) => ({ ...prev, quantity: parseInt(e.target.value) || 0 }))
                      }
                      placeholder="0"
                      min="0"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="unit">Unit</Label>
                    <Input
                      id="unit"
                      value={formData.unit}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData((prev: CreateProductInput) => ({ ...prev, unit: e.target.value }))
                      }
                      placeholder="e.g., kg, lbs, each"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      value={formData.location || ''}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData((prev: CreateProductInput) => ({
                          ...prev,
                          location: e.target.value || null
                        }))
                      }
                      placeholder="Farm location"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="harvest_date">Harvest Date</Label>
                    <Input
                      id="harvest_date"
                      type="date"
                      value={formData.harvest_date ? formData.harvest_date.toISOString().split('T')[0] : ''}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData((prev: CreateProductInput) => ({
                          ...prev,
                          harvest_date: e.target.value ? new Date(e.target.value) : null
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_organic"
                    checked={formData.is_organic}
                    onCheckedChange={(checked: boolean) =>
                      setFormData((prev: CreateProductInput) => ({ ...prev, is_organic: checked }))
                    }
                  />
                  <Label htmlFor="is_organic">Organic Certified</Label>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsAddingProduct(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isLoading} className="bg-green-600 hover:bg-green-700">
                    {isLoading ? 'Adding...' : 'Add Product'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {products.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">🌾</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No products listed yet</h3>
          <p className="text-gray-600 mb-4">
            {canAddProducts ? 'Be the first to list your agricultural products!' : 'Check back soon for fresh listings from local farmers.'}
          </p>
          {canAddProducts && (
            <Button onClick={() => setIsAddingProduct(true)} className="bg-green-600 hover:bg-green-700">
              Add Your First Product
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product: Product) => (
            <Card key={product.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-2xl">{categoryEmojis[product.category]}</span>
                    <div>
                      <CardTitle className="text-lg">{product.title}</CardTitle>
                      <CardDescription className="capitalize">
                        {product.category.replace('_', ' ')}
                      </CardDescription>
                    </div>
                  </div>
                  {product.is_organic && (
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      🌿 Organic
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {product.description && (
                  <p className="text-gray-600 text-sm mb-3 line-clamp-2">{product.description}</p>
                )}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-2xl font-bold text-green-600">
                      ${product.price.toFixed(2)}
                    </span>
                    <span className="text-sm text-gray-500">per {product.unit}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Available: {product.quantity} {product.unit}</span>
                    {product.location && (
                      <span className="text-gray-500">📍 {product.location}</span>
                    )}
                  </div>
                  {product.harvest_date && (
                    <div className="text-xs text-gray-500">
                      Harvested: {product.harvest_date.toLocaleDateString()}
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1">
                  💬 Contact Farmer
                </Button>
                <Button size="sm" className="flex-1 bg-green-600 hover:bg-green-700">
                  🛒 Order Now
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
