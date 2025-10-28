import { useState } from 'react';
import { useSuppliersStore } from '@/store/suppliers-store';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus } from 'lucide-react';

interface AddSupplierDialogProps {
  trigger?: React.ReactNode;
  onSuccess?: (supplierName: string) => void;
}

export function AddSupplierDialog({ trigger, onSuccess }: AddSupplierDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { addSupplier } = useSuppliersStore();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    contact_person: '',
    email: '',
    phone: '',
    address: '',
    notes: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate
      if (!formData.name.trim()) {
        toast({
          title: 'Valideringsfel',
          description: 'Leverantörens namn måste anges',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      await addSupplier(formData);

      toast({
        title: 'Leverantör tillagd!',
        description: `${formData.name} har lagts till i leverantörslistan`,
      });

      // Callback with supplier name
      if (onSuccess) {
        onSuccess(formData.name);
      }

      // Reset form and close
      setFormData({
        name: '',
        contact_person: '',
        email: '',
        phone: '',
        address: '',
        notes: '',
      });
      setOpen(false);
    } catch (error) {
      toast({
        title: 'Misslyckades att lägga till leverantör',
        description: error instanceof Error ? error.message : 'Ett fel uppstod',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Lägg till leverantör
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Lägg till leverantör</DialogTitle>
          <DialogDescription>
            Skapa en ny leverantör med kontaktinformation
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="name">Leverantörens namn *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="t.ex. Gårdens Hö AB"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contact_person">Kontaktperson</Label>
              <Input
                id="contact_person"
                value={formData.contact_person}
                onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                placeholder="Namn på kontaktperson"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Telefonnummer</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="070-123 45 67"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="email">E-postadress</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="kontakt@leverantor.se"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="address">Adress</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Gatuadress, postnummer, ort"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Anteckningar</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Ytterligare information om leverantören..."
              rows={3}
            />
          </div>

          <div className="flex gap-3 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Avbryt
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Sparar...' : 'Spara leverantör'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
