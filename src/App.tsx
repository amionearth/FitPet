import { Route, Routes } from 'react-router-dom';
import { TabBar } from './components/TabBar';
import { PlaceholderScreen } from './screens/PlaceholderScreen';

const tabs = ['home','train','map','battle','shop','profile'] as const;
const pathToTab: Record<string, typeof tabs[number]> = { '/':'home','/train':'train','/map':'map','/battle':'battle','/shop':'shop','/profile':'profile' };

function Screen({ path }: { path: string }) { return <PlaceholderScreen tab={pathToTab[path] ?? 'home'} />; }

export default function App() {
  return <div className="app-shell"><header className="topbar"><a href="/" className="brand"><span className="brand-mark">p.</span><span>PET<span className="brand-light">FIT</span></span></a><div className="topbar-right"><span className="offline-chip"><i/> LOCAL MODE</span><button className="profile-button" aria-label="Open profile" onClick={() => window.location.href='/profile'}>A</button></div></header><main className="main-content"><div className="page-kicker"><span className="kicker-line"/> COMPANIONSHIP, IN MOTION <span className="kicker-date">01 — BEGIN</span></div><Routes><Route path="/" element={<Screen path="/"/>}/><Route path="/train" element={<Screen path="/train"/>}/><Route path="/map" element={<Screen path="/map"/>}/><Route path="/battle" element={<Screen path="/battle"/>}/><Route path="/shop" element={<Screen path="/shop"/>}/><Route path="/profile" element={<Screen path="/profile"/>}/><Route path="*" element={<Screen path="/"/>}/></Routes></main><footer className="footer"><span>MADE FOR THE DAYS YOU SHOW UP.</span><span>YOUR MOVEMENT STAYS YOURS <i>✳</i></span></footer><TabBar /><span className="ambient ambient-a"/><span className="ambient ambient-b"/></div>;
}
