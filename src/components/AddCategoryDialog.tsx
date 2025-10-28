import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useJournalStore } from '@/store/journal-store';
import { Loader2 } from 'lucide-react';

interface AddCategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface CategoryFormData {
  name: string;
  description: string;
  color_code: string;
}

const PRESET_COLORS = [
  { name: 'Skogsgrönt', code: '#2d5016' },
  { name: 'Sadelbrunt', code: '#8b4513' },
  { name: 'Salviagrön', code: '#9caf88' },
  { name: 'Varm bärnsten', code: '#d4a574' },
  { name: 'Himmelsblå', code: '#87ceeb' },
  { name: 'Vinröd', code: '#800020' },
  { name: 'Skiffergrå', code: '#708090' },
  { name: 'Korall', code: '#ff7f50' }
];

export function AddCategoryDialog({ open, onOpenChange }: AddCategoryDialogProps) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<CategoryFormData>({
    defaultValues: {
      color_code: PRESET_COLORS[0].code
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0].code);
  
  const { toast } = useToast();
  const { addCategory } = useJournalStore();

  const onSubmit = async (data: CategoryFormData) => {
    setIsSubmitting(true);
    try {
      await addCategory({
        name: data.name,
        description: data.description,
        color_code: selectedColor
      });

      toast({
        title: 'Kategori tillagd',
        description: 'Ny journalkategori har skapats.'
      });

      reset();
      setSelectedColor(PRESET_COLORS[0].code);
      onOpenChange(false);
    } catch (error) {
      toast({
        title: 'Fel',
        description: 'Det gick inte att lägga till kategorin. Vänligen försök igen.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display">Ny kategori</DialogTitle>
          <DialogDescription>
            Skapa en ny kategori för att organisera journalanteckningar.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Kategorinamn *</Label>
            <Input
              id="name"
              placeholder="t.ex., Hovslagarbesök, Medicinering, Träning"
              {...register('name', { required: 'Kategorinamn krävs' })}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Beskrivning *</Label>
            <Textarea
              id="description"
              placeholder="Kort beskrivning av vad denna kategori används till"
              rows={3}
              {...register('description', { required: 'Beskrivning krävs' })}
            />
            {errors.description && (
              <p className="text-sm text-destructive">{errors.description.message}</p>
            )}
          </div>

          <div className="space-y-3">
            <Label>Kategorifärg *</Label>
            <div className="grid grid-cols-4 gap-3">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color.code}
                  type="button"
                  onClick={() => setSelectedColor(color.code)}
                  className={`
                    relative h-14 rounded-lg border-2 transition-all
                    ${selectedColor === color.code ? 'border-primary ring-2 ring-primary/20' : 'border-border hover:border-primary/50'}
                  `}
                  style={{ backgroundColor: color.code }}
                >
                  {selectedColor === color.code && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-5 h-5 rounded-full bg-white shadow-md" />
                    </div>
                  )}
                  <span className="sr-only">{color.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Avbryt
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Lägger till...
                </>
              ) : (
                'Lägg till kategori'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
