import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus, Shield, Mail, Trash2, Edit } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { useUsersStore, type UserProfile } from '@/store/users-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { AddUserDialog } from '@/components/AddUserDialog';

export function UsersPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { users, loading, currentUserProfile, fetchUsers, fetchCurrentUserProfile, updateUserProfile, deleteUserProfile } = useUsersStore();
  const { toast } = useToast();
  
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<'admin' | 'user'>('user');
  const [editStatus, setEditStatus] = useState<'active' | 'inactive'>('active');
  
  useEffect(() => {
    if (user) {
      fetchCurrentUserProfile(user.uid);
      fetchUsers();
    }
  }, [user]);
  
  // Redirect if not admin
  useEffect(() => {
    if (currentUserProfile && currentUserProfile.role !== 'admin') {
      toast({
        title: "Åtkomst nekad",
        description: "Du har inte behörighet att komma åt den här sidan.",
        variant: "destructive"
      });
      navigate('/dashboard');
    }
  }, [currentUserProfile, navigate]);
  
  const handleEdit = (user: UserProfile) => {
    setSelectedUser(user);
    setEditName(user.name);
    setEditRole(user.role);
    setEditStatus(user.status);
    setEditDialogOpen(true);
  };
  
  const handleSaveEdit = async () => {
    if (!selectedUser || !user) return;
    
    try {
      await updateUserProfile(user.uid, selectedUser._id, {
        name: editName,
        role: editRole,
        status: editStatus
      });
      
      toast({
        title: "Användare uppdaterad",
        description: "Användarprofilen har uppdaterats framgångsrikt."
      });
      setEditDialogOpen(false);
    } catch (error) {
      toast({
        title: "Uppdatering misslyckades",
        description: "Kunde inte uppdatera användare. Försök igen.",
        variant: "destructive"
      });
    }
  };
  
  const handleDelete = (user: UserProfile) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };
  
  const handleConfirmDelete = async () => {
    if (!selectedUser || !user) return;
    
    try {
      await deleteUserProfile(user.uid, selectedUser._id);
      
      toast({
        title: "Användare raderad",
        description: "Användaren har tagits bort från systemet."
      });
      setDeleteDialogOpen(false);
    } catch (error) {
      toast({
        title: "Radering misslyckades",
        description: "Kunde inte radera användare. Försök igen.",
        variant: "destructive"
      });
    }
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 to-emerald-50/30 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/dashboard')}
              className="rounded-full hover:bg-emerald-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-stone-800">Användarhantering</h1>
              <p className="text-stone-600 mt-1">Hantera användarkonton och behörigheter</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <AddUserDialog />
            
            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
              <Shield className="w-3 h-3 mr-1" />
              Endast admin
            </Badge>
          </div>
        </div>
        
        {/* Users List */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-stone-600">Laddar användare...</p>
          </div>
        ) : users.length === 0 ? (
          <Card className="border-emerald-200">
            <CardContent className="py-12 text-center">
              <UserPlus className="w-12 h-12 text-stone-400 mx-auto mb-4" />
              <p className="text-stone-600">Inga användare hittades</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {users.map((userProfile) => (
              <Card key={userProfile._id} className="border-emerald-200 hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-semibold text-lg">
                        {userProfile.name.charAt(0).toUpperCase()}
                      </div>
                      
                      <div>
                        <h3 className="font-semibold text-stone-800">{userProfile.name}</h3>
                        <div className="flex items-center gap-2 text-sm text-stone-600 mt-1">
                          <Mail className="w-3 h-3" />
                          {userProfile.email || 'Ingen e-post'}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <Badge 
                        variant={userProfile.role === 'admin' ? 'default' : 'outline'}
                        className={userProfile.role === 'admin' ? 'bg-amber-600' : 'border-emerald-300'}
                      >
                        <Shield className="w-3 h-3 mr-1" />
                        {userProfile.role === 'admin' ? 'admin' : 'användare'}
                      </Badge>
                      
                      <Badge 
                        variant={userProfile.status === 'active' ? 'default' : 'secondary'}
                        className={userProfile.status === 'active' ? 'bg-emerald-600' : ''}
                      >
                        {userProfile.status === 'active' ? 'aktiv' : 'inaktiv'}
                      </Badge>
                      
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(userProfile)}
                        className="hover:bg-emerald-100"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      
                      {userProfile._uid !== user?.uid && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(userProfile)}
                          className="hover:bg-red-100 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        
        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Redigera användare</DialogTitle>
              <DialogDescription>Uppdatera användarprofil och behörigheter</DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Namn</Label>
                <Input
                  id="edit-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Användarnamn"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-role">Roll</Label>
                <Select value={editRole} onValueChange={(value: 'admin' | 'user') => setEditRole(value)}>
                  <SelectTrigger id="edit-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">Användare</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-status">Status</Label>
                <Select value={editStatus} onValueChange={(value: 'active' | 'inactive') => setEditStatus(value)}>
                  <SelectTrigger id="edit-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Aktiv</SelectItem>
                    <SelectItem value="inactive">Inaktiv</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Avbryt
              </Button>
              <Button onClick={handleSaveEdit} className="bg-emerald-700 hover:bg-emerald-800">
                Spara ändringar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        {/* Delete Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Radera användare</DialogTitle>
              <DialogDescription>
                Är du säker på att du vill radera {selectedUser?.name}? Denna åtgärd kan inte ångras.
              </DialogDescription>
            </DialogHeader>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                Avbryt
              </Button>
              <Button variant="destructive" onClick={handleConfirmDelete}>
                Radera användare
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
