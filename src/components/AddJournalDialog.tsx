import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useJournalStore } from '@/store/journal-store';
import { useHorsesStore } from '@/store/horses-store';
import { Loader2 } from 'lucide-react';

interface AddJournalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedHorseId?: string;
}

interface JournalFormData {
  horse_id: string;
  category_id: string;
  entry_date: string;
  notes: string;
  cost?: number;
}

export function AddJournalDialog({ open, onOpenChange, preselectedHorseId }: AddJournalDialogProps) {
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<JournalFormData>({
    defaultValues: {
      horse_id: preselectedHorseId || '',
      entry_date: new Date().toISOString().split('T')[0]
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedHorse, setSelectedHorse] = useState(preselectedHorseId || '');
  
  const { toast } = useToast();
  const { addEntry, categories } = useJournalStore();
  const { horses } = useHorsesStore();

  const onSubmit = async (data: JournalFormData) => {
    if (!selectedHorse || !selectedCategory) {
      toast({
        title: 'Information saknas',
        description: 'Vänligen välj både häst och kategori.',
        variant: 'destructive'
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await addEntry({
        horse_id: selectedHorse,
        category_id: selectedCategory,
        entry_date: data.entry_date,
        notes: data.notes,
        cost: data.cost ? Number(data.cost) : undefined
      });

      toast({
        title: 'Anteckning tillagd',
        description: 'Journalanteckningen har skapats.'
      });

      reset();
      setSelectedCategory('');
      setSelectedHorse(preselectedHorseId || '');
      onOpenChange(false);
    } catch (error) {
      toast({
        title: 'Fel',
        description: 'Det gick inte att lägga till journalanteckningen. Vänligen försök igen.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display">Ny journalanteckning</DialogTitle>
          <DialogDescription>
            Registrera daglig skötsel, observationer och aktiviteter för dina hästar.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="horse">Häst *</Label>
            <Select 
              value={selectedHorse} 
              onValueChange={(value) => {
                setSelectedHorse(value);
                setValue('horse_id', value);
              }}
              disabled={!!preselectedHorseId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Välj en häst" />
              </SelectTrigger>
              <SelectContent>
                {horses.map((horse) => (
                  <SelectItem key={horse._id} value={horse._id}>
                    {horse.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Kategori *</Label>
            <Select 
              value={selectedCategory} 
              onValueChange={(value) => {
                setSelectedCategory(value);
                setValue('category_id', value);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Välj en kategori" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category._id} value={category._id}>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: category.color_code }}
                      />
                      {category.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="entry_date">Datum *</Label>
            <Input
              id="entry_date"
              type="date"
              {...register('entry_date', { required: 'Datum krävs' })}
            />
            {errors.entry_date && (
              <p className="text-sm text-destructive">{errors.entry_date.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Anteckningar *</Label>
            <Textarea
              id="notes"
              placeholder="Beskriv vad som hände, observationer, behandlingar, etc."
              rows={5}
              {...register('notes', { required: 'Anteckningar krävs' })}
            />
            {errors.notes && (
              <p className="text-sm text-destructive">{errors.notes.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="cost">Kostnad (Valfritt)</Label>
            <Input
              id="cost"
              type="number"
              step="0.01"
              placeholder="0,00"
              {...register('cost')}
            />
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
                'Lägg till anteckning'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
