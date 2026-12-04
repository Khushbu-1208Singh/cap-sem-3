import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Icon from './Icon';
import TxModal from './TxModal';
import Mascot from './Mascot';
import Modal from './Modal';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';

const NAV = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/activity', label: 'Activity', icon: 'list' },
  { to: '/budget', label: 'Budget', icon: 'target' },
  { to: '/stats', label: 'Stats', icon: 'pie' },
  { to: '/goals', label: 'Goals', icon: 'flag' },
  { to: '/repeats', label: 'Repeats', icon: 'repeat' },
  { to: '/settings', label: 'Settings', icon: 'sliders' },
];

export const Logo = () => (
  <span className="logo"><Mascot size={36} still mood="chill" />chillar</span>
);

export default function Layout() {
  const { user, logout } = useAuth();
  const { openTx, txModal } = useApp();
  const [more, setMore] = useState(false);
  useLocation();
  const items = user.role === 'admin' ? [...NAV, { to: '/admin', label: 'Admin', icon: 'shield' }] : NAV;
  const mobileMain = ['/', '/activity', '/budget'];
  const moreItems = items.filter((i) => !mobileMain.includes(i.to));

  return (
    <div className="shell">
      <aside className="side">
        <Logo />
        <button className="btn primary add-btn" onClick={() => openTx()}><Icon name="plus" size={18} /> Add transaction</button>
        <nav>
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end} className="nav-link"><Icon name={i.icon} /> {i.label}</NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <div className="who"><span className="avatar">{user.name[0]}</span><span><strong>{user.name}</strong><small>{user.email}</small></span></div>
          <button className="btn ghost small" onClick={logout}><Icon name="logout" size={16} /> Log out</button>
        </div>
      </aside>

      <main className="main"><Outlet /></main>

      <nav className="tabbar" aria-label="Main">
        {items.filter((i) => mobileMain.slice(0, 2).includes(i.to)).map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} className="tab"><Icon name={i.icon} /><span>{i.label}</span></NavLink>
        ))}
        <button className="fab" onClick={() => openTx()} aria-label="Add transaction"><Icon name="plus" size={26} /></button>
        <NavLink to="/budget" className="tab"><Icon name="target" /><span>Budget</span></NavLink>
        <button className="tab" onClick={() => setMore(true)}><Icon name="grid" /><span>More</span></button>
      </nav>

      {more && (
        <Modal title="More" onClose={() => setMore(false)}>
          <div className="more-list" onClick={() => setMore(false)}>
            {moreItems.map((i) => (
              <NavLink key={i.to} to={i.to} className="more-item"><Icon name={i.icon} /> {i.label}</NavLink>
            ))}
            <button className="more-item" onClick={logout}><Icon name="logout" /> Log out</button>
          </div>
        </Modal>
      )}
      {txModal && <TxModal key={txModal._id || 'new'} />}
    </div>
  );
}
