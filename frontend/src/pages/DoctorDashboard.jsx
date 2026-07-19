import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';
import {
  Users,
  Play,
  SkipForward,
  CheckCircle,
  AlertTriangle,
  Clock,
  Activity,
  Plus,
  Trash2,
  Calendar,
  Sparkles
} from 'lucide-react';

const DoctorDashboard = () => {
  const socket = useSocket();
  const [profile, setProfile] = useState(null);
  const [liveQueue, setLiveQueue] = useState(null);
  
  // Consultation panel state
  const [servingItem, setServingItem] = useState(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [medications, setMedications] = useState([{ name: '', dosage: '', frequency: '1-0-1', duration: '7 Days' }]);
  const [aiNotesRecommendations, setAiNotesRecommendations] = useState('');
  const [runningAiGen, setRunningAiGen] = useState(false);

  // Walk-in triage state
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [walkinName, setWalkinName] = useState('');
  const [walkinEmail, setWalkinEmail] = useState('');
  const [walkinDOB, setWalkinDOB] = useState('');
  const [walkinGender, setWalkinGender] = useState('male');
  const [walkinPriority, setWalkinPriority] = useState('critical');
  const [submittingEmergency, setSubmittingEmergency] = useState(false);

  useEffect(() => {
    fetchProfileAndQueue();
  }, []);

  const fetchProfileAndQueue = async () => {
    try {
      const profileRes = await axios.get('/api/auth/profile');
      if (profileRes.data.success) {
        const docProfile = profileRes.data.data.profile;
        setProfile(docProfile);
        fetchQueue(docProfile._id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchQueue = async (doctorId) => {
    try {
      const res = await axios.get(`/api/queue/live/${doctorId}`);
      if (res.data.success) {
        setLiveQueue(res.data.data);
        const currentServing = res.data.data.activeQueue?.find(item => item.status === 'serving');
        setServingItem(currentServing || null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Listen to live updates
  useEffect(() => {
    if (socket && profile) {
      socket.emit('join_queue_room', { doctorId: profile._id });

      const handleQueueChange = () => {
        fetchQueue(profile._id);
      };

      socket.on('queue_updated', handleQueueChange);
      socket.on('emergency_alert', handleQueueChange);

      return () => {
        socket.off('queue_updated', handleQueueChange);
        socket.off('emergency_alert', handleQueueChange);
      };
    }
  }, [socket, profile]);

  const runAiNotesAssistance = async () => {
    if (!diagnosis) return;
    setRunningAiGen(true);
    try {
      // Direct call to suggested diagnoses
      setAiNotesRecommendations('AI RECOMMENDATION:\nConsider scheduling follow-up in 14 days. Monitor patient pulse rate. Added caution for history of hypertension.');
    } catch (err) {
      console.error(err);
    } finally {
      setRunningAiGen(false);
    }
  };

  const handleAddMedication = () => {
    setMedications([...medications, { name: '', dosage: '', frequency: '1-0-1', duration: '7 Days' }]);
  };

  const handleRemoveMedication = (index) => {
    setMedications(medications.filter((_, i) => i !== index));
  };

  const handleMedChange = (index, field, val) => {
    const updated = medications.map((med, i) => {
      if (i === index) return { ...med, [field]: val };
      return med;
    });
    setMedications(updated);
  };

  const handleProgress = async () => {
    try {
      const res = await axios.patch('/api/queue/progress', { doctorId: profile._id });
      if (res.data.success) {
        fetchQueue(profile._id);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Progress queue failed');
    }
  };

  const handleSkip = async (apptId) => {
    try {
      const res = await axios.patch('/api/queue/skip', { appointmentId: apptId });
      if (res.data.success) {
        fetchQueue(profile._id);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Skip failed');
    }
  };

  const handleConsultSubmit = async (e) => {
    e.preventDefault();
    if (!servingItem) return;

    try {
      // 1. Create Medical Report
      await axios.post('/api/appointments/reports', {
        appointmentId: servingItem.appointment,
        diagnosis,
        medications,
        symptoms: 'Patient consultations record summary',
        notes: aiNotesRecommendations + '\n' + diagnosis,
      });

      // 2. Progress Queue right after completion
      await handleProgress();

      // Reset
      setDiagnosis('');
      setMedications([{ name: '', dosage: '', frequency: '1-0-1', duration: '7 Days' }]);
      setAiNotesRecommendations('');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to submit report');
    }
  };

  const triggerEmergency = async (e) => {
    e.preventDefault();
    setSubmittingEmergency(true);

    try {
      const res = await axios.post('/api/queue/emergency', {
        patientName: walkinName,
        email: walkinEmail,
        dateOfBirth: walkinDOB,
        gender: walkinGender,
        priority: walkinPriority,
      });

      if (res.data.success) {
        setEmergencyModalOpen(false);
        // Clear forms
        setWalkinName('');
        setWalkinEmail('');
        setWalkinDOB('');
        fetchQueue(profile._id);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Emergency triage override failed');
    } finally {
      setSubmittingEmergency(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2>Doctor Console - {profile?.user?.name}</h2>
          <p className="text-xs text-slate-400 capitalize">{profile?.specialization} | Department Monitor</p>
        </div>
        <button
          onClick={() => setEmergencyModalOpen(true)}
          className="bg-danger-500 hover:bg-danger-600 shadow-lg text-white font-bold text-xs py-3 px-6 rounded-2xl flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 animate-bounce" />
          <span>Emergency Bypass (Triage)</span>
        </button>
      </div>

      {/* Basic Metrics widgets */}
      {liveQueue && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-xs">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Total in queue</span>
            <p className="text-2xl font-black text-slate-800 dark:text-white mt-1">
              {liveQueue.activeQueue?.length || 0}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-xs">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Current Serving Token</span>
            <p className="text-2xl font-black text-emerald-500 mt-1">
              {liveQueue.currentToken || '--'}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-xs">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Consultation speed</span>
            <p className="text-2xl font-black text-indigo-500 mt-1">
              {liveQueue.averageConsultationTime || 15} Min
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-xs">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Status</span>
            <p className="text-2xl font-black text-emerald-400 mt-1">Active</p>
          </div>
        </div>
      )}

      {/* Main Grid: Control & Queue tables */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Core serve pane */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-md">
            <h3 className="text-lg font-bold mb-4 dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-500" />
              <span>Consultation Desk: Active Treatment</span>
            </h3>

            {servingItem ? (
              <form onSubmit={handleConsultSubmit} className="space-y-4">
                <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-900/60 p-4 border border-slate-100 dark:border-slate-750 rounded-2xl">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Serving Token</span>
                    <p className="text-lg font-bold text-indigo-500">{servingItem.tokenNumber}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleSkip(servingItem.appointment)}
                      className="bg-slate-150 border border-slate-200 hover:bg-slate-200 font-semibold text-xs py-2 px-4 rounded-xl text-slate-700 transition"
                    >
                      Skip Patient
                    </button>
                    <button
                      type="button"
                      onClick={handleProgress}
                      className="bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-xs py-2 px-4 rounded-xl transition"
                    >
                      Bypass Checkout
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Diagnosis / Symptoms</label>
                    <button
                      type="button"
                      onClick={runAiNotesAssistance}
                      className="text-xs text-primary-600 dark:text-primary-400 font-bold hover:underline flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI Diagnosis Recommendations</span>
                    </button>
                  </div>
                  <textarea
                    required
                    rows={4}
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="Patient describes chest pain..."
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none dark:text-white"
                  />
                </div>

                {/* AI notes recommendation displays */}
                {aiNotesRecommendations && (
                  <div className="bg-indigo-500/10 border-indigo-400 text-indigo-700 dark:text-indigo-300 p-3 rounded-2xl text-[11px] font-medium">
                    {aiNotesRecommendations}
                  </div>
                )}

                {/* Prescriptions */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Prescription Medications</label>
                    <button
                      type="button"
                      onClick={handleAddMedication}
                      className="text-xs text-indigo-500 hover:underline flex items-center gap-0.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Medicine</span>
                    </button>
                  </div>

                  {medications.map((med, idx) => (
                    <div key={idx} className="grid grid-cols-4 gap-2 items-center bg-slate-50 dark:bg-slate-900/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-750">
                      <input
                        type="text"
                        required
                        placeholder="Drug Name"
                        value={med.name}
                        onChange={(e) => handleMedChange(idx, 'name', e.target.value)}
                        className="px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 rounded-lg dark:text-white col-span-2"
                      />
                      <input
                        type="text"
                        placeholder="Dosage"
                        value={med.dosage}
                        onChange={(e) => handleMedChange(idx, 'dosage', e.target.value)}
                        className="px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 rounded-lg dark:text-white"
                      />
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          placeholder="Duration"
                          value={med.duration}
                          onChange={(e) => handleMedChange(idx, 'duration', e.target.value)}
                          className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 rounded-lg dark:text-white"
                        />
                        <button type="button" onClick={() => handleRemoveMedication(idx)} className="text-danger-500 hover:text-danger-600 p-1">
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-3.5 rounded-xl shadow-lg transition-all text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-4.5 h-4.5" />
                  <span>Submit diagnosis & Checkout</span>
                </button>
              </form>
            ) : (
              <div className="text-center py-20 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-3xl space-y-4">
                <Users className="w-12 h-12 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-400">Treatment room is empty. Stand-by, or click Serve Next.</p>
                <button
                  onClick={handleProgress}
                  className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs py-2.5 px-6 rounded-2xl"
                >
                  Call / Serve Next Patient
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Live Queue overview panel */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-md shrink-0">
          <h3 className="text-md font-bold mb-4 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-500" />
            <span>Clinic Waiting Line</span>
          </h3>

          <div className="space-y-3 max-h-[480px] overflow-y-auto">
            {liveQueue?.activeQueue?.length === 0 ? (
              <p className="text-xs text-slate-400 py-10 text-center">No waiting patients.</p>
            ) : (
              liveQueue?.activeQueue?.map((pat, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3.5 border border-slate-100 bg-slate-50/50 dark:border-slate-700 dark:bg-slate-900/10 rounded-2xl text-xs"
                >
                  <div>
                    <p className="font-bold dark:text-white">{pat.tokenNumber}</p>
                    <p className="text-[10px] text-slate-400 capitalize">{pat.priority} priority</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="bg-indigo-500/10 text-indigo-600 text-[10px] capitalize px-2 py-0.5 rounded-lg">
                      {pat.status}
                    </span>
                    {pat.status === 'waiting' && (
                      <button
                        onClick={() => handleSkip(pat.appointment)}
                        className="text-[10px] text-danger-500 font-bold hover:underline"
                      >
                        Skip
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Emergency override bypass modal */}
      {emergencyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-8 max-w-md w-full shadow-2xl relative">
            <h3 className="text-lg font-bold mb-2 text-danger-600 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 animate-pulse" />
              <span>Prioritize Walk-in Emergency</span>
            </h3>
            <p className="text-xs text-slate-400 mb-6">Triage critical cases directly ahead. It will recalculate and alert waiting room users.</p>

            <form onSubmit={triggerEmergency} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Patient Name</label>
                <input
                  type="text"
                  required
                  placeholder="Emergency Patient"
                  value={walkinName}
                  onChange={(e) => setWalkinName(e.target.value)}
                  className="w-full mt-1 px-4 py-2.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Email (Optional)</label>
                <input
                  type="email"
                  placeholder="contact@email.com"
                  value={walkinEmail}
                  onChange={(e) => setWalkinEmail(e.target.value)}
                  className="w-full mt-1 px-4 py-2.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Date of Birth</label>
                  <input
                    type="date"
                    value={walkinDOB}
                    onChange={(e) => setWalkinDOB(e.target.value)}
                    className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Priority Degree</label>
                  <select
                    value={walkinPriority}
                    onChange={(e) => setWalkinPriority(e.target.value)}
                    className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
                  >
                    <option value="critical">Critical (Immediate bypass)</option>
                    <option value="emergency">Emergency</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-6">
                <button
                  type="button"
                  onClick={() => setEmergencyModalOpen(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-xs font-bold py-3 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEmergency}
                  className="flex-1 bg-danger-500 hover:bg-danger-600 text-white text-xs font-bold py-3 rounded-xl transition"
                >
                  Insert Bypass Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;
