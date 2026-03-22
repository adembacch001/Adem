import React from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { WorkoutLog } from './components/WorkoutLog';
import { NutritionLog } from './components/NutritionLog';
import { Profile } from './components/Profile';
import { AICoach } from './components/AICoach';
import { AuthScreen } from './components/AuthScreen';
import { auth, db, doc, getDoc, onAuthStateChanged } from './firebase';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = React.useState('dashboard');
  const [isAuthReady, setIsAuthReady] = React.useState(false);
  const [user, setUser] = React.useState(auth.currentUser);
  const [editingWorkout, setEditingWorkout] = React.useState<any>(null);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const lastLogin = localStorage.getItem('bacchfit_last_login');
        const rememberMe = localStorage.getItem('bacchfit_remember_me') === 'true';
        
        if (!rememberMe && lastLogin) {
          const oneHour = 60 * 60 * 1000;
          const now = Date.now();
          if (now - parseInt(lastLogin) > oneHour) {
            console.log('Session expired (1 hour). Signing out.');
            await auth.signOut();
            setUser(null);
            setIsAuthReady(true);
            return;
          }
        }
      }
      setUser(u);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-bacchfit-dark flex flex-col items-center justify-center gap-6">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-16 h-16 bg-bacchfit-neon rounded-2xl flex items-center justify-center"
        >
          <Activity className="text-black" size={32} />
        </motion.div>
        <div className="flex flex-col items-center gap-2">
          <h1 className="text-2xl font-display font-bold tracking-tight">BacchFit</h1>
          <div className="flex items-center gap-2 text-bacchfit-text-muted">
            <Loader2 className="animate-spin" size={16} />
            <span className="text-sm font-medium uppercase tracking-widest">Initializing Elite Platform</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onAuthSuccess={() => {}} />;
  }

  const handleEditWorkout = (workout: any) => {
    setEditingWorkout(workout);
    setActiveTab('workouts');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard onEditWorkout={handleEditWorkout} />;
      case 'workouts':
        return (
          <WorkoutLog 
            initialWorkout={editingWorkout} 
            onCancelEdit={() => {
              setEditingWorkout(null);
              setActiveTab('dashboard');
            }} 
          />
        );
      case 'nutrition':
        return <NutritionLog />;
      case 'coach':
        return <AICoach />;
      case 'profile':
        return <Profile />;
      default:
        return <Dashboard onEditWorkout={handleEditWorkout} />;
    }
  };

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          {renderContent()}
        </motion.div>
      </AnimatePresence>
    </Layout>
  );
};

export default App;
