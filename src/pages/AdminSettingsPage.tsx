import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Server, Shield, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { useUsersStore } from '@/store/users-store';
import { useAdminSettingsStore, type SMTPConfig } from '@/store/admin-settings-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

export function AdminSettingsPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { currentUserProfile, fetchCurrentUserProfile } = useUsersStore();
  const { smtpConfig, getSMTPConfig, updateSMTPConfig } = useAdminSettingsStore();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState<SMTPConfig>({
    provider: 'resend',
    fromEmail: 'noreply@equinejournal.com',
    fromName: 'Equine Journal'
  });
  
  useEffect(() => {
    if (user) {
      fetchCurrentUserProfile(user.uid);
      loadSMTPConfig();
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
  
  const loadSMTPConfig = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const savedConfig = await getSMTPConfig(user.uid);
      if (savedConfig) {
        setConfig(savedConfig);
      }
    } catch (error) {
      console.error('Failed to load SMTP config:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const handleSave = async () => {
    if (!user) return;
    
    // Validation
    if (!config.fromEmail || !config.fromName) {
      toast({
        title: "Valideringsfel",
        description: "Från e-post och Från namn krävs.",
        variant: "destructive"
      });
      return;
    }
    
    if (config.provider === 'smtp') {
      if (!config.smtpHost || !config.smtpPort || !config.smtpUsername || !config.smtpPassword) {
        toast({
          title: "Valideringsfel",
          description: "Alla SMTP-fält krävs när du använder anpassad SMTP.",
          variant: "destructive"
        });
        return;
      }
    }
    
    setLoading(true);
    try {
      await updateSMTPConfig(user.uid, config);
      
      toast({
        title: "Inställningar sparade",
        description: "E-postkonfigurationen har uppdaterats framgångsrikt."
      });
    } catch (error) {
      toast({
        title: "Sparande misslyckades",
        description: "Det gick inte att uppdatera inställningar. Försök igen.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 to-emerald-50/30 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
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
              <h1 className="text-3xl font-bold text-stone-800">Admininstallningar</h1>
              <p className="text-stone-600 mt-1">Konfigurera systemomfattande inställningar</p>
            </div>
          </div>
          
          <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
            <Shield className="w-3 h-3 mr-1" />
            Endast admin
          </Badge>
        </div>
        
        {/* Email Configuration */}
        <Card className="mb-6 border-emerald-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-emerald-700" />
              <CardTitle>E-postkonfiguration</CardTitle>
            </div>
            <CardDescription>Konfigurera e-postleverantör för systemmeddelanden</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Provider Selection */}
            <div className="space-y-2">
              <Label htmlFor="provider">E-postleverantör</Label>
              <Select 
                value={config.provider} 
                onValueChange={(value: 'resend' | 'smtp') => setConfig({ ...config, provider: value })}
              >
                <SelectTrigger id="provider">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="resend">Resend API (Rekommenderad)</SelectItem>
                  <SelectItem value="smtp">Anpassad SMTP-server</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-stone-600">
                {config.provider === 'resend' 
                  ? 'Använder Resend API-nyckel från projektinställningar. Enkelt och pålitligt.' 
                  : 'Anslut till din egen SMTP-server för att skicka e-post.'}
              </p>
            </div>
            
            {/* From Email & Name */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fromEmail">Från e-post *</Label>
                <Input
                  id="fromEmail"
                  type="email"
                  value={config.fromEmail}
                  onChange={(e) => setConfig({ ...config, fromEmail: e.target.value })}
                  placeholder="noreply@dindomän.se"
                  className="border-emerald-200 focus:border-emerald-500"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="fromName">Från namn *</Label>
                <Input
                  id="fromName"
                  value={config.fromName}
                  onChange={(e) => setConfig({ ...config, fromName: e.target.value })}
                  placeholder="Hästjournal"
                  className="border-emerald-200 focus:border-emerald-500"
                />
              </div>
            </div>
            
            {/* SMTP Configuration (only if SMTP selected) */}
            {config.provider === 'smtp' && (
              <div className="space-y-4 p-4 border border-emerald-200 rounded-lg bg-emerald-50/30">
                <div className="flex items-center gap-2 text-emerald-800 font-medium">
                  <Server className="w-4 h-4" />
                  <span>SMTP-serverinställningar</span>
                </div>
                
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="smtpHost">SMTP-värd *</Label>
                    <Input
                      id="smtpHost"
                      value={config.smtpHost || ''}
                      onChange={(e) => setConfig({ ...config, smtpHost: e.target.value })}
                      placeholder="smtp.gmail.com"
                      className="border-emerald-200 focus:border-emerald-500"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="smtpPort">SMTP-port *</Label>
                    <Input
                      id="smtpPort"
                      type="number"
                      value={config.smtpPort || ''}
                      onChange={(e) => setConfig({ ...config, smtpPort: parseInt(e.target.value) || 587 })}
                      placeholder="587"
                      className="border-emerald-200 focus:border-emerald-500"
                    />
                  </div>
                </div>
                
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="smtpUsername">Användarnamn *</Label>
                    <Input
                      id="smtpUsername"
                      value={config.smtpUsername || ''}
                      onChange={(e) => setConfig({ ...config, smtpUsername: e.target.value })}
                      placeholder="din-epost@exempel.se"
                      className="border-emerald-200 focus:border-emerald-500"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="smtpPassword">Lösenord *</Label>
                    <Input
                      id="smtpPassword"
                      type="password"
                      value={config.smtpPassword || ''}
                      onChange={(e) => setConfig({ ...config, smtpPassword: e.target.value })}
                      placeholder="••••••••"
                      className="border-emerald-200 focus:border-emerald-500"
                    />
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="smtpSecure">Använd SSL/TLS</Label>
                    <p className="text-xs text-stone-600">Aktivera säker anslutning (port 465)</p>
                  </div>
                  <Switch
                    id="smtpSecure"
                    checked={config.smtpSecure || false}
                    onCheckedChange={(checked) => setConfig({ ...config, smtpSecure: checked })}
                  />
                </div>
              </div>
            )}
            
            {/* Info Banner for Resend */}
            {config.provider === 'resend' && (
              <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <Mail className="w-5 h-5 text-blue-700 mt-0.5" />
                <div className="flex-1 text-sm text-blue-800">
                  <p className="font-medium mb-1">Använder Resend API</p>
                  <p className="text-blue-700">
                    Se till att du har konfigurerat din Resend API-nyckel i projektinställningarna. 
                    Du kan få en API-nyckel från <a href="https://resend.com" target="_blank" rel="noopener noreferrer" className="underline font-medium">resend.com</a>.
                  </p>
                </div>
              </div>
            )}
            
            <Button 
              onClick={handleSave}
              disabled={loading}
              className="w-full bg-emerald-700 hover:bg-emerald-800"
            >
              {loading ? 'Sparar...' : 'Spara konfiguration'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
