import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, table } from '@devvai/devv-code-backend';
import { useAuthStore } from '@/store/auth-store';
import { useUsersStore } from '@/store/users-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Heart, Loader2 } from 'lucide-react';

type Step = 'email' | 'otp';

function LoginPage() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const setUser = useAuthStore((state) => state.setUser);
  const fetchCurrentUserProfile = useUsersStore((state) => state.fetchCurrentUserProfile);
  const { toast } = useToast();

  const USER_PROFILES_TABLE_ID = 'f2auhaazp1q8';

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !email.includes('@')) {
      toast({
        variant: 'destructive',
        title: 'Ogiltig e-post',
        description: 'Vänligen ange en giltig e-postadress.'
      });
      return;
    }

    setLoading(true);
    try {
      // IMPORTANT: Check if user exists in user_profiles table BEFORE sending OTP
      const allProfilesResponse = await table.getItems(USER_PROFILES_TABLE_ID, {
        limit: 100 // Get all user profiles
      });
      
      const userExists = allProfilesResponse.items.some(
        (profile: any) => profile.email === email
      );

      if (!userExists) {
        toast({
          variant: 'destructive',
          title: 'Åtkomst nekad',
          description: 'Ditt konto är inte registrerat. Kontakta en administratör för att få tillgång.'
        });
        setLoading(false);
        return;
      }

      // User exists, proceed to send OTP
      await auth.sendOTP(email);
      setStep('otp');
      toast({
        title: 'Kod skickad',
        description: 'Kontrollera din e-post för verifieringskoden.'
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Fel',
        description: 'Misslyckades att skicka verifieringskod. Vänligen försök igen.'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!otp || otp.length !== 6) {
      toast({
        variant: 'destructive',
        title: 'Ogiltig kod',
        description: 'Vänligen ange den 6-siffriga koden från din e-post.'
      });
      return;
    }

    setLoading(true);
    try {
      // Verify OTP first
      const response = await auth.verifyOTP(email, otp);
      
      if (!response || !response.user) {
        toast({
          variant: 'destructive',
          title: 'Verifiering misslyckades',
          description: 'Ogiltig kod. Vänligen kontrollera och försök igen.'
        });
        setLoading(false);
        return;
      }

      // Check if user exists in user_profiles table by UID
      let userProfileResponse = await table.getItems(USER_PROFILES_TABLE_ID, {
        query: { _uid: response.user.uid },
        limit: 1
      });

      let userProfile = null;

      // If not found by UID, check by email (for users created by admin with temp UID)
      if (userProfileResponse.items.length === 0) {
        // Search for user by email using getItems with no query (get all) and filter
        const allProfilesResponse = await table.getItems(USER_PROFILES_TABLE_ID, {
          limit: 100 // Get all user profiles
        });
        
        userProfile = allProfilesResponse.items.find(
          (profile: any) => profile.email === response.user.email
        );

        // If found by email but with temp UID, migrate the profile to real UID
        if (userProfile && userProfile._uid.startsWith('pending_')) {
          try {
            // Delete the old record with temp UID
            await table.deleteItem(USER_PROFILES_TABLE_ID, {
              _uid: userProfile._uid,
              _id: userProfile._id
            });
            
            // Create new record with real UID
            await table.addItem(USER_PROFILES_TABLE_ID, {
              _uid: response.user.uid,
              name: userProfile.name,
              email: userProfile.email,
              role: userProfile.role,
              status: userProfile.status,
              created_at: userProfile.created_at
            });
            
            // Fetch the newly created profile
            userProfileResponse = await table.getItems(USER_PROFILES_TABLE_ID, {
              query: { _uid: response.user.uid },
              limit: 1
            });
            
            if (userProfileResponse.items.length > 0) {
              userProfile = userProfileResponse.items[0];
            }
          } catch (migrationError) {
            console.error('UID migration error:', migrationError);
            // If migration fails, we still have the original userProfile
          }
        }
      } else {
        userProfile = userProfileResponse.items[0];
      }

      // If still no user profile found, reject login
      if (!userProfile) {
        // Log them out immediately to prevent unauthorized access
        try {
          await auth.logout();
        } catch (logoutError) {
          console.error('Logout error:', logoutError);
        }
        
        toast({
          variant: 'destructive',
          title: 'Åtkomst nekad',
          description: 'Ditt konto är inte registrerat. Kontakta en administratör för att få tillgång.'
        });
        setStep('email');
        setOtp('');
        setEmail('');
        setLoading(false);
        return;
      }

      // User is registered, proceed with login
      setUser(response.user);
      
      // Fetch the user profile to get role and other info
      await fetchCurrentUserProfile(response.user.uid);
      
      toast({
        title: 'Välkommen!',
        description: `Inloggad som ${response.user.email}`
      });
      navigate('/dashboard');
    } catch (error: any) {
      console.error('Login error:', error);
      toast({
        variant: 'destructive',
        title: 'Verifiering misslyckades',
        description: error?.message || 'Ogiltig kod. Vänligen kontrollera och försök igen.'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setStep('email');
    setOtp('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-muted/30 to-background">
      <div className="w-full max-w-md space-y-8">
        {/* Logo & Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-2">
            <Heart className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Hästjournal
          </h1>
          <p className="text-muted-foreground">
            Din omfattande hästvårdspartner
          </p>
        </div>

        {/* Login Form */}
        {step === 'email' ? (
          <div key="email">
            <Card className="border-border/50 shadow-lg">
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl">Välkommen tillbaka</CardTitle>
                <CardDescription>
                  Ange din e-post för att få en verifieringskod
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSendOTP} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">E-postadress</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="dig@exempel.se"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={loading}
                      className="transition-all"
                      autoFocus
                    />
                  </div>
                  <Button 
                    type="submit" 
                    className="w-full" 
                    size="lg"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Skickar kod...
                      </>
                    ) : (
                      'Fortsätt'
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div key="otp">
            <Card className="border-border/50 shadow-lg">
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl">Verifiera kod</CardTitle>
                <CardDescription>
                  Ange den 6-siffriga koden som skickades till {email}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleVerifyOTP} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="otp">Verifieringskod</Label>
                    <Input
                      id="otp"
                      type="text"
                      placeholder="123456"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      disabled={loading}
                      className="text-center text-2xl tracking-widest"
                      autoFocus
                      maxLength={6}
                    />
                  </div>
                  <div className="space-y-2">
                    <Button 
                      type="submit" 
                      className="w-full" 
                      size="lg"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Verifierar...
                        </>
                      ) : (
                        'Verifiera & Logga in'
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full"
                      onClick={handleBack}
                      disabled={loading}
                    >
                      Tillbaka till e-post
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-sm text-muted-foreground">
          Håll detaljerade register över dina hästars hälsa och vård
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
