import React, { useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import { WordProvider } from './contexts/AppContext';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider, useNotification } from './contexts/NotificationContext';
import { AppWindow } from './pages/AppWindow';
import { MainMenu } from './components/MainMenu';
import Home from './pages/Home';
import About from './pages/About';
import SyncImport from './pages/SyncImport';
import NotificationDisplay from './components/NotificationDisplay';
import Starfield from 'react-starfield';

const OfflineStatusWatcher = () => {
  const { addNotification } = useNotification();
  useEffect(() => {
    const onOffline = () =>
      addNotification('Offline mode — all 2,531 words are still available', 'info', 4000);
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
                <Routes>
                  <Route path="/" element={<AppWindow />} />
                  <Route path="/map" element={<AppWindow />} />
                  <Route path="/atlas" element={<Home />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/sync" element={<SyncImport />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>
              <NotificationDisplay />
            </div>
            <div className="hidden md:block fixed inset-0 mix-blend-screen pointer-events-none z-10 opacity-70">
              <Starfield
                starCount={700}
                starColor={[255, 255, 255]}
                speedFactor={0.02}
                backgroundColor="black"
              />
            </div>
          </WordProvider>
        </AuthProvider>
      </NotificationProvider>
    </Router>
  );
}

export default App;