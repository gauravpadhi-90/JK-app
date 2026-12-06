import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '../shared/base.css';
import '../phone/phone.css';
import '../tv/tv.css';
import './preview.css';
import { PhoneApp } from '../phone/App.jsx';
import { TvApp } from '../tv/App.jsx';

function useWide() {
  const [wide, setWide] = useState(() => window.innerWidth >= 1100);
  useEffect(() => {
    const on = () => setWide(window.innerWidth >= 1100);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return wide;
}

function Preview() {
  const wide = useWide();
  const [view, setView] = useState('phone');
  useEffect(() => {
    document.body.classList.add('phone-body');
  }, []);
  return (
    <div class={'pv' + (wide ? ' wide' : '')}>
      <div class="pv-bar">
        <b>J &amp; K app · preview</b>
        <span class="pv-note">Data stays in this browser. {wide ? 'Use the arrow keys and Enter on the TV side.' : ''}</span>
        {!wide && (
          <div class="pv-switch">
            <button class={view === 'phone' ? 'on' : ''} onClick={() => setView('phone')}>
              📱 Phone
            </button>
            <button class={view === 'tv' ? 'on' : ''} onClick={() => setView('tv')}>
              📺 TV
            </button>
          </div>
        )}
      </div>
      <div class="pv-body">
        {(wide || view === 'phone') && (
          <div class="pv-phone">
            <PhoneApp onOpenTv={() => setView('tv')} />
          </div>
        )}
        {(wide || view === 'tv') && (
          <div class="pv-tv">
            <div class="pv-tv-frame">
              <TvApp embedded />
            </div>
            <p class="pv-hint">
              TV: tap the tiles, or click here and use the arrow keys, Enter and Esc (Back).
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

render(<Preview />, document.getElementById('app'));
