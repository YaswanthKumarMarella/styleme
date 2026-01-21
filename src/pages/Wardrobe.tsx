import { Navigation } from '@/components/Navigation';
import { WardrobeGrid } from '@/components/WardrobeGrid';
import { useAuth } from '@/contexts/AuthContext';

const Wardrobe = () => {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-soft">
        <Navigation />
        <main className="md:ml-64 p-6 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-xl font-semibold mb-4">
              Please log in to view your wardrobe
            </h2>
            <a href="#/login" className="text-blue-600 underline">
              Go to Login
            </a>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-soft">
      <Navigation />
      <main className="md:ml-64 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">My Wardrobe</h1>
            <p className="text-lg text-muted-foreground">
              Organize and manage your clothing collection
            </p>
          </div>

          <WardrobeGrid />
        </div>
      </main>
    </div>
  );
};

export default Wardrobe;
