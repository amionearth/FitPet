import { NavLink } from 'react-router-dom';

const tabs = [
  { to:'/', label:'Home', icon:'⌂' }, { to:'/train', label:'Train', icon:'↗' },
  { to:'/map', label:'Map', icon:'⌖' }, { to:'/battle', label:'Battle', icon:'⚔' },
  { to:'/shop', label:'Shop', icon:'◇' }, { to:'/profile', label:'You', icon:'◉' },
];

export function TabBar() {
  return <nav className="tab-bar" aria-label="Main navigation">{tabs.map((tab) => <NavLink key={tab.to} to={tab.to} end={tab.to === '/'} className={({ isActive }) => `tab-link${isActive ? ' active' : ''}`}><span className="tab-icon">{tab.icon}</span><span>{tab.label}</span></NavLink>)}</nav>;
}
