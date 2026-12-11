import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { displayNameSchema, emailSchema, passwordSchema } from '../lib/authValidation';

type Mode = 'welcome' | 'signin' | 'signup' | 'forgot' | 'reset' | 'callback';

export function AuthScreen() {
  const auth = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>(() => {
    if (location.pathname.endsWith('/callback')) return 'callback';
    return location.pathname.endsWith('/reset') || new URLSearchParams(location.search).get('mode') === 'reset' ? 'reset' : 'welcome';
  });
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (auth.user && mode !== 'reset') navigate('/', { replace: true });
  }, [auth.user, mode, navigate]);

  const changeMode = (next: Mode) => {
    setError(''); setMessage(''); setMode(next);
    if (next === 'reset') navigate('/auth/reset', { replace: true });
    else if (location.pathname.endsWith('/reset')) navigate('/auth', { replace: true });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError(''); setMessage('');
    if (!auth.configured) { setError('Cloud accounts are not configured yet. You can continue in guest mode.'); return; }
    if (mode !== 'reset' && !emailSchema.safeParse(email).success) { setError('Enter a valid email address.'); return; }
    if (mode === 'signup' && !displayNameSchema.safeParse(displayName).success) { setError('Enter a display name of 1–40 characters.'); return; }
    if (mode === 'forgot') {
      setBusy(true);
      const result = await auth.requestPasswordReset(email.trim());
      if (result.ok) setMessage(result.message ?? 'Check your email for a reset link.'); else setError(result.message ?? 'We could not send a reset link.');
      setBusy(false); return;
    }
    if (!passwordSchema.safeParse(password).success) { setError('Use a password between 8 and 128 characters.'); return; }
    if (mode === 'reset' && password !== confirmation) { setError('Those passwords do not match.'); return; }
    setBusy(true);
    const result = mode === 'signup'
      ? await auth.signUp({ email: email.trim(), password, displayName: displayName.trim() })
      : mode === 'reset'
        ? await auth.updatePassword(password)
        : await auth.signIn({ email: email.trim(), password });
    if (result.ok) {
      if (mode === 'reset') { setPassword(''); setConfirmation(''); setMode('signin'); navigate('/auth',{replace:true}); setMessage(result.message ?? 'Password updated.'); }
      else if (result.message) setMessage(result.message);
      else navigate('/', { replace: true });
    } else setError(result.message ?? 'We could not complete that request.');
    setBusy(false);
  };

  const heading = mode === 'signup' ? 'Create account' : mode === 'signin' ? 'Welcome back' : mode === 'forgot' ? 'Reset password' : mode === 'reset' ? 'Choose a new password' : mode === 'callback' ? 'Connecting your account' : 'Move better. Grow together.';

  if (mode === 'callback') return <main className="auth-page"><section className="auth-card"><Brand/><h1>{auth.user ? 'You’re signed in' : heading}</h1><p>{auth.loading ? 'Restoring your secure session…' : auth.user ? 'Your FitPet account is ready.' : 'If verification finished, your session will appear here. Otherwise, sign in to continue.'}</p>{!auth.loading && !auth.user && <button className="button button-bright auth-primary" onClick={()=>changeMode('signin')}>Back to sign in</button>}<GuestButton onClick={()=>{auth.chooseGuest();navigate('/',{replace:true});}}/></section></main>;

  if (mode === 'welcome') return <main className="auth-page"><section className="auth-card auth-welcome"><Brand/><span className="eyebrow">YOUR FITNESS COMPANION</span><h1>{heading}</h1><p>Train at your pace, track your progress, and help your FitPet grow.</p>{auth.notice&&<p className="auth-message" role="status">{auth.notice}</p>}{!auth.configured&&<div className="auth-setup" role="status"><b>Accounts are not connected yet.</b><span>Add the Supabase project URL and publishable key to enable email sign-in. Guest mode works now.</span></div>}<button className="button button-bright auth-primary" onClick={()=>changeMode('signup')} disabled={!auth.configured}>Create account</button><button className="text-button auth-signin-link" onClick={()=>changeMode('signin')} disabled={!auth.configured}>Already have an account? Sign in</button><div className="auth-divider"><span>OR</span></div><GuestButton onClick={()=>{auth.chooseGuest();navigate('/',{replace:true});}}/></section></main>;

  return <main className="auth-page"><section className="auth-card"><Brand/><span className="eyebrow">FITPET ACCOUNT</span><h1>{heading}</h1><p className="auth-intro">{mode==='reset'?'Choose a new password for your account.':mode==='forgot'?'We’ll send a secure reset link if the email matches an account.':'Your guest journey stays on this device unless you choose to import it after signing in.'}</p>
    {!auth.configured&&<div className="auth-setup" role="status"><b>Cloud accounts are not configured.</b><span>Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY after creating the Supabase project. You can still use FitPet as a guest.</span></div>}
    <form className="auth-form" onSubmit={submit}>
      {mode==='signup'&&<label className="field-label">DISPLAY NAME<input value={displayName} onChange={event=>setDisplayName(event.target.value)} autoComplete="name" maxLength={40} required disabled={busy}/></label>}
      {mode!=='reset'&&<label className="field-label">EMAIL<input type="email" value={email} onChange={event=>setEmail(event.target.value)} autoComplete="email" maxLength={254} required disabled={busy}/></label>}
      {mode!=='forgot'&&<label className="field-label">{mode==='reset'?'NEW PASSWORD':'PASSWORD'}<input type="password" value={password} onChange={event=>setPassword(event.target.value)} autoComplete={mode==='signup'||mode==='reset'?'new-password':'current-password'} minLength={8} maxLength={128} required disabled={busy}/></label>}
      {mode==='reset'&&<label className="field-label">CONFIRM PASSWORD<input type="password" value={confirmation} onChange={event=>setConfirmation(event.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required disabled={busy}/></label>}
      {error&&<p className="auth-error" role="alert">{error}</p>}{message&&<p className="auth-message" role="status">{message}</p>}
      <button className="button button-bright auth-primary" type="submit" disabled={busy||!auth.configured}>{busy?'Please wait…':mode==='signup'?'Create account':mode==='forgot'?'Send reset link':mode==='reset'?'Save new password':'Sign in'}</button>
    </form>
    {mode==='signin'&&<div className="auth-links"><button onClick={()=>changeMode('forgot')}>Forgot password?</button><button onClick={()=>changeMode('signup')}>Create account</button></div>}
    {(mode==='signup'||mode==='forgot'||mode==='reset')&&<button className="text-button auth-back" onClick={()=>changeMode('signin')}>Back to sign in</button>}
    <GuestButton onClick={()=>{auth.chooseGuest();navigate('/',{replace:true});}}/>
  </section></main>;
}

function Brand(){return <a className="auth-brand" href="/" aria-label="FitPet home"><span className="brand-mark">f.</span><span>FIT<span className="brand-light">PET</span></span></a>;}
function GuestButton({onClick}:{onClick:()=>void}){return <button className="button button-outline auth-guest" onClick={onClick}>Continue as guest</button>;}
