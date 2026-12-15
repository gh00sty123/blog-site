import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';

type Ad = { network: string; code: string };
type Ads = Record<string, Ad>;

function directLink(code: string) {
  return /^https:\/\/\S+$/i.test(code) && URL.canParse(code);
}

export function useAds() {
  const [active, setActive] = useState<Ads>({});
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!supabase) {
        setError('Connect Supabase to publish ads.');
        setBusy(false);
        return;
      }
      const result = await supabase.rpc('live_ads');
      if (cancelled) return;
      if (result.error) setError(result.error.message);
      else setActive(Object.fromEntries(result.data.map((row: Ad & { slot: string }) => [row.slot, row])));
      setBusy(false);
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  async function update(slot: string, ad?: Ad) {
    if (!supabase || busy) return false;
    if (ad && !directLink(ad.code) && (ad.network === 'SmartLink' || !/<(script|iframe|ins|a|div)\b/i.test(ad.code))) {
      setError('Enter a full HTTPS link or supported ad embed. SmartLink requires a URL.');
      return false;
    }
    setBusy(true);
    const result = await supabase.rpc('set_site_ad', {
      slot, provider: ad?.network ?? null, content: ad?.code ?? null,
    });
    setBusy(false);
    setError(result.error?.message ?? '');
    if (result.error) return false;
    setActive(current => {
      const next = { ...current };
      if (ad) next[slot] = ad;
      else delete next[slot];
      return next;
    });
    return true;
  }
  return { active, busy, error, update };
}

export function LiveAd({ ad }: { ad?: Ad }) {
  if (!ad?.code) return null;
  const link = directLink(ad.code);
  if (!link && ad.network === 'SmartLink') return null;
  return <div style={{ marginBlock: 24, textAlign: 'center' }}>
    <small style={{ display: 'block', marginBottom: 8 }}>Advertisement</small>
    {link
      ? <a href={ad.code} target="_blank" rel="noopener noreferrer sponsored">View sponsored offer ↗</a>
      : <iframe title={ad.network + ' advertisement'} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
          style={{ width: '100%', height: 280, border: 0 }}
          srcDoc={'<!doctype html><meta charset="utf-8"><base target="_blank"><style>body{margin:0;text-align:center}</style>' + ad.code} />}
  </div>;
}
