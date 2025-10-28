import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useHorsesStore } from '@/store/horses-store';
import { useJournalStore } from '@/store/journal-store';
import { useVaccinationsStore } from '@/store/vaccinations-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AddJournalDialog } from '@/components/AddJournalDialog';
import { AddVaccinationDialog } from '@/components/AddVaccinationDialog';
import { EditHorseDialog } from '@/components/EditHorseDialog';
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
import { ArrowLeft, Calendar, Sparkles, Edit, Trash2, BookOpen, Syringe, Plus, DollarSign, AlertTriangle, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format, isPast, differenceInDays } from 'date-fns';
import { sv } from 'date-fns/locale';
import { exportHorseToPDF } from '@/lib/pdf-export';

export default function HorseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { horses, fetchHorses, deleteHorse, loading } = useHorsesStore();
  const { entries, categories, fetchEntries, fetchCategories, getEntriesByHorse, getCategoryById } = useJournalStore();
  const { fetchByHorse } = useVaccinationsStore();
  const { toast } = useToast();
  const [deleting, setDeleting] = useState(false);
  const [isAddJournalOpen, setIsAddJournalOpen] = useState(false);
  const [isEditHorseOpen, setIsEditHorseOpen] = useState(false);
  const [horseVaccinations, setHorseVaccinations] = useState<any[]>([]);

  const horse = horses.find((h) => h._id === id);
  const horseEntries = id ? getEntriesByHorse(id) : [];

  useEffect(() => {
    if (horses.length === 0) {
      fetchHorses();
    }
    fetchEntries();
    fetchCategories();
  }, [horses.length, fetchHorses, fetchEntries, fetchCategories]);

  useEffect(() => {
    if (id) {
      fetchByHorse(id).then(setHorseVaccinations);
    }
  }, [id, fetchByHorse]);

  if (!horse && !loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-semibold">Häst hittades inte</h2>
          <Button onClick={() => navigate('/horses')}>Tillbaka till hästar</Button>
        </div>
      </div>
    );
  }

  if (!horse) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Laddar...</p>
      </div>
    );
  }

  const calculateAge = (dob: string) => {
    if (!dob) return null;
    const birthDate = new Date(dob);
    const today = new Date();
    const years = today.getFullYear() - birthDate.getFullYear();
    const months = today.getMonth() - birthDate.getMonth();
    
    if (years === 0) {
      return `${months} månader gammal`;
    }
    if (months < 0) {
      return `${years - 1} år, ${12 + months} månader gammal`;
    }
    return `${years} år, ${months} månader gammal`;
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteHorse(horse._id);
      toast({
        title: 'Häst raderad',
        description: `${horse.name} har tagits bort från ditt stall`
      });
      navigate('/horses');
    } catch (error) {
      toast({
        title: 'Fel',
        description: 'Kunde inte radera häst',
        variant: 'destructive'
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleExportToPDF = async () => {
    try {
      toast({
        title: 'Genererar PDF',
        description: 'Skapar ditt hästprofildokument...'
      });
      
      await exportHorseToPDF(horse, horseEntries, horseVaccinations, categories);
      
      toast({
        title: 'PDF nedladdad',
        description: `${horse.name}s profil har sparats i dina nedladdningar`
      });
    } catch (error) {
      console.error('PDF Export Error:', error);
      toast({
        title: 'Export misslyckades',
        description: 'Kunde inte generera PDF-dokument',
        variant: 'destructive'
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={() => navigate('/horses')}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Tillbaka till hästar
            </Button>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                className="gap-2"
                onClick={handleExportToPDF}
              >
                <Download className="h-4 w-4" />
                Exportera PDF
              </Button>
              <Button 
                variant="outline" 
                className="gap-2"
                onClick={() => setIsEditHorseOpen(true)}
              >
                <Edit className="h-4 w-4" />
                Redigera
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="gap-2">
                    <Trash2 className="h-4 w-4" />
                    Radera
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Radera {horse.name}?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Denna åtgärd kan inte ångras. Detta kommer permanent radera hästprofilen
                      och alla tillhörande journalanteckningar och vaccinationsregister.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Avbryt</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      disabled={deleting}
                      className="bg-destructive text-destructive-foreground"
                    >
                      {deleting ? 'Raderar...' : 'Radera'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="container mx-auto px-4 py-8 space-y-8">
        {/* Profile Section */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Image */}
          <div className="md:col-span-1">
            <div className="aspect-[3/4] bg-muted rounded-lg overflow-hidden">
              {horse.image_url ? (
                <img
                  src={horse.image_url}
                  alt={horse.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = `https://images.unsplash.com/photo-1553284965-83fd3e82fa5a?w=800&h=1000&fit=crop`;
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Sparkles className="h-16 w-16 text-muted-foreground/30" />
                </div>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="md:col-span-2 space-y-6">
            <div>
              <h1 className="text-4xl font-bold mb-2">{horse.name}</h1>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{horse.sex}</Badge>
                <Badge variant="outline">{horse.current_status}</Badge>
                {horse.breed && <Badge variant="outline">{horse.breed}</Badge>}
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Grundläggande information</CardTitle>
              </CardHeader>
              <CardContent className="grid sm:grid-cols-2 gap-4">
                {horse.date_of_birth && (
                  <div>
                    <p className="text-sm text-muted-foreground">Födelsedatum</p>
                    <p className="font-medium flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      {format(new Date(horse.date_of_birth), 'P', { locale: sv })}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {calculateAge(horse.date_of_birth)}
                    </p>
                  </div>
                )}
                {horse.color && (
                  <div>
                    <p className="text-sm text-muted-foreground">Färg</p>
                    <p className="font-medium">{horse.color}</p>
                  </div>
                )}
                {horse.father && (
                  <div>
                    <p className="text-sm text-muted-foreground">Fader</p>
                    <p className="font-medium">{horse.father}</p>
                  </div>
                )}
                {horse.mother && (
                  <div>
                    <p className="text-sm text-muted-foreground">Moder</p>
                    <p className="font-medium">{horse.mother}</p>
                  </div>
                )}
                {horse.registration_number && (
                  <div>
                    <p className="text-sm text-muted-foreground">Registreringsnummer</p>
                    <p className="font-medium">{horse.registration_number}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Journal Entries Section */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Senaste journalanteckningar
            </CardTitle>
            <Button onClick={() => setIsAddJournalOpen(true)} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Lägg till anteckning
            </Button>
          </CardHeader>
          <CardContent>
            {horseEntries.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>Inga journalanteckningar än för {horse.name}</p>
                <Button 
                  variant="link" 
                  onClick={() => setIsAddJournalOpen(true)}
                  className="mt-2"
                >
                  Lägg till din första anteckning
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {horseEntries.slice(0, 5).map(entry => {
                  const category = getCategoryById(entry.category_id);
                  return (
                    <div 
                      key={entry._id}
                      className="border-l-4 pl-4 py-2"
                      style={{ borderLeftColor: category?.color_code || '#2d5016' }}
                    >
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="text-sm text-muted-foreground">
                          {format(new Date(entry.entry_date), 'PPP', { locale: sv })}
                        </span>
                        {category && (
                          <Badge 
                            className="text-white text-xs"
                            style={{ backgroundColor: category.color_code }}
                          >
                            {category.name}
                          </Badge>
                        )}
                        {entry.cost !== undefined && entry.cost > 0 && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />
                            {entry.cost.toFixed(2)} kr
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-foreground/90 line-clamp-2">{entry.notes}</p>
                    </div>
                  );
                })}
                {horseEntries.length > 5 && (
                  <Button 
                    variant="link" 
                    onClick={() => navigate('/journal')}
                    className="w-full"
                  >
                    Visa alla {horseEntries.length} anteckningar
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Vaccinations Section */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Syringe className="h-5 w-5" />
              Vaccinationsregister
            </CardTitle>
            <AddVaccinationDialog 
              defaultHorseId={id} 
              onSuccess={() => id && fetchByHorse(id).then(setHorseVaccinations)} 
            />
          </CardHeader>
          <CardContent>
            {horseVaccinations.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Syringe className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>Inga vaccinationsregister än för {horse.name}</p>
                <p className="text-sm mt-1">Spåra vaccinationer för att hålla dig i tid</p>
              </div>
            ) : (
              <div className="space-y-4">
                {horseVaccinations.map(vacc => {
                  const nextDate = new Date(vacc.next_date);
                  const isOverdue = isPast(nextDate);
                  const daysUntil = differenceInDays(nextDate, new Date());
                  
                  return (
                    <div 
                      key={vacc._id}
                      className={`p-4 rounded-lg border ${
                        isOverdue ? 'border-destructive bg-destructive/5' : 'border-border'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h4 className="font-semibold">{vacc.vaccine_name}</h4>
                          <p className="text-sm text-muted-foreground">{vacc.veterinarian}</p>
                        </div>
                        {isOverdue ? (
                          <Badge variant="destructive" className="gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Försenad
                          </Badge>
                        ) : daysUntil <= 14 ? (
                          <Badge variant="secondary">Snart förfallen</Badge>
                        ) : (
                          <Badge variant="outline">Schemalagd</Badge>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Senast given</p>
                          <p className="font-medium">{format(new Date(vacc.vaccination_date), 'PPP', { locale: sv })}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Nästa förfallodatum</p>
                          <p className={`font-medium ${isOverdue ? 'text-destructive' : ''}`}>
                            {format(nextDate, 'PPP', { locale: sv })}
                          </p>
                          {isOverdue ? (
                            <p className="text-xs text-destructive">{Math.abs(daysUntil)} dagar försenad</p>
                          ) : (
                            <p className="text-xs text-muted-foreground">{daysUntil} dagar kvar</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <Button 
                  variant="outline" 
                  onClick={() => navigate('/vaccinations')}
                  className="w-full"
                >
                  Visa alla vaccinationsregister
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <AddJournalDialog 
        open={isAddJournalOpen}
        onOpenChange={setIsAddJournalOpen}
        preselectedHorseId={id}
      />

      {horse && (
        <EditHorseDialog 
          horse={horse}
          open={isEditHorseOpen}
          onOpenChange={setIsEditHorseOpen}
        />
      )}
    </div>
  );
}
