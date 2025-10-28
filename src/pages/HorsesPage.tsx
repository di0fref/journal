import { useEffect } from 'react';
import { useHorsesStore } from '@/store/horses-store';
import { HorseCard } from '@/components/HorseCard';
import { AddHorseDialog } from '@/components/AddHorseDialog';
import { Button } from '@/components/ui/button';
import { Sparkles, Loader2, AlertCircle, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { exportAllHorsesToPDF } from '@/lib/pdf-export';
import { useToast } from '@/hooks/use-toast';

export default function HorsesPage() {
  const { horses, loading, error, fetchHorses } = useHorsesStore();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    fetchHorses();
  }, [fetchHorses]);

  const handleExportAll = async () => {
    if (horses.length === 0) {
      toast({
        title: 'Inga hästar att exportera',
        description: 'Lägg till några hästar först innan du exporterar',
        variant: 'destructive'
      });
      return;
    }

    try {
      toast({
        title: 'Genererar PDF',
        description: `Skapar sammanfattning av ${horses.length} hästar...`
      });
      
      await exportAllHorsesToPDF(horses);
      
      toast({
        title: 'PDF nedladdad',
        description: 'Hästregistersammanfattning sparad i nedladdningar'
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

  if (loading && horses.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Laddar ditt stall...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-md">
          <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
          <h2 className="text-xl font-semibold">Kunde inte ladda hästar</h2>
          <p className="text-muted-foreground">{error}</p>
          <Button onClick={() => fetchHorses()}>Försök igen</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Mina hästar</h1>
              <p className="text-sm text-muted-foreground">
                {horses.length} {horses.length === 1 ? 'häst' : 'hästar'} i ditt stall
              </p>
            </div>
            <div className="flex gap-2">
              {horses.length > 0 && (
                <Button
                  variant="outline"
                  onClick={handleExportAll}
                  className="gap-2"
                >
                  <Download className="h-4 w-4" />
                  Exportera alla
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => navigate('/dashboard')}
              >
                Instrumentpanel
              </Button>
              <AddHorseDialog />
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="container mx-auto px-4 py-8">
        {horses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 space-y-6">
            <div className="w-24 h-24 rounded-full bg-muted/50 flex items-center justify-center">
              <Sparkles className="h-12 w-12 text-muted-foreground/40" />
            </div>
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-semibold">Inga hästar än</h2>
              <p className="text-muted-foreground max-w-sm">
                Börja bygga ditt stall genom att lägga till din första hästprofil
              </p>
            </div>
            <AddHorseDialog />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {horses.map((horse) => (
              <HorseCard key={horse._id} horse={horse} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
