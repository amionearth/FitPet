import type { ReactNode } from 'react';

const copy: Record<string, { eyebrow:string; title:string; text:string; icon:string }> = {
  home: { eyebrow:'YOUR TRAINING COMPANION', title:'Small steps.\nStronger together.', text:'Every real workout helps your companion grow. Your movement stays on this device.', icon:'✦' },
  train: { eyebrow:'MOVE WITH PURPOSE', title:'Build your next session.', text:'Camera guided reps and movement scoring are coming in the next build milestone.', icon:'↗' },
  map: { eyebrow:'OUTSIDE COUNTS TOO', title:'Take your training outdoors.', text:'Walk, run, and ride tracking will turn your distance into growth.', icon:'⌖' },
  battle: { eyebrow:'TRAINING BECOMES POWER', title:'Your stats tell a story.', text:'Shared abilities let every companion battle in their own way.', icon:'⚔' },
  shop: { eyebrow:'EARNED, NEVER BOUGHT', title:'Make it yours.', text:'Cosmetic rewards will live here. Training power always comes from movement.', icon:'◇' },
  profile: { eyebrow:'YOUR JOURNEY', title:'A little stronger each day.', text:'Your training history and companion details will be collected here.', icon:'◉' },
};

export function PlaceholderScreen({ tab, children }: { tab: string; children?: ReactNode }) {
  const content = copy[tab] ?? copy.home;
  return <section className="screen-content">
    <div className="welcome-row"><div><span className="eyebrow">{content.eyebrow}</span><h1>{content.title.split('\n').map((line) => <span key={line}>{line}</span>)}</h1><p>{content.text}</p></div><div className="avatar" aria-hidden="true">{content.icon}</div></div>
    {tab === 'home' ? <>
      <div className="pet-card"><div className="pet-orbit"><span className="orbit-ring"/><span className="pet-emoji">🦊</span><span className="spark spark-one">✦</span><span className="spark spark-two">✧</span></div><div className="pet-info"><span className="pill"><i/> EGG · READY TO HATCH</span><h2>Your companion</h2><p>Choose a name and species as you begin your journey.</p><button className="button button-bright" onClick={() => window.location.href = '/profile'}>Meet your pet <span>→</span></button></div><div className="card-index">01 / 06</div></div>
      <div className="section-heading"><div><span className="eyebrow">TODAY, AT YOUR PACE</span><h2>Movement makes magic.</h2></div><span className="today-badge">DAY 01</span></div>
      <div className="stats-grid"><div className="stat-card"><span className="stat-icon">↗</span><span className="eyebrow">GROWTH XP</span><strong>0 <small>/ 100</small></strong><div className="progress"><i/></div><span className="muted">Your first workout starts it all</span></div><div className="stat-card streak-card"><span className="stat-icon">☼</span><span className="eyebrow">STREAK</span><strong>0 <small>days</small></strong><span className="muted">Consistency over intensity</span></div></div>
      <div className="safety-note"><span>♡</span><p>Listen to your body. <strong>Rest is part of progress.</strong></p></div>
    </> : <div className="coming-card"><span className="coming-icon">{content.icon}</span><div><span className="eyebrow">FOUNDATION IS READY</span><h2>This space is taking shape.</h2><p>The next milestone will bring this experience to life, one reliable feature at a time.</p></div><span className="coming-tag">COMING UP</span></div>}
    {children}
    <p className="safety-copy">Stop if you feel pain or dizziness. Not medical advice.</p>
  </section>;
}
