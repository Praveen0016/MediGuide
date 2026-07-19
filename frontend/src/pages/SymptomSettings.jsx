import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ShieldAlert, Plus, Trash2, Edit, Activity, Compass, Settings, AlertTriangle } from 'lucide-react';

const SymptomSettings = () => {
  // Config arrays
  const [sboardData, setSboardData] = useState({ symptoms: [], mappings: [], rules: [] });
  const [stats, setStats] = useState({ totalSearches: 0, conversionRate: 0, emergencyCount: 0, urgentCount: 0, recommendedDepartments: [], popularSymptoms: [] });
  const [loading, setLoading] = useState(true);

  // Forms states
  const [newSymptom, setNewSymptom] = useState({ name: '', category: 'General', common: true });
  const [newMapping, setNewMapping] = useState({ symptom: '', departmentName: 'General Medicine', reason: '', defaultUrgency: 'green' });
  const [newRule, setNewRule] = useState({ keyword: '', alertMessage: '' });

  useEffect(() => {
    fetchSettingsAndStats();
  }, []);

  const fetchSettingsAndStats = async () => {
    try {
      const [settingsRes, statsRes] = await Promise.all([
        axios.get('/api/symptoms/admin/settings'),
        axios.get('/api/symptoms/admin/stats')
      ]);

      if (settingsRes.data.success) setSboardData(settingsRes.data.data);
      if (statsRes.data.success) setStats(statsRes.data.data);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSymptom = async (e) => {
    e.preventDefault();
    if (!newSymptom.name) return;
    try {
      const res = await axios.post('/api/symptoms/admin/symptoms', newSymptom);
      if (res.data.success) {
        alert('Symptom chip created.');
        setNewSymptom({ name: '', category: 'General', common: true });
        fetchSettingsAndStats();
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create symptom');
    }
  };

  const handleDeleteSymptom = async (id) => {
    if (!window.confirm('Delete this symptom chip?')) return;
    try {
      const res = await axios.delete(`/api/symptoms/admin/symptoms/${id}`);
      if (res.data.success) {
        fetchSettingsAndStats();
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete');
    }
  };

  const handleCreateMapping = async (e) => {
    e.preventDefault();
    if (!newMapping.symptom || !newMapping.reason) return;
    try {
      const res = await axios.post('/api/symptoms/admin/mappings', newMapping);
      if (res.data.success) {
        alert('Symptom department mapping created/updated.');
        setNewMapping({ symptom: '', departmentName: 'General Medicine', reason: '', defaultUrgency: 'green' });
        fetchSettingsAndStats();
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update mapping');
    }
  };

  const handleDeleteMapping = async (id) => {
    if (!window.confirm('Delete this department mapping?')) return;
    try {
      const res = await axios.delete(`/api/symptoms/admin/mappings/${id}`);
      if (res.data.success) {
        fetchSettingsAndStats();
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete mapping');
    }
  };

  const handleCreateRule = async (e) => {
    e.preventDefault();
    if (!newRule.keyword || !newRule.alertMessage) return;
    try {
      const res = await axios.post('/api/symptoms/admin/rules', newRule);
      if (res.data.success) {
        alert('Emergency rule registered.');
        setNewRule({ keyword: '', alertMessage: '' });
        fetchSettingsAndStats();
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save rule');
    }
  };

  const handleDeleteRule = async (id) => {
    if (!window.confirm('Delete this emergency keyword trigger?')) return;
    try {
      const res = await axios.delete(`/api/symptoms/admin/rules/${id}`);
      if (res.data.success) {
        fetchSettingsAndStats();
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete rule');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 text-slate-800 dark:text-white max-w-6xl mx-auto animate-fade-in">
      <div>
        <h2>AI Navigator Settings</h2>
        <p className="text-xs text-slate-400 uppercase">Manage symptom queries, clinical mappings, and emergency warnings</p>
      </div>

      {/* Analytics Statistics Panel */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase">Total Symptom Queries</span>
          <p className="text-2xl font-black text-primary-600 dark:text-primary-400">{stats.totalSearches}</p>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase">Booking Conversion</span>
          <p className="text-2xl font-black text-emerald-500">{stats.conversionRate}%</p>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase">Emergency Triggered</span>
          <p className="text-2xl font-black text-red-500">{stats.emergencyCount}</p>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm space-y-1">
          <span className="text-[10px] text-slate-400 font-bold uppercase">Urgent Referrals</span>
          <p className="text-2xl font-black text-amber-500">{stats.urgentCount}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Most recommended depts / symptoms */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold uppercase flex items-center gap-2 text-indigo-500">
            <Activity className="w-5 h-5" />
            <span>Top Recommended Departments</span>
          </h3>
          <div className="space-y-2">
            {stats.recommendedDepartments.map((dept, i) => (
              <div key={i} className="flex justify-between items-center text-xs bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50">
                <span className="font-semibold">{dept.name}</span>
                <span className="bg-primary-500/10 text-primary-600 px-2 py-0.5 rounded-lg font-bold">{dept.count} cases</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold uppercase flex items-center gap-2 text-primary-500">
            <Compass className="w-5 h-5" />
            <span>Popular Symptoms Searched</span>
          </h3>
          <div className="space-y-2">
            {stats.popularSymptoms.map((sym, i) => (
              <div key={i} className="flex justify-between items-center text-xs bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50">
                <span className="font-semibold capitalize">"{sym.symptom}"</span>
                <span className="bg-primary-500/10 text-primary-600 px-2 py-0.5 rounded-lg font-bold">{sym.count} searches</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Settings Tables and Forms */}
      <div className="space-y-6">
        {/* Mappings Board */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-700/60 pb-3">
            <h3 className="text-md font-bold flex items-center gap-2">
              <Settings className="w-5 h-5 text-indigo-500" />
              <span>Symptom Specialist Mappings</span>
            </h3>
          </div>

          {/* Create Mapping Form */}
          <form onSubmit={handleCreateMapping} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end bg-slate-50 dark:bg-slate-900/30 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/40">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Symptom Keyword</label>
              <input
                type="text"
                required
                value={newMapping.symptom}
                onChange={(e) => setNewMapping(prev => ({ ...prev, symptom: e.target.value }))}
                placeholder="e.g. skin rash"
                className="w-full mt-1 px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Target Department</label>
              <select
                value={newMapping.departmentName}
                onChange={(e) => setNewMapping(prev => ({ ...prev, departmentName: e.target.value }))}
                className="w-full mt-1 px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
              >
                <option value="Cardiology">Cardiology</option>
                <option value="Pediatrics">Pediatrics</option>
                <option value="General Medicine">General Medicine</option>
                <option value="Dermatology">Dermatology</option>
                <option value="Orthopedics">Orthopedics</option>
                <option value="Neurology">Neurology</option>
                <option value="Oncology">Oncology</option>
                <option value="Gastroenterology">Gastroenterology</option>
                <option value="Gynecology & Obstetrics">Gynecology & Obstetrics</option>
                <option value="Urology">Urology</option>
                <option value="Ophthalmology">Ophthalmology</option>
                <option value="ENT (Ear, Nose, & Throat)">ENT (Ear, Nose, & Throat)</option>
                <option value="Pulmonology">Pulmonology</option>
                <option value="Nephrology">Nephrology</option>
                <option value="Psychiatry">Psychiatry</option>
                <option value="Dental & Maxillofacial">Dental & Maxillofacial</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Triage Priority</label>
              <select
                value={newMapping.defaultUrgency}
                onChange={(e) => setNewMapping(prev => ({ ...prev, defaultUrgency: e.target.value }))}
                className="w-full mt-1 px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
              >
                <option value="green">Green (Low)</option>
                <option value="yellow">Yellow (Medium)</option>
                <option value="orange">Orange (High)</option>
                <option value="red">Red (Emergency)</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Triage Assessment Statement</label>
              <input
                type="text"
                required
                value={newMapping.reason}
                onChange={(e) => setNewMapping(prev => ({ ...prev, reason: e.target.value }))}
                placeholder="e.g. Rashes and skin irritations should be diagnosed by a dermatologist."
                className="w-full mt-1 px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 h-[34px] shadow-md shadow-indigo-500/10"
            >
              <Plus className="w-4 h-4" />
              <span>Save Mapping</span>
            </button>
          </form>

          {/* Mappings Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-700 text-slate-400 font-bold">
                  <th className="py-2.5 px-3">Keyword</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3">Triage Priority</th>
                  <th className="py-2.5 px-3">Explanatory Statement</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {sboardData.mappings.map((map) => (
                  <tr key={map._id} className="border-b border-slate-50 dark:border-slate-750/30 hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                    <td className="py-3 px-3 font-semibold capitalize">"{map.symptom}"</td>
                    <td className="py-3 px-3">{map.departmentName}</td>
                    <td className="py-3 px-3 capitalize">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                        map.defaultUrgency === 'red' ? 'bg-red-500 text-white' :
                        map.defaultUrgency === 'orange' ? 'bg-orange-500 text-white' :
                        map.defaultUrgency === 'yellow' ? 'bg-amber-400 text-slate-900' :
                        'bg-emerald-500 text-white'
                      }`}>
                        {map.defaultUrgency}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-400 max-w-xs truncate">{map.reason}</td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => handleDeleteMapping(map._id)}
                        className="text-danger-500 hover:text-danger-700 p-1 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Emergency Trigger Rules */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm space-y-6">
          <h3 className="text-md font-bold flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <span>Emergency Urgency Rules (Instant Bypass)</span>
          </h3>

          <form onSubmit={handleCreateRule} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end bg-slate-50 dark:bg-slate-900/30 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/40">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Trigger Keyword</label>
              <input
                type="text"
                required
                value={newRule.keyword}
                onChange={(e) => setNewRule(prev => ({ ...prev, keyword: e.target.value }))}
                placeholder="e.g. difficulty breathing"
                className="w-full mt-1 px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
              />
            </div>
            <div className="md:col-span-2 flex gap-2 items-end">
              <div className="flex-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Immediate Emergency Alert Prompt</label>
                <input
                  type="text"
                  required
                  value={newRule.alertMessage}
                  onChange={(e) => setNewRule(prev => ({ ...prev, alertMessage: e.target.value }))}
                  placeholder="e.g. Seek emergency medical attention immediately. Potential airway compromise."
                  className="w-full mt-1 px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 h-[34px] shadow-md shadow-red-500/10"
              >
                <Plus className="w-4 h-4" />
                <span>Save Rule</span>
              </button>
            </div>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-700 text-slate-400 font-bold">
                  <th className="py-2.5 px-3">Keyword</th>
                  <th className="py-2.5 px-3">Immediate Emergency Message</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {sboardData.rules.map((rule) => (
                  <tr key={rule._id} className="border-b border-slate-50 dark:border-slate-750/30 hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                    <td className="py-3 px-3 font-semibold capitalize text-red-500">"{rule.keyword}"</td>
                    <td className="py-3 px-3 text-slate-400 max-w-sm truncate">{rule.alertMessage}</td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => handleDeleteRule(rule._id)}
                        className="text-danger-500 hover:text-danger-700 p-1 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Symptoms Chips Directory */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm space-y-6">
          <h3 className="text-md font-bold flex items-center gap-2">
            <Compass className="w-5 h-5 text-indigo-500" />
            <span>Chatbot Quick Chips Directory</span>
          </h3>

          <form onSubmit={handleCreateSymptom} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end bg-slate-50 dark:bg-slate-900/30 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/40">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Symptom Chip Name</label>
              <input
                type="text"
                required
                value={newSymptom.name}
                onChange={(e) => setNewSymptom(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Chest Pain"
                className="w-full mt-1 px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Symptom System Category</label>
              <input
                type="text"
                required
                value={newSymptom.category}
                onChange={(e) => setNewSymptom(prev => ({ ...prev, category: e.target.value }))}
                placeholder="e.g. Cardiovascular"
                className="w-full mt-1 px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
              />
            </div>
            <div className="flex items-center gap-2 h-[34px] self-end mb-1">
              <input
                type="checkbox"
                id="common"
                checked={newSymptom.common}
                onChange={(e) => setNewSymptom(prev => ({ ...prev, common: e.target.checked }))}
                className="w-4 h-4 text-primary-600 border-slate-300 rounded"
              />
              <label htmlFor="common" className="text-xs text-slate-500 font-bold uppercase">Show as Quick Chip</label>
            </div>
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 h-[34px] shadow-md shadow-indigo-500/10"
            >
              <Plus className="w-4 h-4" />
              <span>Add Chip</span>
            </button>
          </form>

          <div className="flex flex-wrap gap-3">
            {sboardData.symptoms.map((sym) => (
              <div key={sym._id} className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs">
                <span className="font-semibold">{sym.name}</span>
                <span className="text-[10px] text-slate-400 uppercase font-medium">({sym.category})</span>
                <button
                  onClick={() => handleDeleteSymptom(sym._id)}
                  className="text-danger-500 hover:text-danger-700 p-0.5 rounded-lg border-l border-slate-200 dark:border-slate-700 pl-1.5 ml-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SymptomSettings;
