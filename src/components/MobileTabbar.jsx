import { NavLink, useLocation } from 'react-router-dom';
import Icon from './Icon.jsx';

// The owner app's bottom menu. On a phone it stays on every page.
export const OWNER_TABS = [
  ['home', 'Home', 'home'],
  ['vans', 'Vans', 'van'],
  ['money', 'Money', 'wallet'],
  ['returns', 'Returns', 'undo'],
  ['reports', 'Reports', 'chart'],
];

export const ownerPath = (key, mobile) => (key === 'home' ? (mobile ? '/' : '/owner') : `/owner/${key}`);

export default function MobileTabbar({ mobile, fixed }) {
  const { pathname } = useLocation();
  return (
    <nav className={'tabbar' + (fixed ? ' tabbar-fixed' : '')} aria-label="App menu">
      {OWNER_TABS.map(([k, label, icon]) => {
        const to = ownerPath(k, mobile);
        const on = k === 'home' ? pathname === '/' || pathname === '/owner' : pathname === to;
        return (
          <NavLink key={k} to={to} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined} onClick={() => window.scrollTo(0, 0)}>
            <Icon name={icon} size={19} />{label}
          </NavLink>
        );
      })}
    </nav>
  );
}
