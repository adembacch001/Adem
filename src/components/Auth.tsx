import React from 'react';
import { auth, signOut } from '../firebase';
import { LogOut, User as UserIcon } from 'lucide-react';
import { motion } from 'motion/react';

export const Auth: React.FC = () => {
  const [user, setUser] = React.useState(auth.currentUser);

  React.useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((u) => setUser(u));
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      localStorage.removeItem('bacchfit_last_login');
      localStorage.removeItem('bacchfit_remember_me');
      await signOut(auth);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (!user) return null;

  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2">
        {user.photoURL ? (
          <img src={user.photoURL} alt={user.displayName || 'User'} className="w-8 h-8 rounded-full border border-bacchfit-border" referrerPolicy="no-referrer" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-bacchfit-card flex items-center justify-center border border-bacchfit-border">
            <UserIcon size={16} className="text-bacchfit-neon" />
          </div>
        )}
        <span className="text-sm font-medium hidden sm:inline">{user.displayName || user.email}</span>
      </div>
      <button
        onClick={handleLogout}
        className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-bacchfit-card border border-bacchfit-border rounded-lg hover:bg-red-900/20 hover:border-red-900/50 transition-all"
      >
        <LogOut size={16} />
        <span className="hidden sm:inline">Logout</span>
      </button>
    </div>
  );
};
