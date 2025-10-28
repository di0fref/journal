import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth-store';
import { useBalesStore } from '@/store/bales-store';
import { useDeliveriesStore } from '@/store/deliveries-store';
import { useAnalyticsStore } from '@/store/analytics-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, TrendingUp, TrendingDown, Calendar, Package, Timer, DollarSign, Snowflake, Sun } from 'lucide-react';
import { format } from 'date-fns';

function HayAnalyticsPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { bales, fetchBales } = useBalesStore();
  const { deliveries, fetchDeliveries } = useDeliveriesStore();
  const { 
    calculateConsumptionStats, 
    getConsumptionTrend,
    getAverageBaleLifespan,
    getCurrentOpenBales,
    getRecentClosedBales
  } = useAnalyticsStore();

  useEffect(() => {
    if (user) {
      fetchBales();
      fetchDeliveries();
    }
  }, [user, fetchBales, fetchDeliveries]);

  const stats = calculateConsumptionStats(bales, deliveries);
  const trend = getConsumptionTrend(bales, 6);
  const avgLifespan = getAverageBaleLifespan(bales);
  const openBales = getCurrentOpenBales(bales);
  const recentClosed = getRecentClosedBales(bales, 30);

  // Calculate inventory status
  const totalBales = bales.length;
  const availableBales = bales.filter(
    b => b.status_closed !== 'true' && b.status_bad !== 'true'
  ).length;
  const daysUntilEmpty = stats.currentConsumptionRate > 0 
    ? availableBales / stats.currentConsumptionRate 
    : 0;

  // Calculate total investment
  const totalInvestment = deliveries.reduce((sum, d) => {
    const deliveryCost = d.kg_per_delivery && d.price_per_kg 
      ? d.kg_per_delivery * d.price_per_kg 
      : 0;
    return sum + deliveryCost;
  }, 0);
  const avgCostPerBale = totalBales > 0 ? totalInvestment / totalBales : 0;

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
                  <TrendingUp className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">Förbrukningsanalys</h1>
                  <p className="text-sm text-muted-foreground">Halförbukring och prognoser</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          {/* Overview Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Totalt förbrukade
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-primary" />
                  <div className="text-3xl font-bold">{stats.totalBalesConsumed}</div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  av {totalBales} totala balar
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Daglig förbrukning
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-accent" />
                  <div className="text-3xl font-bold">
                    {stats.currentConsumptionRate.toFixed(2)}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  balar per dag (senaste 30 dagarna)
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Genomsnittlig livslängd
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Timer className="w-5 h-5 text-secondary" />
                  <div className="text-3xl font-bold">
                    {avgLifespan.toFixed(1)}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  dagar per bal (öppen till stängd)
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Dagar till slut
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  {daysUntilEmpty > 30 ? (
                    <TrendingUp className="w-5 h-5 text-green-600" />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-destructive" />
                  )}
                  <div className={`text-3xl font-bold ${
                    daysUntilEmpty > 30 ? 'text-green-600' : 'text-destructive'
                  }`}>
                    {Math.round(daysUntilEmpty)}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  vid nuvarande takt ({availableBales} balar kvar)
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Seasonal Patterns */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-border/50">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Snowflake className="w-5 h-5 text-blue-600" />
                  <CardTitle>Vinterförbrukning</CardTitle>
                </div>
                <CardDescription>Oktober - April</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Dagligt snitt</p>
                    <p className="text-2xl font-bold text-blue-700">
                      {stats.seasonalPattern.winter.averageDaily.toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">balar/dag</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Månadssnitt</p>
                    <p className="text-2xl font-bold text-blue-700">
                      {Math.round(stats.seasonalPattern.winter.averageMonthly)}
                    </p>
                    <p className="text-xs text-muted-foreground">balar/månad</p>
                  </div>
                </div>
                <div className="pt-3 border-t border-border">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Totalt förbrukat</span>
                    <span className="font-semibold">{stats.seasonalPattern.winter.totalBales} balar</span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-2">
                    <span className="text-muted-foreground">Baserat på</span>
                    <span className="font-semibold">{stats.seasonalPattern.winter.monthsCount} månader</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/50">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Sun className="w-5 h-5 text-amber-600" />
                  <CardTitle>Sommarförbrukning</CardTitle>
                </div>
                <CardDescription>Maj - September</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Dagligt snitt</p>
                    <p className="text-2xl font-bold text-amber-700">
                      {stats.seasonalPattern.summer.averageDaily.toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">balar/dag</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Månadssnitt</p>
                    <p className="text-2xl font-bold text-amber-700">
                      {Math.round(stats.seasonalPattern.summer.averageMonthly)}
                    </p>
                    <p className="text-xs text-muted-foreground">balar/månad</p>
                  </div>
                </div>
                <div className="pt-3 border-t border-border">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Totalt förbrukat</span>
                    <span className="font-semibold">{stats.seasonalPattern.summer.totalBales} balar</span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-2">
                    <span className="text-muted-foreground">Baserat på</span>
                    <span className="font-semibold">{stats.seasonalPattern.summer.monthsCount} månader</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Monthly Trend */}
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle>Månadsförbrukning (Senaste 6 månaderna)</CardTitle>
              <CardDescription>Historisk förbrukning per månad</CardDescription>
            </CardHeader>
            <CardContent>
              {trend.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Calendar className="w-12 h-12 text-muted-foreground/30 mb-3" />
                  <p className="text-sm text-muted-foreground">Ingen förbrukningsdata tillgänglig än</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Börja stänga balar för att se förbrukningstrender
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {trend.map((month, idx) => {
                    const maxBales = Math.max(...trend.map(m => m.balesConsumed));
                    const percentage = maxBales > 0 ? (month.balesConsumed / maxBales) * 100 : 0;
                    
                    return (
                      <div key={idx} className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{month.month}</span>
                            {month.isWinter ? (
                              <Snowflake className="w-3 h-3 text-blue-600" />
                            ) : (
                              <Sun className="w-3 h-3 text-amber-600" />
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-muted-foreground">
                              {month.dailyAverage.toFixed(2)} balar/dag
                            </span>
                            <Badge variant={month.balesConsumed > 0 ? 'default' : 'secondary'}>
                              {month.balesConsumed} balar
                            </Badge>
                          </div>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              month.isWinter ? 'bg-blue-600' : 'bg-amber-600'
                            }`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Current Status */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-border/50">
              <CardHeader>
                <CardTitle>Öppna balar just nu</CardTitle>
                <CardDescription>Balar som för närvarande används</CardDescription>
              </CardHeader>
              <CardContent>
                {openBales.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <Package className="w-12 h-12 text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground">Inga öppna balar</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {openBales.map((bale) => {
                      const daysOpen = bale.opened_date 
                        ? Math.floor((Date.now() - new Date(bale.opened_date).getTime()) / (1000 * 60 * 60 * 24))
                        : 0;
                      
                      return (
                        <div key={bale._id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/30">
                          <div>
                            <p className="font-medium text-sm">Bal #{bale.bale_number}</p>
                            <p className="text-xs text-muted-foreground">
                              Öppnad: {bale.opened_date ? format(new Date(bale.opened_date), 'dd MMM yyyy') : '-'}
                            </p>
                          </div>
                          <Badge variant="outline">
                            {daysOpen} dag{daysOpen !== 1 ? 'ar' : ''}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/50">
              <CardHeader>
                <CardTitle>Nyligen stängda (30 dagar)</CardTitle>
                <CardDescription>Balar som förbrukats senaste månaden</CardDescription>
              </CardHeader>
              <CardContent>
                {recentClosed.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <Package className="w-12 h-12 text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground">Inga stängda balar senaste 30 dagarna</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm mb-3">
                      <span className="text-muted-foreground">Totalt förbrukat</span>
                      <Badge variant="default" className="font-semibold">
                        {recentClosed.length} balar
                      </Badge>
                    </div>
                    <div className="max-h-[200px] overflow-y-auto space-y-2">
                      {recentClosed.map((bale) => (
                        <div key={bale._id} className="flex items-center justify-between p-2 rounded border border-border bg-muted/20 text-sm">
                          <span className="font-medium">Bal #{bale.bale_number}</span>
                          <span className="text-muted-foreground">
                            {bale.closed_date ? format(new Date(bale.closed_date), 'dd MMM') : '-'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Cost Analysis */}
          {totalInvestment > 0 && (
            <Card className="border-border/50">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-primary" />
                  <CardTitle>Kostnadsanalys</CardTitle>
                </div>
                <CardDescription>Investeringar och förbrukningskostnader</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Total investering</p>
                    <p className="text-2xl font-bold">{Math.round(totalInvestment)} SEK</p>
                    <p className="text-xs text-muted-foreground">{totalBales} totala balar</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Genomsnittlig kostnad</p>
                    <p className="text-2xl font-bold">{Math.round(avgCostPerBale)} SEK</p>
                    <p className="text-xs text-muted-foreground">per bal</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Förbrukat värde</p>
                    <p className="text-2xl font-bold">
                      {Math.round(stats.totalBalesConsumed * avgCostPerBale)} SEK
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {stats.totalBalesConsumed} förbrukade balar
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}

export default HayAnalyticsPage;
