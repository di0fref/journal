import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AddJournalDialog } from '@/components/AddJournalDialog';
import { useJournalStore } from '@/store/journal-store';
import { useHorsesStore } from '@/store/horses-store';
import { Plus, BookOpen, Search, Filter, Calendar, DollarSign, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import { sv } from 'date-fns/locale';

export default function JournalPage() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterHorse, setFilterHorse] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const { entries, categories, isLoading, fetchEntries, fetchCategories, getCategoryById } = useJournalStore();
  const { horses, fetchHorses } = useHorsesStore();

  useEffect(() => {
    fetchEntries();
    fetchCategories();
    fetchHorses();
  }, [fetchEntries, fetchCategories, fetchHorses]);

  // Filter entries
  const filteredEntries = entries.filter(entry => {
    const matchesSearch = entry.notes.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesHorse = filterHorse === 'all' || entry.horse_id === filterHorse;
    const matchesCategory = filterCategory === 'all' || entry.category_id === filterCategory;
    return matchesSearch && matchesHorse && matchesCategory;
  });

  const getHorseName = (horseId: string) => {
    return horses.find(h => h._id === horseId)?.name || 'Okänd häst';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-sage/5 to-background flex items-center justify-center">
        <div className="text-center">
          <BookOpen className="w-12 h-12 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Laddar journalanteckningar...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-sage/5 to-background">
      <div className="container max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link to="/dashboard">
            <Button variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Tillbaka till instrumentpanelen
            </Button>
          </Link>
          
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-display font-bold text-primary mb-2">
                Journalanteckningar
              </h1>
              <p className="text-muted-foreground">
                Spåra daglig vård, observationer och aktiviteter för alla hästar
              </p>
            </div>
            <Button onClick={() => setIsAddDialogOpen(true)} size="lg">
              <Plus className="w-5 h-5 mr-2" />
              Ny anteckning
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card className="p-6 mb-6 bg-card/80 backdrop-blur-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Sök anteckningar..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={filterHorse} onValueChange={setFilterHorse}>
              <SelectTrigger>
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  <SelectValue placeholder="Alla hästar" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alla hästar</SelectItem>
                {horses.map(horse => (
                  <SelectItem key={horse._id} value={horse._id}>
                    {horse.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger>
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  <SelectValue placeholder="Alla kategorier" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alla kategorier</SelectItem>
                {categories.map(category => (
                  <SelectItem key={category._id} value={category._id}>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: category.color_code }}
                      />
                      {category.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Entries List */}
        {filteredEntries.length === 0 ? (
          <Card className="p-12 text-center bg-card/50 backdrop-blur-sm">
            <BookOpen className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-xl font-display font-semibold mb-2">
              {entries.length === 0 ? 'Inga anteckningar än' : 'Inga matchande anteckningar'}
            </h3>
            <p className="text-muted-foreground mb-6">
              {entries.length === 0 
                ? 'Börja registrera dina hästskötselaktiviteter och observationer'
                : 'Försök justera dina filter eller sökfråga'
              }
            </p>
            {entries.length === 0 && (
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Lägg till första anteckning
              </Button>
            )}
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredEntries.map(entry => {
              const category = getCategoryById(entry.category_id);
              const horseName = getHorseName(entry.horse_id);

              return (
                <Card 
                  key={entry._id}
                  className="p-6 hover:shadow-lg transition-all bg-card/80 backdrop-blur-sm border-l-4"
                  style={{ borderLeftColor: category?.color_code || '#2d5016' }}
                >
                  <div className="flex flex-col md:flex-row md:items-start gap-4">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-3 mb-3">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="w-4 h-4" />
                          {format(new Date(entry.entry_date), 'PPP', { locale: sv })}
                        </div>
                        
                        {category && (
                          <div 
                            className="px-3 py-1 rounded-full text-xs font-medium text-white"
                            style={{ backgroundColor: category.color_code }}
                          >
                            {category.name}
                          </div>
                        )}
                        
                        <Link 
                          to={`/horses/${entry.horse_id}`}
                          className="text-sm font-medium text-primary hover:underline"
                        >
                          {horseName}
                        </Link>
                      </div>

                      <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                        {entry.notes}
                      </p>

                      {entry.cost !== undefined && entry.cost > 0 && (
                        <div className="flex items-center gap-2 mt-4 text-sm text-muted-foreground">
                          <DollarSign className="w-4 h-4" />
                          <span className="font-medium">{entry.cost.toFixed(2)} kr</span>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Stats Footer */}
        {filteredEntries.length > 0 && (
          <Card className="mt-6 p-4 bg-card/50 backdrop-blur-sm">
            <div className="flex flex-wrap justify-center gap-6 text-sm text-muted-foreground">
              <div>
                <span className="font-medium text-foreground">{filteredEntries.length}</span> anteckningar
              </div>
              {filterHorse === 'all' && (
                <div>
                  <span className="font-medium text-foreground">{horses.length}</span> hästar
                </div>
              )}
              <div>
                <span className="font-medium text-foreground">{categories.length}</span> kategorier
              </div>
            </div>
          </Card>
        )}
      </div>

      <AddJournalDialog 
        open={isAddDialogOpen} 
        onOpenChange={setIsAddDialogOpen}
      />
    </div>
  );
}
