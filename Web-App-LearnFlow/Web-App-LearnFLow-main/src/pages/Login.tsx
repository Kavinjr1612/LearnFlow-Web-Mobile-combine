import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { getDashboardRoute } from '@/lib/utils';
import { GraduationCap, Mail, IdCard, Eye, EyeOff, ArrowRight, LogOut } from 'lucide-react';

export default function Login() {
  const [loginMode, setLoginMode] = useState<'email' | 'studentId'>('email');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [justSignedIn, setJustSignedIn] = useState(false);
  const { login, loginWithStudentId, logout, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Only auto-redirect right after an explicit login submission on this page
  useEffect(() => {
    if (user && justSignedIn) {
      toast({ title: 'Welcome back!' });
      navigate(getDashboardRoute(user.role), { replace: true });
    }
  }, [user, justSignedIn, navigate, toast]);

  const handleSignOutAndSwitch = async () => {
    setIsLoading(true);
    setJustSignedIn(false);
    await logout();
    setPassword('');
    setIsLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setJustSignedIn(true);
    
    let error: string | null = null;
    
    if (loginMode === 'email') {
      const result = await login(email.trim(), password);
      error = result.error;
    } else {
      const result = await loginWithStudentId(studentId.trim().toUpperCase(), password);
      error = result.error;
    }
    
    if (error) {
      setJustSignedIn(false);
      setIsLoading(false);
      toast({ 
        title: 'Login failed', 
        description: error || 'Invalid credentials',
        variant: 'destructive'
      });
    }
    // Don't set isLoading to false on success - navigation will happen via useEffect
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 hero-gradient"></div>
      <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:50px_50px]"></div>
      
      <Card className="w-full max-w-md relative z-10 border-2 card-glass shadow-2xl">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl educational-gradient shadow-lg">
              <GraduationCap className="h-8 w-8 text-white" />
            </div>
          </div>
          <CardTitle className="text-3xl font-display font-bold">
            {user && !justSignedIn ? 'Already Signed In' : 'Welcome to LearnFlow'}
          </CardTitle>
          <CardDescription className="text-base">
            {user && !justSignedIn
              ? `Signed in as ${user.name} (${user.role.replace('_', ' ')})`
              : 'Sign in to continue your learning journey'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {authLoading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Checking session...
            </div>
          ) : user && !justSignedIn ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-muted/50 border border-border/50 text-sm space-y-1">
                <p className="font-medium text-foreground">{user.name}</p>
                <p className="text-muted-foreground">{user.email}</p>
                <p className="text-xs uppercase tracking-wider text-primary font-semibold">
                  {user.role.replace('_', ' ')}
                </p>
              </div>
              <Button
                type="button"
                variant="glow"
                size="lg"
                className="w-full"
                onClick={() => navigate(getDashboardRoute(user.role), { replace: true })}
                disabled={isLoading}
              >
                Continue to Dashboard
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                onClick={handleSignOutAndSwitch}
                disabled={isLoading}
              >
                <LogOut className="mr-2 h-4 w-4" />
                {isLoading ? 'Signing out...' : 'Sign Out & Switch Account'}
              </Button>
            </div>
          ) : (
            <>
              <Tabs value={loginMode} onValueChange={(v) => setLoginMode(v as 'email' | 'studentId')} className="mb-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email
              </TabsTrigger>
              <TabsTrigger value="studentId" className="flex items-center gap-2">
                <IdCard className="h-4 w-4" />
                Student ID
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="email" className="mt-5">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value.replace(/\s+/g, ''))}
                    required
                    className="h-11 border-2"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="h-11 border-2 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <Button type="submit" variant="glow" size="lg" className="w-full" disabled={isLoading}>
                  {isLoading ? 'Signing in...' : 'Continue'}
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="studentId" className="mt-5">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="studentId" className="text-sm font-medium">Student ID</Label>
                  <Input
                    id="studentId"
                    type="text"
                    placeholder="CS2024001"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value.replace(/\s+/g, '').toUpperCase())}
                    required
                    className="h-11 border-2"
                  />
                  <p className="text-xs text-muted-foreground">Enter your Student ID (e.g., CS2024001, EE2024001)</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password-student" className="text-sm font-medium">Password</Label>
                  <div className="relative">
                    <Input
                      id="password-student"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="h-11 border-2 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <Button type="submit" variant="glow" size="lg" className="w-full" disabled={isLoading}>
                  {isLoading ? 'Signing in...' : 'Continue'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
          
          <div className="mt-6 text-center text-sm">
            <span className="text-muted-foreground">Don't have an account? </span>
            <Link to="/signup" className="text-primary hover:text-primary-glow font-semibold hover:underline">
              Sign up
            </Link>
          </div>
          
            <div className="mt-6 p-4 bg-muted/50 rounded-xl text-xs text-muted-foreground border border-border/50">
              <p className="font-semibold mb-2 text-foreground">Demo Accounts:</p>
              <div className="space-y-1">
                <p><span className="font-medium">Super Admin:</span> super@admin.com / 12345678</p>
                <p><span className="font-medium">CS Admin:</span> cs-admin@test.com / 12345678</p>
                <p><span className="font-medium">CS Instructor:</span> cs-instructor@test.com / 12345678</p>
                <p><span className="font-medium">Student (Email):</span> student1@test.com / 12345678</p>
                <p><span className="font-medium">Student (ID):</span> CS2024001 / 12345678</p>
              </div>
            </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
