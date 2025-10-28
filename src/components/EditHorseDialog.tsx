import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useHorsesStore, Horse } from '@/store/horses-store';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload, X } from 'lucide-react';
import { upload } from '@devvai/devv-code-backend';

interface EditHorseDialogProps {
  horse: Horse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditHorseDialog({ horse, open, onOpenChange }: EditHorseDialogProps) {
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const { updateHorse } = useHorsesStore();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: horse.name || '',
    father: horse.father || '',
    mother: horse.mother || '',
    sex: horse.sex || 'mare' as 'stallion' | 'mare' | 'gelding',
    date_of_birth: horse.date_of_birth || '',
    breed: horse.breed || '',
    registration_number: horse.registration_number || '',
    current_status: horse.current_status || 'Aktiv',
    image_url: horse.image_url || '',
    color: horse.color || ''
  });

  // Update form data when horse changes
  useEffect(() => {
    setFormData({
      name: horse.name || '',
      father: horse.father || '',
      mother: horse.mother || '',
      sex: horse.sex || 'mare',
      date_of_birth: horse.date_of_birth || '',
      breed: horse.breed || '',
      registration_number: horse.registration_number || '',
      current_status: horse.current_status || 'Aktiv',
      image_url: horse.image_url || '',
      color: horse.color || ''
    });
    setImagePreview(horse.image_url || '');
    setImageFile(null);
  }, [horse]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview('');
    // Clear the image URL - will be saved as empty when submitting
    setFormData({ ...formData, image_url: '' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast({
        title: 'Valideringsfel',
        description: 'Vänligen ange ett hästnamn',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      let imageUrl = formData.image_url;

      // Upload new image if selected
      if (imageFile) {
        setUploadingImage(true);
        const result = await upload.uploadFile(imageFile);
        
        if (upload.isErrorResponse(result)) {
          throw new Error(result.errMsg);
        }
        
        imageUrl = result.link || '';
        setUploadingImage(false);
      }
      // If no new file and imagePreview is empty, keep the current image_url (user hasn't removed it)
      // If imagePreview is empty and formData.image_url is empty, then image was removed
      else if (!imageFile && imagePreview && formData.image_url) {
        imageUrl = formData.image_url; // Keep existing image
      } else if (!imagePreview) {
        imageUrl = ''; // Image was removed
      }

      await updateHorse(horse._id, { ...formData, image_url: imageUrl });
      toast({
        title: 'Lyckades',
        description: `${formData.name} har uppdaterats`
      });
      onOpenChange(false);
    } catch (error) {
      toast({
        title: 'Fel',
        description: error instanceof Error ? error.message : 'Det gick inte att uppdatera hästen. Vänligen försök igen.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
      setUploadingImage(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Redigera hästprofil</DialogTitle>
          <DialogDescription>
            Uppdatera {horse.name}s information
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Image Upload Section */}
          <div className="space-y-2">
            <Label>Hästfoto</Label>
            {imagePreview ? (
              <div className="relative w-full h-48 rounded-lg overflow-hidden bg-muted">
                <img 
                  src={imagePreview} 
                  alt="Förhandsvisning" 
                  className="w-full h-full object-cover"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2"
                  onClick={handleRemoveImage}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
                <Input
                  id="image-upload-edit"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageSelect}
                  disabled={loading || uploadingImage}
                />
                <Label
                  htmlFor="image-upload-edit"
                  className="cursor-pointer flex flex-col items-center gap-2"
                >
                  <Upload className="h-8 w-8 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    Klicka för att ladda upp hästfoto
                  </span>
                  <span className="text-xs text-muted-foreground">
                    PNG, JPG upp till 10MB
                  </span>
                </Label>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Namn *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ange hästens namn"
                required
              />
            </div>

            {/* Sex */}
            <div className="space-y-2">
              <Label htmlFor="sex">Kön *</Label>
              <Select
                value={formData.sex}
                onValueChange={(value) => setFormData({ ...formData, sex: value as any })}
              >
                <SelectTrigger id="sex">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mare">Sto</SelectItem>
                  <SelectItem value="stallion">Hingst</SelectItem>
                  <SelectItem value="gelding">Valack</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Father */}
            <div className="space-y-2">
              <Label htmlFor="father">Fader (Far)</Label>
              <Input
                id="father"
                value={formData.father}
                onChange={(e) => setFormData({ ...formData, father: e.target.value })}
                placeholder="Ange faderns namn"
              />
            </div>

            {/* Mother */}
            <div className="space-y-2">
              <Label htmlFor="mother">Moder (Mor)</Label>
              <Input
                id="mother"
                value={formData.mother}
                onChange={(e) => setFormData({ ...formData, mother: e.target.value })}
                placeholder="Ange moderns namn"
              />
            </div>

            {/* Date of Birth */}
            <div className="space-y-2">
              <Label htmlFor="dob">Födelsedatum</Label>
              <Input
                id="dob"
                type="date"
                value={formData.date_of_birth}
                onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
              />
            </div>

            {/* Breed */}
            <div className="space-y-2">
              <Label htmlFor="breed">Ras</Label>
              <Input
                id="breed"
                value={formData.breed}
                onChange={(e) => setFormData({ ...formData, breed: e.target.value })}
                placeholder="t.ex., Fullblod"
              />
            </div>

            {/* Color */}
            <div className="space-y-2">
              <Label htmlFor="color">Färg/Tecken</Label>
              <Input
                id="color"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                placeholder="t.ex., Brun, Fux"
              />
            </div>

            {/* Registration Number */}
            <div className="space-y-2">
              <Label htmlFor="reg">Registreringsnummer</Label>
              <Input
                id="reg"
                value={formData.registration_number}
                onChange={(e) => setFormData({ ...formData, registration_number: e.target.value })}
                placeholder="Ange registreringsnummer"
              />
            </div>

            {/* Status */}
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Input
                id="status"
                value={formData.current_status}
                onChange={(e) => setFormData({ ...formData, current_status: e.target.value })}
                placeholder="t.ex., Aktiv, Pensionerad"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading || uploadingImage}
            >
              Avbryt
            </Button>
            <Button type="submit" disabled={loading || uploadingImage}>
              {(loading || uploadingImage) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {uploadingImage ? 'Laddar upp...' : 'Uppdatera häst'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
