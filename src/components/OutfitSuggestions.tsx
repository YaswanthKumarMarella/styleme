import { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sparkles, RefreshCw, Loader2 } from 'lucide-react';
import { weatherService, WeatherData } from '@/services/weatherService';

interface WardrobeItem {
  id: string;
  name: string;
  image_url: string;
  category: string;
  color: string;
  season: string;
  favorite: boolean;
}

interface OutfitSuggestionsProps {
  weather?: WeatherData | null;
  occasion?: string;
  wardrobeItems?: WardrobeItem[];
}

export const OutfitSuggestions = ({ weather, occasion, wardrobeItems = [] }: OutfitSuggestionsProps) => {
  const [suggestions, setSuggestions] = useState<WardrobeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState<string>('');
  
  // Cache generated outfits to keep them consistent if the user switches back and forth between occasions
  const cacheRef = useRef<Record<string, { items: WardrobeItem[], reason: string }>>({});

  const generateSuggestions = (forceRefresh = false) => {
    if (!weather || wardrobeItems.length === 0) return;
    
    const cacheKey = `${occasion || 'none'}_${Math.round(weather.main.temp)}`;
    
    // If not forcing refresh and we have a cached outfit for this occasion/weather, use it!
    if (!forceRefresh && cacheRef.current[cacheKey]) {
      setSuggestions(cacheRef.current[cacheKey].items);
      setReason(cacheRef.current[cacheKey].reason);
      return;
    }
    
    setLoading(true);
    setTimeout(() => {
      // Filter wardrobe items based on weather and occasion
      let filteredItems = [...wardrobeItems];
      
      // Weather-based filtering
      const temp = weather.main.temp;
      const condition = weather.weather[0]?.main?.toLowerCase() || '';
      const isRaining = condition.includes('rain') || condition.includes('storm');
      let reasonText = "";

      // Helper functions for categories
      const categoryIs = (itemCat: string, types: string[]) => {
        return types.includes(itemCat.toLowerCase());
      };
      
      const topTypes = ['shirt', 'tshirt', 'kurta', 'top', 'blouse'];
      const bottomTypes = ['pant', 'jeans', 'shorts', 'skirt', 'lehenga'];
      const dressTypes = ['dress', 'gown', 'saree', 'traditional'];
      const warmTypes = ['jacket', 'suit', 'blazer', 'sweater', 'hoodie'];
      const rainTypes = ['raincoat', 'jacket'];

      if (isRaining) {
        reasonText = `Selected due to rainy weather. Included outer layers to keep you dry!`;
        filteredItems = filteredItems.filter(item => 
          categoryIs(item.category, rainTypes) || categoryIs(item.category, bottomTypes) || item.season === 'All' || item.season === 'Winter'
        );
      } else if (temp < 15) {
        reasonText = `Selected due to cold weather (${Math.round(temp)}°C). Included warm items like jackets to keep you comfortable.`;
        filteredItems = filteredItems.filter(item => 
          categoryIs(item.category, warmTypes) || categoryIs(item.category, bottomTypes) || item.season === 'Winter' || item.season === 'All'
        );
      } else if (temp > 25) {
        reasonText = `Selected breathable items exclusively suitable for hot weather (${Math.round(temp)}°C).`;
        filteredItems = filteredItems.filter(item => 
          categoryIs(item.category, topTypes) || categoryIs(item.category, dressTypes) || categoryIs(item.category, bottomTypes) || item.season === 'Summer' || item.season === 'All'
        );
      } else {
        reasonText = `Selected for pleasant weather (${Math.round(temp)}°C). Perfect baseline layers!`;
      }

      // Occasion-based filtering
      if (occasion) {
        const occasionItems = getOccasionItems(occasion, filteredItems, warmTypes, topTypes, bottomTypes, dressTypes);
        filteredItems = occasionItems.length > 0 ? occasionItems : filteredItems;
        reasonText += ` Styled specifically for the ${occasion} occasion you selected.`;
      } else {
        reasonText += ` Beautifully crafted for an everyday casual look.`;
      }

      // Select a diverse outfit (limit to 4-6 items)
      const outfitSuggestions = selectDiverseOutfit(filteredItems, topTypes, bottomTypes, dressTypes, warmTypes);
      
      // Save to cache
      cacheRef.current[cacheKey] = { items: outfitSuggestions, reason: reasonText };
      
      setSuggestions(outfitSuggestions);
      setReason(reasonText);
      setLoading(false);
    }, 800);
  };

  const getOccasionItems = (occasion: string, items: WardrobeItem[], warmTypes: string[], topTypes: string[], bottomTypes: string[], dressTypes: string[]): WardrobeItem[] => {
    const lowerOccasion = occasion.toLowerCase();
    
    if (lowerOccasion.includes('work') || lowerOccasion.includes('office')) {
      return items.filter(item => 
        warmTypes.includes(item.category.toLowerCase()) || 
        bottomTypes.includes(item.category.toLowerCase()) || 
        item.color.toLowerCase() === 'black' || 
        item.color.toLowerCase() === 'navy' ||
        item.color.toLowerCase() === 'white'
      );
    }
    if (lowerOccasion.includes('party') || lowerOccasion.includes('celebration')) {
      return items.filter(item => 
        dressTypes.includes(item.category.toLowerCase()) || 
        item.category.toLowerCase() === 'accessories' ||
        item.favorite
      );
    }
    if (lowerOccasion.includes('casual') || lowerOccasion.includes('weekend')) {
      return items.filter(item => 
        topTypes.includes(item.category.toLowerCase()) || 
        bottomTypes.includes(item.category.toLowerCase()) ||
        item.category.toLowerCase() === 'shoes'
      );
    }
    
    return items;
  };

  const selectDiverseOutfit = (items: WardrobeItem[], topTypes: string[], bottomTypes: string[], dressTypes: string[], warmTypes: string[]): WardrobeItem[] => {
    const outfit: WardrobeItem[] = [];
    
    const getOne = (types: string[]) => {
      const available = items.filter(i => types.includes(i.category.toLowerCase()));
      if (available.length > 0) {
        return available[Math.floor(Math.random() * available.length)];
      }
      return null;
    };

    // If dress, don't need top/bottom
    const dress = getOne(dressTypes);
    if (dress && Math.random() > 0.3) {
       outfit.push(dress);
    } else {
       const top = getOne(topTypes);
       if (top) outfit.push(top);
       const bot = getOne(bottomTypes);
       if (bot) outfit.push(bot);
    }

    const outerwear = getOne(warmTypes);
    if (outerwear && !outfit.some(o => o.id === outerwear.id)) {
       outfit.push(outerwear);
    }

    const shoes = getOne(['shoes']);
    if (shoes) outfit.push(shoes);

    const acc = getOne(['accessories']);
    if (acc) outfit.push(acc);
    
    return outfit.slice(0, 6);
  };

  useEffect(() => {
    if (weather && wardrobeItems.length > 0) {
      generateSuggestions(false);
    }
  }, [weather, occasion, wardrobeItems]);

  return (
    <Card className="shadow-soft transition-all duration-300 min-h-[300px] flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Today's Outfit Suggestions from Your Wardrobe
        </CardTitle>
        <Button
          variant="outline"
          size="sm"
          onClick={() => generateSuggestions(true)}
          disabled={!weather || loading || wardrobeItems.length === 0}
          className="w-fit"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-center">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground animate-pulse">
            <Loader2 className="h-10 w-10 text-primary mb-4 animate-spin" />
            <p>Curating your perfect outfit...</p>
          </div>
        ) : !weather ? (
          <p className="text-muted-foreground text-center py-8">Weather data needed for suggestions</p>
        ) : wardrobeItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <p className="text-lg font-medium text-slate-600">No outfits added yet.</p>
            <p className="text-sm">Try adding wardrobe items to get personalized suggestions!</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {suggestions.map((item, index) => (
                <div key={item.id + index} className="text-center animate-in fade-in zoom-in duration-500">
                  <div className="aspect-square bg-gradient-accent rounded-lg mb-2 flex items-center justify-center overflow-hidden shadow-sm">
                    <img
                      src={item.image_url ? `${item.image_url}` : '/placeholder.svg'}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <Badge
                    variant="secondary"
                    className="text-sm shadow-soft"
                  >
                    {item.name}
                  </Badge>
                </div>
              ))}
            </div>
            
            {occasion && (
              <div className="mt-4 p-3 bg-accent rounded-lg">
                <p className="text-sm font-medium text-accent-foreground">
                  Occasion: {occasion}
                </p>
              </div>
            )}
            
            {reason && (
              <div className="mt-2 p-3 bg-primary/10 rounded-lg animate-in slide-in-from-bottom-2 duration-500">
                <p className="text-sm text-primary font-medium flex items-start gap-2">
                  <Sparkles className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  {reason}
                </p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};