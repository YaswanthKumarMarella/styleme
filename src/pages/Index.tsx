import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navigation } from '@/components/Navigation';
import { WeatherWidget } from '@/components/WeatherWidget';
import { OutfitSuggestions } from '@/components/OutfitSuggestions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Calendar, Shirt, Palette, ArrowRight, UserPlus } from 'lucide-react';
import { weatherService, WeatherData } from '@/services/weatherService';

// Mock wardrobe items for demonstration
const mockWardrobeItems = [
  {
    id: '1',
    name: 'Navy Blazer',
    image: '/placeholder.svg',
    category: 'Jackets',
    color: 'Navy',
    season: 'All',
    favorite: true,
  },
  {
    id: '2', 
    name: 'White Button Shirt',
    image: '/placeholder.svg',
    category: 'Tops',
    color: 'White',
    season: 'All',
    favorite: false,
  },
  {
    id: '3',
    name: 'Black Dress Pants',
    image: '/placeholder.svg',
    category: 'Pants',
    color: 'Black',
    season: 'All',
    favorite: true,
  },
];

const Index = () => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [wardrobeItems, setWardrobeItems] = useState<any[]>([]);
  const [scheduledOutfits, setScheduledOutfits] = useState<any[]>([]);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const coords = await weatherService.getCurrentLocation();
        const weatherData = await weatherService.getCurrentWeather(coords);
        setWeather(weatherData);
      } catch (error) {
        console.error('Failed to fetch weather:', error);
      }
    };
    
    const fetchWardrobe = async () => {
      try {
        const res = await fetch('/api/wardrobe');
        if (res.ok) {
           const data = await res.json();
           setWardrobeItems(data);
        }
      } catch (err) {}
    };

    const fetchScheduled = async () => {
      try {
        const res = await fetch('/api/calendar/scheduled');
        if (res.ok) {
           const data = await res.json();
           setScheduledOutfits(data);
        }
      } catch (err) {}
    };

    fetchWeather();
    fetchWardrobe();
    fetchScheduled();
  }, []);

  const quickStats = [
    { label: 'Wardrobe Items', value: wardrobeItems.length.toString(), icon: Shirt },
    { label: 'Saved Outfits', value: wardrobeItems.filter(i => i.favorite).length.toString(), icon: Palette },
    { label: 'Upcoming Events', value: scheduledOutfits.length.toString(), icon: Calendar },
  ];

  const getWeatherMessage = () => {
    if (!weather) return "";
    const temp = weather.main.temp;
    if (temp > 28) return "🔥 Hot day! Wear light, breathable clothes.";
    if (temp > 20) return "☀️ Warm and pleasant weather - perfect for your favorite casual looks!";
    if (temp > 10) return "❄️ Cool weather - perfect for layered looks!";
    return "🥶 Cold weather! Don't forget your jacket and warm layers.";
  };

  const latestItem = wardrobeItems.length > 0 ? wardrobeItems[wardrobeItems.length - 1] : null;
  const latestEvent = scheduledOutfits.length > 0 ? scheduledOutfits[scheduledOutfits.length - 1] : null;

  return (
    <div className="min-h-screen bg-gradient-soft">
      <Navigation />
      <main className="md:ml-64 p-6">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Hero Section - Updated without image */}
          <section className="relative rounded-2xl overflow-hidden shadow-elegant bg-gradient-to-r from-primary to-primary/80">
            <div className="p-12 text-center text-primary-foreground">
              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                Welcome to StyleMe
              </h1>
              <p className="text-xl mb-8 opacity-90">
                Your AI-powered wardrobe assistant with cool, calm styling
              </p>
              <div className="flex flex-wrap gap-4 justify-center">
                <Link to="/outfits">
                  <Button size="lg" variant="secondary" className="shadow-soft">
                    <Sparkles className="mr-2 h-5 w-5" />
                    Get Outfit Suggestions
                  </Button>
                </Link>
                <Link to="/wardrobe">
                  <Button size="lg" variant="outline" className="bg-primary-foreground/10 border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/20">
                    <Shirt className="mr-2 h-5 w-5" />
                    Manage Wardrobe
                  </Button>
                </Link>
                {/* Sign Up Button */}
                <Link to="/signup">
                  <Button size="lg" variant="outline" className="bg-green-600/20 border-green-400/30 text-white hover:bg-green-600/30">
                    <UserPlus className="mr-2 h-5 w-5" />
                    Get Started Free
                  </Button>
                </Link>
              </div>
            </div>
          </section>

          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              {/* Quick Stats */}
              <section>
                <div className="grid md:grid-cols-3 gap-4">
                  {quickStats.map((stat, index) => (
                    <Card key={index} className="shadow-soft hover:shadow-elegant transition-all duration-300 bg-gradient-accent">
                      <CardContent className="p-6 text-center">
                        <div className="flex justify-center mb-3">
                          <div className="p-3 bg-gradient-primary rounded-full">
                            <stat.icon className="h-6 w-6 text-primary-foreground" />
                          </div>
                        </div>
                        <div className="text-3xl font-bold mb-2">{stat.value}</div>
                        <div className="text-muted-foreground">{stat.label}</div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>

              {/* Today's Suggestions */}
              <section>
                <OutfitSuggestions 
                  weather={weather} 
                  wardrobeItems={wardrobeItems}
                />
              </section>

              {/* Recent Activity */}
              <section>
                <Card className="shadow-soft bg-gradient-cool">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-primary-foreground">
                      <div className="h-6 w-6 rounded-full bg-gradient-primary flex items-center justify-center">
                        <span className="text-white text-xs font-bold">AI</span>
                      </div>
                      Recent Activity
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {latestItem ? (
                        <div className="flex items-center justify-between p-3 bg-card rounded-lg shadow-soft">
                          <div>
                            <p className="font-medium">Added "{latestItem.name}" to wardrobe</p>
                            <p className="text-sm text-muted-foreground">Recently</p>
                          </div>
                          <Badge variant="secondary">New Item</Badge>
                        </div>
                      ) : (
                        <div className="text-sm text-muted-foreground p-2">No recent wardrobe items.</div>
                      )}
                      
                      {latestEvent ? (
                        <div className="flex items-center justify-between p-3 bg-card rounded-lg shadow-soft">
                          <div>
                            <p className="font-medium">Scheduled "{latestEvent.title}" event</p>
                            <p className="text-sm text-muted-foreground">Recently</p>
                          </div>
                          <Badge variant="secondary">Event</Badge>
                        </div>
                      ) : (
                        <div className="text-sm text-muted-foreground p-2">No recent scheduled events.</div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </section>
            </div>

            <div className="space-y-8">
              {/* Weather Widget */}
              <section>
                <WeatherWidget />
              </section>

              {/* Quick Actions */}
              <section>
                <Card className="shadow-soft">
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Link to="/wardrobe">
                      <Button variant="outline" className="w-full justify-between">
                        Add New Item
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link to="/outfits">
                      <Button variant="outline" className="w-full justify-between">
                        Create Outfit
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link to="/calendar">
                      <Button variant="outline" className="w-full justify-between">
                        Plan Event
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                    {/* Sign Up Quick Action */}
                    <Link to="/signup">
                      <Button variant="outline" className="w-full justify-between text-green-600 border-green-200 hover:bg-green-50">
                        Create Account
                        <UserPlus className="h-4 w-4" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </section>

              {/* Today's Weather Summary */}
              {weather && (
                <section>
                  <Card className="shadow-soft bg-gradient-accent">
                    <CardHeader>
                      <CardTitle>Weather Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span>Temperature:</span>
                          <span className="font-medium">{Math.round(weather.main.temp)}°C</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Condition:</span>
                          <span className="font-medium capitalize">{weather.weather[0].description}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Humidity:</span>
                          <span className="font-medium">{weather.main.humidity}%</span>
                        </div>
                        <div className="p-3 bg-primary/10 rounded-lg mt-4">
                          <p className="text-sm text-primary font-medium">
                            {getWeatherMessage()}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </section>
              )}
            </div>
          </div>
          
          {/* Footer CTA Section */}
          <section className="mt-12 text-center">
            <Card className="shadow-elegant bg-gradient-accent border-0">
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold mb-4">Ready to Transform Your Wardrobe?</h2>
                <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
                  Join thousands of users who have simplified their daily styling decisions with AI-powered outfit suggestions.
                </p>
                <Link to="/signup">
                  <Button size="lg" className="bg-gradient-primary text-white hover:opacity-90">
                    <UserPlus className="mr-2 h-5 w-5" />
                    Start Your Free Trial Today
                  </Button>
                </Link>
                <p className="text-sm text-muted-foreground mt-4">
                  No credit card required • 14-day free trial • Cancel anytime
                </p>
              </CardContent>
            </Card>
          </section>
        </div>
      </main>
    </div>
  );
};

export default Index;