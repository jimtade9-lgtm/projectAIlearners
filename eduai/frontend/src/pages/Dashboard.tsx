import { FormEvent, useEffect, useState } from 'react';
import { api } from '../lib/api';

interface UserProfile {
  id: string;
  email: string;
  name?: string;
  subscriptionProvider?: 'stripe' | 'paypal' | null;
  subscriptionStatus: 'none' | 'active' | 'canceled' | 'past_due';
  subscriptionCurrentPeriodEnd?: string;
  freeTrialRemaining: number;
}

export default function Dashboard() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [question, setQuestion] = useState('');
  const [courseText, setCourseText] = useState('');
  const [answer, setAnswer] = useState('');
  const [suggestions, setSuggestions] = useState<{ title: string; url: string }[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    void refresh();
    void loadHistory();
  }, []);

  async function refresh() {
    try {
      const { data } = await api.get('/user/profile');
      setProfile(data);
    } catch (err: any) {
      setProfile(null);
    }
  }

  async function loadHistory() {
    try {
      const { data } = await api.get('/ai/history');
      setHistory(data.items || []);
    } catch (err) {
      // ignore
    }
  }

  async function onAsk(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    setAnswer('');
    setSuggestions([]);
    try {
      const { data } = await api.post('/ai/query', { question, courseText });
      setAnswer(data.answer);
      setSuggestions(data.suggestions || []);
      await refresh();
      await loadHistory();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Erreur');
    } finally {
      setLoading(false);
    }
  }

  async function subscribeStripe() {
    try {
      const { data } = await api.post('/payments/stripe/create-checkout-session');
      window.location.href = data.url;
    } catch (err: any) {
      setError('Stripe indisponible');
    }
  }

  async function subscribePayPal() {
    try {
      const { data } = await api.post('/payments/paypal/create-subscription');
      window.location.href = data.approvalLink;
    } catch (err: any) {
      setError('PayPal indisponible');
    }
  }

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <div className="md:col-span-2">
        <h1 className="text-2xl font-bold mb-2">Espace étudiant</h1>
        <p className="text-sm text-gray-600 mb-4">Crédits d'essai restants : {profile?.freeTrialRemaining ?? '-'} | Abonnement : {profile?.subscriptionStatus || 'none'}</p>

        {profile?.subscriptionStatus !== 'active' && (
          <div className="mb-4 p-4 border rounded bg-yellow-50">
            <p className="mb-2">Accès IA illimité via abonnement mensuel.</p>
            <div className="flex gap-2">
              <button onClick={subscribeStripe} className="px-3 py-2 bg-black text-white rounded">Payer avec Stripe</button>
              <button onClick={subscribePayPal} className="px-3 py-2 bg-blue-600 text-white rounded">Payer avec PayPal</button>
            </div>
          </div>
        )}

        <form onSubmit={onAsk} className="space-y-3">
          <textarea className="w-full border rounded p-2" rows={3} placeholder="Ta question..." value={question} onChange={(e) => setQuestion(e.target.value)} />
          <textarea className="w-full border rounded p-2" rows={6} placeholder="Colle ici ton texte de cours (optionnel)" value={courseText} onChange={(e) => setCourseText(e.target.value)} />
          <button disabled={loading} className="px-4 py-2 bg-blue-600 text-white rounded" type="submit">{loading ? 'Analyse...' : 'Poser la question'}</button>
        </form>

        {error && <p className="mt-3 text-red-600 text-sm">{error}</p>}

        {answer && (
          <div className="mt-6 p-4 border rounded bg-white">
            <h2 className="font-semibold mb-2">Réponse</h2>
            <div className="prose prose-sm max-w-none whitespace-pre-wrap">{answer}</div>

            {suggestions.length > 0 && (
              <div className="mt-4">
                <h3 className="font-medium mb-2">Suggestions</h3>
                <ul className="list-disc list-inside">
                  {suggestions.map((s, idx) => (
                    <li key={idx}><a className="text-blue-600 hover:underline" href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      <aside>
        <h2 className="font-semibold mb-2">Historique</h2>
        <div className="space-y-3">
          {history.map((h) => (
            <div key={h._id} className="p-3 border rounded bg-white">
              <div className="text-sm font-medium line-clamp-2">{h.question}</div>
              <div className="text-xs text-gray-500">{new Date(h.createdAt).toLocaleString()}</div>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}