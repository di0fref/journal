import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSuppliersStore } from '@/store/suppliers-store';
import { useAuthStore } from '@/store/auth-store';
import { AddSupplierDialog } from '@/components/AddSupplierDialog';
import { EditSupplierDialog } from '@/components/EditSupplierDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { ArrowLeft, Building2, User, Mail, Phone, MapPin, Trash2, FileText } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';

function SuppliersPage() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { toast } = useToast();
  const { user } = useAuthStore();
  const { suppliers, fetchSuppliers, deleteSupplier, loading, error } = useSuppliersStore();

  useEffect(() => {
    if (user) {
      fetchSuppliers();
    }
  }, [user, fetchSuppliers]);

  const handleDeleteSupplier = async (supplierId: string, supplierName: string) => {
    try {
      await deleteSupplier(supplierId);
      
      toast({
        title: 'Leverantör raderad',
        description: `${supplierName} har raderats från systemet`,
      });
    } catch (error) {
      toast({
        title: 'Fel',
        description: error instanceof Error ? error.message : 'Kunde inte radera leverantör',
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
                  <Building2 className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">Leverantörer</h1>
                  <p className="text-sm text-muted-foreground">Hantera leverantörskontakter</p>
                </div>
              </div>
            </div>
            <AddSupplierDialog />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {error && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 mb-6">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}
        
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : suppliers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Building2 className="w-16 h-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Inga leverantörer än</h3>
            <p className="text-sm text-muted-foreground mb-6 max-w-md">
              Lägg till dina leverantörskontakter för att snabbt kunna välja dem när du skapar leveranser
            </p>
            <AddSupplierDialog />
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
                        <th className="text-left p-4 font-semibold text-sm">Kontaktperson</th>
                        <th className="text-left p-4 font-semibold text-sm">Telefon</th>
                        <th className="text-left p-4 font-semibold text-sm">E-post</th>
                        <th className="text-left p-4 font-semibold text-sm">Adress</th>
                        <th className="text-center p-4 font-semibold text-sm">Åtgärder</th>
                      </tr>
                    </thead>
                    <tbody>
                      {suppliers.map((supplier) => (
                        <tr
                          key={supplier._id}
                          className="border-b border-border/50 hover:bg-muted/50 transition-colors"
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <Building2 className="w-4 h-4 text-primary" />
                              <div>
                                <div className="font-medium">{supplier.name}</div>
                                {supplier.notes && (
                                  <div className="text-xs text-muted-foreground truncate max-w-xs">
                                    {supplier.notes}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-sm">
                            {supplier.contact_person ? (
                              <div className="flex items-center gap-2">
                                <User className="w-3 h-3 text-muted-foreground" />
                                {supplier.contact_person}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="p-4 text-sm">
                            {supplier.phone ? (
                              <a
                                href={`tel:${supplier.phone}`}
                                className="flex items-center gap-2 text-primary hover:underline"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Phone className="w-3 h-3" />
                                {supplier.phone}
                              </a>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="p-4 text-sm">
                            {supplier.email ? (
                              <a
                                href={`mailto:${supplier.email}`}
                                className="flex items-center gap-2 text-primary hover:underline"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Mail className="w-3 h-3" />
                                {supplier.email}
                              </a>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="p-4 text-sm">
                            {supplier.address ? (
                              <div className="flex items-center gap-2">
                                <MapPin className="w-3 h-3 text-muted-foreground" />
                                <span className="truncate max-w-xs">{supplier.address}</span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-center gap-2">
                              <EditSupplierDialog supplier={supplier} />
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
                                      Detta kommer att permanent radera leverantören <strong>{supplier.name}</strong>.
                                      Befintliga leveranser kommer inte att påverkas.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Avbryt</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteSupplier(supplier._id, supplier.name)}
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
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Mobile Card View */}
            {isMobile && (
              <div className="grid gap-4">
                {suppliers.map((supplier) => (
                  <Card
                    key={supplier._id}
                    className="border-border/50 hover:shadow-lg transition-all"
                  >
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-primary" />
                            <h3 className="font-semibold">{supplier.name}</h3>
                          </div>
                          {supplier.notes && (
                            <div className="flex items-start gap-2 text-sm text-muted-foreground">
                              <FileText className="w-3 h-3 mt-0.5 shrink-0" />
                              <p className="line-clamp-2">{supplier.notes}</p>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <EditSupplierDialog supplier={supplier} />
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
                                  Detta kommer att permanent radera leverantören <strong>{supplier.name}</strong>.
                                  Befintliga leveranser kommer inte att påverkas.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Avbryt</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteSupplier(supplier._id, supplier.name)}
                                  className="bg-destructive hover:bg-destructive/90"
                                >
                                  Radera
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-border/50">
                        {supplier.contact_person && (
                          <div className="flex items-center gap-2 text-sm">
                            <User className="w-3 h-3 text-muted-foreground" />
                            <span>{supplier.contact_person}</span>
                          </div>
                        )}
                        {supplier.phone && (
                          <a
                            href={`tel:${supplier.phone}`}
                            className="flex items-center gap-2 text-sm text-primary hover:underline"
                          >
                            <Phone className="w-3 h-3" />
                            {supplier.phone}
                          </a>
                        )}
                        {supplier.email && (
                          <a
                            href={`mailto:${supplier.email}`}
                            className="flex items-center gap-2 text-sm text-primary hover:underline"
                          >
                            <Mail className="w-3 h-3" />
                            {supplier.email}
                          </a>
                        )}
                        {supplier.address && (
                          <div className="flex items-start gap-2 text-sm">
                            <MapPin className="w-3 h-3 text-muted-foreground mt-0.5 shrink-0" />
                            <span>{supplier.address}</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default SuppliersPage;
