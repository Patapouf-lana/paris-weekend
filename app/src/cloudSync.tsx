import { useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { CheckCircle2, Cloud, LoaderCircle, RefreshCw } from 'lucide-react';
import { defaultState, type StoredState } from './data';
import { supabase } from './supabase';

const STATE_ID = 1;
type SyncStatus = 'local' | 'checking' | 'ready' | 'syncing' | 'error';
export type SharedSync = {
  configured: boolean;
  status: SyncStatus;
  message: string;
};

export function useSharedSync(state: StoredState, setState: Dispatch<SetStateAction<StoredState>>): SharedSync {
  const [status, setStatus] = useState<SyncStatus>(supabase ? 'checking' : 'local');
  const [message, setMessage] = useState('');
  const stateRef = useRef(state);
  const readyRef = useRef(false);
  const lastSyncedRef = useRef('');

  useEffect(() => { stateRef.current = state; }, [state]);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setStatus('local');
      return;
    }
    let active = true;
    setStatus('checking');
    setMessage('');

    const applyRemote = (remote: unknown) => {
      if (!remote || typeof remote !== 'object') return;
      const merged = { ...defaultState, ...(remote as Partial<StoredState>) };
      if (!Array.isArray(merged.plan)) merged.plan = defaultState.plan;
      if (!Array.isArray(merged.expenses)) merged.expenses = [];
      if (!Array.isArray(merged.checkedTasks)) merged.checkedTasks = [];
      if (!Array.isArray(merged.extraPlaces)) merged.extraPlaces = [];
      const serialized = JSON.stringify(merged);
      const local = JSON.stringify(stateRef.current);
      if (readyRef.current && local !== lastSyncedRef.current && serialized !== local) return;
      readyRef.current = true;
      lastSyncedRef.current = serialized;
      if (serialized !== local) {
        stateRef.current = merged;
        setState(merged);
      }
      setStatus('ready');
      setMessage('');
    };

    const readRemote = async () => {
      const { data, error } = await client.from('paris_shared_state').select('data').eq('id', STATE_ID).maybeSingle();
      if (!active) return;
      if (error) {
        setStatus('error');
        setMessage('Le carnet partagé ne répond pas. Réessaie dans un instant.');
        return;
      }
      if (!data) {
        const { error: seedError } = await client.from('paris_shared_state')
          .upsert({ id: STATE_ID, data: stateRef.current }, { onConflict: 'id', ignoreDuplicates: true });
        if (!active) return;
        if (seedError) {
          setStatus('error');
          setMessage('Impossible d’initialiser le carnet partagé. Réessaie dans un instant.');
          return;
        }
        const { data: seeded, error: seededError } = await client.from('paris_shared_state').select('data').eq('id', STATE_ID).maybeSingle();
        if (!active) return;
        if (seededError || !seeded) {
          setStatus('error');
          setMessage('Le carnet partagé ne peut pas être chargé. Réessaie dans un instant.');
          return;
        }
        applyRemote(seeded.data);
        return;
      }
      applyRemote(data.data);
    };

    const channel = client.channel('paris-shared-state')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'paris_shared_state', filter: 'id=eq.1' },
        (payload) => applyRemote((payload.new as { data?: unknown }).data))
      .subscribe((channelStatus) => {
        if (channelStatus === 'CHANNEL_ERROR' || channelStatus === 'TIMED_OUT') {
          setMessage('Le suivi instantané a perdu la connexion ; la page réessaie automatiquement.');
        }
      });

    void readRemote();
    const poll = window.setInterval(async () => {
      if (!active || !readyRef.current || JSON.stringify(stateRef.current) !== lastSyncedRef.current) return;
      const { data, error } = await client.from('paris_shared_state').select('data').eq('id', STATE_ID).maybeSingle();
      if (active && !error && data) applyRemote(data.data);
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(poll);
      void client.removeChannel(channel);
    };
  }, [setState]);

  useEffect(() => {
    const client = supabase;
    if (!client || !readyRef.current) return;
    const serialized = JSON.stringify(state);
    if (serialized === lastSyncedRef.current) return;
    const timer = window.setTimeout(async () => {
      setStatus('syncing');
      const { error } = await client.from('paris_shared_state')
        .upsert({ id: STATE_ID, data: state }, { onConflict: 'id' });
      if (error) {
        setStatus('error');
        setMessage('Le carnet reste enregistré sur cet appareil, mais le partage public n’a pas répondu.');
        return;
      }
      lastSyncedRef.current = serialized;
      setStatus('ready');
      setMessage('');
    }, 500);
    return () => window.clearTimeout(timer);
  }, [state]);

  return { configured: Boolean(supabase), status, message };
}

export function SharedSyncPanel({ sync }: { sync: SharedSync }) {
  const label = sync.status === 'ready' ? 'À jour' : sync.status === 'syncing' ? 'Enregistrement…' :
    sync.status === 'checking' ? 'Chargement…' : sync.status === 'error' ? 'À reconnecter' : 'Local seulement';
  return <section className="cloud-sync-card card-surface">
    <div className="cloud-sync-heading">
      <span className="cloud-sync-icon"><Cloud size={18}/></span>
      <div>
        <strong>Carnet partagé en direct</strong>
        <small>Les changements sauvegardés ici apparaissent automatiquement sur tous les appareils qui ouvrent ce lien.</small>
      </div>
      <span className={`cloud-status status-${sync.status}`}>
        {sync.status === 'syncing' || sync.status === 'checking' ? <LoaderCircle size={12} className="spin"/> :
          sync.status === 'ready' ? <CheckCircle2 size={12}/> : <Cloud size={12}/>}
        {label}
      </span>
    </div>
    {!sync.configured ? <div className="cloud-setup-note"><p>La sauvegarde en ligne n’est pas configurée pour cette version du site.</p></div> :
      <div className="cloud-sync-body">
        {sync.status === 'checking' && <p>Récupération du carnet partagé…</p>}
        {sync.status === 'ready' && <div className="cloud-trip-ready"><CheckCircle2 size={16}/><span>Ce carnet est à jour et partagé automatiquement.</span></div>}
        {sync.status === 'syncing' && <p>Enregistrement des dernières modifications…</p>}
        <p>Le lien du site donne accès au carnet : toute personne qui le possède peut voir et modifier les dates, le programme et le budget.</p>
        {sync.message && <p className="cloud-message" role="status">{sync.message}</p>}
        {sync.status === 'error' && <button className="quiet-button" onClick={() => window.location.reload()}><RefreshCw size={13}/>Réessayer</button>}
      </div>}
  </section>;
}
