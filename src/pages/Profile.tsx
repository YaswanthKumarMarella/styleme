import { useEffect, useState } from 'react';
import { useAuth } from "@/contexts/AuthContext";
import { Navigation } from '@/components/Navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LogOut, Mail, User as UserIcon, Calendar, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

const Profile = () => {
  const { user, logout, isLoading } = useAuth();
  const { toast } = useToast();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [stats, setStats] = useState({ items: 0, outfits: 0, events: 0, favorites: 0 });

  useEffect(() => {
    if (!user) return;
    const fetchStats = async () => {
      try {
        const [wardrobeRes, eventsRes] = await Promise.all([
          fetch('/api/wardrobe'),
          fetch('/api/calendar/scheduled')
        ]);
        if (wardrobeRes.ok && eventsRes.ok) {
           const wardrobe = await wardrobeRes.json();
           const events = await eventsRes.json();
           const favCount = wardrobe.filter((i: any) => i.favorite).length;
           setStats({
             items: wardrobe.length,
             outfits: favCount, // Legacy Saved Outfits count
             events: events.length,
             favorites: favCount
           });
        }
      } catch (err) {}
    };
    fetchStats();
  }, [user]);

  useEffect(() => {
    // Show welcome toast when user first loads profile
    if (user && !isLoading) {
      toast({
        title: `Welcome back, ${user.name}!`,
        description: "Your profile is ready.",
        duration: 3000,
      });
    }
  }, [user, isLoading, toast]);

  const handleLogout = () => {
    logout();
    setIsRedirecting(true);
    setTimeout(() => {
      window.location.href = "/#/";
    }, 500);
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-soft flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-lg font-medium">Loading your profile...</p>
        </div>
      </div>
    );
  }

  // Show login prompt if no user
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-soft">
        <Navigation />
        <main className="md:ml-64 p-6">
          <div className="flex items-center justify-center min-h-[60vh]">
            <Card className="w-full max-w-md">
              <CardContent className="p-6 text-center">
                <h2 className="text-xl font-semibold mb-4">Not Logged In</h2>
                <p className="mb-4">Please sign in to view your profile.</p>
                <Button asChild>
                  <a href="#/login">Sign In</a>
                </Button>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-soft">
      <Navigation />
      <main className="md:ml-64 p-6">
        <div className="max-w-4xl mx-auto">
          <Card className="shadow-elegant">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="text-2xl">My Profile</CardTitle>
                <Button 
                  variant="outline" 
                  onClick={handleLogout}
                  disabled={isRedirecting}
                >
                  {isRedirecting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <LogOut className="mr-2 h-4 w-4" />
                  )}
                  {isRedirecting ? "Signing out..." : "Sign Out"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row gap-8">
                <div className="md:w-1/3">
                  <div className="flex flex-col items-center space-y-4">
                    <Avatar className="h-32 w-32 border-4 border-white shadow-lg">
                      <AvatarImage 
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`} 
                        alt={user.name}
                      />
                      <AvatarFallback className="text-3xl bg-gradient-primary text-white">
                        {user.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="text-center">
                      <h2 className="text-xl font-semibold">{user.name}</h2>
                      <p className="text-muted-foreground">Wardrobe Member</p>
                    </div>
                  </div>
                </div>
                
                <div className="md:w-2/3 space-y-6">
                  <Card>
                    <CardContent className="p-6">
                      <h3 className="text-lg font-semibold mb-4">Personal Information</h3>
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <UserIcon className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="text-sm text-muted-foreground">Name</p>
                            <p className="font-medium">{user.name}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Mail className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="text-sm text-muted-foreground">Email</p>
                            <p className="font-medium">{user.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Calendar className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="text-sm text-muted-foreground">Member Since</p>
                            <p className="font-medium">
                              {new Date().toLocaleDateString('en-US', { 
                                month: 'long', 
                                year: 'numeric' 
                              })}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="p-6">
                      <h3 className="text-lg font-semibold mb-4">Wardrobe Stats</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center p-4 bg-gradient-accent rounded-lg">
                          <div className="text-2xl font-bold">{stats.items}</div>
                          <div className="text-sm text-muted-foreground">Items</div>
                        </div>
                        <div className="text-center p-4 bg-gradient-accent rounded-lg">
                          <div className="text-2xl font-bold">{stats.outfits}</div>
                          <div className="text-sm text-muted-foreground">Outfits</div>
                        </div>
                        <div className="text-center p-4 bg-gradient-accent rounded-lg">
                          <div className="text-2xl font-bold">{stats.events}</div>
                          <div className="text-sm text-muted-foreground">Events</div>
                        </div>
                        <div className="text-center p-4 bg-gradient-accent rounded-lg">
                          <div className="text-2xl font-bold">{stats.favorites}</div>
                          <div className="text-sm text-muted-foreground">Favorites</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Profile;