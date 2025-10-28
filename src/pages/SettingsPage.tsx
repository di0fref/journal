import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Mail, Shield, Bell, Send, AlertTriangle } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { useUsersStore } from '@/store/users-store';
import { useVaccinationsStore } from '@/store/vaccinations-store';
import { useHorsesStore } from '@/store/horses-store';
import { useAdminSettingsStore, BaleWarningConfig } from '@/store/admin-settings-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { NotificationService } from '@/lib/notification-service';

export function SettingsPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { currentUserProfile, fetchCurrentUserProfile, updateUserProfile } = useUsersStore();
  const { vaccinations, fetchVaccinations } = useVaccinationsStore();
  const { horses, fetchHorses } = useHorsesStore();
  const { getBaleWarningConfig, updateBaleWarningConfig, baleWarningConfig } = useAdminSettingsStore();
  const { toast } = useToast();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [vaccinationAlerts, setVaccinationAlerts] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  
  // Bale warning settings
  const [winterDays, setWinterDays] = useState(7);
  const [summerDays, setSummerDays] = useState(5);
  const [summerStartMonth, setSummerStartMonth] = useState(5);
  const [summerEndMonth, setSummerEndMonth] = useState(9);
  const [savingBaleWarnings, setSavingBaleWarnings] = useState(false);
  
  useEffect(() => {
    if (user) {
      fetchCurrentUserProfile(user.uid);
      fetchVaccinations();
      fetchHorses();
      getBaleWarningConfig(user.uid);
    }
  }, [user]);
  
  useEffect(() => {
    if (currentUserProfile) {
      setName(currentUserProfile.name);
      setEmail(currentUserProfile.email);
    }
  }, [currentUserProfile]);

  useEffect(() => {
    if (baleWarningConfig) {
      setWinterDays(baleWarningConfig.winterDays);
      setSummerDays(baleWarningConfig.summerDays);
      setSummerStartMonth(baleWarningConfig.summerStartMonth);
      setSummerEndMonth(baleWarningConfig.summerEndMonth);
    }
  }, [baleWarningConfig]);
  
  const handleSaveProfile = async () => {
    if (!user || !currentUserProfile) return;
    
    setSaving(true);
    try {
      await updateUserProfile(user.uid, currentUserProfile._id, {
        name,
        email
      });
      
      toast({
        title: "Profil uppdaterad",
        description: "Din profil har sparats framgångsrikt."
      });
    } catch (error) {
      toast({
        title: "Uppdatering misslyckades",
        description: "Kunde inte uppdatera din profil. Försök igen.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestNotification = async () => {
    if (!user || !currentUserProfile || !vaccinationAlerts) {
      toast({
        title: "Kan inte skicka meddelande",
        description: "Aktivera vaccinationsvarningar först.",
        variant: "destructive"
      });
      return;
    }

    setSendingTest(true);
    try {
      // Get upcoming and overdue vaccinations for current user
      const userVaccinations = vaccinations.filter(v => v._uid === user.uid);
      
      if (userVaccinations.length === 0) {
        toast({
          title: "Inga vaccinationer hittades",
          description: "Lägg till några vaccinationsregister för att ta emot meddelanden.",
        });
        setSendingTest(false);
        return;
      }

      const today = new Date();
      const futureDate = new Date();
      futureDate.setDate(today.getDate() + 14);

      let sent = 0;

      for (const vaccination of userVaccinations) {
        const horse = horses.find(h => h._id === vaccination.horse_id);
        if (!horse) continue;

        const nextDate = new Date(vaccination.next_date);
        const daysUntil = Math.ceil((nextDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        try {
          // Send overdue notification
          if (daysUntil < 0) {
            await NotificationService.sendOverdueVaccinationEmail({
              vaccination,
              horse,
              recipientEmail: currentUserProfile.email,
              recipientName: currentUserProfile.name
            });
            sent++;
          }
          // Send upcoming notification (0-14 days)
          else if (daysUntil >= 0 && daysUntil <= 14) {
            await NotificationService.sendUpcomingVaccinationEmail({
              vaccination,
              horse,
              recipientEmail: currentUserProfile.email,
              recipientName: currentUserProfile.name,
              daysUntilDue: daysUntil
            });
            sent++;
          }
        } catch (error) {
          console.error('Failed to send notification:', error);
        }
      }

      if (sent > 0) {
        toast({
          title: "Meddelanden skickade!",
          description: `Skickade ${sent} vaccinationspåminnelse${sent !== 1 ? 'r' : ''} till ${currentUserProfile.email}`
        });
      } else {
        toast({
          title: "Inga meddelanden att skicka",
          description: "Du har inga kommande eller försenade vaccinationer inom de närmaste 14 dagarna."
        });
      }
    } catch (error) {
      toast({
        title: "Misslyckades med att skicka meddelanden",
        description: error instanceof Error ? error.message : "Ett fel uppstod",
        variant: "destructive"
      });
    } finally {
      setSendingTest(false);
    }
  };

  const handleSaveBaleWarnings = async () => {
    if (!user) return;
    
    setSavingBaleWarnings(true);
    try {
      const config: BaleWarningConfig = {
        winterDays,
        summerDays,
        summerStartMonth,
        summerEndMonth
      };

      await updateBaleWarningConfig(user.uid, config);
      
      toast({
        title: "Inställningar sparade",
        description: "Varningströsklar för höbalar har uppdaterats."
      });
    } catch (error) {
      toast({
        title: "Uppdatering misslyckades",
        description: "Kunde inte spara inställningar. Försök igen.",
        variant: "destructive"
      });
    } finally {
      setSavingBaleWarnings(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 to-emerald-50/30 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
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
            <h1 className="text-3xl font-bold text-stone-800">Inställningar</h1>
            <p className="text-stone-600 mt-1">Hantera ditt konto och preferenser</p>
          </div>
        </div>
        
        {/* Profile Settings */}
        <Card className="mb-6 border-emerald-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-emerald-700" />
              <CardTitle>Profilinformation</CardTitle>
            </div>
            <CardDescription>Uppdatera dina personliga uppgifter</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Namn</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ditt namn"
                className="border-emerald-200 focus:border-emerald-500"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email">E-post</Label>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-stone-500" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="din.epost@exempel.se"
                  className="border-emerald-200 focus:border-emerald-500"
                />
              </div>
            </div>
            
            <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <Shield className="w-4 h-4 text-amber-700" />
              <span className="text-sm text-amber-800">
                Roll: <strong className="capitalize">{currentUserProfile?.role || 'användare'}</strong>
              </span>
            </div>
            
            <Button 
              onClick={handleSaveProfile}
              disabled={saving || !name || !email}
              className="w-full bg-emerald-700 hover:bg-emerald-800"
            >
              {saving ? 'Sparar...' : 'Spara ändringar'}
            </Button>
          </CardContent>
        </Card>
        
        {/* Notification Settings */}
        <Card className="border-emerald-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-emerald-700" />
              <CardTitle>Meddelanden</CardTitle>
            </div>
            <CardDescription>Hantera dina meddelandepreferenser</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="email-notifications">E-postmeddelanden</Label>
                <p className="text-sm text-stone-600">Ta emot viktiga uppdateringar via e-post</p>
              </div>
              <Switch
                id="email-notifications"
                checked={emailNotifications}
                onCheckedChange={setEmailNotifications}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="vaccination-alerts">Vaccinationsvarningar</Label>
                <p className="text-sm text-stone-600">Få meddelanden om kommande vaccinationer (14 dagar i förväg)</p>
              </div>
              <Switch
                id="vaccination-alerts"
                checked={vaccinationAlerts}
                onCheckedChange={setVaccinationAlerts}
              />
            </div>

            <div className="pt-4 border-t border-emerald-100">
              <div className="space-y-3">
                <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <Mail className="w-4 h-4 text-blue-700 mt-0.5" />
                  <div className="flex-1 text-sm text-blue-800">
                    <p className="font-medium mb-1">Testa e-postmeddelanden</p>
                    <p className="text-blue-700">
                      Skicka dig själv e-postpåminnelser för alla vaccinationer som förfaller inom de närmaste 14 dagarna.
                      Detta hjälper dig att verifiera att dina e-postinställningar fungerar korrekt.
                    </p>
                  </div>
                </div>
                
                <Button 
                  onClick={handleSendTestNotification}
                  disabled={sendingTest || !vaccinationAlerts}
                  variant="outline"
                  className="w-full border-emerald-300 hover:bg-emerald-50"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {sendingTest ? 'Skickar meddelanden...' : 'Skicka vaccinationspåminnelser nu'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bale Warning Settings */}
        <Card className="mt-6 border-emerald-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-emerald-700" />
              <CardTitle>Varningströsklar för höbalar</CardTitle>
            </div>
            <CardDescription>Konfigurera när du ska få varningar för öppna höbalar</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="winter-days">Vinter (dagar)</Label>
                <Input
                  id="winter-days"
                  type="number"
                  min="1"
                  max="30"
                  value={winterDays}
                  onChange={(e) => setWinterDays(parseInt(e.target.value) || 7)}
                  className="border-emerald-200 focus:border-emerald-500"
                />
                <p className="text-xs text-stone-600">Varna om bal är öppen i mer än detta antal dagar under vintern</p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="summer-days">Sommar (dagar)</Label>
                <Input
                  id="summer-days"
                  type="number"
                  min="1"
                  max="30"
                  value={summerDays}
                  onChange={(e) => setSummerDays(parseInt(e.target.value) || 5)}
                  className="border-emerald-200 focus:border-emerald-500"
                />
                <p className="text-xs text-stone-600">Varna om bal är öppen i mer än detta antal dagar under sommaren</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="summer-start">Sommarstart (månad)</Label>
                <Input
                  id="summer-start"
                  type="number"
                  min="1"
                  max="12"
                  value={summerStartMonth}
                  onChange={(e) => setSummerStartMonth(parseInt(e.target.value) || 5)}
                  className="border-emerald-200 focus:border-emerald-500"
                />
                <p className="text-xs text-stone-600">Månad när sommarsäsongen börjar (1-12)</p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="summer-end">Sommarslut (månad)</Label>
                <Input
                  id="summer-end"
                  type="number"
                  min="1"
                  max="12"
                  value={summerEndMonth}
                  onChange={(e) => setSummerEndMonth(parseInt(e.target.value) || 9)}
                  className="border-emerald-200 focus:border-emerald-500"
                />
                <p className="text-xs text-stone-600">Månad när sommarsäsongen slutar (1-12)</p>
              </div>
            </div>

            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 mt-0.5" />
                <div className="flex-1 text-sm text-amber-800">
                  <p className="font-medium mb-1">Varför olika tröskelvärden?</p>
                  <p>Under sommaren möglar höet snabbare på grund av högre temperaturer och luftfuktighet. Använd kortare trösklar för sommar för att få tidigare varningar.</p>
                </div>
              </div>
            </div>

            <Button 
              onClick={handleSaveBaleWarnings}
              disabled={savingBaleWarnings}
              className="w-full bg-emerald-700 hover:bg-emerald-800"
            >
              {savingBaleWarnings ? 'Sparar...' : 'Spara varningsinställningar'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
