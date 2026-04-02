import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Plus, Heart, X, Trash2, Filter } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Clothing categories (general)
const clothingCategories = [
  { value: 'shirt', label: 'Shirt' },
  { value: 'tshirt', label: 'T-Shirt' },
  { value: 'pant', label: 'Pant' },
  { value: 'jeans', label: 'Jeans' },
  { value: 'kurta', label: 'Kurta' },
  { value: 'jacket', label: 'Jacket' },
  { value: 'suit', label: 'Suit' },
  { value: 'blazer', label: 'Blazer' },
  { value: 'shorts', label: 'Shorts' },
  { value: 'sweater', label: 'Sweater' },
  { value: 'hoodie', label: 'Hoodie' },
  { value: 'saree', label: 'Saree' },
  { value: 'dress', label: 'Dress' },
  { value: 'top', label: 'Top' },
  { value: 'lehenga', label: 'Lehenga' },
  { value: 'blouse', label: 'Blouse' },
  { value: 'skirt', label: 'Skirt' },
  { value: 'gown', label: 'Gown' },
  { value: 'traditional', label: 'Traditional Wear' },
  { value: 'raincoat', label: 'Raincoat' },
  { value: 'shoes', label: 'Shoes' },
  { value: 'accessories', label: 'Accessories' }
];

// Common colors for selection
const commonColors = [
  'White', 'Black', 'Blue', 'Red', 'Green', 'Yellow', 'Pink', 
  'Purple', 'Orange', 'Brown', 'Gray', 'Navy', 'Maroon', 'Beige',
  'Cream', 'Teal', 'Magenta', 'Cyan', 'Indigo', 'Violet'
];

// Clothing types/occasions
const clothingTypes = [
  'Casual', 'Formal', 'Party', 'Work', 'Sport', 'Evening',
  'Wedding', 'Traditional', 'Beach', 'Winter', 'Summer'
];

interface WardrobeItem {
  id: string;
  name: string;
  image_url: string;
  category: string;
  color: string;
  season: string;
  gender?: string;
  favorite: boolean;
  timestamp: number;
}

export const WardrobeGrid = () => {
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedColor, setSelectedColor] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [newItem, setNewItem] = useState({
    name: '',
    category: '',
    color: '',
    type: '',
    gender: 'Unisex',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Load wardrobe items from API
  useEffect(() => {
    const loadWardrobeData = async () => {
      try {
        const res = await fetch('/api/wardrobe');
        if (res.ok) {
           const data = await res.json();
           setItems(data);
        }
      } catch (error) {
        console.error('Error loading wardrobe data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadWardrobeData();
  }, []);

  // Filter items based on selected filters
  const filteredItems = items.filter(item => {
    const categoryMatch = selectedCategory === 'all' || item.category === selectedCategory;
    const colorMatch = selectedColor === 'all' || item.color === selectedColor;
    const typeMatch = selectedType === 'all' || item.season === selectedType;
    return categoryMatch && colorMatch && typeMatch;
  });

  // Get unique colors and types from items for filter dropdowns
  const availableColors = ['all', ...Array.from(new Set(items.map(item => item.color)))];
  const availableTypes = ['all', ...Array.from(new Set(items.map(item => item.season)))];

  const toggleFavorite = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    
    try {
        await fetch(`/api/wardrobe/${id}/favorite`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ favorite: !item.favorite })
        });
        const updatedItems = items.map(i => i.id === id ? { ...i, favorite: !i.favorite } : i);
        setItems(updatedItems);
    } catch (e) {
        console.error("Failed to toggle favorite");
    }
  };

  const deleteItem = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      try {
          await fetch(`/api/wardrobe/${id}`, { method: 'DELETE' });
          const updatedItems = items.filter(item => item.id !== id);
          setItems(updatedItems);
      } catch (e) {
          console.error("Failed to delete item");
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('File size should be less than 5MB');
        return;
      }
      setSelectedFile(file);
      
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const addItem = async () => {
    if (!newItem.name.trim() || !selectedFile) {
      alert('Please complete all requires fields including an image.');
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append('image', selectedFile);
    formData.append('name', newItem.name);
    if (newItem.category) {
        formData.append('category', newItem.category);
    }
    formData.append('color', newItem.color);
    formData.append('season', newItem.type);
    formData.append('gender', newItem.gender);

    try {
        const res = await fetch('/api/wardrobe/upload', {
            method: 'POST',
            body: formData
        });
        if (res.ok) {
            const data = await res.json();
            setItems([...items, data.item]);
            
            // Reset form
            setNewItem({ name: '', category: '', color: '', type: '', gender: 'Unisex' });
            setSelectedFile(null);
            setImagePreview('');
            setIsDialogOpen(false);
            
            if (newItem.category) {
                alert(`Successfully added ${data.item.name} to wardrobe!`);
            } else {
                alert(`Item ${data.item.name} automatically classified as ${data.item.category}!`);
            }
        } else {
            alert('Failed to add item');
        }
    } catch (e) {
        console.error('Error uploading:', e);
        alert('Upload Error');
    } finally {
        setIsUploading(false);
    }
  };

  const clearFilters = () => {
    setSelectedCategory('all');
    setSelectedColor('all');
    setSelectedType('all');
  };

  const getCategoryLabel = (value: string) => {
    const category = clothingCategories.find(cat => cat.value === value);
    return category?.label || value;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your wardrobe...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="shadow-soft">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-primary">{items.length}</div>
            <div className="text-sm text-muted-foreground">Total Items</div>
          </CardContent>
        </Card>
        <Card className="shadow-soft">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-primary">
              {items.filter(item => item.favorite).length}
            </div>
            <div className="text-sm text-muted-foreground">Favorites</div>
          </CardContent>
        </Card>
        <Card className="shadow-soft">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-primary">
              {new Set(items.map(item => item.category)).size}
            </div>
            <div className="text-sm text-muted-foreground">Categories</div>
          </CardContent>
        </Card>
        <Card className="shadow-soft">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-primary">
              {new Set(items.map(item => item.color)).size}
            </div>
            <div className="text-sm text-muted-foreground">Colors</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Controls */}
      <Card className="shadow-soft border-none">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-2xl font-bold">My Clothing Collection</h2>
              <p className="text-sm text-muted-foreground mt-1">
                All items are automatically saved to your personal wardrobe
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex gap-2">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'outline'}
                  size="icon"
                  onClick={() => setViewMode('grid')}
                >
                  <div className="grid grid-cols-2 gap-0.5">
                    <div className="w-1.5 h-1.5 bg-current rounded-sm"></div>
                    <div className="w-1.5 h-1.5 bg-current rounded-sm"></div>
                    <div className="w-1.5 h-1.5 bg-current rounded-sm"></div>
                    <div className="w-1.5 h-1.5 bg-current rounded-sm"></div>
                  </div>
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'outline'}
                  size="icon"
                  onClick={() => setViewMode('list')}
                >
                  <div className="flex flex-col gap-0.5">
                    <div className="w-4 h-0.5 bg-current rounded-sm"></div>
                    <div className="w-4 h-0.5 bg-current rounded-sm"></div>
                    <div className="w-4 h-0.5 bg-current rounded-sm"></div>
                  </div>
                </Button>
              </div>

              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-primary shadow-elegant hover:shadow-lg transition-shadow">
                    <Plus className="h-4 w-4 mr-2" />
                    Add New Item
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Add New Clothing Item</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="name">Item Name *</Label>
                      <Input
                        id="name"
                        value={newItem.name}
                        onChange={(e) => setNewItem(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="e.g., Blue Denim Jeans"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="category">Category *</Label>
                      <Select
                        value={newItem.category}
                        onValueChange={(value) => setNewItem(prev => ({ ...prev, category: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {clothingCategories.map(cat => (
                            <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="color">Color</Label>
                        <Select
                          value={newItem.color}
                          onValueChange={(value) => setNewItem(prev => ({ ...prev, color: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select color" />
                          </SelectTrigger>
                          <SelectContent>
                            {commonColors.map(color => (
                              <SelectItem key={color} value={color}>{color}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="type">Occasion/Type</Label>
                        <Select
                          value={newItem.type}
                          onValueChange={(value) => setNewItem(prev => ({ ...prev, type: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            {clothingTypes.map(type => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="gender">Gender</Label>
                      <Select
                        value={newItem.gender}
                        onValueChange={(value) => setNewItem(prev => ({ ...prev, gender: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Men">Men</SelectItem>
                          <SelectItem value="Women">Women</SelectItem>
                          <SelectItem value="Unisex">Unisex</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="image">Upload Image *</Label>
                      <div className="mt-2">
                        {imagePreview ? (
                          <div className="relative">
                            <img
                              src={imagePreview}
                              alt="Preview"
                              className="w-full h-48 object-cover rounded-md border"
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              className="absolute top-2 right-2"
                              onClick={() => {
                                  setImagePreview('');
                                  setSelectedFile(null);
                              }}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center hover:border-primary transition-colors">
                            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-primary/10 flex items-center justify-center">
                              <Plus className="h-6 w-6 text-primary" />
                            </div>
                            <p className="text-sm text-muted-foreground mb-2">
                              Click to upload clothing image
                            </p>
                            <p className="text-xs text-muted-foreground mb-3">
                              JPG, PNG up to 5MB
                            </p>
                            <Input
                              id="image"
                              type="file"
                              accept="image/*"
                              onChange={handleImageUpload}
                              className="hidden"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => document.getElementById('image')?.click()}
                            >
                              Choose File
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>

                    <Button 
                      onClick={addItem} 
                      className="w-full bg-gradient-primary"
                      disabled={!newItem.name.trim() || !selectedFile || isUploading}
                    >
                      {isUploading ? 'Classifying AI...' : 'Add to Wardrobe'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Filter Controls */}
          <div className="flex flex-wrap gap-3">
            <div className="flex-1 min-w-[200px]">
              <Label htmlFor="category-filter" className="text-sm mb-1 block">Category</Label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {clothingCategories.map(cat => (
                    <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex-1 min-w-[200px]">
              <Label htmlFor="color-filter" className="text-sm mb-1 block">Color</Label>
              <Select value={selectedColor} onValueChange={setSelectedColor}>
                <SelectTrigger>
                  <SelectValue placeholder="All Colors" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Colors</SelectItem>
                  {availableColors.filter(color => color && color !== 'all').map(color => (
                    <SelectItem key={color} value={color}>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color ? color.toLowerCase() : 'transparent' }} />
                        {color}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex-1 min-w-[200px]">
              <Label htmlFor="type-filter" className="text-sm mb-1 block">Occasion</Label>
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger>
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Occasions</SelectItem>
                  {availableTypes.filter(type => type && type !== 'all').map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={clearFilters}
                className="h-10"
                disabled={selectedCategory === 'all' && selectedColor === 'all' && selectedType === 'all'}
              >
                <X className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Wardrobe Items */}
      {items.length === 0 ? (
        <Card className="shadow-soft border-none">
          <CardContent className="p-12 text-center">
            <div className="mx-auto max-w-md">
              <div className="h-24 w-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                <Plus className="h-12 w-12 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Your wardrobe is empty</h3>
              <p className="text-muted-foreground mb-6">
                Start adding your clothing items to build your digital wardrobe. 
                All items will be saved automatically and available whenever you login.
              </p>
              <Button 
                className="bg-gradient-primary shadow-elegant"
                onClick={() => setIsDialogOpen(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Item
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : filteredItems.length === 0 ? (
        <Card className="shadow-soft border-none">
          <CardContent className="p-12 text-center">
            <div className="mx-auto max-w-md">
              <Filter className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No items found</h3>
              <p className="text-muted-foreground mb-6">
                Try changing your filters or add new items to your wardrobe.
              </p>
              <Button variant="outline" onClick={clearFilters}>
                Clear All Filters
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredItems.map((item) => (
            <Card key={item.id} className="shadow-soft hover:shadow-elegant transition-all duration-300 group overflow-hidden border-none">
              <CardContent className="p-0">
                <div className="relative">
                  <img
                    src={"" + item.image_url}
                    alt={item.name}
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="absolute top-2 right-2 flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="bg-white/90 backdrop-blur-sm hover:bg-white h-8 w-8"
                      onClick={() => toggleFavorite(item.id)}
                    >
                      <Heart className={"h-4 w-4 " + (item.favorite ? "fill-red-500 text-red-500" : "")} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="bg-white/90 backdrop-blur-sm hover:bg-destructive hover:text-white h-8 w-8"
                      onClick={() => deleteItem(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent">
                    <h3 className="font-medium text-white truncate">{item.name}</h3>
                  </div>
                </div>
                <div className="p-3">
                  <div className="flex flex-wrap gap-1 mb-2">
                    <Badge variant="secondary" className="text-xs">
                      {getCategoryLabel(item.category)}
                    </Badge>
                    {item.color && (
                      <Badge variant="outline" className="text-xs">
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color.toLowerCase() }} />
                          {item.color}
                        </div>
                      </Badge>
                    )}
                    {item.season && (
                      <Badge variant="outline" className="text-xs">
                        {item.season}
                      </Badge>
                    )}
                    {item.gender && item.gender !== 'Unisex' && (
                      <Badge variant="outline" className="text-xs mt-1">
                        {item.gender}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Added {item.timestamp ? new Date(item.timestamp).toLocaleDateString() : 'Just now'}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => (
            <Card key={item.id} className="shadow-soft hover:shadow-elegant transition-all duration-300 border-none">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <img
                      src={"" + item.image_url}
                      alt={item.name}
                      className="w-24 h-24 object-cover rounded-lg"
                    />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold">{item.name}</h3>
                        <div className="flex flex-wrap gap-1 mt-2">
                          <Badge variant="secondary" className="text-xs">
                            {getCategoryLabel(item.category)}
                          </Badge>
                          {item.color && (
                            <Badge variant="outline" className="text-xs">
                              <div className="flex items-center gap-1">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color.toLowerCase() }} />
                                {item.color}
                              </div>
                            </Badge>
                          )}
                          {item.season && (
                            <Badge variant="outline" className="text-xs">
                              {item.season}
                            </Badge>
                          )}
                          {item.gender && item.gender !== 'Unisex' && (
                            <Badge variant="outline" className="text-xs mt-1">
                              {item.gender}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => deleteItem(item.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Added on {item.timestamp ? new Date(item.timestamp).toLocaleDateString() : 'Just now'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Footer Info */}
      {items.length > 0 && (
        <div className="text-center text-sm text-muted-foreground pt-4 border-t">
          <p>
            You have {items.length} clothing items in your wardrobe. 
            All items are automatically saved and will be available next time you login.
          </p>
        </div>
      )}
    </div>
  );
};