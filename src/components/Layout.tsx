import React from 'react';
import { Auth } from './Auth';
import { LayoutDashboard, Dumbbell, Utensils, User, Activity, Bot } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'workouts', label: 'Workouts', icon: Dumbbell },
    { id: 'nutrition', label: 'Nutrition', icon: Utensils },
    { id: 'coach', label: 'AI Coach', icon: Bot },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-bacchfit-dark text-white font-sans flex flex-col sm:flex-row">
      {/* Sidebar / Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 sm:relative sm:w-64 sm:h-screen bg-bacchfit-card border-t sm:border-t-0 sm:border-r border-bacchfit-border z-50 flex sm:flex-col p-2 sm:p-4 gap-2 sm:gap-4">
        <div className="hidden sm:flex items-center gap-3 mb-8 px-2">
          <div className="w-10 h-10 bg-bacchfit-neon rounded-lg flex items-center justify-center">
            <Activity className="text-black" size={24} />
          </div>
          <span className="font-display font-bold text-xl tracking-tight">BacchFit</span>
        </div>

        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 sm:flex-none flex items-center justify-center sm:justify-start gap-3 px-3 py-3 sm:py-2.5 rounded-xl transition-all relative ${
                isActive 
                  ? 'text-bacchfit-neon bg-bacchfit-neon/10' 
                  : 'text-bacchfit-text-muted hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon size={20} />
              <span className="hidden sm:inline font-medium">{tab.label}</span>
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute left-0 w-1 h-6 bg-bacchfit-neon rounded-r-full hidden sm:block"
                />
              )}
            </button>
          );
        })}

        <div className="hidden sm:block mt-auto pt-4 border-t border-bacchfit-border">
          <Auth />
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-bacchfit-border flex items-center justify-between px-4 sm:px-8 bg-bacchfit-dark/80 backdrop-blur-md sticky top-0 z-40">
          <div className="sm:hidden flex items-center gap-2">
            <Activity className="text-bacchfit-neon" size={24} />
            <span className="font-display font-bold text-lg tracking-tight">BacchFit</span>
          </div>
          <div className="hidden sm:block">
            <h1 className="text-sm font-medium text-bacchfit-text-muted uppercase tracking-widest">
              Elite Performance Platform
            </h1>
          </div>
          <div className="sm:hidden">
            <Auth />
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 pb-24 sm:pb-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="max-w-6xl mx-auto"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};
