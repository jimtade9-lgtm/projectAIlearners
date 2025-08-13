import { Link, Outlet, useNavigate } from 'react-router-dom';
import { clearToken } from '../lib/api';

export default function RootLayout() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-white/70 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="font-bold text-xl">EduAI</Link>
          <nav className="flex items-center gap-4">
            <Link to="/" className="hover:underline">Accueil</Link>
            <Link to="/support" className="hover:underline">Support</Link>
            <Link to="/login" className="px-3 py-1 rounded bg-blue-600 text-white">Connexion</Link>
            <Link to="/register" className="px-3 py-1 rounded border border-blue-600 text-blue-600">S'inscrire</Link>
            <button
              onClick={() => { clearToken(); navigate('/'); }}
              className="px-3 py-1 rounded border">
              Se déconnecter
            </button>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <Outlet />
        </div>
      </main>
      <footer className="border-t py-6 text-center text-sm text-gray-500">© {new Date().getFullYear()} EduAI</footer>
    </div>
  );
}