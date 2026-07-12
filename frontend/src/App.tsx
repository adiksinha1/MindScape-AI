import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LandingPage } from './pages/landing/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { DashboardOverview } from './pages/dashboard/DashboardOverview';
import { UploadView } from './pages/dashboard/UploadView';
import { GraphView } from './pages/dashboard/GraphView';
import { TimelineView } from './pages/dashboard/TimelineView';
import { ChatView } from './pages/dashboard/ChatView';
import { FlashcardView } from './pages/dashboard/FlashcardView';
import { QuizView } from './pages/dashboard/QuizView';
import { AnalyticsView } from './pages/dashboard/AnalyticsView';
import { BookmarksView } from './pages/dashboard/BookmarksView';
import { SettingsView } from './pages/dashboard/SettingsView';

const App: React.FC = () => {
  return (
    <BrowserRouter basename={import.meta.env.DEV ? '/' : '/MindScape-AI'}>
      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        {/* Dashboard Shell with Nested Views */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="upload" element={<UploadView />} />
          <Route path="graph" element={<GraphView />} />
          <Route path="timeline" element={<TimelineView />} />
          <Route path="chat" element={<ChatView />} />
          <Route path="flashcards" element={<FlashcardView />} />
          <Route path="quiz" element={<QuizView />} />
          <Route path="analytics" element={<AnalyticsView />} />
          <Route path="bookmarks" element={<BookmarksView />} />
          <Route path="settings" element={<SettingsView />} />
        </Route>

        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
