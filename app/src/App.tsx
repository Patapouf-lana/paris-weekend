import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Bell, CalendarDays, Check, CheckCircle2,
  ChevronDown, ChevronRight, CircleHelp, Clock3, Coffee, Download, ExternalLink,
  Heart, Hotel, Info, Map as MapIcon, MapPin, Moon, MoreHorizontal, Navigation,
  Plus, Search, Settings2, Share2, Sparkles, Sun, Ticket, Trash2, Wallet, X
} from 'lucide-react';
import {
  checkedAt, defaultState, hotelOptions, lineColors, packingTasks, places, starterPlan,
  type Expense, type Kind, type Place, type PlanItem, type Status, type StoredState
} from './data';
import { SharedSyncPanel, useSharedSync, type SharedSync } from './cloudSync';

type Tab = 'home' | 'program' | 'map' | 'budget' | 'more';
const STORE = 'paris-a-deux-state-v1';
const tabs: Array<{ id: Tab; label: string; icon: typeof Heart }> = [
  { id: 'home', label: 'Accueil', icon: Heart }, { id: 'program', label: 'Programme', icon: CalendarDays },
  { id: 'map', label: 'Carte', icon: MapIcon }, { id: 'budget', label: 'Budget', icon: Wallet },
  { id: 'more', label: 'Plus', icon: MoreHorizontal },
];
const kinds: Record<Kind, string> = { culture: 'Culture', food: 'Pause gourmande', atelier: 'À deux', 'plein-air': 'Balade', sport: 'Activité', shopping: 'Adresse à retrouver', hotel: 'Hôtel' };
const categories = ['Hôtel', 'Transports', 'Musées', 'Activités', 'Restaurants', 'Boissons', 'Shopping', 'Imprévus'];

function readSaved(): StoredState {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    const merged = { ...defaultState, ...parsed };
    merged.days = parsed.days === 2 ? 2 : 3;
    if (!parsed.startDate || parsed.startDate === '2027-01-07') merged.startDate = '2027-01-08';
    if (parsed.hotelNightPrice === 63) merged.hotelNightPrice = 60;
    if (!Array.isArray(merged.plan)) merged.plan = starterPlan(merged.days);
    if (merged.days !== parsed.days || merged.startDate !== parsed.startDate) merged.plan = starterPlan(merged.days, merged.plan, merged.startDate);
    if (!Array.isArray(merged.expenses)) merged.expenses = [];
    if (!Array.isArray(merged.checkedTasks)) merged.checkedTasks = [];
    if (!Array.isArray(merged.extraPlaces)) merged.extraPlaces = [];
    return merged;
  } catch { return defaultState; }
}

function dateAt(value: string, offset = 0) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + offset);
  return date;
}
function fmtDate(value: string, offset = 0, options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Intl.DateTimeFormat('fr-FR', options).format(dateAt(value, offset)).replace('.', '');
}
function euro(value: number) { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 }).format(value); }
function priceForPerson(place: Place, age: number, eeaEligible: boolean) {
  if (place.youthFreeBefore && age < place.youthFreeBefore) {
    if (!place.youthRequiresEea || eeaEligible) return place.youthPriceEach ?? 0;
    if (place.youthNonEeaPriceEach !== undefined) return place.youthNonEeaPriceEach;
  }
  return !eeaEligible && place.nonEeaPriceEach !== undefined ? place.nonEeaPriceEach : (place.priceEach ?? 0);
}
function priceForTrip(place: Place, state: StoredState) {
  return priceForPerson(place, state.rayanAge, state.eeaEligible) + priceForPerson(place, state.lanaAge, state.eeaEligible);
}
function priceLabelForPlace(place: Place, state: StoredState) {
  if (place.youthFreeBefore) {
    const rayan = priceForPerson(place, state.rayanAge, state.eeaEligible);
    const lana = priceForPerson(place, state.lanaAge, state.eeaEligible);
    if (rayan === 0 && lana === 0) return `${place.youthPriceLabel ?? 'Gratuit · tarif jeune'} · justificatifs à présenter`;
    if (rayan !== (place.priceEach ?? 0) || lana !== (place.priceEach ?? 0)) return `${euro(rayan)} pour Rayan · ${euro(lana)} pour Lana`;
  }
  return !state.eeaEligible && place.nonEeaPriceEach !== undefined ? `${euro(place.nonEeaPriceEach)} / personne · hors EEE` : place.priceLabel;
}
function mapLink(place: Place, mode: 'apple' | 'google' = 'google') {
  const dest = encodeURIComponent(place.address || place.name);
  return mode === 'apple'
    ? `https://maps.apple.com/?daddr=${dest}&dirflg=r`
    : `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=transit`;
}
function lineBadge(line: string) {
  return <span className="line-badge" style={{ backgroundColor: lineColors[line] ?? '#777', color: line === '1' ? '#1f2937' : '#fff' }} key={line}>{line}</span>;
}
function weatherLabel(code: number) {
  if (code === 0) return 'Ciel dégagé';
  if ([1, 2, 3].includes(code)) return 'Nuages passagers';
  if ([45, 48].includes(code)) return 'Brouillard';
  if (code >= 51 && code <= 67) return 'Pluie possible';
  if (code >= 71 && code <= 77) return 'Neige possible';
  if (code >= 80 && code <= 82) return 'Averses possibles';
  if (code >= 95) return 'Orages possibles';
  return 'Conditions variables';
}

function App() {
  const [state, setState] = useState<StoredState>(readSaved);
  const [day, setDay] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const currentDay = Math.min(day, state.days - 1);
  const sync = useSharedSync(state, setState);
  const [tab, setTab] = useState<Tab>('home');
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [tab]);
  const [detail, setDetail] = useState<Place | null>(null);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [flash, setFlash] = useState('');
  const [liveWeather, setLiveWeather] = useState<{ max: number; min: number; rain: number; code: number } | null>(null);
  const [weatherMessage, setWeatherMessage] = useState('');
  const [todayKey] = useState(new Date().toISOString().slice(0, 10));
  const allPlaces = useMemo(() => {
    const hotel = hotelOptions.find(h => h.id === state.selectedHotel) ?? hotelOptions[0];
    const duration = new Map(state.plan.map(item => [item.id, item.duration]));
    return [...places, ...state.extraPlaces].map(raw => {
      const p = duration.get(raw.id) ? { ...raw, duration: duration.get(raw.id)! } : raw;
      if (!p.hotelStop) return p;
      return { ...p, address: hotel.address, image: hotel.image, imageCaption: hotel.imageCaption,
        coordinates: hotel.coordinates, area: hotel.name, official: hotel.url, lines: [hotel.id === 'meininger' ? '1' : '13'] };
    });
  }, [state.extraPlaces, state.selectedHotel, state.plan]);
  const byId = useMemo(() => new Map(allPlaces.map((p) => [p.id, p])), [allPlaces]);
  const planItems = useMemo(() => [...state.plan].sort((a, b) => a.day - b.day || timeOrder(a.time).localeCompare(timeOrder(b.time))), [state.plan]);
  const required = state.plan.filter(i=>activeItem(i,state) && i.id!=='soiree-choix');
  const completed = required.filter(item => item.status === 'Terminé').length;
  const progress = required.length ? Math.round((completed / required.length) * 100) : 0;
  const spent = state.expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const plannedAdmissions = subtotal(planItems, byId, state);
  const nights = Math.max(0, state.days - 1);
  const hotelTaxPerNight = state.selectedHotel === 'meininger' ? 6.5 : 0;
  const hotelTotal = state.hotelNightPrice == null ? 0 : (state.hotelNightPrice + hotelTaxPerNight) * nights;
  const planned = Math.round((plannedAdmissions + hotelTotal) * 100) / 100;
  const remaining = state.budgetLimit > 0 ? state.budgetLimit - spent : null;
  const upcoming = planItems.find((item) => activeItem(item, state) && item.status !== 'Terminé' && item.id !== 'soiree-choix');
  const nextPlace = upcoming ? byId.get(upcoming.id) : undefined;

  useEffect(() => { localStorage.setItem(STORE, JSON.stringify(state)); }, [state]);
  useEffect(() => {
    document.documentElement.dataset.theme = state.dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.dark ? '#120d10' : '#f6f1e9');
  }, [state.dark]);
  useEffect(() => {
    setLiveWeather(null);
    setWeatherMessage('');
    const target = dateAt(state.startDate).getTime();
    const daysUntil = Math.ceil((target - new Date().getTime()) / 86400000);
    if (daysUntil > 16) { setWeatherMessage('Les prévisions fiables ne sont pas encore publiées.'); return; }
    if (daysUntil < -1) { setWeatherMessage('Le séjour est passé : aucune prévision à afficher.'); return; }
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=48.8566&longitude=2.3522&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=Europe%2FParis&forecast_days=16`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((data) => {
        const index = data.daily.time.indexOf(state.startDate);
        if (index >= 0) setLiveWeather({ max: data.daily.temperature_2m_max[index], min: data.daily.temperature_2m_min[index], rain: data.daily.precipitation_probability_max[index], code: data.daily.weather_code[index] });
        else setWeatherMessage('Prévision quotidienne indisponible pour cette date.');
      })
      .catch(() => setWeatherMessage('Météo indisponible ; vérifiez à l’approche du départ.'));
  }, [state.startDate, todayKey]);

  const notify = useCallback((message: string) => {
    setFlash(message);
    window.setTimeout(() => setFlash(''), 2600);
  }, []);
  const selectDuration = (days: number, presetDate?: string) => {
    setState((prev) => {
      const startDate = presetDate ?? prev.startDate;
      return { ...prev, days, startDate, plan: starterPlan(days, prev.plan, startDate) };
    });
    notify(`Le séjour passe à ${days} jours`);
  };
  const updatePlan = (id: string, patch: Partial<PlanItem>) => setState((prev) => ({ ...prev, plan: prev.plan.map((item) => item.id === id ? { ...item, ...patch } : item) }));
  const removePlanItem = (id: string) => setState((prev) => ({ ...prev, plan: prev.plan.filter((item) => item.id !== id) }));
  const addToPlan = (place: Place) => {
    setState((prev) => {
      if (prev.plan.some((item) => item.id === place.id)) return prev;
      const day = currentDay;
      if (eveningIds.includes(place.id) && prev.plan.some(x => eveningIds.includes(x.id))) return chooseEvening(prev, place.id);
      return { ...prev, plan: [...prev.plan, { id: place.id, day, time: '16:00', status: 'Prévu', custom: true }] };
    });
    notify(`${place.short} ajouté au programme`);
  };
  const addCustomPlace = (name: string, address: string, time: string, day: number) => {
    const id = `custom-${Date.now()}`;
    const custom: Place = { id, name, short: name, kind: 'culture', address: address || 'Adresse à ajouter', area: 'À organiser', lines: [], description: 'Votre étape personnalisée. Ajoutez une adresse et un prix quand vous les avez.', duration: 'À définir', priceLabel: 'À renseigner', priceState: 'unknown', priority: 99 };
    setState((prev) => ({ ...prev, extraPlaces: [...prev.extraPlaces, custom], plan: [...prev.plan, { id, day, time, status: 'Prévu', custom: true }] }));
    setDay(day); setSearchOpen(false); setAddOpen(false);
    notify(`${name} ajouté`);
  };
  const openTripDate = (value: string) => setState((prev) => ({ ...prev, startDate: value, plan: starterPlan(prev.days, prev.plan, value) }));
  const addExpense = (expense: Omit<Expense, 'id' | 'date'>) => {
    setState((prev) => ({ ...prev, expenses: [{ ...expense, amount: Number(expense.amount), id: crypto.randomUUID(), date: new Date().toISOString().slice(0, 10) }, ...prev.expenses] }));
    setExpenseOpen(false);
    notify('Dépense ajoutée au carnet');
  };
  const exportJson = () => download(`paris-a-deux-${state.startDate}.json`, JSON.stringify(state, null, 2), 'application/json');
  const exportCsv = () => {
    const rows = [['Date', 'Dépense', 'Catégorie', 'Montant EUR', 'Payé par'], ...state.expenses.map((e) => [e.date, e.title, e.category, String(e.amount), e.paidBy])];
    download(`depenses-paris-${state.startDate}.csv`, rows.map((r) => r.map(csvCell).join(';')).join('\n'), 'text/csv;charset=utf-8');
  };
  const printPlan = () => window.print();

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand-mark" onClick={() => setTab('home')} aria-label="Accueil"><img className="brand-logo" src="./icons/icon-192.png?v=red-20261215" alt=""/><span className="brand-text">PARIS<br />À DEUX</span></button>
      <div className="topbar-center"><div className="eyebrow">LE CARNET DE</div><strong>Rayan <span>&</span> Lana</strong></div>
      <div className="top-actions">
        <button className="icon-button" aria-label="Recherche" onClick={() => {setTab('program'); setSearchOpen(true); window.scrollTo({top:0});}}><Search size={18}/></button>
        <button className="icon-button" aria-label={state.dark ? 'Désactiver le mode sombre' : 'Activer le mode sombre'} onClick={() => setState((p) => ({ ...p, dark: !p.dark }))}>{state.dark ? <Sun size={18}/> : <Moon size={18}/>}</button>
      </div>
    </header>

    <main className="page-wrap">
      {tab === 'home' && <HomePage planned={planned} byId={byId} state={state} setState={setState} next={nextPlace} nextItem={upcoming} progress={progress} completed={completed} onGoProgram={() => {setSearchOpen(false);setDay(upcoming?.day ?? 0); setTab('program');}} onMap={() => setTab('map')} onDetail={setDetail} onDuration={selectDuration} weather={liveWeather} weatherMessage={weatherMessage} daysUntil={Math.ceil((dateAt(state.startDate).getTime() - Date.now()) / 86400000)} />}
      {tab === 'program' && <ProgramPage ideas={searchOpen} showIdeas={setSearchOpen} day={currentDay} setDay={setDay} state={state} setState={setState} items={planItems} byId={byId} onUpdate={updatePlan} onRemove={removePlanItem} onAdd={() => setAddOpen(true)} onDetail={setDetail} onDuration={selectDuration} onDate={openTripDate} onPrint={printPlan} />}
      {tab === 'map' && <MapPage state={state} day={currentDay} setDay={setDay} plan={planItems} items={allPlaces} selectedHotel={state.selectedHotel} onDetail={setDetail} />}
      {tab === 'budget' && <BudgetPage byId={byId} state={state} setState={setState} expenses={state.expenses} spent={spent} planned={planned} remaining={remaining} hotelTotal={hotelTotal} nights={nights} onAddExpense={() => setExpenseOpen(true)} onDeleteExpense={(id) => setState((p) => ({ ...p, expenses: p.expenses.filter((e) => e.id !== id) }))} onCsv={exportCsv} onDuration={selectDuration} />}
      {tab === 'more' && <MorePage state={state} setState={setState} sync={sync} onDetail={setDetail} onExport={exportJson} onImport={(next) => { setState(next); notify('Carnet importé sur cet iPhone'); }} />}
    </main>

    <nav className="bottom-nav" aria-label="Navigation principale">
      {tabs.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${tab === id ? 'active' : ''}`} onClick={() => {setSearchOpen(false);setTab(id);}} aria-current={tab === id ? 'page' : undefined}><span className="nav-icon"><Icon size={19} strokeWidth={tab === id ? 2.4 : 1.8}/></span><span>{label}</span></button>)}
    </nav>
    {flash && <div className="toast"><CheckCircle2 size={17}/>{flash}</div>}
      {detail && <DetailSheet place={detail} state={state} inPlan={state.plan.some((i) => i.id === detail.id)} onClose={() => setDetail(null)} onAdd={() => addToPlan(detail)} />}
    {expenseOpen && <ExpenseModal onClose={() => setExpenseOpen(false)} onSave={addExpense} />}
    {addOpen && <AddActivityModal initialDay={currentDay} days={state.days} onClose={() => setAddOpen(false)} onSave={addCustomPlace} />}
  </div>;
}

function HomePage(props: {
  planned: number; byId: Map<string, Place>;
  state: StoredState; setState: React.Dispatch<React.SetStateAction<StoredState>>; next?: Place; nextItem?: PlanItem;
  progress: number; completed: number; onGoProgram: () => void; onMap: () => void; onDetail: (p: Place) => void;
  onDuration: (days: number, date?: string) => void; weather: { max: number; min: number; rain: number; code: number } | null; weatherMessage: string; daysUntil: number;
}) {
  const { state, setState } = props;
  const endDate = fmtDate(state.startDate, state.days - 1, { weekday: 'short', day: 'numeric', month: 'short' });
  const durationLabel = `${state.days} jours · ${Math.max(0, state.days - 1)} nuits`;
  const rink = state.plan.find(i => i.id === 'troca-glace' && activeItem(i, state));
  const destination = rink && props.byId.get(rink.id);
  return <>
    <div className="intro-row"><div><div className="eyebrow">{fmtDate(state.startDate, 0, { month: 'long', year: 'numeric' }).toLocaleUpperCase('fr-FR')} · NOTRE ÉCHAPPÉE</div><h1>Paris, <em>nous voilà.</em></h1><p className="muted intro-caption">Un week-end à notre façon, à modifier au fil des envies.</p></div><div className="countdown-stamp"><Sparkles size={16}/><span>{props.daysUntil > 0 ? `J − ${props.daysUntil}` : 'C’est parti'}</span></div></div>
    <section className="hero-photo" aria-label="Cour Napoléon et pyramide du Louvre" style={{ backgroundImage: "linear-gradient(90deg,rgba(29,34,30,.65),rgba(30,30,30,.08) 80%),linear-gradient(0deg,rgba(27,24,21,.5),transparent 50%),url(./images/louvre.jpg)" }}>
      <div className="hero-copy"><span className="photo-kicker">NOTRE PETIT CARNET</span><h2>À Paris,<br/>à deux.</h2><p>{fmtDate(state.startDate, 0, { day: 'numeric', month: 'long' })} — {endDate} · {durationLabel}</p><button className="light-button" onClick={props.onGoProgram}>Voir le programme <ArrowRight size={16}/></button></div>
      <div className="hero-sticker"><span>R & L</span><Heart size={16} fill="currentColor"/></div>
      <a className="hero-credit" href="https://commons.wikimedia.org/wiki/File:Louvre_Museum_Wikimedia_Commons.jpg" target="_blank" rel="noreferrer">Photo : Benh LIEU SONG · CC BY-SA 3.0 ↗</a>
    </section>
    <div className="date-strip card-surface">
      <div className="date-title"><CalendarDays size={18}/><div><strong>{fmtDate(state.startDate, 0, { weekday: 'long', day: 'numeric', month: 'long' })} → {fmtDate(state.startDate, state.days - 1, { weekday: 'long', day: 'numeric', month: 'long' })}</strong><small>{state.days} jours · {state.days - 1} nuits · Rayan & Lana</small></div></div>
      <label className="date-input-label">Modifier<input type="date" value={state.startDate} onChange={(e) => props.onDuration(3, e.target.value)}/></label>
    </div>
    <section className="home-feature-grid">
      <article className="next-card card-surface">
        {destination && rink ? <button className="feature-rink" onClick={() => props.onDetail(destination)}>
          <img src={destination.image} alt="" />
          <span><span className="section-kicker">{fmtDate(state.startDate, rink.day)} · {rink.time}</span>
          <strong>Patins au Trocadéro</strong><small>{rink.status === 'Réservé' ? 'Réservé' : 'Séance à confirmer'} · {euro(priceForTrip(destination, state))} à deux</small></span><ChevronRight size={17}/>
        </button> : <button className="text-button" onClick={props.onGoProgram}>Parcourir nos journées <ArrowRight size={16}/></button>}
      </article>
      <article className="weather-card card-surface">
        <div className="weather-icon"><Sun size={24}/></div>
        <div><div className="section-kicker">MÉTÉO À PARIS</div>{props.weather ? <><strong>{Math.round(props.weather.min)}° — {Math.round(props.weather.max)}°</strong><small>{weatherLabel(props.weather.code)} · {props.weather.rain}% de risque de pluie</small></> : <><strong>Prévision à venir</strong><small>{props.weatherMessage || 'Météo réelle chargée à l’approche du départ.'}</small></>}</div>
      </article>
    </section>
    <section className="section-block">
      <div className="section-heading"><div><div className="eyebrow">LE FIL DE NOS JOURNÉES</div><h2>Ça commence par…</h2></div><button className="round-arrow" onClick={props.onGoProgram} aria-label="Ouvrir le programme"><ArrowRight size={18}/></button></div>
      {props.next && props.nextItem ? <article className="next-activity card-surface" onClick={() => props.onDetail(props.next!)}>
        <div className="activity-time"><span>JOUR {props.nextItem.day + 1}</span><strong>{props.nextItem.time}</strong></div>
        <div className="activity-copy"><div className="section-kicker">PROCHAINE ÉTAPE · {kinds[props.next.kind].toUpperCase()}</div><h3>{props.next.name}</h3><p>{props.next.area} <span>·</span> {props.next.duration}</p><div className="line-list">{props.next.lines.slice(0, 4).map(lineBadge)}</div></div>
        <button className="route-button" onClick={(event) => { event.stopPropagation(); window.open(mapLink(props.next!), '_blank', 'noopener,noreferrer'); }}><Navigation size={16}/>Itinéraire</button>
      </article> : <div className="empty-card">Le programme est tout coché. Profitez de Paris.</div>}
    </section>
    <section className="progress-section card-surface">
      <div className="progress-top"><div><div className="section-kicker">NOTRE PETIT COMPTEUR</div><strong>{props.completed} / {state.plan.filter(i=>activeItem(i,state) && i.id!=='soiree-choix').length} étapes faites</strong></div><span className="progress-number">{props.progress}%</span></div>
      <div className="progress-track"><i style={{ width: `${props.progress}%` }}/></div>
      <div className="progress-bottom"><span>Les souvenirs se cochent, les dépenses restent à part.</span><button className="text-button" onClick={props.onGoProgram}>Voir tout</button></div>
    </section>
    <section className="section-block">
      <div className="section-heading"><div><div className="eyebrow">NOS ADRESSES PRÉFÉRÉES</div><h2>Un peu de Paris</h2></div><button className="inline-link" onClick={props.onGoProgram}>Tout voir <ArrowRight size={14}/></button></div>
      <div className="editorial-cards">
        {['louvre', 'gutea', 'black-angus'].map((id, i) => { const place = places.find((p) => p.id === id)!; return <button className={`editorial-card editorial-${i}`} key={id} onClick={() => props.onDetail(place)}><img src={place.image} alt="" loading="lazy"/><span className="editorial-scrim"/><span className="editorial-tag">{i === 0 ? 'UN GRAND CLASSIQUE' : i === 1 ? 'À DEUX, ON CRÉE' : 'LE DÉJEUNER DU DIMANCHE'}</span><strong>{place.short}</strong>{place.imageCaption && <span className="editorial-img-label">{place.imageCaption}</span>}<span className="editorial-arrow"><ArrowUp size={15}/></span></button>; })}
      </div>
    </section>
    <section className="quick-stats">
      <div><Wallet size={17}/><span>Dépensé</span><strong>{euro(state.expenses.reduce((s, e) => s + e.amount, 0))}</strong></div>
      <div><Ticket size={17}/><span>Prévision à deux</span><strong>{euro(props.planned)}</strong></div>
      <div><MapPin size={17}/><span>Lieux au carnet</span><strong>{props.byId.size}</strong></div>
    </section>
    <div className="privacy-note"><Check size={14}/>Modifiable à tout moment · {durationLabel}. <button onClick={() => setState((p) => ({ ...p, dark: !p.dark }))}>Thème {state.dark ? 'sombre' : 'clair'}</button></div>
  </>;
}

type DayProps = { day: number; setDay: (day: number) => void; state: StoredState };
const eveningIds = ['soiree-choix', 'arcade-opera', 'mouffetard-option'];
function chooseEvening(state: StoredState, id: string): StoredState {
  return { ...state, plan: state.plan.map(item => eveningIds.includes(item.id)
    ? { ...item, id, status: 'Prévu', note: undefined } : item) };
}
function timeOrder(time: string) {
  // Early-morning returns belong to the previous evening. An open time comes last.
  return !time ? '99' : time < '04:00' ? '25' + time : time;
}
function activeItem(item: PlanItem, state: StoredState) {
  return item.day < state.days && item.status !== 'Annulé';
}
function subtotal(items: PlanItem[], byId: Map<string, Place>, state: StoredState) {
  const total = items.reduce((sum, item) => {
    const place = byId.get(item.id);
    return sum + (place && activeItem(item, state) ? priceForTrip(place, state) : 0);
  }, 0);
  return Math.round(total * 100) / 100;
}
function costText(place: Place, state: StoredState) {
  if (place.id === 'nuit-1' || place.id === 'nuit-2') return state.hotelNightPrice == null ? 'Prix à préciser' : euro(state.hotelNightPrice) + ' / nuit';
  if (place.id === 'arrivee') return 'Chambre double';
  if (place.id === 'soiree-choix') return 'Facultatif';
  if (place.priceEach == null) return place.priceLabel;
  const price = priceForTrip(place, state);
  if (!price) return 'Gratuit';
  const prefix = place.priceState === 'estimate' ? '≈ ' : place.id === 'black-angus' ? 'Dès ' : '';
  return prefix + euro(price);
}
function Days({day,setDay,state}: DayProps) {
  return <div className="journeys" role="group" aria-label="Jour du séjour">
    {Array.from({length:state.days},(_,i) => <button key={i} aria-pressed={i===day} onClick={() => setDay(i)}>
      {fmtDate(state.startDate,i,{weekday:'short',day:'numeric'})}
    </button>)}
  </div>;
}
function ProgramPage(props: DayProps & {
  ideas:boolean; showIdeas:(value:boolean)=>void;
  setState: React.Dispatch<React.SetStateAction<StoredState>>; items: PlanItem[]; byId: Map<string, Place>;
  onUpdate: (id: string, patch: Partial<PlanItem>) => void; onRemove: (id: string) => void; onAdd: () => void; onDetail: (p: Place) => void;
  onDuration: (days: number, date?: string) => void; onDate: (date: string) => void; onPrint: () => void;
}) {
  const {state, items, byId, day} = props;
  const { ideas, showIdeas } = props;
  const [editing, edit] = useState('');
  const anchor = useRef<HTMLDivElement>(null);
  function openDay(target: number) {
    props.setDay(target);
    edit('');
    if ((anchor.current?.getBoundingClientRect().top ?? 0)<0) anchor.current?.scrollIntoView({behavior:'instant'});
  }
  const [query, search] = useState('');
  const scheduled = new Set(items.map(i => i.id));
  const hasOption = eveningIds.some(id => scheduled.has(id));
  const extras = [...byId.values()].filter(p => (query.trim() || !scheduled.has(p.id)) &&
    (query.trim() || !(hasOption && eveningIds.includes(p.id))) && p.id !== 'quad' &&
    (p.name + ' ' + p.area).toLowerCase().includes(query.toLowerCase().trim()));
  const dates = Array.from({length:state.days},(_,i)=>fmtDate(state.startDate,i,{weekday:'long',day:'numeric',month:'long'}));
  const pick = (id: string) => { props.setState(prev => chooseEvening(prev, id)); edit(''); };
  const overflow = items.filter(item => item.day >= state.days);
  return <>
    <PageLead eyebrow="NOTRE CARNET DE VOYAGE" title={<>Le <em>programme</em></>} subtitle="Les prix sont pour deux. Touchez une photo pour ouvrir la fiche." action={<button className="icon-button" onClick={props.onPrint} aria-label="Imprimer les trois journées"><Download size={18}/></button>}/>
    <div className="trip-tools">
      <details className="trip-dates"><summary><CalendarDays size={16}/> {fmtDate(state.startDate,0)} – {fmtDate(state.startDate,state.days-1)}<ChevronDown size={16}/></summary>
        <div><input aria-label="Date d’arrivée" type="date" value={state.startDate} onChange={e => { if(e.target.value) props.onDate(e.target.value); }}/>
        <select aria-label="Durée du séjour" value={state.days} onChange={e => props.onDuration(Number(e.target.value))}><option value={2}>2 jours</option><option value={3}>3 jours</option></select></div>
      </details>
      <button className="text-button" onClick={()=>showIdeas(!ideas)}>{ideas?'Retour':'Idées'} <Sparkles size={15}/></button>
    </div>
    <div ref={anchor}/><Days {...props} setDay={openDay}/>
    {ideas && <section className="ideas-list"><input className="find-idea" placeholder="Chercher parmi les idées" aria-label="Rechercher une idée" value={query} onChange={e=>search(e.target.value)}/>
      {extras.map(place=><article className="idea-card card-surface" key={place.id}>
        {place.image ? <img className="idea-thumb" src={place.image} loading="lazy" alt=""/> : <MapPin/>}
        <button className="idea-open" onClick={()=>props.onDetail(place)}><strong>{place.name}</strong><small>{costText(place,state)}</small></button>
        {scheduled.has(place.id)?<Check size={18}/>:<button className="add-circle" aria-label={'Ajouter '+place.name} onClick={()=>{
          props.setState(prev => prev.plan.some(x=>x.id===place.id) ? prev : hasOption && eveningIds.includes(place.id) ? chooseEvening(prev, place.id) : {...prev,plan:[...prev.plan,{id:place.id,day,time:'16:00',status:'Prévu',custom:true}]});showIdeas(false);edit(place.id);
        }}><Plus size={16}/></button>}
      </article>)}
      {!extras.length && <p>Aucune idée trouvée. Vous pouvez ajouter une étape.</p>}
    </section>}
    {dates.map((date,index)=>{
      const list=items.filter(item=>item.day===index);
      const daily=subtotal(list,byId,state);
      return <section className={'journey-day '+(ideas || index!==day ? 'print-only' : '')} key={index}>
        <header className="journey-heading" style={{backgroundImage:"linear-gradient(90deg,rgba(18,9,13,.83),rgba(22,9,14,.32) 60%,rgba(15,8,14,.66)),url(./images/carnet/"+['champs','paris-soir','tuileries'][index]+".webp)"}}><div><div className="eyebrow">{date}</div>
          <h2>{['Les retrouvailles','Paris et ses lumières','Derniers moments'][index]}</h2></div>
          <span><b>{euro(daily)}</b>hors hôtel</span>
        </header>
        {list.map(item=>{
          const p=byId.get(item.id);
          if(!p) return null;
          const option=eveningIds.includes(item.id);
          const isOpen=editing===p.id;
          const done=item.status==='Terminé';
          return <article className={'stop-card card-surface '+(done?'complete':'')} key={item.id}>
            <div className="stop-summary">
              <button className="stop-open" onClick={()=>props.onDetail(p)}>
                {p.image ? <img src={p.image} alt="" loading="lazy" className={'stop-photo pic-'+p.id}/> : <span className="stop-photo"><MapPin/></span>}
                <span className="stop-copy">
                  <span className="stop-time">{item.time || 'À définir'} {item.time && item.time<'04:00' && <small>+1 j</small>} <span>{item.status==='Prévu' ? '' : item.status}</span></span>
                  <strong>{p.name}</strong>
                  <span className="stop-cost">{item.status==='Annulé'?'Hors budget':costText(p,state)}</span>
                </span>
              </button>
              <button aria-label={'Modifier '+p.name} aria-expanded={isOpen} className="stop-edit" onClick={e=>{const card=e.currentTarget.closest('article');edit(isOpen?'':p.id);if(!isOpen)requestAnimationFrame(()=>card?.scrollIntoView({block:'center'}));}}><Settings2 size={17}/></button>
            </div>
            {item.note && <p className="stop-note">{item.note}</p>}
            {option && <div className="evening"><span>Le choix de Lana</span><div>
              {eveningIds.map((id,i)=>byId.has(id) && <button key={id} aria-pressed={id===item.id} onClick={()=>pick(id)}>
                {i>0 && <img alt="" loading="lazy" src={byId.get(id)?.image}/>}
                {['À décider','Arcade','Bowling'][i]}<small>{['Facultatif','Selon jeux','27 € à deux'][i]}</small></button>)}
            </div></div>}
            {isOpen && <div className="stop-fields">
              <label>Jour<select value={item.day} onChange={e=>{const target=Number(e.target.value);props.onUpdate(p.id,{day:target});props.setDay(target);}}>{dates.map((d,i)=><option value={i} key={i}>{d}</option>)}</select></label>
              <label>Heure<input type="time" value={item.time} onChange={e=>props.onUpdate(p.id,{time:e.target.value})}/></label>
              <label>Statut<select value={item.status} onChange={e=>props.onUpdate(p.id,{status:e.target.value as Status})}>{['À faire','Prévu','Réservé','En cours','Terminé','Annulé'].map(s=><option key={s}>{s}</option>)}</select></label>
              <button className="remove-stop" onClick={()=>{props.onRemove(p.id);edit('');}}><Trash2 size={15}/> Retirer</button>
              <label className="stop-memo">Note<textarea value={item.note??''} onChange={e=>props.onUpdate(p.id,{note:e.target.value})}/></label>
            </div>}
            <div className="stop-footer">
              <button aria-pressed={done} onClick={()=>props.onUpdate(p.id,{status:done?'Prévu':'Terminé'})}>{done?<CheckCircle2 size={15}/>:<span className="empty-check"/>}{done?'Fait':'Marquer fait'}</button>
              {p.address && <a target="_blank" rel="noreferrer" href={mapLink(p)}><Navigation size={14}/> Itinéraire</a>}
            </div>
          </article>;
        })}
        {!list.length && <p>Journée libre. Ajoutez une idée à votre programme.</p>}
      </section>;
    })}
    {overflow.map(item=><div className="out-of-range" key={item.id}>{byId.get(item.id)?.name} · hors séjour <select value="" aria-label="Replacer cette étape" onChange={e=>props.onUpdate(item.id,{day:Number(e.target.value)})}><option disabled value="">Déplacer</option>{dates.map((d,i)=><option key={i} value={i}>{d}</option>)}</select></div>)}
    <div className="add-row"><button className="primary-button" onClick={props.onAdd}><Plus size={17}/>Ajouter une étape</button><button className="quiet-button" onClick={props.onPrint}>Imprimer / PDF</button></div>
  </>;
}


function MapPage({ state, day, setDay, plan, items, selectedHotel, onDetail }: DayProps & { plan: PlanItem[]; items: Place[]; selectedHotel: string; onDetail: (p: Place) => void }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<L.Map | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const [filter, setFilter] = useState<'trip' | 'all' | Kind>('trip');
  const [focused, setFocused] = useState<Place | null>(null);
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [locationMessage, setLocationMessage] = useState('Touchez un repère pour afficher son adresse et ouvrir Google Maps.');
  const mapItems = useMemo(() => {
    const hotel = hotelOptions.find((h) => h.id === selectedHotel) ?? hotelOptions[0];
    const hotelPlace: Place = { id: `hotel-${hotel.id}`, name: hotel.name, short: hotel.name, kind: 'hotel', address: hotel.address, area: 'Hôtel', coordinates: hotel.coordinates, image: hotel.image, lines: [hotel.id === 'meininger'?'1':'13'], description: hotel.detail, duration: 'Séjour', priceLabel: hotel.rate, priceState: 'check', priority: 0, official: hotel.url };
    if (filter !== 'trip') return [...items.filter(p => p.coordinates && !p.hotelStop), hotelPlace];
    const ordered = plan.filter(i => i.day === day && activeItem(i,state))
      .map(i=>items.find(p=>p.id === i.id)).filter((p):p is Place=>!!p?.coordinates);
    return ordered.filter((p,i) => ordered.findIndex(other => String(other.coordinates) === String(p.coordinates)) === i);
  }, [items, selectedHotel, filter, plan, day, state]);
  useEffect(() => {
    if (!mapRef.current || leafletRef.current) return;
    const map = L.map(mapRef.current, { zoomControl: false, scrollWheelZoom: false }).setView([48.8566, 2.3522], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    leafletRef.current = map; markerLayerRef.current = layer;
    window.setTimeout(() => map.invalidateSize(), 120);
    return () => { map.remove(); leafletRef.current = null; markerLayerRef.current = null; };
  }, []);
  useEffect(() => {
    const map = leafletRef.current; const layer = markerLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    const shown = mapItems.filter((p) => filter === 'all' || filter === 'trip' || p.kind === filter);
    if (shown.length) {
      map.fitBounds(shown.map(p=>p.coordinates!), {padding:[42,50], maxZoom:15, animate:false});
    }
    shown.forEach((place,index) => {
      if (!place.coordinates) return;
      const accent = place.kind === 'hotel' ? '#24221f' : place.kind === 'food' ? '#cb563f' : place.kind === 'atelier' ? '#b88442' : place.kind === 'sport' ? '#6d7160' : '#73896f';
      const markerLetter = filter === 'trip' ? String(index+1) : place.kind === 'hotel' ? '⌂' : place.short.slice(0, 1).replace(/[&<>"']/g, '•');
      const icon = L.divIcon({ className: 'map-div-icon', html: `<span class="map-pin" style="--pin:${accent}">${markerLetter}</span>`, iconSize: [36, 36], iconAnchor: [18, 30] });
      const marker = L.marker(place.coordinates, { icon, title:place.short }).addTo(layer);
      marker.bindTooltip(Object.assign(document.createElement('span'),{textContent:place.short}), { direction: 'top', offset: [0, -20] });
      marker.on('click', () => {setFocused(place);marker.openTooltip();});
    });
  }, [mapItems, filter]);
  const centerMap = (coords: [number, number], zoom = 15) => leafletRef.current?.flyTo(coords, zoom, { duration: 0.7 });
  const locate = () => {
    if (!navigator.geolocation) { setLocationMessage('La géolocalisation n’est pas disponible sur ce navigateur.'); return; }
    setLocationMessage('En attente de l’autorisation de localisation…');
    navigator.geolocation.getCurrentPosition((pos) => {
      const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
      setPosition(coords); centerMap(coords, 15); setLocationMessage('Votre position apparaît uniquement sur cet appareil.');
      if (markerLayerRef.current) L.circleMarker(coords, { radius: 8, color: '#fff', weight: 3, fillColor: '#387fe8', fillOpacity: 1 }).addTo(markerLayerRef.current).bindTooltip('Vous êtes ici');
    }, () => setLocationMessage('Position non partagée. Vous pouvez toujours ouvrir un itinéraire externe.'), { enableHighAccuracy: true, timeout: 10000 });
  };
  const shown = mapItems.filter(p=>filter === 'trip' || filter === 'all' || p.kind === filter);
  const selected = shown.find(p=>p.id===focused?.id) ?? shown[0];
  const filters: Array<[typeof filter, string]> = [['trip', 'Parcours'], ['all', 'Tout'], ['plein-air','Balades'], ['culture', 'Culture'], ['food', 'Adresses'], ['atelier', 'À deux'], ['sport', 'Sport'], ['hotel', 'Hôtel']];
  return <>
    <PageLead eyebrow="TOUS NOS LIEUX, SUR LA MÊME CARTE" title={<>Paris en <em>mouvement.</em></>} subtitle="Choisissez un filtre, touchez un repère, puis ouvrez le trajet dans Google Maps." action={<button className="icon-button" aria-label="Me localiser" onClick={locate}><Navigation size={18}/></button>} />
    <Days day={day} state={state} setDay={d=>{setDay(d);setFilter('trip');setFocused(null); mapRef.current?.scrollIntoView({block:'center'});}}/>
    <div className="map-filter-row">{filters.map(([id, label]) => <button key={id} className={`filter-chip ${filter === id ? 'selected' : ''}`} onClick={() => {setFilter(id);setFocused(null);}}>{label}</button>)}</div>
    <div className="map-frame"><div className="map-deco-label"><span className="map-live-dot"/>PLAN DE PARIS <i>·</i> {mapItems.filter((p) => filter === 'all' || filter === 'trip' || p.kind === filter).length} repères</div><div className="leaflet-map" ref={mapRef} aria-label="Carte interactive des lieux du séjour"/></div>
    <div className="map-lower"><div className="map-note"><MapPin size={15}/>{locationMessage}</div><div className="map-legend"><span><i className="legend-dot culture-dot"/>Culture & balades</span><span><i className="legend-dot food-dot"/>Adresses</span><span><i className="legend-dot atelier-dot"/>Ateliers</span><span><i className="legend-dot sport-dot"/>Activités</span><span><i className="legend-dot hotel-dot"/>Hôtel</span></div></div>
    {selected && <article className="selected-place card-surface"><div className="selected-place-thumb" style={{ backgroundImage: selected.image ? `url(${selected.image})` : undefined }}/><div className="selected-place-copy"><span className="eyebrow">{kinds[selected.kind].toUpperCase()} · {selected.area}</span><h3>{selected.name}</h3><p>{selected.address}</p><div className="line-list">{selected.lines.map(lineBadge)}</div></div><button className="close-focus" onClick={() => setFocused(null)} aria-label="Fermer la fiche"><X size={15}/></button><div className="map-actions"><a className="primary-button" href={mapLink(selected)} target="_blank" rel="noreferrer"><Navigation size={15}/>Ouvrir dans Google Maps</a><button className="quiet-link" onClick={() => onDetail(selected)}>Fiche du lieu <ChevronRight size={14}/></button></div></article>}
    <div className="transit-card card-surface"><div className="transit-icon"><Navigation size={18}/></div><div><span className="eyebrow">TRANSPORT EN DIRECT</span><h3>Pas de faux horaires</h3><p>Les lignes et stations utiles sont indiquées sur les fiches. Pour le meilleur trajet, les passages et perturbations en direct, ouvre Google Maps ou Bonjour RATP.</p></div><a href="https://www.ratp.fr/" target="_blank" rel="noreferrer" className="transit-link">Bonjour RATP <ExternalLink size={14}/></a></div>
    <section className="section-block"><div className="section-heading"><div><div className="eyebrow">LE CARNET DE LIEUX</div><h2>{filter==='trip'?'Dans l’ordre du jour':'Nos adresses'}</h2></div></div><div className="map-place-list">{shown.map((p,i) => <button key={p.id} className="map-place-row" onClick={() => { setFocused(p); mapRef.current?.scrollIntoView({block:'center'}); if (p.coordinates) centerMap(p.coordinates); }}><span className="place-pin-mini" style={{ background: p.kind === 'food' ? '#cb563f' : p.kind === 'hotel' ? '#24221f' : p.kind === 'atelier' ? '#b88442' : p.kind === 'sport' ? '#6d7160' : '#73896f' }}>{filter==='trip'?i+1:'•'}</span><span><strong>{p.name}</strong><small>{p.area} · {p.address}</small></span><ChevronRight size={16}/></button>)}</div></section>
  </>;
}

function BudgetPage(props: {
  byId: Map<string,Place>;
  state: StoredState; setState: React.Dispatch<React.SetStateAction<StoredState>>; expenses: Expense[]; spent: number; planned: number; remaining: number | null; hotelTotal: number; nights: number;
  onAddExpense: () => void; onDeleteExpense: (id: string) => void; onCsv: () => void; onDuration: (days: number) => void;
}) {
  const [newBudget, setNewBudget] = useState(String(props.state.budgetLimit || ''));
  const cats = new Map<string, number>();
  props.expenses.forEach((expense) => cats.set(expense.category, (cats.get(expense.category) ?? 0) + expense.amount));
  const maxCategory = Math.max(1, ...cats.values());
  const nights = Math.max(0, props.state.days - 1);
  const rayanShare = props.expenses.reduce((sum, expense) => sum + (expense.paidBy === 'Rayan' ? expense.amount : expense.paidBy === 'À partager' ? expense.amount / 2 : 0), 0);
  const lanaShare = props.expenses.reduce((sum, expense) => sum + (expense.paidBy === 'Lana' ? expense.amount : expense.paidBy === 'À partager' ? expense.amount / 2 : 0), 0);
  useEffect(() => { setNewBudget(String(props.state.budgetLimit || '')); }, [props.state.budgetLimit]);
  const active = props.state.plan.filter(item=>activeItem(item,props.state));
  const pending = active.map(i=>props.byId.get(i.id)).filter((p):p is Place=> !!p && p.priceEach == null && !p.hotelStop && p.id!=='soiree-choix' && p.id!=='pigalle' && p.id!=='train');
  const saveBudget = () => props.setState((p) => ({ ...p, budgetLimit: Math.max(0, Number(newBudget.replace(',','.')) || 0) }));
  return <>
    <PageLead eyebrow="CE QUI EST PRÉVU, CE QUI EST VRAIMENT PAYÉ" title={<>Notre <em>budget.</em></>} subtitle="Terminer une activité ne crée jamais une dépense automatiquement." action={<button className="icon-button" aria-label="Exporter en CSV" onClick={props.onCsv}><Download size={18}/></button>} />
    <section className="budget-hero card-surface"><div className="budget-hero-top"><div><span className="eyebrow">DÉPENSÉ JUSQU’ICI</span><strong className="budget-total">{euro(props.spent)}</strong></div><div className="budget-wallet-icon"><Wallet size={25}/></div></div><div className="budget-meter"><i style={{ width: props.state.budgetLimit ? `${Math.max(0, Math.min(100, (props.spent / props.state.budgetLimit) * 100))}%` : '0%' }}/></div><div className="budget-hero-bottom"><span>{props.remaining === null ? 'Ajoute un objectif pour voir le budget restant.' : `${euro(Math.max(0, props.remaining))} restants`}</span><label>Mon objectif <input value={newBudget} onChange={(e) => setNewBudget(e.target.value)} onBlur={saveBudget} onKeyDown={(e) => e.key === 'Enter' && saveBudget()} inputMode="decimal" placeholder="ex. 600"/> €</label></div></section>
    <div className="budget-summary-grid"><div className="card-surface"><span className="eyebrow">DÉJÀ ENREGISTRÉ</span><strong>{euro(props.spent)}</strong><small>{props.expenses.length} dépense{props.expenses.length > 1 ? 's' : ''}</small></div><div className="card-surface"><span className="eyebrow">PRÉVISION CONNUE</span><strong>{euro(props.planned)}</strong><small>Pour deux, repas inclus</small></div><div className="card-surface"><span className="eyebrow">HÔTEL · {nights} NUITS</span><strong>{props.state.hotelNightPrice == null ? 'À chiffrer' : euro(props.hotelTotal)}</strong><small>{props.state.selectedHotel==='meininger'?'Avec taxe estimée':'Chambre double'}</small></div></div>
    <div className="budget-caveat"><Info size={15}/><span>Hors transports et extras{active.some(i=>i.id==='checkout')?' · départ tardif de 10 $ à part':''}.{pending.length>0 && ' À chiffrer : '+pending.map(p=>p.short).join(', ')+'.'}</span></div>
    <details className="forecast card-surface" open>
      <summary>Prévision à deux <strong>{euro(props.planned)}</strong></summary>
      {Array.from({length:props.state.days},(_,day)=>{
        const list=active.filter(i=>i.day===day);
        return <div key={day}><h3>{fmtDate(props.state.startDate,day)}<b>{euro(subtotal(list,props.byId,props.state))}</b></h3>
          {list.map(i=>props.byId.get(i.id)).filter((p):p is Place=>!!p && priceForTrip(p,props.state)>0).map(p=>
            <p key={p.id}><span>{p.short}</span><b>{costText(p,props.state)}</b></p>)}</div>;
      })}
      <h3>Hôtel · {nights} nuit{nights>1?'s':''}<b>{props.state.hotelNightPrice==null?'À chiffrer':euro(props.hotelTotal)}</b></h3>
      <p>Chacun si partagé à parts égales<b>{euro(props.planned/2)}</b></p>
    </details>
    <section className="section-block"><div className="section-heading"><div><div className="eyebrow">NOTRE CARNET DE DÉPENSES</div><h2>Chaque euro, ensemble</h2></div><button className="primary-button small" onClick={props.onAddExpense}><Plus size={16}/>Ajouter</button></div>
      {props.expenses.length ? <><div className="category-breakdown">{categories.filter((c) => (cats.get(c) ?? 0) > 0).map((category) => <div className="breakdown-row" key={category}><div><span>{category}</span><strong>{euro(cats.get(category) ?? 0)}</strong></div><i><b style={{ width: `${((cats.get(category) ?? 0) / maxCategory) * 100}%` }}/></i></div>)}</div><div className="expense-list">{props.expenses.map((item) => <article className="expense-row card-surface" key={item.id}><div className="expense-bullet">{item.category.slice(0, 1)}</div><div><strong>{item.title}</strong><small>{item.category} · {item.paidBy} · {fmtDate(item.date)}</small></div><b>{euro(item.amount)}</b><button className="subtle-icon" aria-label="Supprimer la dépense" onClick={() => props.onDeleteExpense(item.id)}><Trash2 size={15}/></button></article>)}</div></> : <div className="empty-card budget-empty"><Wallet size={22}/><strong>Encore rien de dépensé</strong><span>Ajoutez le montant réellement payé, avec la personne qui a réglé.</span><button className="text-button" onClick={props.onAddExpense}>Saisir la première dépense <ArrowRight size={14}/></button></div>}
    </section>
    <div className="payer-note"><div className="payer-total"><span>R</span><div><strong>Rayan · {euro(rayanShare)}</strong><small>part attribuée</small></div></div><div className="payer-total"><span>L</span><div><strong>Lana · {euro(lanaShare)}</strong><small>part attribuée</small></div></div><p>Les dépenses « à partager » sont réparties moitié-moitié. Les montants ne calculent pas encore de remboursement.</p></div>
  </>;
}

function MorePage({ state, setState, sync, onDetail, onExport, onImport }: {
  state: StoredState; setState: React.Dispatch<React.SetStateAction<StoredState>>; sync: SharedSync; onDetail: (p: Place) => void; onExport: () => void; onImport: (s: StoredState) => void;
}) {
  const importRef = useRef<HTMLInputElement>(null);
  const selectedHotel = hotelOptions.find((h) => h.id === state.selectedHotel) ?? hotelOptions[0];
  const grandPalaisOverlaps = dateAt(state.startDate, state.days - 1) >= new Date('2026-12-12T12:00:00') && dateAt(state.startDate) <= new Date('2027-01-06T12:00:00');
  const toggleTask = (task: string) => setState((p) => ({ ...p, checkedTasks: p.checkedTasks.includes(task) ? p.checkedTasks.filter((x) => x !== task) : [...p.checkedTasks, task] }));
  return <>
    <PageLead eyebrow="LE RESTE DU CARNET" title={<>Nos petits <em>plus.</em></>} subtitle="L’hôtel, les préparatifs, les adresses qu’on veut garder." />
    <section className="section-block hotel-section"><div className="section-heading"><div><div className="eyebrow">OÙ POSER NOS VALISES ?</div><h2>Notre hôtel</h2></div><Hotel size={19}/></div><div className="hotel-target"><span><Heart size={14} fill="currentColor"/>{selectedHotel.name}</span><small>Prix par nuit modifiable ci-dessous.</small></div>
      <div className="hotel-cards">{hotelOptions.map((hotel) => { const nights = Math.max(0, state.days - 1); const active = state.selectedHotel === hotel.id; return <article className={`hotel-card card-surface ${active ? 'hotel-selected' : ''}`} key={hotel.id}><div className={`hotel-image hotel-${hotel.id}`} style={{ backgroundImage: `linear-gradient(0deg,rgba(0,0,0,.68),rgba(0,0,0,.04) 70%),url(${hotel.image})` }}><span className="hotel-badge">{active ? 'NOTRE CHOIX' : 'PISTE À COMPARER'}</span><span className="hotel-star">{hotel.id === 'meininger' ? '✳ 4,2' : 'ÉCONOMIQUE'}</span><span className="hotel-image-caption">{hotel.imageCaption}</span></div><div className="hotel-copy"><div className="hotel-title-row"><div><h3>{hotel.name}</h3><p><MapPin size={13}/>{hotel.address}</p>{hotel.imageSource && <a className="hotel-photo-credit" href={hotel.imageSource} target="_blank" rel="noreferrer">Photo : {hotel.imageCredit} ↗</a>}</div><button className={`heart-select ${active ? 'selected' : ''}`} disabled={active} onClick={() => setState((p) => ({ ...p, selectedHotel: hotel.id, hotelNightPrice: hotel.id === 'meininger' ? 60 : 60.96 }))} aria-label="Choisir cet hôtel"><Heart size={18} fill={active ? 'currentColor' : 'none'}/></button></div><div className="hotel-chips"><span><Navigation size={12}/>{hotel.walk}</span><span><Hotel size={12}/>Chambre pour 2</span></div><p className="hotel-detail">{hotel.detail}</p><div className="hotel-price-line"><strong>{hotel.rate}</strong></div><p className="hotel-extra">{hotel.extra}</p>{active && <div className="hotel-edit-price"><label>Prix par chambre / nuit<input type="number" min="0" step="0.01" placeholder="Saisir le tarif exact" value={state.hotelNightPrice ?? ''} onChange={(e) => setState((p) => ({ ...p, hotelNightPrice: e.target.value === '' ? null : Number(e.target.value) }))}/></label>{state.hotelNightPrice != null && <span>Total estimé : <b>{euro((state.hotelNightPrice + (hotel.id === 'meininger' ? 6.5 : 0)) * nights)}</b> · {nights} nuits, taxe estimée incluse pour MEININGER</span>}</div>}<div className="hotel-bottom"><span className="hotel-score">{hotel.score}</span><a href={hotel.url} target="_blank" rel="noreferrer" className="hotel-link">Voir / réserver <ExternalLink size={14}/></a></div></div></article>; })}</div>
      <div className="hotel-search-note"><Info size={15}/><span>Les recherches s’ouvrent chez l’hôtel. Sélectionnez 2 adultes, une chambre privée et les dates du carnet ; comparez le total et l’annulation avant de réserver.</span></div>
    </section>
    <section className="section-block rink-compare"><div className="section-heading"><div><div className="eyebrow">COMPARAISON POUR JANVIER</div><h2>Où chausser les patins ?</h2></div></div><div className="rink-option-list">{[...state.extraPlaces.filter(x=>x.id==='troca-glace'), ...places.filter(x=>x.id.startsWith('rink-'))].map(p=>{ const id=p.id; const unavailable = id === 'rink-grand-palais' && !grandPalaisOverlaps; return <button className={`rink-option card-surface ${unavailable ? 'unavailable' : ''}`} key={id} onClick={() => onDetail(p)}><span className="rink-option-icon"><Ticket size={16}/></span><span className="rink-option-copy"><strong>{p.name}</strong><small>{unavailable ? 'Hors des dates sélectionnées' : p.priceLabel}</small></span><span className={`rink-option-status ${unavailable ? 'off' : ''}`}>{unavailable ? 'Fermé' : 'À vérifier'}</span><ChevronRight size={15}/></button>; })}</div><p className="source-footnote">Pailleron affiche l’entrée la moins chère (location non confirmée) ; Bercy publie entrée et patins séparément. Vérifiez les séances de janvier sur les sites officiels.</p></section>
    <section className="section-block prep-section"><div className="section-heading"><div><div className="eyebrow">JANVIER À PARIS</div><h2>Avant de partir</h2></div><span className="count-chip">{state.checkedTasks.length}/{packingTasks.length}</span></div><div className="packing-card card-surface">{packingTasks.map((task, i) => <button className={`packing-row ${state.checkedTasks.includes(task) ? 'packed' : ''}`} key={task} onClick={() => toggleTask(task)}><span className="packing-check">{state.checkedTasks.includes(task) && <Check size={14}/>}</span><span>{task}</span>{i === 7 && <small>glace</small>}</button>)}</div></section>
    <section className="section-block saved-places"><div className="section-heading"><div><div className="eyebrow">À RETROUVER / À CONFIRMER</div><h2>Adresses en attente</h2></div></div>{['perfume', 'wingstop'].map((id) => { const p = places.find((x) => x.id === id)!; return <button className="saved-place-row" key={id} onClick={() => onDetail(p)}><span className="saved-place-icon"><MapPin size={16}/></span><span><strong>{p.name}</strong><small>{p.address} · {p.priceLabel}</small></span><ChevronRight size={17}/></button>; })}</section>
    <section className="section-block settings-section"><div className="section-heading"><div><div className="eyebrow">VOTRE CARNET RESTE À VOUS</div><h2>Réglages & sauvegarde</h2></div><Settings2 size={19}/></div><div className="settings-card card-surface"><div className="setting-row"><div><strong>Thème sombre</strong><small>Confortable le soir</small></div><button className={`switch ${state.dark ? 'on' : ''}`} onClick={() => setState((p) => ({ ...p, dark: !p.dark }))}><i/></button></div><div className="setting-row"><div><strong>Sauvegarde sur cet iPhone</strong><small>Fonctionne aussi sans réseau.</small></div><span className="saved-state"><CheckCircle2 size={15}/>Active</span></div><div className="age-settings"><strong>Tarifs jeunes · résidents français</strong><small>Âges utilisés pour calculer les entrées ; pièce d’identité à présenter.</small><div className="age-inputs"><label>Rayan<input type="number" min="0" max="99" value={state.rayanAge} onChange={(e) => setState((p) => ({ ...p, rayanAge: Number(e.target.value) }))}/></label><label>Lana<input type="number" min="0" max="99" value={state.lanaAge} onChange={(e) => setState((p) => ({ ...p, lanaAge: Number(e.target.value) }))}/></label></div></div></div><SharedSyncPanel sync={sync}/><details className="backup-details"><summary>Exporter une copie de secours (facultatif)</summary><div className="setting-actions"><button className="quiet-button" onClick={onExport}><Download size={15}/>Exporter le carnet</button><button className="quiet-button" onClick={() => importRef.current?.click()}><ExternalLink size={15}/>Importer une copie</button><input ref={importRef} className="visually-hidden" type="file" accept="application/json" onChange={(e) => { const file = e.target.files?.[0]; if (!file) return; file.text().then((text) => { try { onImport(JSON.parse(text) as StoredState); } catch { alert('Ce fichier ne semble pas être un carnet Paris à deux.'); } }); e.currentTarget.value = ''; }}/></div></details></section>
    <section className="section-block source-list-section"><div className="section-heading"><div><div className="eyebrow">SOURCES ET FIABILITÉ</div><h2>Ce qu’on sait, à la date du {checkedAt}</h2></div></div><div className="source-list">{[
      ['Louvre · horaires & tarifs', 'https://www.louvre.fr/visiter/horaires-tarifs?tab=musee-du-louvre'], ['Black Angus République · carte', 'https://restaurantblackangus.com/black-angus-republique/'], ['Grand Palais de Glace · dates 2026', 'https://www.grandpalais.fr/fr/programme/le-grand-palais-de-glace-2026'], ['Versailles · tarifs', 'https://www.chateauversailles.fr/tarification'], ['Petit Palais · tarifs permanents', 'https://parismusees.paris.fr/fr/votre-visite/tarifs'], ['MEININGER · chambres & accès', 'https://www.meininger-hotels.com/fr/hotels/paris/hotel-paris-porte-de-vincennes/'], ['Transports · horaires en direct', 'https://www.ratp.fr/horaires-metro'], ['Météo · Open-Meteo', 'https://open-meteo.com/']
    ].map(([label, url]) => <a href={url} target="_blank" rel="noreferrer" key={url}>{label}<ExternalLink size={13}/></a>)}</div></section>
    <div className="footer-signoff">Pensé avec soin pour Rayan & Lana <Heart size={13} fill="currentColor"/></div>
  </>;
}

function DetailSheet({ place, state, inPlan, onClose, onAdd }: { place: Place; state: StoredState; inPlan: boolean; onClose: () => void; onAdd: () => void }) {
  const [tab, setTab] = useState<'aperçu' | 'pratique'>('aperçu');
  useEffect(() => {
    const previous=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow=previous;};
  }, []);
  return <div className="sheet-backdrop" onClick={onClose}><section className="detail-sheet" role="dialog" aria-modal="true" aria-label={`Fiche ${place.name}`} onClick={(e) => e.stopPropagation()}><div className="sheet-handle"/><button className="sheet-close" onClick={onClose} aria-label="Fermer"><X size={18}/></button><div className="detail-cover" style={{ backgroundImage: place.image ? `linear-gradient(0deg,rgba(0,0,0,.68),rgba(0,0,0,.02) 76%),url(${place.image})` : undefined }}><span className="detail-cover-tag">{kinds[place.kind].toUpperCase()} · {place.area}</span>{place.imageCaption && <div className="detail-image-attribution"><span>{place.imageCaption}</span>{place.imageSource && <a href={place.imageSource} target="_blank" rel="noreferrer">Photo : {place.imageCredit} ↗</a>}</div>}</div><div className="detail-body"><div className="detail-heading"><div><h2>{place.name}</h2><p><MapPin size={14}/>{place.address}</p></div><button className="detail-save" disabled={inPlan || place.id.startsWith("hotel-")} onClick={onAdd}>{inPlan ? <Check size={16}/> : <Plus size={16}/>}<span>{inPlan ? 'Au programme' : place.id.startsWith('hotel-')?'Hôtel':'Ajouter'}</span></button></div><div className="detail-tabs"><button className={tab === 'aperçu' ? 'selected' : ''} onClick={() => setTab('aperçu')}>À propos</button><button className={tab === 'pratique' ? 'selected' : ''} onClick={() => setTab('pratique')}>Infos pratiques</button></div>
        {tab === 'aperçu' ? <><p className="detail-description">{place.description}</p><div className="detail-info-grid"><div><Clock3 size={15}/><span>Durée conseillée</span><strong>{place.duration}</strong></div><div><Ticket size={15}/><span>Prix pour vous</span><strong>{priceLabelForPlace(place, state)}</strong></div></div><div className={`verification-note state-${place.priceState}`}><span className="state-dot"/><div><strong>{place.priceState === 'verified' ? 'Source officielle consultée' : place.priceState === 'estimate' ? 'Estimation' : place.priceState === 'check' ? 'À vérifier avant le départ' : 'À prévoir'}</strong><small>{place.highlight ?? place.openNote ?? `État de l’information au ${checkedAt}.`}</small></div></div></> : <><div className="detail-practical"><strong>Adresse</strong><p>{place.address}</p><strong>Accès métro / RER proche</strong><div className="line-list">{place.lines.length ? place.lines.map(lineBadge) : <span className="muted">Aucune station vérifiée pour le moment</span>}</div><strong>Horaires / réservations</strong><p>{place.openNote ?? 'À consulter sur le site officiel pour la date exacte du séjour.'}</p><strong>Dernière vérification</strong><p>{checkedAt}</p></div></>}
        {place.official && <a className="official-link" href={place.official} target="_blank" rel="noreferrer">Ouvrir le site officiel <ExternalLink size={14}/></a>}{place.source && <a className="source-link" href={place.source} target="_blank" rel="noreferrer">Source des informations <ExternalLink size={13}/></a>}{place.address && <a className="primary-button detail-route" href={mapLink(place)} target="_blank" rel="noreferrer"><Navigation size={16}/>Ouvrir dans Google Maps</a>}
      </div></section></div>;
}

function ExpenseModal({ onClose, onSave }: { onClose: () => void; onSave: (e: Omit<Expense, 'id' | 'date'>) => void }) {
  const [title, setTitle] = useState(''); const [amount, setAmount] = useState(''); const [category, setCategory] = useState('Restaurants'); const [paidBy, setPaidBy] = useState<'Rayan' | 'Lana' | 'À partager'>('À partager');
  return <div className="sheet-backdrop modal-backdrop" onClick={onClose}><section className="form-modal card-surface" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">NOTRE CARNET DE DÉPENSES</span><h2>Ajouter une dépense</h2></div><button className="icon-button" onClick={onClose}><X size={17}/></button></div><label>Qu’est-ce qu’on a payé ?<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Déjeuner près du Louvre"/></label><div className="form-grid"><label>Montant<input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" type="number" min="0" step="0.01" placeholder="0,00 €"/></label><label>Catégorie<select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label></div><label>Payé par<select value={paidBy} onChange={(e) => setPaidBy(e.target.value as typeof paidBy)}><option>À partager</option><option>Rayan</option><option>Lana</option></select></label><button className="primary-button full-width" disabled={!title.trim() || !Number(amount)} onClick={() => onSave({ title: title.trim(), amount: Number(amount), category, paidBy })}><Check size={16}/>Enregistrer la dépense</button></section></div>;
}

function AddActivityModal({ initialDay, days, onClose, onSave }: { initialDay: number; days: number; onClose: () => void; onSave: (name: string, address: string, time: string, day: number) => void }) {
  const [name, setName] = useState(''); const [address, setAddress] = useState(''); const [time, setTime] = useState('16:00'); const [day, setDay] = useState(initialDay);
  return <div className="sheet-backdrop modal-backdrop" onClick={onClose}><section className="form-modal card-surface" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">UNE ENVIE EN PLUS ?</span><h2>Créer une étape</h2></div><button className="icon-button" onClick={onClose}><X size={17}/></button></div><label>Nom du lieu ou de l’activité<input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Un café au chaud"/></label><label>Adresse, si tu l’as<input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="À ajouter plus tard"/></label><div className="form-grid"><label>Jour<select value={day} onChange={(e) => setDay(Number(e.target.value))}>{Array.from({ length: days }, (_, i) => <option value={i} key={i}>Jour {i + 1}</option>)}</select></label><label>Heure<input type="time" value={time} onChange={(e) => setTime(e.target.value)}/></label></div><button className="primary-button full-width" disabled={!name.trim()} onClick={() => onSave(name.trim(), address.trim(), time, day)}><Plus size={16}/>Ajouter à notre programme</button></section></div>;
}

function PageLead({ eyebrow, title, subtitle, action }: { eyebrow: string; title: React.ReactNode; subtitle: string; action?: React.ReactNode }) {
  return <div className="page-lead"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>;
}

function download(name: string, content: string, type: string) { const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url); }
function csvCell(value: string) { return `"${value.replace(/"/g, '""')}"`; }

export default App;
