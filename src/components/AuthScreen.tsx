import React from 'react';
import { 
  auth, googleProvider, facebookProvider, signInWithPopup, 
  createUserWithEmailAndPassword, signInWithEmailAndPassword, 
  setPersistence, browserLocalPersistence, browserSessionPersistence 
} from '../firebase';
import { LogIn, UserPlus, Mail, Lock, Activity, Loader2, CheckCircle2, AlertCircle, Facebook } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AuthScreenProps {
  onAuthSuccess: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthSuccess }) => {
  const [isLogin, setIsLogin] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [rememberMe, setRememberMe] = React.useState(true);
  
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Set persistence based on "Remember Me"
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);

      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      
      // Store session info for timeout check
      localStorage.setItem('bacchfit_last_login', Date.now().toString());
      localStorage.setItem('bacchfit_remember_me', rememberMe.toString());
      
      onAuthSuccess();
    } catch (err: any) {
      console.error('Auth error:', err);
      if (err.code === 'auth/operation-not-allowed') {
        setError(
          <span>
            Email/Password authentication is not enabled. 
            <a 
              href="https://console.firebase.google.com/project/gen-lang-client-0381562497/authentication/providers" 
              target="_blank" 
              rel="noopener noreferrer"
              className="underline ml-1 font-bold"
            >
              Click here to enable it in your Firebase Console.
            </a>
          </span>
        );
      } else {
        setError(err.message || 'An error occurred during authentication');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      await signInWithPopup(auth, googleProvider);
      
      // Store session info for timeout check
      localStorage.setItem('bacchfit_last_login', Date.now().toString());
      localStorage.setItem('bacchfit_remember_me', rememberMe.toString());
      
      onAuthSuccess();
    } catch (err: any) {
      console.error('Google login error:', err);
      if (err.code === 'auth/operation-not-allowed') {
        setError(
          <span>
            Google authentication is not enabled. 
            <a 
              href="https://console.firebase.google.com/project/gen-lang-client-0381562497/authentication/providers" 
              target="_blank" 
              rel="noopener noreferrer"
              className="underline ml-1 font-bold"
            >
              Click here to enable it in your Firebase Console.
            </a>
          </span>
        );
      } else {
        setError(err.message || 'An error occurred during Google login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFacebookLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      await signInWithPopup(auth, facebookProvider);
      
      // Store session info for timeout check
      localStorage.setItem('bacchfit_last_login', Date.now().toString());
      localStorage.setItem('bacchfit_remember_me', rememberMe.toString());
      
      onAuthSuccess();
    } catch (err: any) {
      console.error('Facebook login error:', err);
      if (err.code === 'auth/operation-not-allowed') {
        setError(
          <span>
            Facebook authentication is not enabled. 
            <a 
              href="https://console.firebase.google.com/project/gen-lang-client-0381562497/authentication/providers" 
              target="_blank" 
              rel="noopener noreferrer"
              className="underline ml-1 font-bold"
            >
              Click here to enable it in your Firebase Console.
            </a>
          </span>
        );
      } else {
        setError(err.message || 'An error occurred during Facebook login');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bacchfit-dark flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-bacchfit-card border border-bacchfit-border rounded-3xl p-8 shadow-2xl"
      >
        <div className="flex flex-col items-center gap-4 mb-8">
          <div className="w-16 h-16 bg-bacchfit-neon rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(0,255,0,0.3)]">
            <Activity className="text-black" size={32} />
          </div>
          <div className="text-center">
            <h1 className="text-3xl font-display font-bold tracking-tight">BacchFit</h1>
            <p className="text-bacchfit-text-muted uppercase tracking-widest text-xs font-bold mt-1">Elite Performance Platform</p>
          </div>
        </div>

        <div className="flex bg-bacchfit-dark p-1 rounded-xl mb-8 border border-bacchfit-border">
          <button 
            onClick={() => setIsLogin(true)}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${isLogin ? 'bg-bacchfit-card text-bacchfit-neon shadow-sm' : 'text-bacchfit-text-muted hover:text-white'}`}
          >
            Login
          </button>
          <button 
            onClick={() => setIsLogin(false)}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${!isLogin ? 'bg-bacchfit-card text-bacchfit-neon shadow-sm' : 'text-bacchfit-text-muted hover:text-white'}`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-bacchfit-text-muted uppercase tracking-widest ml-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-bacchfit-text-muted" size={18} />
              <input 
                type="email" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl pl-12 pr-4 py-3 text-white focus:border-bacchfit-neon outline-none transition-all"
                placeholder="athlete@bacchfit.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-bacchfit-text-muted uppercase tracking-widest ml-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-bacchfit-text-muted" size={18} />
              <input 
                type="password" 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl pl-12 pr-4 py-3 text-white focus:border-bacchfit-neon outline-none transition-all"
                placeholder="••••••••"
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <label className="flex items-center gap-2 cursor-pointer group">
              <div className="relative flex items-center">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="peer sr-only"
                />
                <div className="w-5 h-5 border-2 border-bacchfit-border rounded-md peer-checked:bg-bacchfit-neon peer-checked:border-bacchfit-neon transition-all"></div>
                <CheckCircle2 className="absolute text-black opacity-0 peer-checked:opacity-100 transition-opacity" size={14} />
              </div>
              <span className="text-xs font-bold text-bacchfit-text-muted group-hover:text-white transition-colors">Remember Me</span>
            </label>
            {isLogin && (
              <button type="button" className="text-xs font-bold text-bacchfit-neon hover:brightness-110">Forgot Password?</button>
            )}
          </div>

          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-start gap-3"
              >
                <AlertCircle className="text-red-500 shrink-0" size={18} />
                <p className="text-xs text-red-500 font-medium leading-relaxed">{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-4 bg-bacchfit-neon text-black rounded-xl font-display font-bold text-lg flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all shadow-[0_4px_15px_rgba(0,255,0,0.2)]"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={24} />
            ) : (
              <>
                {isLogin ? <LogIn size={20} /> : <UserPlus size={20} />}
                {isLogin ? 'Login to Dashboard' : 'Create Elite Account'}
              </>
            )}
          </button>
        </form>

        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-bacchfit-border"></div>
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-bacchfit-card px-4 text-bacchfit-text-muted font-bold tracking-widest">Or Continue With</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button 
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="flex items-center justify-center gap-2 py-3 bg-white text-black rounded-xl font-bold hover:bg-gray-100 transition-all"
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-4 h-4" />
            Google
          </button>
          <button 
            type="button"
            onClick={handleFacebookLogin}
            disabled={loading}
            className="flex items-center justify-center gap-2 py-3 bg-[#1877F2] text-white rounded-xl font-bold hover:brightness-110 transition-all"
          >
            <Facebook size={18} fill="currentColor" />
            Facebook
          </button>
        </div>

        <p className="mt-8 text-center text-xs text-bacchfit-text-muted font-medium">
          By continuing, you agree to BacchFit's <br />
          <button className="text-white hover:underline">Terms of Service</button> and <button className="text-white hover:underline">Privacy Policy</button>
        </p>
      </motion.div>
    </div>
  );
};
