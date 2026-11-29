import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import Icon from './Icon.jsx';

export function Card({ title, sub, right, children, className = '', id, style }) {
  return (
    <section className={'card ' + className} id={id} style={style}>
      {(title || right) && (
        <div className="card-head">
          <div>
            {title && <h2>{title}</h2>}
            {sub && <p className="muted small">{sub}</p>}
          </div>
          {right && <div className="row gap8 wrap">{right}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kpi({ label, value, note, icon = 'chart', tone, hi, to }) {
  const body = (
    <>
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        <span className="kpi-icon"><Icon name={icon} size={15} /></span>
      </div>
      <span className="kpi-value">{value}</span>
      {note && <span className={'kpi-note ' + (tone || '')}>{note}</span>}
    </>
  );
  const cls = 'kpi' + (hi ? ' kpi-hi' : '') + (to ? ' kpi-link' : '');
  return to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

export const Kpis = ({ children }) => <section className="kpis">{children}</section>;

export function Chip({ children, kind = 'soft' }) {
  return <span className={'chip chip-' + kind}>{children}</span>;
}

export function Seg({ options, value, onChange, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => {
        const v = typeof o === 'string' ? o : o.value;
        const l = typeof o === 'string' ? o : o.label;
        return (
          <button type="button" key={v} className={v === value ? 'on' : ''} aria-pressed={v === value} onClick={() => onChange(v)}>
            {l}
          </button>
        );
      })}
    </div>
  );
}

export function Pills({ options, value, onChange, multi }) {
  return (
    <div className="pills">
      {options.map((o) => {
        const v = typeof o === 'string' ? o : o.value;
        const l = typeof o === 'string' ? o : o.label;
        const on = multi ? value.includes(v) : v === value;
        return (
          <button type="button" key={v} className={'pill' + (on ? ' on' : '') + (multi ? ' multi' : '')} aria-pressed={on}
            onClick={() => (multi ? onChange(on ? value.filter((x) => x !== v) : [...value, v]) : onChange(v))}>
            {l}
          </button>
        );
      })}
    </div>
  );
}

export function Field({ label, hint, children, error }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

export function Group({ label, children, hint }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

export function Stepper({ value, onChange, min = 0, step = 1, label }) {
  return (
    <div className="stepper">
      <button type="button" aria-label={'Decrease ' + label} onClick={() => onChange(Math.max(min, (Number(value) || 0) - step))}><Icon name="minus" size={15} /></button>
      <input type="number" inputMode="numeric" aria-label={label} value={value} min={min} onChange={(e) => onChange(e.target.value === '' ? '' : Math.max(min, Number(e.target.value)))} />
      <button type="button" className="dark" aria-label={'Increase ' + label} onClick={() => onChange((Number(value) || 0) + step)}><Icon name="plus" size={15} /></button>
    </div>
  );
}

export function Btn({ children, kind = 'dark', icon, to, onClick, type = 'button', disabled, className = '', small, ...rest }) {
  const cls = `btn btn-${kind}${small ? ' btn-sm' : ''} ${className}`;
  const inner = <>{icon && <Icon name={icon} size={small ? 14 : 16} />}{children}</>;
  if (to) return <Link to={to} className={cls} {...rest}>{inner}</Link>;
  return <button type={type} className={cls} onClick={onClick} disabled={disabled} {...rest}>{inner}</button>;
}

export function IconBtn({ icon, label, onClick, to, kind = 'soft', badge }) {
  const inner = <><Icon name={icon} size={18} />{badge ? <span className="badge">{badge}</span> : null}</>;
  if (to) return <Link to={to} className={'iconbtn iconbtn-' + kind} aria-label={label}>{inner}</Link>;
  return <button type="button" className={'iconbtn iconbtn-' + kind} aria-label={label} onClick={onClick}>{inner}</button>;
}

export function Table({ head, rows, right = [], empty = 'Nothing here yet.', foot, onRow }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{head.map((h, i) => <th key={i} className={right.includes(i) ? 'r' : ''}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={head.length} className="muted center">{empty}</td></tr>}
          {rows.map((r, ri) => (
            <tr key={ri} className={onRow ? 'clickable' : ''} onClick={onRow ? () => onRow(ri) : undefined}>
              {r.map((c, i) => <td key={i} className={(right.includes(i) ? 'r ' : '') + (i === 0 ? 'b' : '')}>{c}</td>)}
            </tr>
          ))}
        </tbody>
        {foot && <tfoot><tr>{foot.map((c, i) => <td key={i} className={(right.includes(i) ? 'r ' : '') + 'b'}>{c}</td>)}</tr></tfoot>}
      </table>
    </div>
  );
}

export function KV({ k, v, strong = true }) {
  return <div className="kv"><span className="muted">{k}</span><span className={strong ? 'b' : ''}>{v}</span></div>;
}

export function Yellow({ label, value, foot, children }) {
  return (
    <section className="yellow">
      <span className="small b5">{label}</span>
      <span className="big">{value}</span>
      {foot && <span className="xs">{foot}</span>}
      {children}
    </section>
  );
}

export function Bar({ value, max, danger }) {
  const w = max ? Math.min(100, (value / max) * 100) : 0;
  return <div className="bar"><div style={{ width: w + '%' }} className={danger ? 'danger' : ''} /></div>;
}

export function BarChart({ data, height = 200, format = (v) => v, peak }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const pk = peak ?? data.reduce((bi, d, i) => (d.value > data[bi].value ? i : bi), 0);
  return (
    <div className="barchart" role="img" aria-label="Bar chart">
      {data.map((d, i) => (
        <div className="bc-col" key={i} title={`${d.label}: ${format(d.value)}`}>
          <div className="bc-track" style={{ height }}>
            {i === pk && <div className="bc-tip">{d.tip || format(d.value)}</div>}
            <div className="bc-fill" style={{ height: Math.max(2, (d.value / max) * (height - 10)) }} />
          </div>
          <span className="xs muted">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('has-modal');
    ref.current?.querySelector('input,select,textarea')?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('has-modal'); };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="card-head">
          <h2>{title}</h2>
          <IconBtn icon="x" label="Close" onClick={onClose} />
        </div>
        <div className="col gap14">{children}</div>
        {footer && <div className="row gap8 wrap modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function Confirm({ open, title, text, onYes, onNo, yes = 'Yes, continue', danger }) {
  return (
    <Modal open={open} onClose={onNo} title={title} footer={<><Btn kind="light" onClick={onNo}>Cancel</Btn><Btn kind={danger ? 'danger' : 'dark'} onClick={onYes}>{yes}</Btn></>}>
      <p className="m0">{text}</p>
    </Modal>
  );
}

export function Empty({ icon = 'clipboard', title, text, action }) {
  return (
    <div className="empty">
      <span className="empty-ic"><Icon name={icon} size={22} /></span>
      <b>{title}</b>
      {text && <span className="muted small">{text}</span>}
      {action}
    </div>
  );
}

export function Avatar({ text, kind = 'soft', size = 38 }) {
  return <span className={'avatar avatar-' + kind} style={{ width: size, height: size }}>{text}</span>;
}

export function useToggle(init = false) {
  const [v, set] = useState(init);
  return [v, () => set((x) => !x), set];
}

export function PhotoInput({ value, onChange, label = 'Add photo' }) {
  const ref = useRef(null);
  const pick = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const img = new Image();
    const reader = new FileReader();
    reader.onload = () => {
      img.onload = () => {
        // shrink to keep local storage small
        const c = document.createElement('canvas');
        const scale = Math.min(1, 480 / Math.max(img.width, img.height));
        c.width = img.width * scale; c.height = img.height * scale;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        onChange(c.toDataURL('image/jpeg', 0.6));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
  };
  return (
    <div className="col gap8">
      <input ref={ref} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
      {value ? (
        <div className="photo">
          <img src={value} alt="Attached" />
          <div className="row gap8"><Btn kind="light" small onClick={() => ref.current.click()}>Change</Btn><Btn kind="light" small icon="trash" onClick={() => onChange(null)}>Remove</Btn></div>
        </div>
      ) : (
        <button type="button" className="dropzone" onClick={() => ref.current.click()}><Icon name="camera" size={18} /> {label}</button>
      )}
    </div>
  );
}
