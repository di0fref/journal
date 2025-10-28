import { useState, useEffect } from 'react';
import { useDeliveriesStore } from '@/store/deliveries-store';
import { useBalesStore } from '@/store/bales-store';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Calendar, DollarSign, Package, AlertCircle, Snowflake, Sun } from 'lucide-react';
import { differenceInDays, format, addMonths } from 'date-fns';
import { sv } from 'date-fns/locale';

interface MonthlyPrediction {
  month: string;
  balesNeeded: number;
  estimatedCost: number;
  season: 'winter' | 'summer';
}

export function CostPredictionDialog() {
  const [open, setOpen] = useState(false);
  const { deliveries } = useDeliveriesStore();
  const { bales } = useBalesStore();
  const [predictions, setPredictions] = useState<MonthlyPrediction[]>([]);
  const [avgCostPerBale, setAvgCostPerBale] = useState(0);
  const [winterConsumption, setWinterConsumption] = useState(0);
  const [summerConsumption, setSummerConsumption] = useState(0);
  const [hasData, setHasData] = useState(false);

  useEffect(() => {
    if (open) {
      calculatePredictions();
    }
  }, [open, deliveries, bales]);

  const calculatePredictions = () => {
    // Check if we have enough data
    if (deliveries.length === 0 || bales.length === 0) {
      setHasData(false);
      return;
    }

    // Calculate average cost per bale from deliveries
    // Filter deliveries that have valid pricing data (kg and price per kg)
    const deliveriesWithCost = deliveries.filter(d => 
      d.kg_per_delivery > 0 && 
      d.price_per_kg > 0 && 
      d.total_bales > 0
    );
    
    if (deliveriesWithCost.length === 0) {
      setHasData(false);
      return;
    }

    // Calculate total cost and total bales from deliveries with cost data
    // Total cost = sum of (kg_per_delivery × price_per_kg) for each delivery
    const totalCost = deliveriesWithCost.reduce((sum, d) => {
      const deliveryCost = d.kg_per_delivery * d.price_per_kg;
      return sum + deliveryCost;
    }, 0);
    
    // Total bales across all deliveries
    const totalBales = deliveriesWithCost.reduce((sum, d) => sum + d.total_bales, 0);
    
    // Average cost per bale = total cost / total bales
    const avgCost = totalBales > 0 ? totalCost / totalBales : 0;
    setAvgCostPerBale(avgCost);

    // Analyze historical consumption patterns
    const closedBales = bales.filter(b => 
      b.status_closed === 'true' && 
      b.opened_date && 
      b.closed_date
    );

    if (closedBales.length < 3) {
      // Not enough historical data
      setHasData(false);
      return;
    }

    // Calculate average days per bale for winter and summer
    const winterBales: number[] = [];
    const summerBales: number[] = [];

    closedBales.forEach(bale => {
      const openedDate = new Date(bale.opened_date);
      const closedDate = new Date(bale.closed_date);
      const daysOpen = differenceInDays(closedDate, openedDate);

      if (daysOpen > 0 && daysOpen < 90) { // Sanity check: between 0 and 90 days
        const month = openedDate.getMonth() + 1;
        // Summer: June (6) to August (8)
        // Winter: September (9) to May (5)
        if (month >= 6 && month <= 8) {
          summerBales.push(daysOpen);
        } else {
          winterBales.push(daysOpen);
        }
      }
    });

    // Calculate average days per bale
    const avgWinterDays = winterBales.length > 0 
      ? winterBales.reduce((sum, days) => sum + days, 0) / winterBales.length 
      : 7; // Default to 7 days if no data

    const avgSummerDays = summerBales.length > 0 
      ? summerBales.reduce((sum, days) => sum + days, 0) / summerBales.length 
      : 10; // Default to 10 days if no data

    setWinterConsumption(avgWinterDays);
    setSummerConsumption(avgSummerDays);

    // Generate predictions for next 6 months
    const monthlyPredictions: MonthlyPrediction[] = [];
    const today = new Date();

    for (let i = 1; i <= 6; i++) {
      const targetMonth = addMonths(today, i);
      const monthNumber = targetMonth.getMonth() + 1;
      const daysInMonth = new Date(targetMonth.getFullYear(), monthNumber, 0).getDate();
      
      // Determine season
      const isSummer = monthNumber >= 6 && monthNumber <= 8;
      const avgDaysPerBale = isSummer ? avgSummerDays : avgWinterDays;
      
      // Calculate bales needed for the month
      const balesNeeded = Math.ceil(daysInMonth / avgDaysPerBale);
      const estimatedCost = balesNeeded * avgCost;

      monthlyPredictions.push({
        month: format(targetMonth, 'MMMM yyyy', { locale: sv }),
        balesNeeded,
        estimatedCost: Math.round(estimatedCost),
        season: isSummer ? 'summer' : 'winter'
      });
    }

    setPredictions(monthlyPredictions);
    setHasData(true);
  };

  const totalBales = predictions.reduce((sum, p) => sum + p.balesNeeded, 0);
  const totalCost = predictions.reduce((sum, p) => sum + p.estimatedCost, 0);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <TrendingUp className="w-4 h-4" />
          Kostnadsprognos
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            Kostnadsprognos - Nästa 6 månader
          </DialogTitle>
        </DialogHeader>

        {!hasData ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="w-16 h-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Otillräcklig data</h3>
            <p className="text-sm text-muted-foreground max-w-md">
              För att generera en kostnadsprognos behövs minst 3 stängda balar med öppnings- och 
              stängningsdatum samt leveranser med kostnadsinformation.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <Package className="w-4 h-4" />
                    <span>Totalt antal balar</span>
                  </div>
                  <div className="text-2xl font-bold text-primary">{totalBales}</div>
                </CardContent>
              </Card>
              
              <Card className="border-accent/20 bg-accent/5">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <DollarSign className="w-4 h-4" />
                    <span>Totalkostnad</span>
                  </div>
                  <div className="text-2xl font-bold text-accent">{totalCost.toLocaleString('sv-SE')} SEK</div>
                </CardContent>
              </Card>

              <Card className="border-secondary/20 bg-secondary/5">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                    <TrendingUp className="w-4 h-4" />
                    <span>Snitt per bal</span>
                  </div>
                  <div className="text-2xl font-bold text-secondary">{Math.round(avgCostPerBale)} SEK</div>
                </CardContent>
              </Card>
            </div>

            {/* Consumption Patterns */}
            <Card className="bg-muted/50">
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  Konsumtionsmönster (baserat på historisk data)
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <Snowflake className="w-5 h-5 text-blue-600" />
                    <div>
                      <div className="text-sm text-muted-foreground">Vinter (sep-maj)</div>
                      <div className="font-semibold">{winterConsumption.toFixed(1)} dagar per bal</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-orange-50 dark:bg-orange-950/20 rounded-lg border border-orange-200 dark:border-orange-800">
                    <Sun className="w-5 h-5 text-orange-600" />
                    <div>
                      <div className="text-sm text-muted-foreground">Sommar (jun-aug)</div>
                      <div className="font-semibold">{summerConsumption.toFixed(1)} dagar per bal</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Monthly Predictions */}
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                Månadsvis uppdelning
              </h3>
              
              {predictions.map((prediction, index) => (
                <Card key={index} className="border-border/50 hover:shadow-md transition-all">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        {prediction.season === 'winter' ? (
                          <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-950/30">
                            <Snowflake className="w-5 h-5 text-blue-600" />
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-orange-100 dark:bg-orange-950/30">
                            <Sun className="w-5 h-5 text-orange-600" />
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="font-semibold capitalize">{prediction.month}</div>
                          <div className="text-sm text-muted-foreground">
                            {prediction.season === 'winter' ? 'Vinter' : 'Sommar'}säsong
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <div className="text-sm text-muted-foreground">Balar</div>
                          <Badge variant="secondary" className="font-mono">
                            {prediction.balesNeeded}
                          </Badge>
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-muted-foreground">Kostnad</div>
                          <div className="font-bold text-primary">
                            {prediction.estimatedCost.toLocaleString('sv-SE')} SEK
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Disclaimer */}
            <div className="p-4 bg-muted/50 rounded-lg border border-border/50">
              <div className="flex gap-2 items-start">
                <AlertCircle className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                <p className="text-xs text-muted-foreground">
                  <strong>Observera:</strong> Denna prognos baseras på historiska konsumtionsmönster och 
                  genomsnittliga kostnader. Faktiska kostnader kan variera beroende på säsong, väder, 
                  antal hästar och andra faktorer. Använd denna information som en vägledning för planering.
                </p>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
