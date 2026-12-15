import React from 'react';
import { ArrowRight, DoorOpen, Eye, EyeOff, LogOut, ShieldCheck } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import App from '../App';
import { supabase, supabaseConfigured } from '../lib/supabase';

export function AuthGate() {
  const [session, setSession] = React.useState<Session | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;
    setSubmitting(true);
    setError('');

    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (loginError) {
        setError('Connexion impossible. Vérifie ton adresse e-mail et ton mot de passe.');
      }
    } catch {
      setError('Une erreur inattendue est survenue. Réessaie dans quelques instants.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (!supabase) return;
    setSubmitting(true);
    setError('');

    try {
      const { error: logoutError } = await supabase.auth.signOut();
      if (logoutError) {
        setError('Déconnexion impossible. Réessaie dans quelques instants.');
      }
    } catch {
      setError('Une erreur inattendue est survenue pendant la déconnexion.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#08060E] flex items-center justify-center text-violet-200">
        <div className="text-center">
          <div className="mx-auto mb-4 h-9 w-9 rounded-full border-2 border-violet-400/25 border-t-violet-300 animate-spin" />
          <p className="text-sm">Ouverture du sanctuaire…</p>
        </div>
      </div>
    );
  }

  if (!supabaseConfigured || !supabase) {
    return (
      <main className="min-h-screen bg-[#08060E] text-[#F5F2FA] flex items-center justify-center p-5">
        <section className="w-full max-w-md rounded-3xl border border-violet-300/15 bg-[#110D1B] p-7 shadow-2xl shadow-black/30">
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-400/10 text-violet-200">
            <DoorOpen size={28} />
          </div>
          <p className="font-jp text-xs tracking-[0.35em] text-violet-300">YŌKOSO · ようこそ</p>
          <h1 className="mt-2 text-2xl font-bold">Le sanctuaire est presque prêt.</h1>
          <p className="mt-3 text-sm leading-6 text-[#AFA6C2]">
            La connexion Supabase n’est pas encore configurée dans les variables d’environnement de cette version.
          </p>
          <div className="mt-5 rounded-2xl border border-white/[0.07] bg-black/20 p-4 text-xs leading-6 text-[#C7BED8]">
            Ajoute <code className="text-violet-200">VITE_SUPABASE_URL</code> et
            <code className="ml-1 text-violet-200">VITE_SUPABASE_PUBLISHABLE_KEY</code>
            dans le fichier <code>.env.local</code>, puis redémarre l’application.
          </div>
        </section>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="relative min-h-screen overflow-hidden bg-[#08060E] px-5 py-12 text-[#F5F2FA] flex items-center justify-center">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_25%,rgba(139,92,246,0.16),transparent_55%)]" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.18] bg-asanoha" />
        <section className="relative w-full max-w-md">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-[28px] border border-violet-300/25 bg-violet-400/10 text-violet-200 shadow-xl shadow-violet-950/30">
              <DoorOpen size={38} strokeWidth={1.4} />
            </div>
            <p className="font-jp text-xs tracking-[0.45em] text-violet-300">ようこそ</p>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-wide">YŌKOSO</h1>
            <p className="mt-2 text-sm text-[#AFA6C2]">Le point de rencontre des passionnés.</p>
          </div>

          <form onSubmit={handleLogin} className="rounded-3xl border border-white/[0.09] bg-[#110D1B]/95 p-6 shadow-2xl shadow-black/40 backdrop-blur">
            <div className="mb-6">
              <h2 className="text-xl font-semibold">Entrer dans le sanctuaire</h2>
              <p className="mt-1 text-sm text-[#8E85A8]">Connecte-toi avec ton compte YŌKOSO.</p>
            </div>

            <label className="mb-2 block text-xs font-medium text-[#C7BED8]" htmlFor="yokoso-email">Adresse e-mail</label>
            <input
              id="yokoso-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ton@email.com"
              className="mb-4 min-h-12 w-full rounded-xl border border-white/10 bg-[#08060E] px-4 text-sm text-white outline-none transition focus:border-violet-400"
            />

            <label className="mb-2 block text-xs font-medium text-[#C7BED8]" htmlFor="yokoso-password">Mot de passe</label>
            <div className="relative">
              <input
                id="yokoso-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Ton mot de passe"
                className="min-h-12 w-full rounded-xl border border-white/10 bg-[#08060E] px-4 pr-12 text-sm text-white outline-none transition focus:border-violet-400"
              />
              <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#9E95B5] hover:bg-white/5">
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            {error ? <p role="alert" className="mt-3 rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-xs text-rose-200">{error}</p> : null}

            <button disabled={submitting} type="submit" className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60">
              {submitting ? 'Connexion…' : 'Entrer'}
              {!submitting ? <ArrowRight size={17} /> : null}
            </button>
            <div className="mt-5 flex items-center justify-center gap-2 text-[11px] text-[#8E85A8]">
              <ShieldCheck size={14} className="text-emerald-300/80" />
              Accès privé · Les inscriptions publiques sont fermées
            </div>
          </form>
          <p className="mt-5 text-center text-[11px] text-[#746B89]">YŌKOSO · Un seul portail, mille univers.</p>
        </section>
      </main>
    );
  }

  return (
    <>
      <App />
      {error ? (
        <p
          role="alert"
          className="fixed right-3 top-14 z-[100] max-w-xs rounded-xl border border-rose-400/20 bg-[#110D1B] px-3 py-2 text-xs text-rose-200 shadow-lg"
        >
          {error}
        </p>
      ) : null}
      <button
        type="button"
        onClick={handleLogout}
        disabled={submitting}
        title="Se déconnecter"
        aria-label="Se déconnecter"
        className="fixed right-3 top-3 z-[100] flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#110D1B]/90 text-[#BDB3D0] shadow-lg backdrop-blur transition hover:border-violet-300/40 hover:text-white disabled:cursor-wait disabled:opacity-60"
      >
        <LogOut size={17} />
      </button>
    </>
  );
}
