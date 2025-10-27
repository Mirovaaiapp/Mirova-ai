import React, { useState, useEffect, useContext } from 'react';
import { Theme, Feature, HistoryItem } from './types';
import { Header, FloatingMenu } from './components';
import { ChatView, ImageView, AppBuilderView, SttView, HistoryView, AboutView } from './features';
import { AuthProvider, AuthContext, HistoryProvider } from './store';
import { AuthScreens } from './auth';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <HistoryProvider>
        <MirovaApp />
      </HistoryProvider>
    </AuthProvider>
  );
};

const MirovaApp: React.FC = () => {
    const { user } = useContext(AuthContext);

    const [theme, setTheme] = useState<Theme>(() => {
        if (typeof window !== 'undefined' && window.localStorage) {
          const storedTheme = window.localStorage.getItem('mirova-theme') as Theme;
          return storedTheme || Theme.Dark;
        }
        return Theme.Dark;
    });

    useEffect(() => {
        const root = window.document.documentElement;
        root.classList.remove(theme === Theme.Dark ? Theme.Light : Theme.Dark);
        root.classList.add(theme);
        localStorage.setItem('mirova-theme', theme);
    }, [theme]);
    
    return (
        <div className={`min-h-screen font-sans ${theme === Theme.Light ? 'bg-mirova-bg-light text-gray-900' : 'bg-mirova-bg-dark text-gray-100 dark'} transition-colors duration-300`}>
            {!user ? (
                 <AuthScreens />
            ) : (
                <MainApp theme={theme} setTheme={setTheme} />
            )}
        </div>
    );
};

interface MainAppProps {
    theme: Theme;
    setTheme: (theme: Theme) => void;
}

const MainApp: React.FC<MainAppProps> = ({ theme, setTheme }) => {
    const [activeFeature, setActiveFeature] = useState<Feature>(Feature.Chat);
    const [historyToLoad, setHistoryToLoad] = useState<HistoryItem | null>(null);

    const loadFromHistory = (item: HistoryItem) => {
        setActiveFeature(item.feature);
        setHistoryToLoad(item);
    };

    // This effect ensures that after we've loaded a history item, we don't
    // accidentally reload it if the user navigates away and then back.
    useEffect(() => {
        if (historyToLoad) {
            setHistoryToLoad(null);
        }
    }, [historyToLoad]);

    const renderFeature = () => {
        const featureKey = historyToLoad ? historyToLoad.id : activeFeature;
        const context = historyToLoad ? historyToLoad.context : null;

        switch (activeFeature) {
          case Feature.Chat: return <ChatView key={featureKey} historyContext={context} />;
          case Feature.Image: return <ImageView key={featureKey} historyContext={context} />;
          case Feature.AppBuilder: return <AppBuilderView key={featureKey} historyContext={context} />;
          case Feature.STT: return <SttView key={featureKey} historyContext={context} />;
          case Feature.History: return <HistoryView loadFromHistory={loadFromHistory} />;
          case Feature.About: return <AboutView />;
          default: return <ChatView />;
        }
    };

    return (
        <>
           <div className="absolute inset-0 z-0 overflow-hidden">
                <div className="absolute top-0 -left-1/4 w-full h-full bg-gradient-to-br from-purple-900/50 via-blue-900/30 to-transparent rounded-full filter blur-3xl animate-pulse opacity-30 dark:opacity-50"></div>
                <div className="absolute bottom-0 -right-1/4 w-full h-full bg-gradient-to-tl from-indigo-900/50 via-pink-900/30 to-transparent rounded-full filter blur-3xl animate-pulse animation-delay-4000 opacity-30 dark:opacity-50"></div>
            </div>
            <div className="relative z-10 min-h-screen flex flex-col">
                <Header theme={theme} setTheme={setTheme} />
                <main className="flex-grow pt-16 pb-28">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8 h-full">
                       {renderFeature()}
                    </div>
                </main>
                <FloatingMenu activeFeature={activeFeature} setActiveFeature={setActiveFeature} />
            </div>
        </>
    );
};

export default App;
