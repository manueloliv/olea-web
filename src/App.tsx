import { Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '@/components';
import { copy } from '@/i18n/copy';
import { useAuthStore } from '@/store/auth';
import { useThemeStore } from '@/store/theme';
import { useCatalogStore } from '@/store/catalog';
import { useEffect, type ReactNode } from 'react';
import { LoginScreen, RegisterScreen } from '@/pages/auth/LoginScreen';
import { ForgotPasswordScreen, ResetPasswordScreen } from '@/pages/auth/RecoveryScreen';
import { HomeScreen } from '@/pages/HomeScreen';
import { SearchScreen } from '@/pages/SearchScreen';
import { FavoritesScreen } from '@/pages/FavoritesScreen';
import { ProfileScreen } from '@/pages/ProfileScreen';
import { ArchiveScreen } from '@/pages/ArchiveScreen';
import { RecipeDetailScreen, CookModeScreen } from '@/pages/RecipeDetailScreen';
import { RecipeFormScreen } from '@/pages/RecipeFormScreen';
import { SharedRecipeScreen } from '@/pages/SharedRecipeScreen';
import { AdminScreen } from '@/pages/admin/AdminScreen';
import { CatalogAdminScreen } from '@/pages/admin/CatalogAdminScreen';

function RequireAuth({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  return user ? <>{children}</> : <Navigate to="/auth/login" replace />;
}

function GuestRoute({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  return user ? <Navigate to="/" replace /> : <>{children}</>;
}

function RequireAdmin({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const t = copy[useThemeStore((state) => state.lang)];
  return user?.role === 'admin' ? <>{children}</> : <Navigate to="/" replace state={{ error: t.restricted }} />;
}

export function App() {
  const loadCatalog = useCatalogStore((state) => state.load);
  const user = useAuthStore((state) => state.user);
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    void loadCatalog(true).catch(() => undefined);
  }, [loadCatalog, user?.role]);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}olea-offline.js`).catch(() => undefined);
    }
  }, []);

  return (
    <MainLayout>
      <Routes>
        <Route
          path="/"
          element={
            <RequireAuth>
              <HomeScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/buscar"
          element={
            <RequireAuth>
              <SearchScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/favoritos"
          element={
            <RequireAuth>
              <FavoritesScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/perfil"
          element={
            <RequireAuth>
              <ProfileScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/recetas/deshabilitadas"
          element={
            <RequireAuth>
              <ArchiveScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/recetas/nueva"
          element={
            <RequireAuth>
              <RecipeFormScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/recetas/:recipeId/editar"
          element={
            <RequireAuth>
              <RecipeFormScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/recetas/:recipeId/cocinar"
          element={
            <RequireAuth>
              <CookModeScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/recetas/:recipeId"
          element={
            <RequireAuth>
              <RecipeDetailScreen />
            </RequireAuth>
          }
        />
        <Route path="/compartida/:token" element={<SharedRecipeScreen />} />
        <Route
          path="/auth/login"
          element={
            <GuestRoute>
              <LoginScreen />
            </GuestRoute>
          }
        />
        <Route
          path="/auth/registro"
          element={
            <GuestRoute>
              <RegisterScreen />
            </GuestRoute>
          }
        />
        <Route
          path="/auth/olvide-password"
          element={
            <GuestRoute>
              <ForgotPasswordScreen />
            </GuestRoute>
          }
        />
        <Route
          path="/auth/resetear-password"
          element={
            <GuestRoute>
              <ResetPasswordScreen />
            </GuestRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminScreen />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/categorias"
          element={
            <RequireAdmin>
              <CatalogAdminScreen kind="categories" />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/ingredientes"
          element={
            <RequireAdmin>
              <CatalogAdminScreen kind="ingredients" />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/medidas"
          element={
            <RequireAdmin>
              <CatalogAdminScreen kind="measures" />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/alergenos"
          element={
            <RequireAdmin>
              <CatalogAdminScreen kind="allergens" />
            </RequireAdmin>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MainLayout>
  );
}
