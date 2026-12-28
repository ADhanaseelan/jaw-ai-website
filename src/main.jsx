import { render } from 'preact';
import { useState } from 'preact/hooks';
import { User, LockKeyhole, Eye, EyeOff, ShieldCheck } from 'lucide-preact';
import AdminPortal from './AdminPortal.jsx';
import { API_URL, signIn, signOut, clearSession, setExpiredHandler } from './liveApi.js';
import './style.css';
import './responsive.css';
import './color-theme.css';
import './admin.css';
import './web.css';

try {
  const theme = localStorage.getItem('theme');
  document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
} catch {
  document.documentElement.dataset.theme = 'light';
}

function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const account = await signIn(username.trim(), password);
      setPassword('');
      onLogin(account);
    } catch (cause) {
      setError(cause?.message || 'Unable to sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return <div class="shell login web-login">
    <aside class="web-login-brand" aria-label="Jaw AI platform">
      <img src="/logo-light.png" alt="Nithil Innovations" />
      <div>
        <span class="web-login-kicker">INDUSTRIAL INTELLIGENCE</span>
        <h1>Jaw AI Admin</h1>
        <p>One secure workspace for industrial plants, machinery, production and live monitoring.</p>
      </div>
    </aside>
    <form onSubmit={submit} aria-label="Jaw AI administrator sign in">
      <img class="login-logo on-light" src="/logo.png" alt="Nithil Innovations" />
      <img class="login-logo on-dark" src="/logo-light.png" alt="Nithil Innovations" />
      <span class="web-login-eyebrow"><ShieldCheck size={16}/> SECURE ADMIN ACCESS</span>
      <h1>Welcome back</h1>
      <p class="lead">Sign in with your registered Jaw AI account.</p>
      <label class="web-login-label" for="username">Username</label>
      <div class="field"><User size={18} aria-hidden="true"/><input id="username" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="Enter username" required maxLength={128} value={username} onInput={event => setUsername(event.currentTarget.value)}/></div>
      <label class="web-login-label" for="password">Password</label>
      <div class="field"><LockKeyhole size={18} aria-hidden="true"/><input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter password" required value={password} onInput={event => setPassword(event.currentTarget.value)}/><button type="button" class="eye" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? <Eye size={18}/> : <EyeOff size={18}/>}</button></div>
      {!API_URL && <p class="bad" role="alert">Secure backend unavailable. Configure the website API origin before signing in.</p>}
      {error && <p class="bad" role="alert">{error}</p>}
      <button class="signin" disabled={busy || !API_URL}>{busy ? 'Signing in…' : 'Sign in securely'}</button>
      <p class="web-login-footnote">Authorized users only. Monitoring is read-only; no remote equipment controls.</p>
    </form>
  </div>;
}

function App() {
  const [account, setAccount] = useState(null);
  setExpiredHandler(() => {
    clearSession();
    setAccount(null);
  });
  const logout = () => {
    const request = signOut();
    setAccount(null);
    request.catch(() => {});
  };
  return account
    ? <AdminPortal key={'live:' + account.username} account={account} onLogout={logout}/>
    : <Login onLogin={setAccount}/>;
}
render(<App/>, document.getElementById('app'));
