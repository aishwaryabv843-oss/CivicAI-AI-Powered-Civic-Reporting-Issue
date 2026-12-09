import { useEffect, useState } from 'react';
import * as adminApi from '../../api/admin';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { ISSUE_CATEGORIES } from '../../utils/constants';
import { Plus, Trash2, Building2 } from 'lucide-react';

export default function AdminDepartmentsPage() {
  const toast = useToast();
  const [departments, setDepartments] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', categories: [], contactEmail: '', wards: '' });
  const [saving, setSaving] = useState(false);

  const load = () => adminApi.getDepartments().then(({ departments }) => setDepartments(departments));
  useEffect(() => { load(); }, []);

  const toggleCategory = (cat) => {
    setForm((f) => ({
      ...f,
      categories: f.categories.includes(cat) ? f.categories.filter((c) => c !== cat) : [...f.categories, cat],
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.createDepartment({
        name: form.name,
        categories: form.categories,
        contactEmail: form.contactEmail,
        wards: form.wards ? form.wards.split(',').map((w) => w.trim()) : [],
      });
      toast('Department created.', 'success');
      setForm({ name: '', categories: [], contactEmail: '', wards: '' });
      setShowForm(false);
      load();
    } catch (err) {
      toast(err.response?.data?.message || 'Could not create department.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (dept) => {
    await adminApi.updateDepartment(dept._id, { active: !dept.active });
    load();
  };

  const remove = async (dept) => {
    if (!confirm(`Delete ${dept.name}?`)) return;
    await adminApi.deleteDepartment(dept._id);
    load();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl text-ink-950">Departments</h1>
        <Button variant="accent" onClick={() => setShowForm((s) => !s)}><Plus size={16} /> New Department</Button>
      </div>

      {showForm && (
        <Card className="p-5 mb-6">
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-ink-800">Department name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full border border-paper-300 rounded-md px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-ink-800">Issue categories handled</label>
              <div className="flex flex-wrap gap-2 mt-2">
                {ISSUE_CATEGORIES.map((cat) => (
                  <button
                    type="button" key={cat} onClick={() => toggleCategory(cat)}
                    className={`px-2.5 py-1 rounded-md text-xs border ${form.categories.includes(cat) ? 'bg-ink-900 text-paper-50 border-ink-900' : 'border-paper-300 text-ink-700'}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-ink-800">Wards served (comma-separated, blank = all wards)</label>
              <input value={form.wards} onChange={(e) => setForm({ ...form, wards: e.target.value })}
                className="mt-1 w-full border border-paper-300 rounded-md px-3 py-2 text-sm" placeholder="Demo Ward 101, Demo Ward 102" />
            </div>
            <div>
              <label className="text-sm font-medium text-ink-800">Contact email</label>
              <input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                className="mt-1 w-full border border-paper-300 rounded-md px-3 py-2 text-sm" />
            </div>
            <Button type="submit" variant="accent" disabled={saving || !form.categories.length}>
              {saving ? <Spinner size={15} /> : 'Create Department'}
            </Button>
          </form>
        </Card>
      )}

      {departments === null ? (
        <div className="flex justify-center py-16"><Spinner size={28} className="text-ink-500" /></div>
      ) : (
        <div className="space-y-3">
          {departments.map((d) => (
            <Card key={d._id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-ink-900 flex items-center gap-2"><Building2 size={15} /> {d.name}</p>
                  <p className="text-xs text-ink-500 mt-1">{d.categories.join(', ')}</p>
                  <p className="text-xs text-ink-400 mt-1">Wards: {d.wards?.length ? d.wards.join(', ') : 'All wards'}</p>
                  <p className="text-xs text-ink-400">Authorities: {d.authorityIds?.map((a) => a.name).join(', ') || 'None assigned'}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => toggleActive(d)} className={`text-xs px-2 py-1 rounded ${d.active ? 'bg-[#3f7856]/10 text-[#3f7856]' : 'bg-paper-200 text-ink-500'}`}>
                    {d.active ? 'Active' : 'Inactive'}
                  </button>
                  <button onClick={() => remove(d)} className="text-ink-400 hover:text-[#b23a2e]"><Trash2 size={16} /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
