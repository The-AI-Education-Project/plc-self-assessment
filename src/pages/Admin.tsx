import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, UserProfile } from '../lib/supabase';
import { Shield, Plus, Building, Mail, Trash2, Pencil, Check, X } from 'lucide-react';

interface PLC {
  id: string;
  name: string;
  created_at: string;
}

interface Invite {
  id: string;
  email: string;
  role: string;
  plc_id?: string;
  invited_at: string;
  plcs?: { name: string } | null;
}

interface UserRow extends UserProfile {
  plcs?: { name: string } | null;
}

interface EditState {
  role: string;
  plc_id: string;
}

export default function Admin() {
  const { profile } = useAuth();
  const [plcs, setPlcs] = useState<PLC[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);

  const [newPlcName, setNewPlcName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('user');
  const [invitePlcId, setInvitePlcId] = useState('');
  const [loading, setLoading] = useState(true);

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState>({ role: '', plc_id: '' });

  const isAdmin = profile?.role === 'aiEDU_admin';
  const isPlcAdmin = profile?.role === 'plc_admin';

  useEffect(() => {
    if (!isAdmin && !isPlcAdmin) return;
    fetchData();
  }, [isAdmin, isPlcAdmin, profile]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        const { data } = await supabase.from('plcs').select('*').order('name');
        setPlcs((data as PLC[]) || []);
      }

      let usersQuery = supabase.from('user_profiles').select('*, plcs(name)').order('name');
      if (isPlcAdmin && profile?.plc_id) {
        usersQuery = usersQuery.eq('plc_id', profile.plc_id);
      }
      const { data: usersData } = await usersQuery;
      setUsers((usersData as UserRow[]) || []);

      let invitesQuery = supabase.from('invites').select('*, plcs(name)').order('invited_at', { ascending: false });
      if (isPlcAdmin && profile?.plc_id) {
        invitesQuery = invitesQuery.eq('plc_id', profile.plc_id);
      }
      const { data: invitesData } = await invitesQuery;
      setInvites((invitesData as Invite[]) || []);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleCreatePLC = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlcName.trim() || !isAdmin) return;
    const { error } = await supabase.from('plcs').insert({ name: newPlcName.trim() });
    if (error) { alert('Error creating PLC'); return; }
    setNewPlcName('');
    fetchData();
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    const plc_id = isPlcAdmin ? profile?.plc_id : (invitePlcId || null);
    const { error } = await supabase.from('invites').insert({
      email: inviteEmail.trim().toLowerCase(),
      role: inviteRole,
      plc_id: plc_id || null,
    });
    if (error) { alert('Error sending invite'); return; }
    setInviteEmail('');
    fetchData();
  };

  const handleDeleteInvite = async (id: string) => {
    await supabase.from('invites').delete().eq('id', id);
    fetchData();
  };

  const startEdit = (u: UserRow) => {
    setEditingUserId(u.id);
    setEditState({ role: u.role, plc_id: u.plc_id ?? '' });
  };

  const cancelEdit = () => {
    setEditingUserId(null);
    setEditState({ role: '', plc_id: '' });
  };

  const saveEdit = async (userId: string) => {
    const { error } = await supabase
      .from('user_profiles')
      .update({ role: editState.role, plc_id: editState.plc_id || null })
      .eq('id', userId);
    if (error) { alert('Error updating user'); return; }
    setEditingUserId(null);
    fetchData();
  };

  if (!isAdmin && !isPlcAdmin) {
    return <div className="p-8 text-center text-gray-500">Access Denied</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <header className="border-b border-gray-200 pb-6 mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Admin Panel</h1>
        <p className="mt-2 text-gray-500">Manage PLCs, users, and invitations.</p>
      </header>

      {isAdmin && (
        <section className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Building className="text-aiedu-navy w-5 h-5" />
            <h2 className="text-xl font-bold text-gray-900">PLC Groups</h2>
          </div>
          <form onSubmit={handleCreatePLC} className="flex gap-4 mb-6">
            <input
              type="text"
              placeholder="New PLC Name..."
              className="flex-1 rounded-lg border-gray-300 shadow-sm focus:border-aiedu-aqua focus:ring-aiedu-aqua"
              value={newPlcName}
              onChange={e => setNewPlcName(e.target.value)}
            />
            <button type="submit" className="bg-aiedu-navy text-white px-4 py-2 rounded-lg font-medium hover:bg-opacity-90 flex items-center">
              <Plus className="w-4 h-4 mr-2" /> Add PLC
            </button>
          </form>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {plcs.map(plc => (
              <div key={plc.id} className="border border-gray-200 p-4 rounded-lg bg-gray-50">
                <div className="font-medium text-gray-900">{plc.name}</div>
                <div className="text-xs text-gray-400 mt-1 truncate" title={plc.id}>{plc.id}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Mail className="text-aiedu-navy w-5 h-5" />
          <h2 className="text-xl font-bold text-gray-900">Invite Users</h2>
        </div>
        <form onSubmit={handleInvite} className="flex flex-col md:flex-row gap-4 mb-6">
          <input
            type="email"
            placeholder="Email address..."
            required
            className="flex-1 rounded-lg border-gray-300 shadow-sm focus:border-aiedu-aqua focus:ring-aiedu-aqua"
            value={inviteEmail}
            onChange={e => setInviteEmail(e.target.value)}
          />
          <select
            value={inviteRole}
            onChange={e => setInviteRole(e.target.value)}
            className="rounded-lg border-gray-300 shadow-sm focus:border-aiedu-aqua focus:ring-aiedu-aqua"
          >
            <option value="user">User</option>
            {isAdmin && <option value="plc_admin">PLC Admin</option>}
            {isAdmin && <option value="aiEDU_admin">aiEDU Admin</option>}
          </select>
          {isAdmin && inviteRole !== 'aiEDU_admin' && (
            <select
              value={invitePlcId}
              onChange={e => setInvitePlcId(e.target.value)}
              className="rounded-lg border-gray-300 shadow-sm focus:border-aiedu-aqua focus:ring-aiedu-aqua"
              required={inviteRole === 'plc_admin'}
            >
              <option value="">Select PLC...</option>
              {plcs.map(plc => <option key={plc.id} value={plc.id}>{plc.name}</option>)}
            </select>
          )}
          <button type="submit" className="bg-aiedu-green text-gray-900 px-4 py-2 rounded-lg font-medium hover:bg-opacity-90">
            Send Invite
          </button>
        </form>

        {invites.length > 0 && (
          <div className="mb-4">
            <h3 className="font-semibold text-gray-700 mb-2">Pending Invites</h3>
            <div className="space-y-2">
              {invites.map(invite => (
                <div key={invite.id} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg bg-gray-50">
                  <div>
                    <div className="font-medium">{invite.email}</div>
                    <div className="text-xs text-gray-500">
                      Role: {invite.role}{invite.plcs ? ` | PLC: ${invite.plcs.name}` : ''}
                    </div>
                  </div>
                  <button onClick={() => handleDeleteInvite(invite.id)} className="text-red-500 hover:text-red-700">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="text-aiedu-navy w-5 h-5" />
          <h2 className="text-xl font-bold text-gray-900">Current Users</h2>
        </div>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-aiedu-aqua"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PLC</th>
                  {isAdmin && <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map(u => (
                  <tr key={u.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{u.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{u.email}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {editingUserId === u.id ? (
                        <select
                          value={editState.role}
                          onChange={e => setEditState(s => ({ ...s, role: e.target.value }))}
                          className="text-xs rounded border-gray-300 focus:ring-aiedu-aqua"
                        >
                          <option value="user">user</option>
                          <option value="plc_admin">plc_admin</option>
                          <option value="aiEDU_admin">aiEDU_admin</option>
                        </select>
                      ) : (
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          u.role === 'aiEDU_admin' ? 'bg-purple-100 text-purple-800' :
                          u.role === 'plc_admin' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {u.role.replace('_', ' ')}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {editingUserId === u.id ? (
                        <select
                          value={editState.plc_id}
                          onChange={e => setEditState(s => ({ ...s, plc_id: e.target.value }))}
                          className="text-xs rounded border-gray-300 focus:ring-aiedu-aqua"
                        >
                          <option value="">None</option>
                          {plcs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      ) : (
                        u.plcs?.name || '-'
                      )}
                    </td>
                    {isAdmin && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {editingUserId === u.id ? (
                          <div className="flex gap-2">
                            <button onClick={() => saveEdit(u.id)} className="text-green-600 hover:text-green-800">
                              <Check className="w-4 h-4" />
                            </button>
                            <button onClick={cancelEdit} className="text-gray-400 hover:text-gray-600">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button onClick={() => startEdit(u)} className="text-gray-400 hover:text-aiedu-navy">
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
