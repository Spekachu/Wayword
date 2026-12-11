import React, { Suspense, lazy, useEffect, useContext } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import { WordProvider, AppContext } from './contexts/AppContext';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider, useNotification } from './contexts/NotificationContext';
import { AppWindow } from './pages/AppWindow';
import { MainMenu } from './components/MainMenu';
import NotificationDisplay from './components/NotificationDisplay';
import Starfield from 'react-starfield';

const Home = lazy(() => import(/* webpackChunkName: "page-atlas" */ './pages/Home'));
const SentenceStream = lazy(() => import(/* webpackChunkName: "page-stream" */ './pages/SentenceStream'));
const About = lazy(() => import(/* webpackChunkName: "page-about" */ './pages/About'));
const SyncImport = lazy(() => import(/* webpackChunkName: "page-sync" */ './pages/SyncImport'));

const AmbientParticles = () => {
  const { colorScheme } = useContext(AppContext);
  const isForest = colorScheme === 'forest';
  return (
    <div
      className={`hidden md:block fixed inset-0 mix-blend-screen pointer-events-none z-10 ${
        isForest ? 'opacity-45' : 'opacity-70'
      }`}
    >
      <Starfield
        key={colorScheme}
        starCount={isForest ? 200 : 700}
        starColor={isForest ? [214, 232, 186] : [255, 255, 255]}
        speedFactor={isForest ? 0.01 : 0.02}
        backgroundColor="black"
      />
    </div>
  );
};

const OfflineStatusWatcher = () => {
  const { addNotification } = useNotification();
  useEffect(() => {
    const onOffline = () =>
      addNotification('Offline mode — all 2,760 words are still available', 'info', 4000);
    const onOnline = () => addNotification('Back online', 'success', 2500);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [addNotification]);
  return null;
};

function App() {
  return (
    <Router>
      <NotificationProvider>
        <OfflineStatusWatcher />
        <AuthProvider>
          <WordProvider>
            <div className="App relative w-full min-h-dvh flex flex-col text-white">
              <MainMenu />
              <div className="flex-grow">
                <Suspense
                  fallback={
                    <div className="min-h-[60dvh] flex items-center justify-center text-sm text-slate-300">
                      Loading…
                    </div>
                  }
                >
                  <Routes>
                    <Route path="/" element={<AppWindow />} />
                    <Route path="/trails" element={<AppWindow />} />
                    <Route path="/map" element={<AppWindow />} />
                    <Route path="/draft" element={<SentenceStream />} />
                    <Route path="/stream" element={<SentenceStream />} />
                    <Route path="/atlas" element={<Home />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/sync" element={<SyncImport />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </div>
              <NotificationDisplay />
            </div>
            <AmbientParticles />
          </WordProvider>
        </AuthProvider>
      </NotificationProvider>
    </Router>
  );
}

export default App;