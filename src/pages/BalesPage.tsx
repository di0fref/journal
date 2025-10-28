import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDeliveriesStore } from '@/store/deliveries-store';
import { useBalesStore, Bale } from '@/store/bales-store';
import { useAuthStore } from '@/store/auth-store';
import { useAdminSettingsStore } from '@/store/admin-settings-store';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Package, Calendar, CheckCircle2, XCircle, AlertCircle, DollarSign, AlertTriangle } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { sv } from 'date-fns/locale';
import { useIsMobile } from '@/hooks/use-mobile';

function BalesPage() {
  const { deliveryId } = useParams<{ deliveryId: string }>();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { user } = useAuthStore();
  const { toast } = useToast();
  const { getDeliveryById } = useDeliveriesStore();
  const { bales, fetchBalesByDelivery, updateBale, loading, error, isBaleOverdue, getBaleWarningDays } = useBalesStore();
  const { getBaleWarningConfig, baleWarningConfig } = useAdminSettingsStore();

  const delivery = deliveryId ? getDeliveryById(deliveryId) : null;

  useEffect(() => {
    if (user && deliveryId) {
      fetchBalesByDelivery(deliveryId);
      getBaleWarningConfig(user.uid);
    }
  }, [user, deliveryId, fetchBalesByDelivery, getBaleWarningConfig]);

  const handleToggleStatus = async (bale: Bale, statusField: keyof Pick<Bale, 'status_open' | 'status_closed' | 'status_reimbursed' | 'status_bad'>) => {
    try {
      console.log('🎯 Toggle status clicked for bale:', bale.bale_number, 'field:', statusField);
      console.log('📊 Current bale state:', {
        status_open: bale.status_open,
        status_closed: bale.status_closed,
        opened_date: bale.opened_date,
        closed_date: bale.closed_date
      });

      const currentValue = bale[statusField] === 'true';
      const newValue = !currentValue;

      console.log('🔄 Toggling from', currentValue, 'to', newValue);

      const updates: Partial<Bale> = {
        [statusField]: newValue ? 'true' : 'false'
      };

      // Special handling for open/closed toggle logic
      if (statusField === 'status_open') {
        if (newValue) {
          // Opening the bale
          updates.status_closed = 'false';
          
          // Set opened_date only if not already set
          if (!bale.opened_date || bale.opened_date === '') {
            updates.opened_date = new Date().toISOString();
            console.log('🟢 Opening bale - setting new opened_date');
          } else {
            // Preserve existing opened_date
            updates.opened_date = bale.opened_date;
            console.log('🟢 Opening bale - preserving existing opened_date:', bale.opened_date);
          }
          
          // Preserve closed_date if it exists
          if (bale.closed_date && bale.closed_date !== '') {
            updates.closed_date = bale.closed_date;
            console.log('🟢 Preserving closed_date:', bale.closed_date);
          }
        } else {
          // Unmarking as open
          console.log('⭕ Unmarking as open');
          // Preserve opened_date if it exists
          if (bale.opened_date && bale.opened_date !== '') {
            updates.opened_date = bale.opened_date;
            console.log('⭕ Preserving opened_date:', bale.opened_date);
          }
        }
      } else if (statusField === 'status_closed') {
        if (newValue) {
          // Closing the bale
          updates.status_open = 'false';
          
          // Set closed_date only if not already set
          if (!bale.closed_date || bale.closed_date === '') {
            updates.closed_date = new Date().toISOString();
            console.log('🔴 Closing bale - setting new closed_date');
          } else {
            // Preserve existing closed_date
            updates.closed_date = bale.closed_date;
            console.log('🔴 Closing bale - preserving existing closed_date:', bale.closed_date);
          }
          
          // Preserve opened_date if it exists
          if (bale.opened_date && bale.opened_date !== '') {
            updates.opened_date = bale.opened_date;
            console.log('🔴 Preserving opened_date:', bale.opened_date);
          }
        } else {
          // Unmarking as closed
          console.log('⭕ Unmarking as closed');
          // Preserve closed_date if it exists
          if (bale.closed_date && bale.closed_date !== '') {
            updates.closed_date = bale.closed_date;
            console.log('⭕ Preserving closed_date:', bale.closed_date);
          }
        }
      }

      console.log('📝 Final updates object:', updates);

      await updateBale(bale._id, updates);

      toast({
        title: 'Status uppdaterad',
        description: `Bal #${bale.bale_number} har uppdaterats`,
      });
    } catch (error) {
      console.error('❌ Error in handleToggleStatus:', error);
      toast({
        title: 'Misslyckades att uppdatera',
        description: error instanceof Error ? error.message : 'Ett fel uppstod',
        variant: 'destructive',
      });
    }
  };

  const handleDateChange = async (bale: Bale, field: 'opened_date' | 'closed_date' | 'warm_date', value: string) => {
    try {
      await updateBale(bale._id, {
        [field]: value
      });

      toast({
        title: 'Datum uppdaterat',
        description: `Bal #${bale.bale_number} har uppdaterats`,
      });
    } catch (error) {
      toast({
        title: 'Misslyckades att uppdatera datum',
        description: error instanceof Error ? error.message : 'Ett fel uppstod',
        variant: 'destructive',
      });
    }
  };

  const calculateDuration = (bale: Bale): string | null => {
    if (bale.status_open === 'true' && bale.opened_date) {
      const endDate = bale.status_closed === 'true' && bale.closed_date 
        ? new Date(bale.closed_date)
        : new Date();
      const days = differenceInDays(endDate, new Date(bale.opened_date));
      return `${days} dag${days !== 1 ? 'ar' : ''}`;
    }
    return null;
  };

  const getWarningBadge = (bale: Bale) => {
    if (!baleWarningConfig) return null;

    const isOverdue = isBaleOverdue(bale, baleWarningConfig);
    if (!isOverdue) return null;

    const warningDays = getBaleWarningDays(bale, baleWarningConfig);
    if (warningDays === null) return null;

    return (
      <Badge variant="destructive" className="flex items-center gap-1">
        <AlertTriangle className="w-3 h-3" />
        {warningDays > 0 ? `${warningDays} dag${warningDays !== 1 ? 'ar' : ''} över gräns` : 'Varning'}
      </Badge>
    );
  };

  if (!delivery) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Leverans hittades inte</h2>
          <Button onClick={() => navigate('/deliveries')}>Tillbaka till leveranser</Button>
        </div>
      </div>
    );
  }

  const sortedBales = [...bales].sort((a, b) => a.bale_number - b.bale_number);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate('/deliveries')}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10">
                  <Package className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">{delivery.supplier}</h1>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(delivery.delivery_date), 'dd MMMM yyyy', { locale: sv })}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Delivery Info Card */}
        <Card className="border-border/50 mb-6">
          <CardHeader>
            <CardTitle>Leveransdetaljer</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-5">
              <div>
                <div className="text-sm text-muted-foreground mb-1">Fakturanummer</div>
                <div className="font-medium">{delivery.invoice_number || '-'}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Totalt antal balar</div>
                <div className="font-medium">{delivery.total_bales}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Totalt kg</div>
                <div className="font-medium">{delivery.kg_per_delivery > 0 ? `${delivery.kg_per_delivery} kg` : '-'}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Pris per kg</div>
                <div className="font-medium">{delivery.price_per_kg > 0 ? `${delivery.price_per_kg} SEK` : '-'}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Betalningsstatus</div>
                <Badge variant={delivery.payment_status === 'paid' ? 'default' : 'secondary'}>
                  {delivery.payment_status === 'paid' ? 'Betald' : 'Väntande'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : sortedBales.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Package className="w-16 h-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Inga balar hittades</h3>
            <p className="text-sm text-muted-foreground">
              Balar borde skapats automatiskt vid leveransen
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Desktop Table View */}
            {!isMobile && (
              <div className="rounded-xl border border-border/50 bg-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="text-left p-4 font-semibold text-sm">Bal #</th>
                        <th className="text-center p-4 font-semibold text-sm">Status</th>
                        <th className="text-left p-4 font-semibold text-sm">Öppningsdatum</th>
                        <th className="text-left p-4 font-semibold text-sm">Stängningsdatum</th>
                        <th className="text-left p-4 font-semibold text-sm text-destructive">Startade gå dålig</th>
                        <th className="text-left p-4 font-semibold text-sm">Varaktighet</th>
                        <th className="text-center p-4 font-semibold text-sm">Varning</th>
                        <th className="text-center p-4 font-semibold text-sm">Återbetald</th>
                        <th className="text-center p-4 font-semibold text-sm">Dålig</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedBales.map((bale) => {
                        const duration = calculateDuration(bale);
                        const warningBadge = getWarningBadge(bale);
                        return (
                          <tr
                            key={bale._id}
                            className={`border-b border-border/50 hover:bg-muted/30 transition-colors ${
                              warningBadge ? 'bg-destructive/5' : ''
                            }`}
                          >
                            <td className="p-4">
                              <span className="font-mono font-semibold">#{bale.bale_number}</span>
                            </td>
                            <td className="p-4 text-center">
                              <div className="flex gap-2 justify-center">
                                <Button
                                  size="sm"
                                  variant={bale.status_open === 'true' ? 'default' : 'outline'}
                                  onClick={() => handleToggleStatus(bale, 'status_open')}
                                  className={bale.status_open === 'true' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                                >
                                  {bale.status_open === 'true' ? 'Öppen' : 'Öppna'}
                                </Button>
                                <Button
                                  size="sm"
                                  variant={bale.status_closed === 'true' ? 'default' : 'outline'}
                                  onClick={() => handleToggleStatus(bale, 'status_closed')}
                                  className={bale.status_closed === 'true' ? 'bg-green-600 hover:bg-green-700' : ''}
                                >
                                  {bale.status_closed === 'true' ? 'Stängd' : 'Stäng'}
                                </Button>
                              </div>
                            </td>
                            <td className="p-4">
                              <Input
                                type="date"
                                value={bale.opened_date ? bale.opened_date.split('T')[0] : ''}
                                onChange={(e) => handleDateChange(bale, 'opened_date', e.target.value ? new Date(e.target.value).toISOString() : '')}
                                className="max-w-[180px]"
                                disabled={bale.status_open === 'false'}
                              />
                            </td>
                            <td className="p-4">
                              <Input
                                type="date"
                                value={bale.closed_date ? bale.closed_date.split('T')[0] : ''}
                                onChange={(e) => handleDateChange(bale, 'closed_date', e.target.value ? new Date(e.target.value).toISOString() : '')}
                                className="max-w-[180px]"
                                disabled={bale.status_closed === 'false'}
                              />
                            </td>
                            <td className="p-4">
                              <Input
                                type="date"
                                value={bale.warm_date ? bale.warm_date.split('T')[0] : ''}
                                onChange={(e) => handleDateChange(bale, 'warm_date', e.target.value ? new Date(e.target.value).toISOString() : '')}
                                className="max-w-[180px] border-destructive/50 focus-visible:ring-destructive text-destructive"
                              />
                            </td>
                            <td className="p-4">
                              {duration ? (
                                <Badge variant="secondary" className="font-mono">
                                  {duration}
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </td>
                            <td className="p-4 text-center">
                              {warningBadge || <span className="text-muted-foreground">-</span>}
                            </td>
                            <td className="p-4 text-center">
                              <Button
                                size="sm"
                                variant={bale.status_reimbursed === 'true' ? 'default' : 'outline'}
                                onClick={() => handleToggleStatus(bale, 'status_reimbursed')}
                              >
                                {bale.status_reimbursed === 'true' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                              </Button>
                            </td>
                            <td className="p-4 text-center">
                              <Button
                                size="sm"
                                variant={bale.status_bad === 'true' ? 'destructive' : 'outline'}
                                onClick={() => handleToggleStatus(bale, 'status_bad')}
                              >
                                {bale.status_bad === 'true' ? <AlertCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Mobile Card View */}
            {isMobile && (
              <div className="grid gap-4">
                {sortedBales.map((bale) => {
                  const duration = calculateDuration(bale);
                  const warningBadge = getWarningBadge(bale);
                  return (
                    <Card key={bale._id} className={`border-border/50 ${warningBadge ? 'border-destructive/50 bg-destructive/5' : ''}`}>
                      <CardContent className="p-4 space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-lg font-bold font-mono">Bal #{bale.bale_number}</h3>
                          <div className="flex gap-2">
                            {duration && (
                              <Badge variant="secondary" className="font-mono">
                                {duration}
                              </Badge>
                            )}
                            {warningBadge}
                          </div>
                        </div>

                        {/* Status Toggles */}
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            size="sm"
                            variant={bale.status_open === 'true' ? 'default' : 'outline'}
                            onClick={() => handleToggleStatus(bale, 'status_open')}
                            className={bale.status_open === 'true' ? 'w-full bg-blue-600 hover:bg-blue-700' : 'w-full'}
                          >
                            {bale.status_open === 'true' ? 'Öppen' : 'Öppna'}
                          </Button>
                          <Button
                            size="sm"
                            variant={bale.status_closed === 'true' ? 'default' : 'outline'}
                            onClick={() => handleToggleStatus(bale, 'status_closed')}
                            className={bale.status_closed === 'true' ? 'w-full bg-green-600 hover:bg-green-700' : 'w-full'}
                          >
                            {bale.status_closed === 'true' ? 'Stängd' : 'Stäng'}
                          </Button>
                        </div>

                        {/* Dates */}
                        <div className="space-y-2">
                          <div className="space-y-1">
                            <label className="text-xs text-muted-foreground">Öppningsdatum</label>
                            <Input
                              type="date"
                              value={bale.opened_date ? bale.opened_date.split('T')[0] : ''}
                              onChange={(e) => handleDateChange(bale, 'opened_date', e.target.value ? new Date(e.target.value).toISOString() : '')}
                              disabled={bale.status_open === 'false'}
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs text-muted-foreground">Stängningsdatum</label>
                            <Input
                              type="date"
                              value={bale.closed_date ? bale.closed_date.split('T')[0] : ''}
                              onChange={(e) => handleDateChange(bale, 'closed_date', e.target.value ? new Date(e.target.value).toISOString() : '')}
                              disabled={bale.status_closed === 'false'}
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs text-destructive font-semibold">Startade gå dålig</label>
                            <Input
                              type="date"
                              value={bale.warm_date ? bale.warm_date.split('T')[0] : ''}
                              onChange={(e) => handleDateChange(bale, 'warm_date', e.target.value ? new Date(e.target.value).toISOString() : '')}
                              className="border-destructive/50 focus-visible:ring-destructive text-destructive"
                            />
                          </div>
                        </div>

                        {/* Additional Status */}
                        <div className="flex gap-2 pt-2 border-t border-border/50">
                          <Button
                            size="sm"
                            variant={bale.status_reimbursed === 'true' ? 'default' : 'outline'}
                            onClick={() => handleToggleStatus(bale, 'status_reimbursed')}
                            className="flex-1"
                          >
                            <DollarSign className="w-4 h-4 mr-1" />
                            {bale.status_reimbursed === 'true' ? 'Återbetald' : 'Återbetala'}
                          </Button>
                          <Button
                            size="sm"
                            variant={bale.status_bad === 'true' ? 'destructive' : 'outline'}
                            onClick={() => handleToggleStatus(bale, 'status_bad')}
                            className="flex-1"
                          >
                            <AlertCircle className="w-4 h-4 mr-1" />
                            {bale.status_bad === 'true' ? 'Dålig' : 'Markera dålig'}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default BalesPage;
