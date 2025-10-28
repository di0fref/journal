import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AddCategoryDialog } from '@/components/AddCategoryDialog';
import { useJournalStore } from '@/store/journal-store';
import { Plus, Tag, ArrowLeft, Edit2, Check, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function CategoriesPage() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const { categories, fetchCategories, updateCategory, getEntriesByHorse } = useJournalStore();
  const { entries } = useJournalStore();
  const { toast } = useToast();

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const startEditing = (category: typeof categories[0]) => {
    setEditingId(category._id);
    setEditName(category.name);
    setEditDescription(category.description);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditName('');
    setEditDescription('');
  };

  const saveEditing = async () => {
    if (!editingId) return;

    const category = categories.find(c => c._id === editingId);
    if (!category) return;

    try {
      await updateCategory(editingId, category._uid, {
        name: editName,
        description: editDescription
      });

      toast({
        title: 'Kategori uppdaterad',
        description: 'Kategorin har uppdaterats framgångsrikt.'
      });

      cancelEditing();
    } catch (error) {
      toast({
        title: 'Fel',
        description: 'Kunde inte uppdatera kategori. Försök igen.',
        variant: 'destructive'
      });
    }
  };

  const getCategoryUsageCount = (categoryId: string) => {
    return entries.filter(e => e.category_id === categoryId).length;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-sage/5 to-background">
      <div className="container max-w-5xl mx-auto px-4 py-8">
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
                Journalkategorier
              </h1>
              <p className="text-muted-foreground">
                Hantera kategorier för att organisera journalanteckningar
              </p>
            </div>
            <Button onClick={() => setIsAddDialogOpen(true)} size="lg">
              <Plus className="w-5 h-5 mr-2" />
              Ny kategori
            </Button>
          </div>
        </div>

        {/* Categories List */}
        {categories.length === 0 ? (
          <Card className="p-12 text-center bg-card/50 backdrop-blur-sm">
            <Tag className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-xl font-display font-semibold mb-2">Inga kategorier än</h3>
            <p className="text-muted-foreground mb-6">
              Skapa kategorier för att organisera dina journalanteckningar efter typ av vård eller aktivitet
            </p>
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Lägg till första kategori
            </Button>
          </Card>
        ) : (
          <div className="space-y-4">
            {categories.map(category => {
              const usageCount = getCategoryUsageCount(category._id);
              const isEditing = editingId === category._id;

              return (
                <Card 
                  key={category._id}
                  className="p-6 bg-card/80 backdrop-blur-sm border-l-4 hover:shadow-lg transition-all"
                  style={{ borderLeftColor: category.color_code }}
                >
                  {isEditing ? (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor={`name-${category._id}`}>Kategorinamn</Label>
                        <Input
                          id={`name-${category._id}`}
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`desc-${category._id}`}>Beskrivning</Label>
                        <Textarea
                          id={`desc-${category._id}`}
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          rows={2}
                        />
                      </div>

                      <div className="flex gap-2">
                        <Button onClick={saveEditing} size="sm">
                          <Check className="w-4 h-4 mr-2" />
                          Spara
                        </Button>
                        <Button onClick={cancelEditing} variant="outline" size="sm">
                          <X className="w-4 h-4 mr-2" />
                          Avbryt
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div 
                            className="w-4 h-4 rounded-full flex-shrink-0" 
                            style={{ backgroundColor: category.color_code }}
                          />
                          <h3 className="text-xl font-display font-semibold text-foreground">
                            {category.name}
                          </h3>
                        </div>
                        
                        <p className="text-muted-foreground mb-3">
                          {category.description}
                        </p>

                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>
                            <span className="font-medium text-foreground">{usageCount}</span> anteckningar
                          </span>
                        </div>
                      </div>

                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => startEditing(category)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        {/* Info Note */}
        <Card className="mt-6 p-4 bg-sage/10 border-sage/20">
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">Obs:</strong> Kategorier kan inte raderas för att bevara dataintegritet. 
            Du kan redigera kategorinamn och beskrivningar för att återanvända dem.
          </p>
        </Card>
      </div>

      <AddCategoryDialog 
        open={isAddDialogOpen} 
        onOpenChange={setIsAddDialogOpen}
      />
    </div>
  );
}
