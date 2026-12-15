import { useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { Session } from '@supabase/supabase-js';
import { CheckCircle2, Cloud, Copy, LoaderCircle, Mail, RefreshCw, Users } from 'lucide-react';
import { defaultState, type StoredState } from './data';
import { supabase } from './supabase';

const TRIP_KEY = 'paris-a-deux-shared-trip-v1';
const INVITE_KEY = 'paris-a-deux-invite-code-v1';

type SyncStatus = 'local' | 'checking' | 'ready' | 'syncing' | 'error';
export type SharedSync = {
  configured: boolean;
  session: Session | null;
  tripId: string;
  inviteCode: string;
  status: SyncStatus;
  message: string;
  signIn: (email: string) => Promise<void>;
  createTrip: () => Promise<void>;
  joinTrip: (code: string) => Promise<void>;
  signOut: () => Promise<void>;
};

function makeInviteCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
}

export function useSharedSync(state: StoredState, setState: Dispatch<SetStateAction<StoredState>>): SharedSync {
  const [session, setSession] = useState<Session | null>(null);
  const [tripId, setTripId] = useState(() => localStorage.getItem(TRIP_KEY) ?? '');
  const [inviteCode, setInviteCode] = useState(() => localStorage.getItem(INVITE_KEY) ?? '');
  const [status, setStatus] = useState<SyncStatus>('local');
  const [message, setMessage] = useState('');
  const stateRef = useRef(state);
  const readyRef = useRef(false);
  const lastSyncedRef = useRef('');
  const skipWriteRef = useRef('');

  useEffect(() => { stateRef.current = state; }, [state]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => { if (active) setSession(data.session); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const client = supabase;
    readyRef.current = false;
    if (!client || !session || !tripId) {
      setStatus('local');
      return;
    }
    let active = true;
    setStatus('checking');
    setMessage('');
    const applyRemote = (remote: unknown) => {
      if (!remote || typeof remote !== 'object') return;
      const merged = { ...defaultState, ...(remote as Partial<StoredState>) };
      const serialized = JSON.stringify(merged);
      readyRef.current = true;
      lastSyncedRef.current = serialized;
      if (serialized !== JSON.stringify(stateRef.current)) {
        skipWriteRef.current = serialized;
        stateRef.current = merged;
        setState(merged);
      }
      setStatus('ready');
    };
    const load = async () => {
      const { data, error } = await client.from('shared_trips').select('data').eq('id', tripId).single();
      if (!active) return;
      if (error) {
        setStatus('error');
        setMessage('Impossible de charger le carnet partagé. Vérifiez la connexion puis réessayez.');
        return;
      }
      applyRemote(data.data);
    };
    void load();
    const channel = client.channel(`shared-trip-${tripId}`).on('postgres_changes', {
      event: 'UPDATE', schema: 'public', table: 'shared_trips', filter: `id=eq.${tripId}`,
    }, (payload) => applyRemote(payload.new.data)).subscribe((channelStatus) => {
      if (channelStatus === 'CHANNEL_ERROR' || channelStatus === 'TIMED_OUT') {
        setMessage('La connexion instantanée est interrompue ; reconnexion en cours.');
      }
    });
    return () => { active = false; void client.removeChannel(channel); };
  }, [session?.user.id, tripId, setState]);

  useEffect(() => {
    const client = supabase;
    if (!client || !session || !tripId || !readyRef.current) return;
    const serialized = JSON.stringify(state);
    if (skipWriteRef.current === serialized) {
      skipWriteRef.current = '';
      lastSyncedRef.current = serialized;
      return;
    }
    if (lastSyncedRef.current === serialized) return;
    const timer = window.setTimeout(async () => {
      setStatus('syncing');
      const { error } = await client.from('shared_trips').update({ data: state, updated_by: session.user.id }).eq('id', tripId);
      if (error) {
        setStatus('error');
        setMessage('Le carnet reste sauvegardé sur cet iPhone, mais le partage cloud n’a pas répondu.');
        return;
      }
      lastSyncedRef.current = serialized;
      setStatus('ready');
      setMessage('');
    }, 650);
    return () => window.clearTimeout(timer);
  }, [state, session?.user.id, tripId]);

  const signIn = async (email: string) => {
    if (!supabase) return;
    setMessage('');
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.href.split('#')[0] } });
    setMessage(error ? error.message : 'Lien de connexion envoyé. Ouvrez-le depuis cet iPhone.');
  };

  const createTrip = async () => {
    if (!supabase || !session) return;
    setMessage('');
    const code = makeInviteCode();
    const { data, error } = await supabase.rpc('create_shared_trip', { p_code: code, p_data: stateRef.current });
    if (error) { setMessage('Création impossible. Le service cloud doit d’abord être configuré.'); return; }
    const id = String(data);
    localStorage.setItem(TRIP_KEY, id);
    localStorage.setItem(INVITE_KEY, code);
    readyRef.current = true;
    lastSyncedRef.current = JSON.stringify(stateRef.current);
    setTripId(id);
    setInviteCode(code);
    setStatus('ready');
    setMessage('Carnet créé. Lana pourra le rejoindre avec ce code.');
  };

  const joinTrip = async (code: string) => {
    if (!supabase || !session) return;
    setMessage('');
    const { data, error } = await supabase.rpc('join_shared_trip', { p_code: code.trim().toUpperCase() });
    if (error) { setMessage('Code invalide ou expiré. Vérifiez-le puis réessayez.'); return; }
    const id = String(data);
    localStorage.setItem(TRIP_KEY, id);
    localStorage.removeItem(INVITE_KEY);
    setInviteCode('');
    readyRef.current = false;
    setTripId(id);
    setMessage('Carnet trouvé : récupération des dernières modifications…');
  };

  const signOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (!error) setMessage('Déconnexion effectuée. Les données restent sur cet iPhone.');
  };

  return { configured: Boolean(supabase), session, tripId, inviteCode, status, message, signIn, createTrip, joinTrip, signOut };
}

export function SharedSyncPanel({ sync }: { sync: SharedSync }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [copyNote, setCopyNote] = useState('');
  const act = async (action: () => Promise<void>) => { setBusy(true); try { await action(); } finally { setBusy(false); } };
  const copyCode = async () => {
    try { await navigator.clipboard.writeText(sync.inviteCode); setCopyNote('Code copié : envoyez-le une fois à Lana.'); }
    catch { setCopyNote('Code à transmettre une fois à Lana.'); }
  };
  const statusLabel = sync.status === 'ready' ? 'Synchronisé' : sync.status === 'syncing' ? 'Enregistrement…' : sync.status === 'checking' ? 'Chargement…' : sync.status === 'error' ? 'À reconnecter' : sync.configured ? 'À relier' : 'Configuration requise';
  return <section className="cloud-sync-card card-surface">
    <div className="cloud-sync-heading"><span className="cloud-sync-icon"><Cloud size={18}/></span><div><strong>Le même carnet sur tes appareils</strong><small>{sync.session && sync.tripId ? 'Les changements apparaissent ici automatiquement sur le Mac et l’iPhone de Lana.' : 'Pour activer le partage, relie une fois cet appareil, puis le Mac et l’iPhone de Lana au même carnet.'}</small></div><span className={`cloud-status status-${sync.status}`}>{sync.status === 'syncing' || sync.status === 'checking' ? <LoaderCircle size={12} className="spin"/> : sync.status === 'ready' ? <CheckCircle2 size={12} /> : <Cloud size={12} />}{statusLabel}</span></div>
    {!sync.configured ? <div className="cloud-setup-note"><p>La synchronisation est prête dans l’application. Il reste à relier une fois son espace sécurisé ; après cela, le programme et le budget se mettront à jour tout seuls sur vos deux iPhone.</p><a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer" className="quiet-link">Ouvrir Supabase <Users size={14}/></a></div> : !sync.session ? <form className="cloud-auth-form" onSubmit={(event) => { event.preventDefault(); void act(() => sync.signIn(email)); }}><label>Votre adresse e-mail<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="vous@exemple.fr" required/></label><button className="primary-button" disabled={busy}><Mail size={15}/>{busy ? 'Envoi…' : 'Recevoir mon lien de connexion'}</button><small>Pas de mot de passe : le lien arrive par e-mail. Commence sur l’iPhone qui contient l’objectif à 200 €, puis crée le carnet partagé depuis cet appareil.</small></form> : <div className="cloud-sync-body"><p>Connecté·e : <strong>{sync.session.user.email}</strong></p>{sync.tripId ? <><div className="cloud-trip-ready"><CheckCircle2 size={16}/><span>Ce carnet est relié au cloud. Vos changements se sauvegardent automatiquement.</span></div>{sync.inviteCode && <div className="invite-code-row"><div><small>Code à saisir sur les autres appareils</small><strong>{sync.inviteCode}</strong></div><button className="quiet-button" onClick={() => void copyCode()}><Copy size={14}/>Copier</button></div>}</> : <><div className="cloud-setup-note"><p>Sur l’iPhone avec les bonnes données, crée le carnet. Ensuite, connecte le Mac et l’iPhone de Lana, puis saisis sur chacun le code affiché ici.</p></div><button className="primary-button" disabled={busy} onClick={() => void act(sync.createTrip)}><Cloud size={15}/>{busy ? 'Création…' : 'Créer notre carnet partagé'}</button><div className="join-trip-row"><label>Ou entrez le code reçu de Rayan<input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="CODE DU CARNET" maxLength={12}/></label><button className="quiet-button" disabled={busy || code.trim().length < 8} onClick={() => void act(() => sync.joinTrip(code))}><Users size={14}/>Rejoindre</button></div></>}<button className="cloud-signout" onClick={() => void act(sync.signOut)}><RefreshCw size={12}/>Changer de compte</button></div>}
    {(sync.message || copyNote) && <p className="cloud-message" role="status">{copyNote || sync.message}</p>}
    {sync.status === 'error' && sync.tripId && <button className="quiet-button" onClick={() => window.location.reload()}><RefreshCw size={13}/>Rafraîchir la connexion</button>}
  </section>;
}
