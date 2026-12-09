import { useEffect, useState, useCallback } from 'react';
import * as adminApi from '../../api/admin';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import Badge from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';

export default function AdminUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState(null);
  const [roleFilter, setRoleFilter] = useState('');
  const [departments, setDepartments] = useState([]);

  const load = useCallback(() => {
    adminApi.getUsers(roleFilter || undefined)
      .then(({ users }) => setUsers(users))
      .catch((err) => {
        toast(err.response?.data?.message || 'Failed to load users.', 'error');
        setUsers([]);
      });
  }, [roleFilter]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { adminApi.getDepartments().then(({ departments }) => setDepartments(departments)); }, []);

  const handleRoleChange = async (user, role) => {
    try {
      await adminApi.updateUser(user._id, { role });
      toast(`${user.name}'s role updated to ${role}.`, 'success');
      load();
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to update role.', 'error');
    }
  };

  const handleDeptChange = async (user, department) => {
    try {
      await adminApi.updateUser(user._id, { department: department || null });
      load();
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to update department.', 'error');
    }
  };

  const toggleActive = async (user) => {
    try {
      await adminApi.updateUser(user._id, { active: !user.active });
      load();
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to update user.', 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl text-ink-950">Users</h1>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="border border-paper-300 rounded-md px-3 py-2 text-sm bg-white">
          <option value="">All roles</option>
          <option value="citizen">Citizens</option>
          <option value="authority">Authorities</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {users === null ? (
        <div className="flex justify-center py-16"><Spinner size={28} className="text-ink-500" /></div>
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <Card key={u._id} className="p-4 flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[180px]">
                <p className="font-medium text-ink-900">{u.name}</p>
                <p className="text-xs text-ink-500">{u.email}</p>
              </div>
              <Badge tone="info">{u.role}</Badge>
              <select value={u.role} onChange={(e) => handleRoleChange(u, e.target.value)} className="border border-paper-300 rounded-md px-2 py-1 text-xs bg-white">
                <option value="citizen">citizen</option>
                <option value="authority">authority</option>
                <option value="admin">admin</option>
              </select>
              {u.role === 'authority' && (
                <select value={u.department?._id || ''} onChange={(e) => handleDeptChange(u, e.target.value)} className="border border-paper-300 rounded-md px-2 py-1 text-xs bg-white">
                  <option value="">No department</option>
                  {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
              )}
              <button onClick={() => toggleActive(u)} className={`text-xs px-2 py-1 rounded ${u.active ? 'bg-[#3f7856]/10 text-[#3f7856]' : 'bg-paper-200 text-ink-500'}`}>
                {u.active ? 'Active' : 'Deactivated'}
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
