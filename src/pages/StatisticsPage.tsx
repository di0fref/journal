import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, TrendingUp, DollarSign, Calendar, AlertTriangle, PawPrint } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { useHorsesStore } from '@/store/horses-store';
import { useJournalStore } from '@/store/journal-store';
import { useVaccinationsStore } from '@/store/vaccinations-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { format } from 'date-fns';
import { sv } from 'date-fns/locale';

export function StatisticsPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { horses, fetchHorses } = useHorsesStore();
  const { entries, categories, fetchEntries, fetchCategories } = useJournalStore();
  const { vaccinations, fetchVaccinations, getOverdueVaccinations, getUpcomingVaccinations } = useVaccinationsStore();
  
  useEffect(() => {
    if (user) {
      fetchHorses();
      fetchEntries();
      fetchCategories();
      fetchVaccinations();
    }
  }, [user]);
  
  // Calculate statistics
  const stats = useMemo(() => {
    // Cost analysis
    const totalCost = entries.reduce((sum, entry) => sum + (entry.cost || 0), 0);
    const avgCostPerEntry = entries.length > 0 ? totalCost / entries.length : 0;
    
    // Category breakdown
    const categoryStats = categories.map(category => {
      const categoryEntries = entries.filter(e => e.category_id === category._id);
      const categoryTotal = categoryEntries.reduce((sum, e) => sum + (e.cost || 0), 0);
      return {
        name: category.name,
        count: categoryEntries.length,
        total: categoryTotal,
        color: category.color_code
      };
    }).sort((a, b) => b.count - a.count);
    
    // Horse activity
    const horseActivity = horses.map(horse => {
      const horseEntries = entries.filter(e => e.horse_id === horse._id);
      const horseVaccinations = vaccinations.filter(v => v.horse_id === horse._id);
      return {
        name: horse.name,
        entryCount: horseEntries.length,
        vaccinationCount: horseVaccinations.length,
        lastActivity: horseEntries.length > 0 
          ? format(new Date(horseEntries[horseEntries.length - 1].entry_date), 'P', { locale: sv })
          : 'Ingen aktivitet'
      };
    }).sort((a, b) => b.entryCount - a.entryCount);
    
    // Vaccination stats
    const overdueCount = getOverdueVaccinations().length;
    const upcomingCount = getUpcomingVaccinations().length;
    const completedCount = vaccinations.length - overdueCount;
    
    // Monthly trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const monthlyData = Array.from({ length: 6 }, (_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - i));
      const monthStr = format(date, 'MMM', { locale: sv });
      
      const monthEntries = entries.filter(e => {
        const entryDate = new Date(e.entry_date);
        return entryDate.getMonth() === date.getMonth() && 
               entryDate.getFullYear() === date.getFullYear();
      });
      
      return {
        month: monthStr,
        count: monthEntries.length,
        cost: monthEntries.reduce((sum, e) => sum + (e.cost || 0), 0)
      };
    });
    
    return {
      totalCost,
      avgCostPerEntry,
      categoryStats,
      horseActivity,
      overdueCount,
      upcomingCount,
      completedCount,
      monthlyData
    };
  }, [horses, entries, categories, vaccinations, getOverdueVaccinations, getUpcomingVaccinations]);
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 to-emerald-50/30 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/dashboard')}
            className="rounded-full hover:bg-emerald-100"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-stone-800">Statistik & Analys</h1>
            <p className="text-stone-600 mt-1">Insikter i din hästhantering</p>
          </div>
        </div>
        
        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="border-emerald-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-stone-600">Totalt spenderat</p>
                  <p className="text-2xl font-bold text-stone-800">{stats.totalCost.toFixed(2)} kr</p>
                </div>
                <DollarSign className="w-8 h-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-emerald-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-stone-600">Journalanteckningar</p>
                  <p className="text-2xl font-bold text-stone-800">{entries.length}</p>
                </div>
                <Calendar className="w-8 h-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-emerald-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-stone-600">Snitt kostnad/anteckning</p>
                  <p className="text-2xl font-bold text-stone-800">{stats.avgCostPerEntry.toFixed(2)} kr</p>
                </div>
                <TrendingUp className="w-8 h-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-emerald-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-stone-600">Försenade vaccinationer</p>
                  <p className="text-2xl font-bold text-red-600">{stats.overdueCount}</p>
                </div>
                <AlertTriangle className="w-8 h-8 text-red-600" />
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Category Breakdown */}
          <Card className="border-emerald-200">
            <CardHeader>
              <CardTitle>Kategorifördelning</CardTitle>
              <CardDescription>Journalanteckningar per kategori</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {stats.categoryStats.map((cat, idx) => (
                  <div key={idx}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="text-sm font-medium text-stone-800">{cat.name}</span>
                      </div>
                      <span className="text-sm text-stone-600">{cat.count} anteckningar</span>
                    </div>
                    <div className="w-full bg-stone-200 rounded-full h-2">
                      <div
                        className="h-2 rounded-full transition-all"
                        style={{
                          width: `${(cat.count / entries.length) * 100}%`,
                          backgroundColor: cat.color
                        }}
                      />
                    </div>
                    <p className="text-xs text-stone-600 mt-1">Totalt: {cat.total.toFixed(2)} kr</p>
                  </div>
                ))}
                {stats.categoryStats.length === 0 && (
                  <p className="text-sm text-stone-600 text-center py-8">Ingen kategoridata tillgänglig</p>
                )}
              </div>
            </CardContent>
          </Card>
          
          {/* Monthly Trend */}
          <Card className="border-emerald-200">
            <CardHeader>
              <CardTitle>Månatlig aktivitet</CardTitle>
              <CardDescription>Trend senaste 6 månaderna</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {stats.monthlyData.map((month, idx) => (
                  <div key={idx}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-stone-800">{month.month}</span>
                      <div className="text-right">
                        <span className="text-sm text-stone-800">{month.count} anteckningar</span>
                        <p className="text-xs text-stone-600">{month.cost.toFixed(2)} kr</p>
                      </div>
                    </div>
                    <div className="w-full bg-stone-200 rounded-full h-2">
                      <div
                        className="h-2 rounded-full bg-emerald-600 transition-all"
                        style={{
                          width: `${Math.max((month.count / Math.max(...stats.monthlyData.map(m => m.count))) * 100, 5)}%`
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Horse Activity & Vaccination Status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Horse Activity */}
          <Card className="border-emerald-200">
            <CardHeader>
              <CardTitle>Hästaktivitet</CardTitle>
              <CardDescription>Aktivitetsöversikt per häst</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {stats.horseActivity.map((horse, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-stone-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <PawPrint className="w-5 h-5 text-emerald-600" />
                      <div>
                        <p className="font-medium text-stone-800">{horse.name}</p>
                        <p className="text-xs text-stone-600">Senast: {horse.lastActivity}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-stone-800">{horse.entryCount} anteckningar</p>
                      <p className="text-xs text-stone-600">{horse.vaccinationCount} vaccinationer</p>
                    </div>
                  </div>
                ))}
                {stats.horseActivity.length === 0 && (
                  <p className="text-sm text-stone-600 text-center py-8">Ingen hästdata tillgänglig</p>
                )}
              </div>
            </CardContent>
          </Card>
          
          {/* Vaccination Status */}
          <Card className="border-emerald-200">
            <CardHeader>
              <CardTitle>Vaccinationsstatus</CardTitle>
              <CardDescription>Aktuell vaccinationsspårning</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div>
                    <p className="font-semibold text-red-800">Försenade</p>
                    <p className="text-xs text-red-600">Kräver omedelbar uppmärksamhet</p>
                  </div>
                  <p className="text-3xl font-bold text-red-600">{stats.overdueCount}</p>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <div>
                    <p className="font-semibold text-amber-800">Kommande</p>
                    <p className="text-xs text-amber-600">Förfaller inom 14 dagar</p>
                  </div>
                  <p className="text-3xl font-bold text-amber-600">{stats.upcomingCount}</p>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                  <div>
                    <p className="font-semibold text-emerald-800">Slutförda</p>
                    <p className="text-xs text-emerald-600">Uppdaterade</p>
                  </div>
                  <p className="text-3xl font-bold text-emerald-600">{stats.completedCount}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
