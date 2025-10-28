import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useVaccinationsStore } from '@/store/vaccinations-store';
import { useHorsesStore } from '@/store/horses-store';
import { useToast } from '@/hooks/use-toast';
import { Syringe, Upload, X } from 'lucide-react';

interface VaccinationFormData {
  horse_id: string;
  vaccination_date: string;
  vaccine_name: string;
  next_date: string;
  veterinarian: string;
  certificate_url?: string;
  notes?: string;
}

interface AddVaccinationDialogProps {
  defaultHorseId?: string;
  onSuccess?: () => void;
}

export function AddVaccinationDialog({ defaultHorseId, onSuccess }: AddVaccinationDialogProps) {
  const [open, setOpen] = useState(false);
  const [certificatePreview, setCertificatePreview] = useState<string>('');
  
  const { horses } = useHorsesStore();
  const { addVaccination, loading } = useVaccinationsStore();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<VaccinationFormData>({
    defaultValues: {
      horse_id: defaultHorseId || '',
      vaccination_date: new Date().toISOString().split('T')[0],
      vaccine_name: '',
      next_date: '',
      veterinarian: '',
      certificate_url: '',
      notes: '',
    },
  });

  const selectedHorseId = watch('horse_id');

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Use Unsplash placeholder for demo
      const placeholderUrl = `https://images.unsplash.com/photo-1516259762381-22954d7d3ad2?w=800&h=600&fit=crop`;
      setCertificatePreview(placeholderUrl);
      setValue('certificate_url', placeholderUrl);
    }
  };

  const onSubmit = async (data: VaccinationFormData) => {
    try {
      await addVaccination(data);
      toast({
        title: 'Lyckades',
        description: 'Vaccinationsregistrering har lagts till'
      });
      reset();
      setCertificatePreview('');
      setOpen(false);
      onSuccess?.();
    } catch (error) {
      toast({
        title: 'Fel',
        description: error instanceof Error ? error.message : 'Det gick inte att lägga till vaccinationen',
        variant: 'destructive'
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Syringe className="h-4 w-4" />
          Lägg till vaccination
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registrera vaccination</DialogTitle>
          <DialogDescription>
            Lägg till vaccinationsdetaljer och schema för din häst.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
          {/* Horse Selection */}
          <div className="space-y-2">
            <Label htmlFor="horse_id">Häst *</Label>
            <Select
              value={selectedHorseId}
              onValueChange={(value) => setValue('horse_id', value)}
              disabled={!!defaultHorseId}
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
            {errors.horse_id && (
              <p className="text-sm text-destructive">Häst krävs</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Vaccination Date */}
            <div className="space-y-2">
              <Label htmlFor="vaccination_date">Vaccinationsdatum *</Label>
              <Input
                id="vaccination_date"
                type="date"
                {...register('vaccination_date', { required: true })}
              />
              {errors.vaccination_date && (
                <p className="text-sm text-destructive">Datum krävs</p>
              )}
            </div>

            {/* Next Date */}
            <div className="space-y-2">
              <Label htmlFor="next_date">Nästa förfallodatum *</Label>
              <Input
                id="next_date"
                type="date"
                {...register('next_date', { required: true })}
              />
              {errors.next_date && (
                <p className="text-sm text-destructive">Nästa datum krävs</p>
              )}
            </div>
          </div>

          {/* Vaccine Name */}
          <div className="space-y-2">
            <Label htmlFor="vaccine_name">Vaccinnamn *</Label>
            <Input
              id="vaccine_name"
              placeholder="t.ex., West Nile Virus, Stelkramp, Influensa"
              {...register('vaccine_name', { required: true })}
            />
            {errors.vaccine_name && (
              <p className="text-sm text-destructive">Vaccinnamn krävs</p>
            )}
          </div>

          {/* Veterinarian */}
          <div className="space-y-2">
            <Label htmlFor="veterinarian">Veterinär *</Label>
            <Input
              id="veterinarian"
              placeholder="Dr. Andersson, ABC Hästklinik"
              {...register('veterinarian', { required: true })}
            />
            {errors.veterinarian && (
              <p className="text-sm text-destructive">Veterinär krävs</p>
            )}
          </div>

          {/* Certificate Upload */}
          <div className="space-y-2">
            <Label htmlFor="certificate_url">Vaccinationsintyg (Valfritt)</Label>
            <div className="flex items-center gap-2">
              <Input
                id="certificate_upload"
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById('certificate_upload')?.click()}
                className="gap-2"
              >
                <Upload className="h-4 w-4" />
                Ladda upp intyg
              </Button>
              {certificatePreview && (
                <span className="text-sm text-muted-foreground">Bild vald</span>
              )}
            </div>
            {certificatePreview && (
              <div className="relative mt-2 rounded-lg overflow-hidden border border-border">
                <img
                  src={certificatePreview}
                  alt="Intygförhandsvisning"
                  className="w-full h-32 object-cover"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2 h-8 w-8"
                  onClick={() => {
                    setCertificatePreview('');
                    setValue('certificate_url', '');
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Anteckningar (Valfritt)</Label>
            <Textarea
              id="notes"
              placeholder="Eventuell ytterligare information om vaccinationen..."
              rows={3}
              {...register('notes')}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset();
                setCertificatePreview('');
                setOpen(false);
              }}
            >
              Avbryt
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Sparar...' : 'Spara vaccination'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
