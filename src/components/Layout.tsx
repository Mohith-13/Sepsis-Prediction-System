import { useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Activity, History, LogOut, UserRound } from 'lucide-react';
import { auth } from '../services/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';

const Layout = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        navigate('/login');
      }
    });
    return () => unsub();
  }, [navigate]);

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  return (
    <div className="app-container">
      <aside className="sidebar glass-panel" style={{ borderRadius: '0 16px 16px 0', borderLeft: 'none' }}>
        <div style={{ padding: '0 10px 20px', borderBottom: '1px solid #e2e8f0', marginBottom: '10px' }}>
          <h2 style={{ color: 'var(--color-blue)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity color="var(--color-blue)" /> SEWS
          </h2>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Sepsis Early Warning System</p>
        </div>
        
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
          <NavLink 
            to="/dashboard" 
            className={({isActive}) => isActive ? "nav-link active" : "nav-link"}
          >
            <Activity size={20} /> Dashboard
          </NavLink>
          <NavLink 
            to="/history" 
            className={({isActive}) => isActive ? "nav-link active" : "nav-link"}
          >
            <History size={20} /> History
          </NavLink>
          <NavLink
            to="/profile"
            className={({isActive}) => isActive ? "nav-link active" : "nav-link"}
          >
            <UserRound size={20} /> Profile
          </NavLink>
        </nav>

        <button 
          onClick={handleLogout}
          className="nav-link" 
          style={{ background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', width: '100%' }}
        >
          <LogOut size={20} /> Logout
        </button>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
