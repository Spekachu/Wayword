import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import { WordProvider } from './contexts/AppContext';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { AppWindow } from './pages/AppWindow';
import { MainMenu } from './components/MainMenu';
import Home from './pages/Home';
import About from './pages/About';
import NotificationDisplay from './components/NotificationDisplay';
import Starfield from 'react-starfield';

function App() {
  return (
    <Router>
      <NotificationProvider>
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