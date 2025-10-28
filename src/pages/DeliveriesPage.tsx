import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDeliveriesStore } from '@/store/deliveries-store';
import { useBalesStore } from '@/store/bales-store';
import { useAuthStore } from '@/store/auth-store';
import { useAnalyticsStore } from '@/store/analytics-store';
import { AddDeliveryDialog } from '@/components/AddDeliveryDialog';
import { EditDeliveryDialog } from '@/components/EditDeliveryDialog';
import { CostPredictionDialog } from '@/components/CostPredictionDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Package, Calendar, FileText, DollarSign, Truck, Trash2, TrendingUp, BarChart3 } from 'lucide-react';
import { format } from 'date-fns';
import { sv } from 'date-fns/locale';
import { useIsMobile } from '@/hooks/use-mobile';

function DeliveriesPage() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { toast } = useToast();
  const { user } = useAuthStore();
  const { deliveries, fetchDeliveries, deleteDelivery, loading, error } = useDeliveriesStore();
  const { fetchBales, getDeliveryStats, bales } = useBalesStore();
  const { calculateConsumptionStats } = useAnalyticsStore();

  useEffect(() => {
    if (user) {
      fetchDeliveries();
      fetchBales(); // Fetch all bales to calculate stats
    }
  }, [user, fetchDeliveries, fetchBales]);

  const handleDeliveryClick = (deliveryId: string) => {
    navigate(`/deliveries/${deliveryId}`);
  };

  const handleDeleteDelivery = async (deliveryId: string, deliveryName: string) => {
    try {
      // Delete all bales associated with this delivery
      const deliveryBales = bales.filter(bale => bale.delivery_id === deliveryId);
      
      // Note: The backend should handle cascading delete, but we can also delete bales manually
      // For now, we'll just delete the delivery and rely on the store's deleteDelivery method
      
      await deleteDelivery(deliveryId);
      
      toast({
        title: 'Leverans raderad',
        description: `Leverans från ${deliveryName} har raderats tillsammans med alla tillhörande balar.`,
      });
    } catch (error) {
      toast({
        title: 'Fel',
        description: error instanceof Error ? error.message : 'Kunde inte radera leverans',
        variant: 'destructive',
      });
    }
  };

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
                onClick={() => navigate('/dashboard')}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10">
                  <Truck className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">Höleveranser</h1>
                  <p className="text-sm text-muted-foreground">Hantera leveranser och balar</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size={isMobile ? "icon" : "default"}
                onClick={() => navigate('/hay-analytics')}
              >
                <BarChart3 className="w-4 h-4" />
                {!isMobile && <span className="ml-2">Analys</span>}
              </Button>
              <CostPredictionDialog />
              <AddDeliveryDialog />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Consumption Summary */}
        {deliveries.length > 0 && bales.length > 0 && (
          <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-background mb-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    Förbrukningsöversikt
                  </CardTitle>
                  <CardDescription>Nuvarande förbrukningstakt och prognoser</CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/hay-analytics')}
                >
                  Visa detaljerad analys
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {(() => {
                const stats = calculateConsumptionStats(bales, deliveries);
                const availableBales = bales.filter(
                  b => b.status_closed !== 'true' && b.status_bad !== 'true'
                ).length;
                const daysUntilEmpty = stats.currentConsumptionRate > 0 
                  ? availableBales / stats.currentConsumptionRate 
                  : 0;

                return (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Daglig förbrukning</p>
                      <p className="text-2xl font-bold text-primary">
                        {stats.currentConsumptionRate.toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground">balar per dag (senaste 30 dagarna)</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Månatligt behov</p>
                      <p className="text-2xl font-bold text-accent">
                        {Math.round(stats.projectedMonthlyNeed)}
                      </p>
                      <p className="text-xs text-muted-foreground">balar per månad</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Totalt förbrukat</p>
                      <p className="text-2xl font-bold text-secondary">
                        {stats.totalBalesConsumed}
                      </p>
                      <p className="text-xs text-muted-foreground">balar hittills</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Dagar till slut</p>
                      <p className={`text-2xl font-bold ${
                        daysUntilEmpty > 30 ? 'text-green-600' : 'text-destructive'
                      }`}>
                        {Math.round(daysUntilEmpty)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        vid nuvarande takt ({availableBales} kvar)
                      </p>
                    </div>
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        )}

        {error && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 mb-6">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}
        
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : deliveries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Package className="w-16 h-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Inga leveranser än</h3>
            <p className="text-sm text-muted-foreground mb-6 max-w-md">
              Börja spåra dina höleveranser genom att lägga till din första leverans
            </p>
            <AddDeliveryDialog />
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
                        <th className="text-left p-4 font-semibold text-sm">Leverantör</th>
                        <th className="text-left p-4 font-semibold text-sm">Leveransdatum</th>
                        <th className="text-left p-4 font-semibold text-sm">Fakturanr</th>
                        <th className="text-center p-4 font-semibold text-sm">Totalt</th>
                        <th className="text-center p-4 font-semibold text-sm">Kvar</th>
                        <th className="text-center p-4 font-semibold text-sm">Dåliga</th>
                        <th className="text-left p-4 font-semibold text-sm">Kg total</th>
                        <th className="text-left p-4 font-semibold text-sm">Pris/kg</th>
                        <th className="text-left p-4 font-semibold text-sm">Totalkostnad</th>
                        <th className="text-left p-4 font-semibold text-sm">Status</th>
                        <th className="text-center p-4 font-semibold text-sm">Åtgärder</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deliveries.map((delivery) => {
                        const stats = getDeliveryStats(delivery._id);
                        return (
                          <tr
                            key={delivery._id}
                            className="border-b border-border/50 hover:bg-muted/50 cursor-pointer transition-colors"
                            onClick={() => handleDeliveryClick(delivery._id)}
                          >
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <Truck className="w-4 h-4 text-muted-foreground" />
                                <span className="font-medium">{delivery.supplier}</span>
                              </div>
                            </td>
                            <td className="p-4 text-sm text-muted-foreground">
                              {format(new Date(delivery.delivery_date), 'dd MMM yyyy', { locale: sv })}
                            </td>
                            <td className="p-4 text-sm text-muted-foreground">
                              {delivery.invoice_number || '-'}
                            </td>
                            <td className="p-4 text-center">
                              <Badge variant="secondary" className="font-mono">
                                {stats.total}
                              </Badge>
                            </td>
                            <td className="p-4 text-center">
                              <Badge variant="outline" className="font-mono">
                                {stats.left}
                              </Badge>
                            </td>
                            <td className="p-4 text-center">
                              {stats.bad > 0 ? (
                                <Badge variant="destructive" className="font-mono">
                                  {stats.bad}
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </td>
                            <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-center gap-2">
                                <EditDeliveryDialog delivery={delivery} />
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Är du säker?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Detta kommer att permanent radera leveransen från <strong>{delivery.supplier}</strong> och alla {stats.total} tillhörande balar.
                                        Denna åtgärd kan inte ångras.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Avbryt</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleDeleteDelivery(delivery._id, delivery.supplier)}
                                        className="bg-destructive hover:bg-destructive/90"
                                      >
                                        Radera
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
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
                {deliveries.map((delivery) => {
                  const stats = getDeliveryStats(delivery._id);
                  return (
                    <Card
                      key={delivery._id}
                      className="border-border/50 hover:shadow-lg transition-all cursor-pointer"
                      onClick={() => handleDeliveryClick(delivery._id)}
                    >
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div className="space-y-1 flex-1">
                            <div className="flex items-center gap-2">
                              <Truck className="w-4 h-4 text-primary" />
                              <h3 className="font-semibold">{delivery.supplier}</h3>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Calendar className="w-3 h-3" />
                              {format(new Date(delivery.delivery_date), 'dd MMM yyyy', { locale: sv })}
                            </div>
                            {delivery.invoice_number && (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <FileText className="w-3 h-3" />
                                {delivery.invoice_number}
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col gap-2 items-end">
                            <Badge
                              variant={delivery.payment_status === 'paid' ? 'default' : 'secondary'}
                            >
                              {delivery.payment_status === 'paid' ? 'Betald' : 'Väntande'}
                            </Badge>
                            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                              <EditDeliveryDialog delivery={delivery} />
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Är du säker?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Detta kommer att permanent radera leveransen från <strong>{delivery.supplier}</strong> och alla {stats.total} tillhörande balar.
                                      Denna åtgärd kan inte ångras.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Avbryt</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteDelivery(delivery._id, delivery.supplier)}
                                      className="bg-destructive hover:bg-destructive/90"
                                    >
                                      Radera
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-border/50">
                          <div className="text-center">
                            <div className="text-xs text-muted-foreground mb-1">Totalt</div>
                            <div className="text-lg font-bold text-primary">{stats.total}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-xs text-muted-foreground mb-1">Kvar</div>
                            <div className="text-lg font-bold text-accent">{stats.left}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-xs text-muted-foreground mb-1">Dåliga</div>
                            <div className="text-lg font-bold text-destructive">{stats.bad}</div>
                          </div>
                        </div>

                        {delivery.kg_per_delivery > 0 && delivery.price_per_kg > 0 && (
                          <div className="space-y-1 pt-2 border-t border-border/50">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Totalt kg:</span>
                              <span className="font-mono">{delivery.kg_per_delivery} kg</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Pris/kg:</span>
                              <span className="font-mono">{delivery.price_per_kg} SEK</span>
                            </div>
                            <div className="flex items-center justify-between text-base font-semibold pt-1 border-t border-border/30">
                              <span className="text-muted-foreground">Totalkostnad:</span>
                              <span className="font-mono text-primary">{(delivery.kg_per_delivery * delivery.price_per_kg).toFixed(2)} SEK</span>
                            </div>
                          </div>
                        )}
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

export default DeliveriesPage;
