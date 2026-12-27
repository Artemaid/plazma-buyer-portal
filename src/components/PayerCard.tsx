import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import type { Payer } from '../domain/types';
import { copyToClipboard } from '../utils/clipboard';

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  async function handleCopy() {
    const success = await copyToClipboard(value);
    if (!success) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }
  return (
    <div className="copy-field">
      <span>{label}</span>
      <div><strong>{value}</strong><button type="button" aria-label={`Скопировать ${label}`} onClick={handleCopy}>{copied ? <Check size={14} /> : <Copy size={14} />}</button></div>
    </div>
  );
}

export function PayerCard({ payer }: { payer: Payer }) {
  return (
    <section className="surface-card payer-card" aria-labelledby="payer-title">
      <div className="section-heading"><div><div className="eyebrow">Плательщик</div><h2 id="payer-title">{payer.name}</h2></div><span className="training-chip">Учебные данные</span></div>
      <div className="payer-grid">
        <CopyField label="ИНН" value={payer.inn} />
        <CopyField label="КПП" value={payer.kpp} />
        <CopyField label="Email" value={payer.email} />
        <CopyField label="Адрес" value={payer.address} />
      </div>
      <p className="safety-note"><span aria-hidden="true">!</span> {payer.note}</p>
    </section>
  );
}
