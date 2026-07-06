import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../features/auth/context/AuthContext';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { AuthCallbackPage } from '../features/auth/pages/AuthCallbackPage';
import { DashboardPage } from '../features/auth/pages/DashboardPage';
import { DictionaryHomePage } from '../features/dictionary/pages/DictionaryHomePage';
import { DictionaryCategoryPage } from '../features/dictionary/pages/DictionaryCategoryPage';
import { DictionaryAdminPage } from '../features/admin/pages/DictionaryAdminPage';
import { GuidesAdminPage } from '../features/admin/pages/GuidesAdminPage';
import { ClassesAdminPage } from '../features/admin/pages/ClassesAdminPage';
import { GuideSubmissionsPage } from '../features/admin/pages/GuideSubmissionsPage';
import { GuidesHomePage } from '../features/guides/pages/GuidesHomePage';
import { GuideDetailPage } from '../features/guides/pages/GuideDetailPage';
import { MultimediaHomePage } from '../features/multimedia/pages/MultimediaHomePage';
import { MultimediaCategoryPage } from '../features/multimedia/pages/MultimediaCategoryPage';
import { MultimediaContentPage } from '../features/multimedia/pages/MultimediaContentPage';
import { MultimediaAdminPage } from '../features/admin/pages/MultimediaAdminPage';
import { GamesHomePage } from '../features/games/pages/GamesHomePage';
import { GamePlayPage } from '../features/games/pages/GamePlayPage';
import { GamesAdminPage } from '../features/admin/pages/GamesAdminPage';
import { AppLayout } from '../components/layout/AppLayout';
import { RequireAuth, RequireRole } from '../guards/RouteGuards';

export function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route path="/app" element={<DashboardPage />} />
              <Route path="/app/dictionary" element={<DictionaryHomePage />} />
              <Route
                path="/app/dictionary/:categoryId"
                element={<DictionaryCategoryPage />}
              />
              <Route path="/app/multimedia" element={<MultimediaHomePage />} />
              <Route
                path="/app/multimedia/contents/:contentId"
                element={<MultimediaContentPage />}
              />
              <Route
                path="/app/multimedia/:categoryId"
                element={<MultimediaCategoryPage />}
              />
              <Route path="/app/games" element={<GamesHomePage />} />
              <Route path="/app/games/:gameId" element={<GamePlayPage />} />
              <Route element={<RequireRole roles={['student']} />}>
                <Route path="/app/guides" element={<GuidesHomePage />} />
                <Route path="/app/guides/:guideId" element={<GuideDetailPage />} />
              </Route>
              <Route element={<RequireRole roles={['admin', 'superadmin']} />}>
                <Route path="/admin/dictionary" element={<DictionaryAdminPage />} />
                <Route path="/admin/multimedia" element={<MultimediaAdminPage />} />
                <Route path="/admin/games" element={<GamesAdminPage />} />
              </Route>
              <Route element={<RequireRole roles={['admin', 'superadmin', 'teacher']} />}>
                <Route path="/admin/guides" element={<GuidesAdminPage />} />
                <Route
                  path="/admin/guides/:guideId/submissions"
                  element={<GuideSubmissionsPage />}
                />
                <Route path="/admin/classes" element={<ClassesAdminPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
