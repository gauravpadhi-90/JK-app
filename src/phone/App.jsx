import { useEffect, useState } from 'preact/hooks';
import { getDevice, onDeviceChange, watchFamily, watchDay, watchShlokas, noteDevice, isPreviewData } from '../store/api.js';
import { useWatch, useClock } from '../shared/hooks.js';
import { pinUnlocked } from '../lib/pinSession.js';
import { Welcome } from './Welcome.jsx';
import { Today } from './Today.jsx';
import { Shlokas } from './Shlokas.jsx';
import { Progress } from './Progress.jsx';
import { Settings } from './Settings.jsx';
import { Remote } from './Remote.jsx';
import { PinGate } from './PinPad.jsx';
import { ToastHost, Loading } from './ui.jsx';
import { errorHint } from '../lib/errors.js';

const REMOTE_KEY = 'jk-remote-mode';

function remoteSaved() {
  try {
    return localStorage.getItem(REMOTE_KEY) === '1';
  } catch (e) {
    return false;
  }
}

function saveRemote(on) {
  try {
    on ? localStorage.setItem(REMOTE_KEY, '1') : localStorage.removeItem(REMOTE_KEY);
  } catch (e) {
    /* ignore */
  }
}

export function PhoneApp({ onOpenTv }) {
  const [device, setDev] = useState(getDevice());
  useEffect(() => onDeviceChange(setDev), []);
  useEffect(() => {
    document.body.classList.add('phone-body');
  }, []);
  return (
    <>
      {device.familyId ? <Linked key={device.familyId} onOpenTv={onOpenTv} /> : <Welcome />}
      <ToastHost />
    </>
  );
}

function Linked({ onOpenTv }) {
  const clock = useClock();
  const [family, familyError] = useWatch((cb, err) => watchFamily(cb, err), []);
  const [day] = useWatch((cb, err) => watchDay(clock.date, cb, err), [clock.date]);
  const [shlokas] = useWatch((cb, err) => watchShlokas(cb, err), []);
  const [tab, setTab] = useState('today');
  const [remote, setRemote] = useState(remoteSaved());
  const [gate, setGate] = useState(null);

  useEffect(() => {
    noteDevice().catch(() => {});
  }, []);

  const withPin = (fn, title) => {
    if (pinUnlocked()) return fn();
    setGate({ fn, title });
  };

  if (familyError) return <Loading text={`Could not reach the family's data. ${errorHint(familyError)}`} />;
  if (family === undefined) return <Loading />;
  if (family === null) return <Loading text="This family was not found. Unlink this phone in Settings or ask for a new code." />;

  if (remote) {
    return (
      <Remote
        family={family}
        onExit={() => {
          saveRemote(false);
          setRemote(false);
        }}
      />
    );
  }

  const openTab = (t) => {
    if (t === 'settings' && !pinUnlocked()) {
      setGate({ fn: () => setTab('settings'), title: 'Open Settings' });
      return;
    }
    setTab(t);
    window.scrollTo(0, 0);
  };

  const tabs = [
    ['today', '☀️', 'Today'],
    ['shlokas', '🕉️', 'Shlokas'],
    ['progress', '📈', 'Progress'],
    ['settings', '⚙️', 'Settings'],
  ];

  return (
    <div class="phone">
      <div class="p-header">
        <div class="p-logo">J&amp;K</div>
        <div class="p-title">
          <h1>{(family.kids || []).map((k) => k.name).join(' & ')}</h1>
          <div class="sub">
            {getDevice().name ? `On ${getDevice().name}'s phone` : 'Grown-ups'}
            {isPreviewData() ? ' · preview' : ''}
          </div>
        </div>
      </div>

      {tab === 'today' && (
        <Today
          family={family}
          day={day}
          shlokas={shlokas || []}
          clock={clock}
          withPin={withPin}
          onRemote={() => {
            saveRemote(true);
            setRemote(true);
          }}
        />
      )}
      {tab === 'shlokas' && <Shlokas family={family} shlokas={shlokas || []} clock={clock} withPin={withPin} />}
      {tab === 'progress' && <Progress family={family} day={day} shlokas={shlokas || []} clock={clock} />}
      {tab === 'settings' && (
        <Settings
          family={family}
          onOpenTv={() => withPin(() => (onOpenTv ? onOpenTv() : (window.location.href = './tv.html')), 'Open the TV app here')}
        />
      )}

      <nav class="tabbar">
        <div class="tabs">
          {tabs.map(([id, ico, label]) => (
            <button key={id} class={tab === id ? 'on' : ''} onClick={() => openTab(id)}>
              <span class="ico">{ico}</span>
              {label}
            </button>
          ))}
        </div>
      </nav>

      {gate && (
        <PinGate
          family={family}
          title={gate.title}
          onCancel={() => setGate(null)}
          onUnlock={() => {
            const g = gate;
            setGate(null);
            g.fn();
          }}
        />
      )}
    </div>
  );
}
