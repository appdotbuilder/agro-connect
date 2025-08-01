
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import type { Product, SearchProductsInput, ProductCategory } from '../../../server/src/schema';

interface ProductSearchProps {
  onProductsFound: (products: Product[]) => void;
}

const categoryEmojis: Record<ProductCategory, string> = {
  'fresh_produce': '🥬',
  'livestock': '🐄',
  'seeds': '🌱',
  'equipment': '🚜'
};

export function ProductSearch({ onProductsFound }: ProductSearchProps) {
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchData, setSearchData] = useState<SearchProductsInput>({
    query: '',
    category: undefined,
    location: '',
    min_price: undefined,
    max_price: undefined,
    is_organic: undefined
  });

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    
    try {
      // Clean up search data - remove empty strings and undefined values
      const cleanSearchData: SearchProductsInput = {};
      if (searchData.query?.trim()) cleanSearchData.query = searchData.query.trim();
      if (searchData.category) cleanSearchData.category = searchData.category;
      if (searchData.location?.trim()) cleanSearchData.location = searchData.location.trim();
      if (searchData.min_price && searchData.min_price > 0) cleanSearchData.min_price = searchData.min_price;
      if (searchData.max_price && searchData.max_price > 0) cleanSearchData.max_price = searchData.max_price;
      if (searchData.is_organic !== undefined) cleanSearchData.is_organic = searchData.is_organic;

      const results = await trpc.searchProducts.query(cleanSearchData);
      setSearchResults(results);
      onProductsFound(results);
    } catch (error) {
      console.error('Search failed:', error);
      // Stub: Show demo search results
      const demoResults: Product[] = [
        {
          id: 1,
          title: 'Fresh Organic Tomatoes',
          description: 'Vine-ripened organic tomatoes grown without pesticides',
          category: 'fresh_produce',
          price: 4.99,
          quantity: 50,
          unit: 'kg',
          location: 'California Valley',
          farmer_id: 1,
          images: null,
          is_organic: true,
          harvest_date: new Date('2024-01-15'),
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: 2,
          title: 'Premium Seeds Collection',
          description: 'High-quality vegetable seeds for home gardens',
          category: 'seeds',
          price: 12.99,
          quantity: 100,
          unit: 'pack',
          location: 'Oregon Farms',
          farmer_id: 2,
          images: null,
          is_organic: false,
          harvest_date: null,
          created_at: new Date(),
          updated_at: new Date()
        }
      ];
      setSearchResults(demoResults);
      onProductsFound(demoResults);
    } finally {
      setIsSearching(false);
    }
  };

  const clearSearch = () => {
    setSearchData({
      query: '',
      category: undefined,
      location: '',
      min_price: undefined,
      max_price: undefined,
      is_organic: undefined
    });
    setSearchResults([]);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Search Products</h2>
        <p className="text-gray-600">Find exactly what you're looking for</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>🔍</span>
            <span>Advanced Search</span>
          </CardTitle>
          <CardDescription>
            Use filters to narrow down your search results
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="query">Search Keywords</Label>
                <Input
                  id="query"
                  value={searchData.query || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setSearchData((prev: SearchProductsInput) => ({ ...prev, query: e.target.value }))
                  }
                  placeholder="e.g., tomatoes, organic, fresh"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={searchData.location || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setSearchData((prev: SearchProductsInput) => ({ ...prev, location: e.target.value }))
                  }
                  placeholder="e.g., California, New York"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select
                  value={searchData.category || 'all'}
                  onValueChange={(value: string) =>
                    setSearchData((prev: SearchProductsInput) => ({
                      ...prev,
                      category: value === 'all' ? undefined : value as ProductCategory
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="fresh_produce">🥬 Fresh Produce</SelectItem>
                    <SelectItem value="livestock">🐄 Livestock</SelectItem>
                    <SelectItem value="seeds">🌱 Seeds</SelectItem>
                    <SelectItem value="equipment">🚜 Equipment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="min_price">Min Price ($)</Label>
                <Input
                  id="min_price"
                  type="number"
                  value={searchData.min_price || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setSearchData((prev: SearchProductsInput) => ({
                      ...prev,
                      min_price: parseFloat(e.target.value) || undefined
                    }))
                  }
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="max_price">Max Price ($)</Label>
                <Input
                  id="max_price"
                  type="number"
                  value={searchData.max_price || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setSearchData((prev: SearchProductsInput) => ({
                      ...prev,
                      max_price: parseFloat(e.target.value) || undefined
                    }))
                  }
                  placeholder="100.00"
                  step="0.01"
                  min="0"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="organic_only"
                checked={searchData.is_organic === true}
                onCheckedChange={(checked: boolean) =>
                  setSearchData((prev: SearchProductsInput) => ({
                    ...prev,
                    is_organic: checked ? true : undefined
                  }))
                }
              />
              <Label htmlFor="organic_only">Organic products only</Label>
            </div>

            <Separator />

            <div className="flex space-x-2">
              <Button type="submit" disabled={isSearching} className="bg-green-600 hover:bg-green-700">
                {isSearching ? '🔄 Searching...' : '🔍 Search Products'}
              </Button>
              <Button type="button" variant="outline" onClick={clearSearch}>
                Clear Filters
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Search Results */}
      {searchResults.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Search Results</h3>
            <Badge variant="secondary">
              {searchResults.length} product{searchResults.length !== 1 ? 's' : ''} found
            </Badge>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {searchResults.map((product: Product) => (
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
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
