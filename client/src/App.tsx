import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/common/Navbar';
import ProtectedRoute from './components/common/ProtectedRoute';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import OAuthCallback from './pages/OAuthCallback';
import Dashboard from './pages/Dashboard';
import Explore from './pages/Explore';
import UploadLecture from './pages/UploadLecture';
import LectureLibrary from './pages/LectureLibrary';
import LectureStudy from './pages/LectureStudy';
import AdminPanel from './pages/AdminPanel';
import AdminRoute from './components/common/AdminRoute';
import BuyCredits from './pages/BuyCredits';
import Profile from './pages/Profile';
import PageTransition from './components/common/Layout/PageTransition';
import { Toaster } from 'react-hot-toast';
import { AnimatePresence } from 'framer-motion';

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<PageTransition><Landing /></PageTransition>} />
        <Route path="/login" element={<PageTransition><Login /></PageTransition>} />
        <Route path="/register" element={<PageTransition><Register /></PageTransition>} />
        <Route path="/auth/callback" element={<OAuthCallback />} />
        <Route path="/oauth/callback" element={<OAuthCallback />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<PageTransition><Dashboard /></PageTransition>} />
          <Route path="/explore" element={<PageTransition><Explore /></PageTransition>} />
          <Route path="/profile" element={<PageTransition><Dashboard /></PageTransition>} />
          <Route path="/lectures" element={<PageTransition><LectureLibrary /></PageTransition>} />
          <Route path="/lectures/:id/study" element={<PageTransition><LectureStudy /></PageTransition>} />
          <Route path="/upload-lecture" element={<PageTransition><UploadLecture /></PageTransition>} />
          <Route path="/buy-credits" element={<PageTransition><BuyCredits /></PageTransition>} />
          <Route path="/profile/:userId" element={<PageTransition><Profile /></PageTransition>} />

          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<PageTransition><AdminPanel /></PageTransition>} />
          </Route>
        </Route>
      </Routes>
    </AnimatePresence>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <AuthProvider>
        <div className="flex flex-col min-h-screen bg-background text-foreground selection:bg-primary/30">
          <Navbar />
          <main className="flex-grow pt-16">
            <AnimatedRoutes />
          </main>
          <Toaster
            position="bottom-right"
            toastOptions={{
              className: '!bg-zinc-900 !text-white !border !border-white/10 !rounded-xl',
              duration: 4000,
            }}
          />
        </div>
      </AuthProvider>
    </Router>
  );
};

export default App;
