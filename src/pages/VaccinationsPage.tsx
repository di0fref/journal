import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVaccinationsStore } from '@/store/vaccinations-store';
import { useHorsesStore } from '@/store/horses-store';
import { AddVaccinationDialog } from '@/components/AddVaccinationDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Clock,
  FileText,
  Search,
  Syringe,
  Trash2,
  User,
} from 'lucide-react';
import { format, differenceInDays, isPast, isFuture } from 'date-fns';
import { sv } from 'date-fns/locale';

export function VaccinationsPage() {
  const navigate = useNavigate();
  const { vaccinations, loading, fetchVaccinations, deleteVaccination, getOverdueVaccinations, getUpcomingVaccinations } = useVaccinationsStore();
  const { horses, fetchHorses } = useHorsesStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedHorse, setSelectedHorse] = useState<string>('all');
  const [filterType, setFilterType] = useState<'all' | 'overdue' | 'upcoming'>('all');

  useEffect(() => {
    fetchVaccinations();
    fetchHorses();
  }, [fetchVaccinations, fetchHorses]);

  const getHorseName = (horseId: string) => {
    const horse = horses.find((h) => h._id === horseId);
    return horse?.name || 'Okänd häst';
  };

  const getVaccinationStatus = (nextDate: string) => {
    const next = new Date(nextDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    next.setHours(0, 0, 0, 0);

    if (isPast(next)) {
      const daysOverdue = Math.abs(differenceInDays(next, today));
      return {
        type: 'overdue' as const,
        label: 'Försenad',
        daysMessage: `${daysOverdue} dag${daysOverdue !== 1 ? 'ar' : ''} försenad`,
        variant: 'destructive' as const,
      };
    }

    if (isFuture(next)) {
      const daysUntil = differenceInDays(next, today);
      if (daysUntil <= 14) {
        return {
          type: 'upcoming' as const,
          label: 'Snart förfallen',
          daysMessage: `${daysUntil} dag${daysUntil !== 1 ? 'ar' : ''} kvar`,
          variant: 'default' as const,
        };
      }
      return {
        type: 'scheduled' as const,
        label: 'Schemalagd',
        daysMessage: `${daysUntil} dagar kvar`,
        variant: 'secondary' as const,
      };
    }

    return {
      type: 'due' as const,
      label: 'Förfaller idag',
      daysMessage: 'Förfaller idag',
      variant: 'default' as const,
    };
  };

  const filteredVaccinations = vaccinations
    .filter((vacc) => {
      // Search filter
      const matchesSearch =
        vacc.vaccine_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        getHorseName(vacc.horse_id).toLowerCase().includes(searchTerm.toLowerCase());

      // Horse filter
      const matchesHorse =
        selectedHorse === 'all' || vacc.horse_id === selectedHorse;

      // Status filter
      let matchesStatus = true;
      if (filterType === 'overdue') {
        matchesStatus = getOverdueVaccinations().some((v) => v._id === vacc._id);
      } else if (filterType === 'upcoming') {
        matchesStatus = getUpcomingVaccinations().some((v) => v._id === vacc._id);
      }

      return matchesSearch && matchesHorse && matchesStatus;
    })
    .sort((a, b) => new Date(a.next_date).getTime() - new Date(b.next_date).getTime());

  const handleDelete = async (id: string) => {
    if (confirm('Är du säker på att du vill radera detta vaccinationsregister?')) {
      await deleteVaccination(id);
    }
  };

  const overdueCount = getOverdueVaccinations().length;
  const upcomingCount = getUpcomingVaccinations().length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card/50">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-4 mb-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/dashboard')}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Vaccinationshantering</h1>
              <p className="text-muted-foreground mt-1">
                Spåra vaccinationsscheman och ta emot varningar
              </p>
            </div>
          </div>
          <div className="flex justify-end">
            <AddVaccinationDialog onSuccess={fetchVaccinations} />
          </div>

          {/* Alert Summary */}
          {(overdueCount > 0 || upcomingCount > 0) && (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {overdueCount > 0 && (
                <Card className="border-destructive bg-destructive/5">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-destructive/10">
                        <AlertTriangle className="h-5 w-5 text-destructive" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Försenade</p>
                        <p className="text-2xl font-bold text-destructive">{overdueCount}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
              {upcomingCount > 0 && (
                <Card className="border-primary bg-primary/5">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <Clock className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Snart förfallna (14 dagar)</p>
                        <p className="text-2xl font-bold text-primary">{upcomingCount}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Sök vaccinationer eller hästar..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={selectedHorse} onValueChange={setSelectedHorse}>
            <SelectTrigger className="sm:w-[200px]">
              <SelectValue placeholder="Filtrera efter häst" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alla hästar</SelectItem>
              {horses.map((horse) => (
                <SelectItem key={horse._id} value={horse._id}>
                  {horse.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterType} onValueChange={(v) => setFilterType(v as any)}>
            <SelectTrigger className="sm:w-[200px]">
              <SelectValue placeholder="Filtrera efter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alla statusar</SelectItem>
              <SelectItem value="overdue">Endast försenade</SelectItem>
              <SelectItem value="upcoming">Snart förfallna (14 dagar)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Vaccination List */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Laddar vaccinationer...</p>
          </div>
        ) : filteredVaccinations.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Syringe className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Inga vaccinationer hittades</h3>
              <p className="text-muted-foreground mb-4">
                Börja spåra vaccinationer för dina hästar
              </p>
              <AddVaccinationDialog onSuccess={fetchVaccinations} />
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredVaccinations.map((vaccination) => {
              const status = getVaccinationStatus(vaccination.next_date);
              return (
                <Card
                  key={vaccination._id}
                  className={`transition-all hover:shadow-md ${
                    status.type === 'overdue' ? 'border-destructive' : ''
                  }`}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <CardTitle className="text-xl">
                            {vaccination.vaccine_name}
                          </CardTitle>
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </div>
                        <CardDescription className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {getHorseName(vaccination.horse_id)}
                        </CardDescription>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(vaccination._id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Given
                        </p>
                        <p className="font-medium">
                          {format(new Date(vaccination.vaccination_date), 'PPP', { locale: sv })}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Nästa förfallodatum
                        </p>
                        <p className="font-medium">
                          {format(new Date(vaccination.next_date), 'PPP', { locale: sv })}
                        </p>
                        <p className="text-sm text-muted-foreground">{status.daysMessage}</p>
                      </div>
                    </div>

                    {vaccination.veterinarian && (
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">Veterinär</p>
                        <p className="font-medium">{vaccination.veterinarian}</p>
                      </div>
                    )}

                    {vaccination.notes && (
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <FileText className="h-3 w-3" />
                          Anteckningar
                        </p>
                        <p className="text-sm">{vaccination.notes}</p>
                      </div>
                    )}

                    {vaccination.certificate_url && (
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">Intyg</p>
                        <img
                          src={vaccination.certificate_url}
                          alt="Vaccinationsintyg"
                          className="w-full max-w-md rounded-lg border border-border"
                          onError={(e) => {
                            e.currentTarget.src =
                              'https://images.unsplash.com/photo-1516259762381-22954d7d3ad2?w=800&h=600&fit=crop';
                          }}
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
