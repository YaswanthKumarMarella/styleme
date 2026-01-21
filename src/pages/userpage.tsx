import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Navigation } from '@/components/Navigation';

const Userpage = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState({
    bio: '',
    dp: '',
  });

  useEffect(() => {
    if (user?.email) {
      const saved = localStorage.getItem(`profile_${user.email}`);
      if (saved) {
        setProfile(JSON.parse(saved));
      }
    }
  }, [user?.email]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onloadend = () => {
      setProfile(prev => ({ ...prev, dp: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (user?.email) {
      localStorage.setItem(`profile_${user.email}`, JSON.stringify(profile));
      alert('Profile saved!');
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-soft">
        <Navigation />
        <main className="md:ml-64 p-6">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <h2 className="text-xl font-semibold mb-4">Please log in to view your wardrobe</h2>
              <a href="#/login" className="text-blue-600 underline">Go to Login</a>
            </div>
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
          <div className="w-full max-w-md space-y-6 p-6 bg-white rounded-lg shadow-lg">
            <h2 className="text-2xl font-semibold">Complete Your Profile</h2>
            
            <div className="flex items-center space-x-4 mb-6">
              {profile.dp ? (
                <img src={profile.dp} alt="Profile" className="w-24 h-24 rounded-full object-cover border-2 border-gray-200" />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center">
                  <span className="text-gray-500">No image</span>
                </div>
              )}
              <div>
                <h3 className="text-lg font-medium">{user.name}</h3>
                <p className="text-gray-500">{user.email}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="displayPicture">Display Picture</Label>
                <Input 
                  id="displayPicture" 
                  type="file" 
                  accept="image/*" 
                  onChange={handleImageUpload} 
                />
                <p className="text-sm text-gray-500">Upload a profile picture</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Input
                  id="bio"
                  type="text"
                  placeholder="Tell us about yourself, your style preferences, etc."
                  value={profile.bio}
                  onChange={(e) => setProfile(prev => ({ ...prev, bio: e.target.value }))}
                />
              </div>

              <Button onClick={handleSave} className="w-full">Save Profile</Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Userpage;