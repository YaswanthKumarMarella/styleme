import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
  Home, 
  Calendar, 
  Shirt, 
  Palette, 
  User,
  Menu,
  X,
  LogOut,
  Settings
} from 'lucide-react';

const navItems = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/wardrobe', label: 'Wardrobe', icon: Shirt },
  { href: '/outfits', label: 'Outfits', icon: Palette },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/profile', label: 'Profile', icon: User },
];

export const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    setShowLogoutConfirm(false);
    setIsOpen(false);
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <div className="md:hidden fixed top-4 left-4 z-50">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setIsOpen(!isOpen)}
          className="bg-background/95 backdrop-blur-sm shadow-soft"
        >
          {isOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>
      </div>

      {/* Desktop Sidebar */}
      <Card className="hidden md:flex w-64 h-screen fixed left-0 top-0 bg-gradient-soft shadow-elegant border-0 rounded-none flex-col">
        <div className="p-6">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 bg-gradient-primary rounded-lg"></div>
            <h1 className="text-xl font-semibold">StyleMe</h1>
          </div>
          {user && (
            <div className="mt-4 flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground truncate">{user.email}</p>
              </div>
            </div>
          )}
        </div>
        
        <nav className="flex-1 px-4">
          {navItems.map((item) => (
            <Link key={item.href} to={item.href}>
              <Button
                variant={location.pathname === item.href ? "default" : "ghost"}
                className="w-full justify-start mb-2"
              >
                <item.icon className="mr-3 h-4 w-4" />
                {item.label}
              </Button>
            </Link>
          ))}
        </nav>

        <div className="p-4 space-y-2 border-t">
          {/* Settings option */}
          <Link to="/profile">
            <Button variant="ghost" className="w-full justify-start">
              <Settings className="mr-3 h-4 w-4" />
              Settings
            </Button>
          </Link>
          
          {/* Logout option - less prominent */}
          {user && (
            <div className="relative">
              {showLogoutConfirm ? (
                <div className="space-y-2">
                  <p className="text-sm text-center text-muted-foreground mb-2">Are you sure?</p>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1"
                      onClick={() => setShowLogoutConfirm(false)}
                    >
                      Cancel
                    </Button>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      className="flex-1"
                      onClick={handleLogout}
                    >
                      Logout
                    </Button>
                  </div>
                </div>
              ) : (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="w-full text-muted-foreground hover:text-red-600 hover:bg-red-50"
                  onClick={() => setShowLogoutConfirm(true)}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </Button>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* Mobile Menu Overlay */}
      {isOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-background/95 backdrop-blur-sm">
          <Card className="m-4 mt-16 bg-gradient-soft shadow-elegant">
            <div className="p-6">
              <div className="flex items-center gap-2 mb-6">
                <div className="h-8 w-8 bg-gradient-primary rounded-lg"></div>
                <h1 className="text-xl font-semibold">StyleMe</h1>
              </div>
              
              {user && (
                <div className="flex items-center gap-2 mb-4 p-3 bg-primary/5 rounded-lg">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{user.name}</p>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                  </div>
                </div>
              )}
              
              <nav className="space-y-2 mb-4">
                {navItems.map((item) => (
                  <Link key={item.href} to={item.href} onClick={() => setIsOpen(false)}>
                    <Button
                      variant={location.pathname === item.href ? "default" : "ghost"}
                      className="w-full justify-start"
                    >
                      <item.icon className="mr-3 h-4 w-4" />
                      {item.label}
                    </Button>
                  </Link>
                ))}
                
                {/* Mobile logout option */}
                {user && (
                  <>
                    {showLogoutConfirm ? (
                      <div className="space-y-2 p-2">
                        <p className="text-sm text-center text-muted-foreground mb-2">Are you sure you want to logout?</p>
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="flex-1"
                            onClick={() => setShowLogoutConfirm(false)}
                          >
                            Cancel
                          </Button>
                          <Button 
                            variant="destructive" 
                            size="sm" 
                            className="flex-1"
                            onClick={handleLogout}
                          >
                            Logout
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button 
                        variant="ghost" 
                        className="w-full justify-start text-muted-foreground hover:text-red-600 hover:bg-red-50"
                        onClick={() => setShowLogoutConfirm(true)}
                      >
                        <LogOut className="mr-3 h-4 w-4" />
                        Logout
                      </Button>
                    )}
                  </>
                )}
              </nav>
            </div>
          </Card>
        </div>
      )}
    </>
  );
};