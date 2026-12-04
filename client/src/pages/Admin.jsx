import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import Icon from '../components/Icon';
import { ErrorNote, Loading } from '../components/ui';
import { errMsg, fmt } from '../utils';

export default function Admin() {
  const { user } = useAuth();
  const { toast } = useApp();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState(null);
  const [err, setErr] = useState('');
  const load = () =>
    Promise.all([api.get('/admin/stats'), api.get('/admin/users')])
      .then(([a, b]) => { setStats(a.data); setUsers(b.data.items); })
      .catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);

  const del = async (u) => {
    if (!window.confirm(`Delete ${u.name} and all their data? This cannot be undone.`)) return;
    try { await api.delete(`/admin/users/${u.id}`); toast('User deleted'); load(); } catch (e) { toast(errMsg(e), 'bad'); }
  };

  return (
    <div className="page">
      <header className="page-head"><div><h1>admin</h1><p className="muted">everyone using Chillar</p></div></header>
      {err && <ErrorNote text={err} />}
      {!stats && !err && <Loading />}
      {stats && (
        <>
          <div className="trio four">
            <div className="stat"><small>users</small><strong>{stats.users}</strong></div>
            <div className="stat"><small>new this week</small><strong>{stats.newUsers}</strong></div>
            <div className="stat"><small>transactions</small><strong>{stats.transactions}</strong></div>
            <div className="stat"><small>money tracked</small><strong>{fmt(stats.volume.income + stats.volume.expense, user.currency, true)}</strong></div>
          </div>
          <section className="card">
            <div className="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Transactions</th><th>Joined</th><th /></tr></thead>
                <tbody>
                  {users?.map((u) => (
                    <tr key={u.id}>
                      <td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.transactions}</td>
                      <td>{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                      <td>{u.role !== 'admin' && <button className="icon-btn" onClick={() => del(u)} aria-label={`Delete ${u.name}`}><Icon name="trash" size={16} /></button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
