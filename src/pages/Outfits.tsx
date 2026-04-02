import { useState, useEffect } from 'react';
import { Navigation } from '@/components/Navigation';
import { OutfitSuggestions } from '@/components/OutfitSuggestions';
import { WeatherWidget } from '@/components/WeatherWidget';
import { OutfitPreview } from '@/components/OutfitPreview';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Heart, Share2, Eye, CalendarPlus, Sparkles } from 'lucide-react';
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

interface OutfitCombo {
  id: string;
  name: string;
  items: WardrobeItem[];
  weather: string;
  temperature?: number;
  occasion: string;
  image: string;
  favorite: boolean;
  reason?: string;
}

// Start empty, we will add them from the API
const initialOutfits: OutfitCombo[] = [];

const Outfits = () => {
  const [outfits, setOutfits] = useState<OutfitCombo[]>(initialOutfits);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [currentOccasion, setCurrentOccasion] = useState<string>('Casual');
  const [currentMood, setCurrentMood] = useState<string>('Happy');
  const [currentGender, setCurrentGender] = useState<string>('Women');
  const [selectedItems, setSelectedItems] = useState<WardrobeItem[]>([]);
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [scheduleOutfit, setScheduleOutfit] = useState<OutfitCombo | null>(null);
  const [scheduleDate, setScheduleDate] = useState<string>('');

  useEffect(() => {
    const fetchWardrobe = async () => {
        try {
            const res = await fetch('/api/wardrobe');
            if (res.ok) {
                const data = await res.json();
                setWardrobe(data);
            }
        } catch (error) {
            console.error(error);
        }
    }

    fetchWardrobe();
  }, []);

  const toggleFavorite = (id: string) => {
    setOutfits(outfits.map(outfit => 
      outfit.id === id ? { ...outfit, favorite: !outfit.favorite } : outfit
    ));
  };

  const generateAIOutfit = async () => {
    setIsGenerating(true);
    try {
        const res = await fetch('/api/recommendations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                weather: { temperature: weather?.main?.temp || 20, condition: weather?.weather[0]?.main || 'Clear' },
                occasion: currentOccasion,
                mood: currentMood,
                gender: currentGender
            })
        });
        if (res.ok) {
            const data = await res.json();
            
            if (data.warning) {
                alert(data.warning);
            }
            
            if (data.recommendations && data.recommendations.length > 0) {
                const formattedRecs = data.recommendations.map((r: any) => ({
                    ...r,
                    items: r.items
                }));
                const newRec = formattedRecs[0];
                if (newRec) {
                    const isDuplicate = outfits.some(o => 
                        o.items.length === newRec.items.length && 
                        o.items.every((item: any, idx: number) => item?.id === newRec.items[idx]?.id)
                    );
                    
                    if (isDuplicate) {
                        alert("AI suggested an outfit combination you already have below!\nPlease add more clothes to your wardrobe for more variety, or change Occasion/Mood.");
                        setIsGenerating(false);
                        return;
                    }
                }

                setOutfits([...formattedRecs, ...outfits]);
                
                if (formattedRecs[0].items.length === 1) {
                    alert("AI Generation Successful! 🧠\n\nNotice: Your generated outfit only has 1 item because your Wardrobe doesn't have enough matching Tops or Bottoms! Please go to the 'Wardrobe' tab and upload more clothes for the AI model to pair up!");
                }
            } else {
                alert('Add more items to your wardrobe first!');
            }
        }
    } catch (e) {
        console.error(e);
    }
    setIsGenerating(false);
  };

  const handleScheduleApiRequest = async () => {
    if (!scheduleOutfit || !scheduleDate) return;
    try {
        const res = await fetch('/api/calendar/schedule', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                date: scheduleDate,
                items: scheduleOutfit.items,
                title: scheduleOutfit.name,
                occasion: currentOccasion
            })
        });
        if (res.ok) {
            alert('Outfit successfully scheduled to calendar! 📅');
            setScheduleOutfit(null);
            setScheduleDate('');
        }
    } catch (error) {
        console.error(error);
    }
  };

  const handlePreview = (userImage: string, outfitItems: WardrobeItem[]) => {
    console.log('Previewing outfit:', { userImage, outfitItems });
  };

  return (
    <div className="min-h-screen bg-gradient-soft">
      <Navigation />
      <main className="md:ml-64 p-6">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Hero Section - Text only without image */}
          <div className="relative rounded-2xl overflow-hidden shadow-elegant bg-gradient-to-r from-primary to-primary/70">
            <div className="p-12 text-center text-primary-foreground">
              <h1 className="text-4xl font-bold mb-4">AI-Powered Outfit Suggestions</h1>
              <p className="text-xl opacity-90">
                Personalized recommendations from your wardrobe
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Button 
                 onClick={generateAIOutfit} 
                 disabled={isGenerating || wardrobe.length === 0} 
                 size="lg" 
                 className="w-full bg-gradient-primary shadow-elegant"
              >
                  {isGenerating ? 'Analyzing Context & Generating...' : '✨ Generate AI Outfit Combo'}
              </Button>
              <OutfitSuggestions 
                weather={weather} 
                occasion={currentOccasion}
                wardrobeItems={wardrobe}
              />
              
              {/* Outfit Preview */}
              <OutfitPreview
                selectedItems={selectedItems}
                onPreview={handlePreview}
              />
              
              {/* Saved Outfit Combinations */}
              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-gradient-primary flex items-center justify-center">
                      <span className="text-white font-bold">AI</span>
                    </div>
                    Your Outfit Combinations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-4">
                    {outfits.map((outfit) => (
                      <Card key={outfit.id} className="shadow-soft hover:shadow-elegant transition-all duration-300 bg-gradient-accent">
                        <CardContent className="p-0">
                          <div className="relative">
                            <div className="w-full h-48 bg-gradient-to-br from-primary/20 to-primary/10 rounded-t-lg flex flex-col items-center justify-center p-4">
                              {outfit.items.length > 0 ? (
                                <div className="flex flex-col items-center justify-center">
                                  {outfit.items.slice(0, 3).map((item, idx) => (
                                    <div key={idx} className={`w-20 h-20 rounded shadow-md bg-white overflow-hidden ${idx > 0 ? '-mt-6' : ''} border-2 border-white relative`} style={{ zIndex: 10 - idx }}>
                                      <img src={`${item.image_url}`} alt={item.name} className="w-full h-full object-cover" />
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="text-center">
                                  <div className="text-3xl mb-2">👔</div>
                                  <p className="text-sm text-muted-foreground">Outfit Preview</p>
                                </div>
                              )}
                            </div>
                            <div className="absolute top-2 right-2 flex gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="bg-background/80 backdrop-blur-sm"
                                onClick={() => setScheduleOutfit(outfit)}
                              >
                                <CalendarPlus className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="bg-background/80 backdrop-blur-sm"
                                onClick={() => toggleFavorite(outfit.id)}
                              >
                                <Heart className={`h-4 w-4 ${outfit.favorite ? 'fill-red-500 text-red-500' : ''}`} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="bg-background/80 backdrop-blur-sm"
                                onClick={() => {
                                  setSelectedItems(outfit.items);
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="p-4">
                            <h3 className="font-semibold mb-2">{outfit.name}</h3>
                            <div className="space-y-2">
                              <div className="flex flex-wrap gap-1">
                                {outfit.items.map((item, index) => (
                                  <Badge key={index} variant="outline" className="text-xs">
                                    {item.name}
                                  </Badge>
                                ))}
                              </div>
                              <div className="flex flex-wrap gap-2 mt-1">
                                <Badge variant="default" className="bg-blue-500 hover:bg-blue-600 text-white shadow-sm border-none">
                                  🌤️ {outfit.weather} {outfit.temperature !== undefined ? `(${outfit.temperature}°C)` : ''}
                                </Badge>
                                <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300 shadow-sm border-none">
                                  🎯 {outfit.occasion}
                                </Badge>
                              </div>
                              {outfit.reason && (
                                <p className="text-sm font-medium text-slate-800 bg-white/60 p-3 rounded-md mt-3 shadow-sm border border-white/50">
                                  {outfit.reason}
                                </p>
                              )}
                            </div>
                            <Button variant="outline" className="w-full mt-3" size="sm">
                              <Share2 className="h-4 w-4 mr-2" />
                              Share Outfit
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              {/* Weather Widget */}
              <div className="bg-gradient-secondary rounded-2xl p-6 text-white shadow-elegant relative overflow-hidden">
                <WeatherWidget onWeatherChange={(w) => setWeather(w)} />
              </div>
              
              {/* Today's Context Module */}
              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle>Contextual Elements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <h3 className="text-sm font-medium mb-3 opacity-90">Occasion</h3>
                    <div className="space-y-2">
                        {['Work', 'Casual', 'Date', 'Party', 'Sport'].map((occasion) => (
                        <Button
                            key={occasion}
                            variant={currentOccasion === occasion ? "default" : "outline"}
                            className="w-full justify-start"
                            onClick={() => setCurrentOccasion(occasion)}
                        >
                            {occasion}
                        </Button>
                        ))}
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium mb-3 opacity-90">Your Mood</h3>
                    <div className="space-y-2">
                        {['Happy', 'Relaxed', 'Confident', 'Energetic', 'Cozy'].map((mood) => (
                        <Button
                            key={mood}
                            variant={currentMood === mood ? "default" : "outline"}
                            className="w-full justify-start"
                            onClick={() => setCurrentMood(mood)}
                        >
                            {mood}
                        </Button>
                        ))}
                    </div>
                  </div>

                <div className="space-y-3 mt-6">
                  <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Sparkles className="h-4 w-4" /> Target Gender
                  </h3>
                  <div className="flex flex-col gap-2">
                    {['Women', 'Men'].map(gender => (
                      <Button
                        key={gender}
                        variant={currentGender === gender ? "default" : "outline"}
                        className={`justify-start ${currentGender === gender ? 'bg-gradient-primary border-none shadow-md' : ''}`}
                        onClick={() => setCurrentGender(gender)}
                      >
                        {gender}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      
      {/* Schedule Outfit Dialog */}
      <Dialog open={!!scheduleOutfit} onOpenChange={(open) => !open && setScheduleOutfit(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Outfit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>When do you want to wear this?</Label>
              <Input
                type="date"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
            {scheduleOutfit && (
              <div className="p-3 bg-card rounded-lg border text-sm">
                <span className="font-semibold block mb-1">Selected Outfit:</span>
                {scheduleOutfit.name} ({scheduleOutfit.items.length} items)
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-2">
              Scheduling an outfit ensures the AI model will not recommend these same clothes again on this exact day.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleOutfit(null)}>Cancel</Button>
            <Button onClick={handleScheduleApiRequest} disabled={!scheduleDate}>Confirm Schedule</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Outfits;