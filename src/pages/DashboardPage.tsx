import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth-store';
import { useHorsesStore } from '@/store/horses-store';
import { useJournalStore } from '@/store/journal-store';
import { useVaccinationsStore } from '@/store/vaccinations-store';
import { useUsersStore } from '@/store/users-store';
import { useDeliveriesStore } from '@/store/deliveries-store';
import { useBalesStore } from '@/store/bales-store';
import { useSuppliersStore } from '@/store/suppliers-store';
import { useAdminSettingsStore } from '@/store/admin-settings-store';
import { useAnalyticsStore } from '@/store/analytics-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Heart, Bell, BookOpen, Syringe, LogOut, User, Tag, AlertTriangle, Settings, Users, BarChart3, Mail, Truck, Package, PackageOpen, PackageX, PackageCheck, TrendingUp, Calendar, Building2 } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { sv } from 'date-fns/locale';
import { NotificationService } from '@/lib/notification-service';
import { useToast } from '@/hooks/use-toast';

function DashboardPage() {
  const { user, logout } = useAuthStore();
  const { horses, fetchHorses } = useHorsesStore();
  const { entries, categories, fetchEntries, fetchCategories } = useJournalStore();
  const { vaccinations, fetchVaccinations, getOverdueVaccinations, getUpcomingVaccinations } = useVaccinationsStore();
  const { users, currentUserProfile, fetchCurrentUserProfile, fetchUsers } = useUsersStore();
  const { deliveries, fetchDeliveries } = useDeliveriesStore();
  const { bales, fetchBales, isBaleOverdue } = useBalesStore();
  const { suppliers, fetchSuppliers } = useSuppliersStore();
  const { getBaleWarningConfig } = useAdminSettingsStore();
  const { calculateConsumptionStats } = useAnalyticsStore();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [sendingBatch, setSendingBatch] = useState(false);
  const [baleWarningConfig, setBaleWarningConfig] = useState({ 
    winterDays: 7, 
    summerDays: 5, 
    summerStartMonth: 5, 
    summerEndMonth: 9 
  });

  useEffect(() => {
    if (user) {
      fetchHorses();
      fetchEntries();
      fetchCategories();
      fetchVaccinations();
      fetchCurrentUserProfile(user.uid);
      fetchUsers();
      fetchDeliveries();
      fetchBales();
      fetchSuppliers();
      
      // Fetch bale warning config
      getBaleWarningConfig(user.uid).then((config) => {
        setBaleWarningConfig(config);
      });
    }
  }, [user, fetchHorses, fetchEntries, fetchCategories, fetchVaccinations, fetchCurrentUserProfile, fetchUsers, fetchDeliveries, fetchBales, fetchSuppliers, getBaleWarningConfig]);

  const overdueVaccinations = getOverdueVaccinations();
  const upcomingVaccinations = getUpcomingVaccinations();
  const alertCount = overdueVaccinations.length + upcomingVaccinations.length;

  // Calculate bale statistics
  const totalBales = bales.length;
  const openBales = bales.filter(b => b.status_open === 'true').length;
  const badBales = bales.filter(b => b.status_bad === 'true' && b.status_reimbursed !== 'true').length;
  const closedBales = bales.filter(b => b.status_closed === 'true').length;
  const availableBales = totalBales - closedBales - badBales;
  const overdueBales = bales.filter(b => isBaleOverdue(b, baleWarningConfig)).length;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSendBatchNotifications = async () => {
    setSendingBatch(true);
    try {
      const result = await NotificationService.sendVaccinationBatchNotifications(
        users,
        vaccinations,
        horses
      );

      toast({
        title: "Batchmeddelanden skickade!",
        description: `${result.sent} meddelande${result.sent !== 1 ? 'n' : ''} skickade till användare. ${result.failed > 0 ? `Misslyckades: ${result.failed}` : ''}`,
      });
    } catch (error) {
      toast({
        title: "Misslyckades att skicka meddelanden",
        description: error instanceof Error ? error.message : "Ett fel uppstod",
        variant: "destructive"
      });
    } finally {
      setSendingBatch(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10">
                <Heart className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-bold">Hästjournal</h1>
                <p className="text-sm text-muted-foreground">Hästvårdshantering</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50">
                <User className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">{user?.email}</span>
              </div>
              <Button variant="ghost" size="icon" onClick={() => navigate('/statistics')}>
                <BarChart3 className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => navigate('/settings')}>
                <Settings className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={handleLogout}>
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="space-y-8">
          {/* Welcome Section */}
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">Välkommen tillbaka!</h2>
            <p className="text-muted-foreground">
              Hantera dina hästars hälsoregister, vaccinationer och daglig vård
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <Card 
              className="border-border/50 hover:shadow-lg transition-all cursor-pointer group"
              onClick={() => navigate('/horses')}
            >
              <CardHeader className="space-y-1">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <Heart className="w-6 h-6 text-primary" />
                </div>
                <CardTitle className="text-lg">Hästar</CardTitle>
                <CardDescription>
                  Hantera hästprofiler
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-primary">{horses.length}</div>
                <p className="text-xs text-muted-foreground mt-1">Totalt antal hästar</p>
              </CardContent>
            </Card>

            <Card 
              className="border-border/50 hover:shadow-lg transition-all cursor-pointer group"
              onClick={() => navigate('/journal')}
            >
              <CardHeader className="space-y-1">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <BookOpen className="w-6 h-6 text-accent" />
                </div>
                <CardTitle className="text-lg">Journal</CardTitle>
                <CardDescription>
                  Dagliga vårdanteckningar
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-accent">{entries.length}</div>
                <p className="text-xs text-muted-foreground mt-1">Totalt antal anteckningar</p>
              </CardContent>
            </Card>

            <Card 
              className="border-border/50 hover:shadow-lg transition-all cursor-pointer group"
              onClick={() => navigate('/vaccinations')}
            >
              <CardHeader className="space-y-1">
                <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <Syringe className="w-6 h-6 text-secondary" />
                </div>
                <CardTitle className="text-lg">Vaccinationer</CardTitle>
                <CardDescription>
                  Hälsoregister
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-secondary">{upcomingVaccinations.length}</div>
                <p className="text-xs text-muted-foreground mt-1">Snart förfallna</p>
              </CardContent>
            </Card>

            <Card 
              className="border-border/50 hover:shadow-lg transition-all cursor-pointer group"
              onClick={() => navigate('/deliveries')}
            >
              <CardHeader className="space-y-1">
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <Truck className="w-6 h-6 text-amber-600" />
                </div>
                <CardTitle className="text-lg">Leveranser</CardTitle>
                <CardDescription>
                  Halmleveranser & balar
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-amber-600">{deliveries.length}</div>
                <p className="text-xs text-muted-foreground mt-1">Totalt leveranser</p>
              </CardContent>
            </Card>

            <Card 
              className="border-border/50 hover:shadow-lg transition-all cursor-pointer group"
              onClick={() => navigate('/suppliers')}
            >
              <CardHeader className="space-y-1">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <Building2 className="w-6 h-6 text-blue-600" />
                </div>
                <CardTitle className="text-lg">Leverantörer</CardTitle>
                <CardDescription>
                  Kontaktinformation
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">{suppliers.length}</div>
                <p className="text-xs text-muted-foreground mt-1">Registrerade leverantörer</p>
              </CardContent>
            </Card>

            <Card 
              className={`border-border/50 hover:shadow-lg transition-all cursor-pointer group ${
                alertCount > 0 ? 'border-destructive bg-destructive/5' : ''
              }`}
              onClick={() => navigate('/vaccinations')}
            >
              <CardHeader className="space-y-1">
                <div className="w-12 h-12 rounded-xl bg-destructive/10 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <Bell className="w-6 h-6 text-destructive" />
                </div>
                <CardTitle className="text-lg">Varningar</CardTitle>
                <CardDescription>
                  Förfallodatum-påminnelser
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-destructive">{alertCount}</div>
                <p className="text-xs text-muted-foreground mt-1">Åtgärd krävs</p>
              </CardContent>
            </Card>
          </div>

          {/* Consumption Rate Insights */}
          {totalBales > 0 && bales.filter(b => b.status_closed === 'true').length > 0 && (
            <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-background">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-primary" />
                      Förbrukningsinsikter
                    </CardTitle>
                    <CardDescription>Nuvarande förbrukningstakt och mönster</CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/hay-analytics')}
                  >
                    Detaljerad analys
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {(() => {
                  const stats = calculateConsumptionStats(bales, deliveries);
                  return (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="p-4 rounded-lg border border-border bg-background/50">
                        <div className="flex items-center gap-2 mb-2">
                          <Calendar className="w-4 h-4 text-primary" />
                          <p className="text-sm font-medium text-muted-foreground">Daglig takt</p>
                        </div>
                        <p className="text-2xl font-bold text-primary">
                          {stats.currentConsumptionRate.toFixed(2)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">balar/dag</p>
                      </div>
                      <div className="p-4 rounded-lg border border-border bg-background/50">
                        <div className="flex items-center gap-2 mb-2">
                          <Package className="w-4 h-4 text-accent" />
                          <p className="text-sm font-medium text-muted-foreground">Månadsbehov</p>
                        </div>
                        <p className="text-2xl font-bold text-accent">
                          {Math.round(stats.projectedMonthlyNeed)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">balar/månad</p>
                      </div>
                      <div className="p-4 rounded-lg border border-border bg-background/50">
                        <div className="flex items-center gap-2 mb-2">
                          <PackageCheck className="w-4 h-4 text-secondary" />
                          <p className="text-sm font-medium text-muted-foreground">Förbrukat</p>
                        </div>
                        <p className="text-2xl font-bold text-secondary">
                          {stats.totalBalesConsumed}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">balar hittills</p>
                      </div>
                      <div className="p-4 rounded-lg border border-border bg-background/50">
                        <div className="flex items-center gap-2 mb-2">
                          <BarChart3 className="w-4 h-4 text-muted-foreground" />
                          <p className="text-sm font-medium text-muted-foreground">Ø Livslängd</p>
                        </div>
                        <p className="text-2xl font-bold">
                          {stats.averageBaleDuration.toFixed(1)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">dagar/bal</p>
                      </div>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          )}

          {/* Bale Status Summary */}
          {totalBales > 0 && (
            <Card className="border-border/50">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Halmlagersstatus</CardTitle>
                    <CardDescription>Översikt över ditt hamlager och status</CardDescription>
                  </div>
                  <Truck className="w-5 h-5 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {/* Total Bales */}
                  <div 
                    className="p-4 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 transition-colors cursor-pointer"
                    onClick={() => navigate('/deliveries')}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Package className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-primary">{totalBales}</p>
                        <p className="text-xs text-muted-foreground">Totala balar</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Från {deliveries.length} leverans{deliveries.length !== 1 ? 'er' : ''}</span>
                    </div>
                  </div>

                  {/* Available Bales */}
                  <div 
                    className="p-4 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 transition-colors cursor-pointer"
                    onClick={() => navigate('/deliveries')}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                        <PackageCheck className="w-5 h-5 text-green-700" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-green-700">{availableBales}</p>
                        <p className="text-xs text-muted-foreground">Tillgängliga</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{openBales} öppen{openBales !== 1 ? 'a' : ''}</span>
                      <span className="text-green-700">{((availableBales / totalBales) * 100).toFixed(0)}%</span>
                    </div>
                  </div>

                  {/* Overdue Bales */}
                  <div 
                    className={`p-4 rounded-lg border transition-colors cursor-pointer ${
                      overdueBales > 0 
                        ? 'border-destructive bg-destructive/5 hover:bg-destructive/10' 
                        : 'border-border bg-muted/20 hover:bg-muted/40'
                    }`}
                    onClick={() => navigate('/deliveries')}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        overdueBales > 0 ? 'bg-destructive/10' : 'bg-muted'
                      }`}>
                        <AlertTriangle className={`w-5 h-5 ${
                          overdueBales > 0 ? 'text-destructive' : 'text-muted-foreground'
                        }`} />
                      </div>
                      <div>
                        <p className={`text-2xl font-bold ${
                          overdueBales > 0 ? 'text-destructive' : 'text-muted-foreground'
                        }`}>{overdueBales}</p>
                        <p className="text-xs text-muted-foreground">Försenade</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Öppna för länge</span>
                      {overdueBales > 0 && (
                        <Badge variant="destructive" className="text-xs">
                          Åtgärd krävs
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Bad Bales */}
                  <div 
                    className="p-4 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 transition-colors cursor-pointer"
                    onClick={() => navigate('/deliveries')}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                        <PackageX className="w-5 h-5 text-orange-700" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-orange-700">{badBales}</p>
                        <p className="text-xs text-muted-foreground">Dåliga</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Kasserade balar</span>
                      {badBales > 0 && (
                        <span className="text-orange-700">{((badBales / totalBales) * 100).toFixed(0)}%</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quick Action to Open Bale */}
                {openBales === 0 && availableBales > 0 && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-start gap-2">
                      <PackageOpen className="w-4 h-4 text-blue-700 mt-0.5" />
                      <div className="flex-1 text-sm text-blue-800">
                        <p className="font-medium">Inga öppna balar</p>
                        <p className="text-blue-700 text-xs mt-1">
                          Du har {availableBales} tillgänglig{availableBales !== 1 ? 'a' : ''} bal{availableBales !== 1 ? 'ar' : ''} att öppna. 
                          Gå till leveranser för att markera en bal som öppen.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Warning about overdue bales */}
                {overdueBales > 0 && (
                  <div className="mt-4 p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-destructive mt-0.5" />
                      <div className="flex-1 text-sm text-destructive">
                        <p className="font-medium">Försenade balar kräver åtgärd!</p>
                        <p className="text-destructive/90 text-xs mt-1">
                          {overdueBales} bal{overdueBales !== 1 ? 'ar har' : ' har'} varit öppen{overdueBales !== 1 ? 'a' : ''} för länge enligt dina inställningar. 
                          Kontrollera och stäng eller markera som dålig{overdueBales !== 1 ? 'a' : ''}.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Recent Activity & Alerts */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Vaccination Alerts */}
            <Card className="border-border/50">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Vaccinationsvarningar</CardTitle>
                    <CardDescription>Kommande och försenade vaccinationer</CardDescription>
                  </div>
                  <Bell className="w-5 h-5 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent>
                {alertCount === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Syringe className="w-12 h-12 text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground">Inga vaccinationsvarningar</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Alla vaccinationer är uppdaterade
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {overdueVaccinations.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 mb-3">
                          <AlertTriangle className="w-4 h-4 text-destructive" />
                          <h4 className="font-semibold text-destructive">Försenade ({overdueVaccinations.length})</h4>
                        </div>
                        {overdueVaccinations.slice(0, 3).map((vacc) => {
                          const horse = horses.find((h) => h._id === vacc.horse_id);
                          const daysOverdue = Math.abs(differenceInDays(new Date(vacc.next_date), new Date()));
                          return (
                            <div
                              key={vacc._id}
                              className="flex items-start justify-between p-3 rounded-lg border border-destructive/20 bg-destructive/5 cursor-pointer hover:bg-destructive/10 transition-colors"
                              onClick={() => navigate('/vaccinations')}
                            >
                              <div className="space-y-1 flex-1">
                                <p className="font-medium text-sm">{vacc.vaccine_name}</p>
                                <p className="text-xs text-muted-foreground">{horse?.name || 'Okänd häst'}</p>
                              </div>
                              <Badge variant="destructive" className="text-xs">
                                {daysOverdue} dag{daysOverdue !== 1 ? 'ar' : ''} försenad
                              </Badge>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    
                    {upcomingVaccinations.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 mb-3">
                          <Bell className="w-4 h-4 text-primary" />
                          <h4 className="font-semibold text-primary">Snart förfallna ({upcomingVaccinations.length})</h4>
                        </div>
                        {upcomingVaccinations.slice(0, 3).map((vacc) => {
                          const horse = horses.find((h) => h._id === vacc.horse_id);
                          const daysUntil = differenceInDays(new Date(vacc.next_date), new Date());
                          return (
                            <div
                              key={vacc._id}
                              className="flex items-start justify-between p-3 rounded-lg border border-primary/20 bg-primary/5 cursor-pointer hover:bg-primary/10 transition-colors"
                              onClick={() => navigate('/vaccinations')}
                            >
                              <div className="space-y-1 flex-1">
                                <p className="font-medium text-sm">{vacc.vaccine_name}</p>
                                <p className="text-xs text-muted-foreground">{horse?.name || 'Okänd häst'}</p>
                              </div>
                              <Badge variant="secondary" className="text-xs">
                                {daysUntil} dag{daysUntil !== 1 ? 'ar' : ''} kvar
                              </Badge>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    
                    {alertCount > 6 && (
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => navigate('/vaccinations')}
                      >
                        Visa alla varningar
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Journal Entries */}
            <Card className="border-border/50">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Senaste anteckningar</CardTitle>
                    <CardDescription>Senaste journalaktiviteter</CardDescription>
                  </div>
                  <BookOpen className="w-5 h-5 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent>
                {entries.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <BookOpen className="w-12 h-12 text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground">Inga journalanteckningar än</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Börja registrera dina hästars dagliga vårdaktiviteter
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {entries.slice(0, 5).map((entry) => {
                      const horse = horses.find((h) => h._id === entry.horse_id);
                      const category = categories.find((c) => c._id === entry.category_id);
                      return (
                        <div
                          key={entry._id}
                          className="p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors cursor-pointer"
                          onClick={() => navigate(`/horses/${entry.horse_id}`)}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1 flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-sm truncate">{horse?.name || 'Okänd häst'}</p>
                                {category && (
                                  <Badge
                                    variant="secondary"
                                    className="text-xs"
                                    style={{
                                      backgroundColor: `${category.color_code}20`,
                                      color: category.color_code,
                                      borderColor: category.color_code,
                                    }}
                                  >
                                    {category.name}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {entry.notes}
                              </p>
                            </div>
                            <p className="text-xs text-muted-foreground whitespace-nowrap">
                              {format(new Date(entry.entry_date), 'dd MMM', { locale: sv })}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    {entries.length > 5 && (
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => navigate('/journal')}
                      >
                        Visa alla anteckningar
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Admin Section (Only for Admins) */}
          {currentUserProfile?.role === 'admin' && (
            <Card className="border-primary/50 bg-primary/5">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  <CardTitle>Administrationskontroller</CardTitle>
                </div>
                <CardDescription>Systemadministration och användarhantering</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Button
                    onClick={() => navigate('/users')}
                    className="w-full bg-primary hover:bg-primary/90"
                  >
                    <Users className="w-4 h-4 mr-2" />
                    Hantera användare
                  </Button>
                  
                  <Button
                    onClick={() => navigate('/admin/settings')}
                    variant="outline"
                    className="w-full border-primary/30 hover:bg-primary/10"
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    Admininställningar
                  </Button>
                </div>

                <div className="pt-3 border-t border-primary/20">
                  <div className="space-y-3">
                    <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <Mail className="w-4 h-4 text-blue-700 mt-0.5" />
                      <div className="flex-1 text-sm text-blue-800">
                        <p className="font-medium mb-1">Batchmeddelanden via e-post</p>
                        <p className="text-blue-700">
                          Skicka vaccinationspåminnelser till alla användare med kommande eller försenade vaccinationer (inom 14 dagar).
                        </p>
                      </div>
                    </div>
                    
                    <Button 
                      onClick={handleSendBatchNotifications}
                      disabled={sendingBatch}
                      variant="outline"
                      className="w-full border-primary/30 hover:bg-primary/10"
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      {sendingBatch ? 'Skickar meddelanden...' : 'Skicka alla vaccinationspåminnelser'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Navigation */}
          <div className="grid gap-6 md:grid-cols-3">
            <Card 
              className="border-border/50 hover:shadow-lg transition-all cursor-pointer"
              onClick={() => navigate('/horses')}
            >
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Heart className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Visa hästar</h3>
                    <p className="text-sm text-muted-foreground">Hantera profiler</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card 
              className="border-border/50 hover:shadow-lg transition-all cursor-pointer"
              onClick={() => navigate('/journal')}
            >
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-accent" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Journalanteckningar</h3>
                    <p className="text-sm text-muted-foreground">Visa alla anteckningar</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card 
              className="border-border/50 hover:shadow-lg transition-all cursor-pointer"
              onClick={() => navigate('/categories')}
            >
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-sage/10 flex items-center justify-center">
                    <Tag className="w-6 h-6 text-sage" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Kategorier</h3>
                    <p className="text-sm text-muted-foreground">{categories.length} kategorier</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

export default DashboardPage;
