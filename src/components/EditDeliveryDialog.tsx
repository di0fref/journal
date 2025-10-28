import { useState, useEffect } from 'react';
import { useDeliveriesStore, type Delivery } from '@/store/deliveries-store';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AddSupplierDialog } from './AddSupplierDialog';
import { Pencil, Building2 } from 'lucide-react';

interface EditDeliveryDialogProps {
  delivery: Delivery;
  trigger?: React.ReactNode;
}

export function EditDeliveryDialog({ delivery, trigger }: EditDeliveryDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { updateDelivery } = useDeliveriesStore();
  const { suppliers, fetchSuppliers } = useSuppliersStore();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    supplier: delivery.supplier,
    delivery_date: delivery.delivery_date.split('T')[0],
    invoice_number: delivery.invoice_number || '',
    total_bales: delivery.total_bales,
    payment_status: delivery.payment_status as 'pending' | 'paid',
    price_per_kg: delivery.price_per_kg || 0,
    kg_per_delivery: delivery.kg_per_delivery || 0,
    notes: delivery.notes || '',
  });

  // Fetch suppliers when dialog opens
  useEffect(() => {
    if (open) {
      fetchSuppliers();
    }
  }, [open, fetchSuppliers]);

  // Reset form when dialog opens with new delivery data
  useEffect(() => {
    if (open) {
      setFormData({
        supplier: delivery.supplier,
        delivery_date: delivery.delivery_date.split('T')[0],
        invoice_number: delivery.invoice_number || '',
        total_bales: delivery.total_bales,
        payment_status: delivery.payment_status as 'pending' | 'paid',
        price_per_kg: delivery.price_per_kg || 0,
        kg_per_delivery: delivery.kg_per_delivery || 0,
        notes: delivery.notes || '',
      });
    }
  }, [open, delivery]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate
      if (!formData.supplier.trim()) {
        toast({
          title: 'Valideringsfel',
          description: 'Leverantör måste anges',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      if (formData.total_bales <= 0) {
        toast({
          title: 'Valideringsfel',
          description: 'Antal balar måste vara större än 0',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }

      // Update delivery
      await updateDelivery(delivery._id, formData);

      toast({
        title: 'Leverans uppdaterad!',
        description: `Leverans från ${formData.supplier} har uppdaterats`,
      });

      setOpen(false);
    } catch (error) {
      toast({
        title: 'Misslyckades att uppdatera leverans',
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
          <Button variant="outline" size="sm">
            <Pencil className="w-4 h-4 mr-2" />
            Redigera
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Redigera höleverans</DialogTitle>
          <DialogDescription>
            Uppdatera leveransinformation
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="supplier">Leverantör *</Label>
                <AddSupplierDialog 
                  trigger={
                    <Button variant="ghost" size="sm" type="button" className="h-7 text-xs">
                      <Building2 className="w-3 h-3 mr-1" />
                      Ny leverantör
                    </Button>
                  }
                  onSuccess={(name) => setFormData({ ...formData, supplier: name })}
                />
              </div>
              {suppliers.length > 0 ? (
                <Select
                  value={formData.supplier}
                  onValueChange={(value) => setFormData({ ...formData, supplier: value })}
                >
                  <SelectTrigger id="supplier">
                    <SelectValue placeholder="Välj leverantör..." />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map((supplier) => (
                      <SelectItem key={supplier._id} value={supplier.name}>
                        <div className="flex items-center gap-2">
                          <Building2 className="w-3 h-3" />
                          <span>{supplier.name}</span>
                          {supplier.contact_person && (
                            <span className="text-xs text-muted-foreground">
                              ({supplier.contact_person})
                            </span>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id="supplier"
                  value={formData.supplier}
                  onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                  placeholder="Skriv leverantörens namn eller lägg till en ny leverantör"
                  required
                />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="delivery_date">Leveransdatum *</Label>
              <Input
                id="delivery_date"
                type="date"
                value={formData.delivery_date}
                onChange={(e) => setFormData({ ...formData, delivery_date: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="invoice_number">Fakturanummer</Label>
              <Input
                id="invoice_number"
                value={formData.invoice_number}
                onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })}
                placeholder="t.ex. INV-2025-001"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="total_bales">Antal balar *</Label>
              <Input
                id="total_bales"
                type="number"
                min="1"
                value={formData.total_bales || ''}
                onChange={(e) => setFormData({ ...formData, total_bales: parseInt(e.target.value) || 0 })}
                placeholder="Antal balar"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="kg_per_delivery">Totalt antal kg</Label>
              <Input
                id="kg_per_delivery"
                type="number"
                min="0"
                step="0.01"
                value={formData.kg_per_delivery || ''}
                onChange={(e) => setFormData({ ...formData, kg_per_delivery: parseFloat(e.target.value) || 0 })}
                placeholder="Totalt kg i leveransen"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="price_per_kg">Pris per kg (SEK)</Label>
              <Input
                id="price_per_kg"
                type="number"
                min="0"
                step="0.01"
                value={formData.price_per_kg || ''}
                onChange={(e) => setFormData({ ...formData, price_per_kg: parseFloat(e.target.value) || 0 })}
                placeholder="Pris per kg"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment_status">Betalningsstatus</Label>
              <Select
                value={formData.payment_status}
                onValueChange={(value: 'pending' | 'paid') => setFormData({ ...formData, payment_status: value })}
              >
                <SelectTrigger id="payment_status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Väntande</SelectItem>
                  <SelectItem value="paid">Betald</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Anteckningar</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Ytterligare information om leveransen..."
              rows={3}
            />
          </div>

          {/* Total Cost Display */}
          {formData.kg_per_delivery > 0 && formData.price_per_kg > 0 && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Totalkostnad:</span>
                <span className="text-2xl font-bold text-primary">
                  {(formData.kg_per_delivery * formData.price_per_kg).toFixed(2)} SEK
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {formData.kg_per_delivery} kg × {formData.price_per_kg} SEK/kg
              </p>
            </div>
          )}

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
              {loading ? 'Uppdaterar...' : 'Spara ändringar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
