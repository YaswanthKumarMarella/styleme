import { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Eye, Upload, Camera, Loader2 } from 'lucide-react';
import modelTemplate from '@/assets/model-template.jpg';

interface WardrobeItem {
  id: string;
  name: string;
  image_url: string;
  category: string;
  color: string;
  season: string;
  favorite: boolean;
}

interface OutfitPreviewProps {
  selectedItems: WardrobeItem[];
  onPreview: (userImage: string, outfitItems: WardrobeItem[]) => void;
}

export const OutfitPreview = ({ selectedItems, onPreview }: OutfitPreviewProps) => {
  const [userImage, setUserImage] = useState<string>('');
  const [userGender, setUserGender] = useState<string>('Women');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [mergedImage, setMergedImage] = useState<string>('');
  const [isMerging, setIsMerging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setUserImage(result);
        setMergedImage(''); // Reset merged image on new photo upload
      };
      reader.readAsDataURL(file);
    }
  };

  const generateTryOn = async (userImg: string) => {
    setIsMerging(true);
    try {
      const resUser = await fetch(userImg);
      const blobUser = await resUser.blob();
      
      const formData = new FormData();
      formData.append('person', blobUser, 'person.jpg');
      
      // Attempt to find Top/Bottom by category mappings
      const topCategories = ['Tops', 'shirt', 'tshirt', 'top', 'jacket', 'hoodie', 'sweater', 'blouse', 'kurta'];
      const botCategories = ['Bottoms', 'pant', 'jeans', 'shorts', 'skirt', 'lehenga'];
      
      const tops = selectedItems.filter(i => topCategories.includes(i.category.toLowerCase()) || topCategories.includes(i.category));
      const bottoms = selectedItems.filter(i => botCategories.includes(i.category.toLowerCase()) || botCategories.includes(i.category));
      
      if (tops.length > 0) {
          const topRes = await fetch(`${tops[0].image_url}`);
          const topBlob = await topRes.blob();
          formData.append('top', topBlob, 'top.png');
      }
      if (bottoms.length > 0) {
          const botRes = await fetch(`${bottoms[0].image_url}`);
          const botBlob = await botRes.blob();
          formData.append('bottom', botBlob, 'bottom.png');
      }
      
      const aiRes = await fetch('/try-on', {
         method: 'POST',
         body: formData
      });
      
      if (aiRes.ok) {
          const resultBlob = await aiRes.blob();
          const resultObjectUrl = URL.createObjectURL(resultBlob);
          setMergedImage(resultObjectUrl);
      } else {
          console.error("AI Try-on failed");
      }
    } catch(err) {
        console.error("Error connecting to try-on service:", err);
    } finally {
        setIsMerging(false);
    }
  };

  const handlePreview = async () => {
    if (userImage && selectedItems.length > 0) {
      onPreview(userImage, selectedItems);
      setPreviewOpen(true);
      generateTryOn(userImage);
    }
  };

  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Eye className="h-5 w-5 text-primary" />
          Outfit Preview
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="user-photo">Upload Your Photo</Label>
          <div className="flex items-center gap-3 mt-2">
            <Input
              id="user-photo"
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              ref={fileInputRef}
              className="hidden"
            />
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2"
            >
              <Upload className="h-4 w-4" />
              Choose Photo
            </Button>
            {userImage && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Camera className="h-4 w-4" />
                Photo uploaded
              </div>
            )}
          </div>
          <div className="mt-4">
            <Label>Gender of Person in Photo</Label>
            <div className="flex gap-2 mt-2">
              {['Women', 'Men'].map(g => (
                <Button 
                   key={g} 
                   variant={userGender === g ? "default" : "outline"} 
                   onClick={() => setUserGender(g)} 
                   size="sm"
                   className={userGender === g ? 'bg-gradient-primary border-none shadow-md' : ''}
                >
                   {g}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {selectedItems.length > 0 && (
          <div>
            <Label>Selected Items</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {selectedItems.map((item, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-accent text-accent-foreground rounded-full text-sm"
                >
                  {item.name}
                </span>
              ))}
            </div>
          </div>
        )}

        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={handlePreview}
              disabled={!userImage || selectedItems.length === 0}
              className="w-full bg-gradient-primary shadow-elegant"
            >
              <Eye className="h-4 w-4 mr-2" />
              Preview Outfit
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Virtual Try-On Result</DialogTitle>
            </DialogHeader>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="text-center">
                <h4 className="font-medium mb-3">AI Try-On Result</h4>
                <div className="relative bg-gradient-soft rounded-lg p-4 flex justify-center items-center min-h-[450px]">
                    {isMerging ? (
                       <div className="flex flex-col items-center justify-center space-y-4 text-primary">
                          <Loader2 className="h-8 w-8 animate-spin" />
                          <p>Applying clothes via AI...</p>
                       </div>
                    ) : (
                       <div className="relative inline-block shadow-soft rounded-lg overflow-hidden h-full">
                         <img
                           src={mergedImage || userImage || modelTemplate}
                           alt="Your Result"
                           className="max-h-[500px] w-auto object-contain"
                         />
                       </div>
                    )}
                </div>
              </div>
              
              <div className="text-center">
                <h4 className="font-medium mb-3">Outfit Combination</h4>
                <div className="bg-gradient-accent rounded-lg p-6 h-full flex flex-col justify-center">
                  <div className="space-y-4 flex flex-col items-center max-h-[400px] overflow-y-auto w-full">
                    {selectedItems.map((item, index) => (
                      <div
                        key={index}
                        className="p-2 bg-card rounded-lg shadow-soft text-center w-full max-w-[200px]"
                      >
                        <div className="w-full h-32 bg-white rounded-md overflow-hidden mb-2 shadow-sm p-1">
                           <img src={`${item.image_url}`} alt={item.name} className="w-full h-full object-contain" />
                        </div>
                        <p className="font-medium">{item.name}</p>
                        {item.gender && item.gender !== 'Unisex' && (
                           <p className="text-xs text-muted-foreground">{item.gender}</p>
                        )}
                      </div>
                    ))}
                  </div>
                  
                  {userGender && selectedItems.some(item => item.gender && item.gender !== 'Unisex' && item.gender !== userGender) ? (
                    <div className="mt-6 p-4 bg-red-100 dark:bg-red-900/30 rounded-lg border border-red-200">
                      <p className="text-sm text-red-600 dark:text-red-400 font-medium whitespace-pre-line text-left">
                        ⚠️ Gender Mismatch Detected!{"\n"}
                        You selected an outfit piece designed for {selectedItems.find(i => i.gender && i.gender !== 'Unisex' && i.gender !== userGender)?.gender}, but your selected gender is {userGender}. The AI may struggle to perfectly map the cloth geometry onto your body parameters.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-6 p-4 bg-primary/10 rounded-lg">
                      <p className="text-sm text-primary font-medium">
                        💡 This is a preview of how your selected outfit items would look together!
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
};