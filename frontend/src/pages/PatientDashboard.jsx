import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  Calendar,
  Clock,
  User,
  Tv,
  ArrowRight,
  TrendingDown,
  Sparkles,
  Heart,
  ShieldAlert,
  Download,
  AlertTriangle
} from 'lucide-react';

const PatientDashboard = () => {
  const { user } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();

  // Booking details
  const [hospitals, setHospitals] = useState([]);
  const [allHospitals, setAllHospitals] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [allDepartments, setAllDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  
  const [selectedHospital, setSelectedHospital] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  
  const [dateTime, setDateTime] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [priority, setPriority] = useState('normal');

  // AI recommendations
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  // Live Track Queue
  const [liveQueue, setLiveQueue] = useState(null);
  const [trackingDoctorId, setTrackingDoctorId] = useState('');
  const [myApptDetail, setMyApptDetail] = useState(null);
  const [emergencyAlertMsg, setEmergencyAlertMsg] = useState('');

  // Lists
  const [myAppointments, setMyAppointments] = useState([]);
  
  // Loading flags
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccessMsg, setBookingSuccessMsg] = useState('');
  const [bookingErrorMsg, setBookingErrorMsg] = useState('');

  useEffect(() => {
    fetchHospitals();
    fetchAllDepartments();
    fetchMyAppointments();
  }, []);

  // Listen to Socket.IO live queue changes
  useEffect(() => {
    if (socket && trackingDoctorId) {
      socket.emit('join_queue_room', { doctorId: trackingDoctorId });

      const handleQueueUpdated = (updatedQueue) => {
        console.log('[Socket] Live Queue updated:', updatedQueue);
        // Refresh local details if tracking this doctor
        fetchLiveQueue(trackingDoctorId);
      };

      const handleEmergencyAlert = (data) => {
        console.log('[Socket] Emergency bypass alert raised:', data);
        setEmergencyAlertMsg(data.message);
        fetchLiveQueue(trackingDoctorId);
        // Clear banner after 15 seconds
        setTimeout(() => setEmergencyAlertMsg(''), 15000);
      };

      socket.on('queue_updated', handleQueueUpdated);
      socket.on('emergency_alert', handleEmergencyAlert);

      return () => {
        socket.off('queue_updated', handleQueueUpdated);
        socket.off('emergency_alert', handleEmergencyAlert);
      };
    }
  }, [socket, trackingDoctorId]);

  const fetchHospitals = async () => {
    try {
      const res = await axios.get('/api/hospitals');
      if (res.data.success) {
        setHospitals(res.data.data);
        setAllHospitals(res.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAllDepartments = async () => {
    try {
      const res = await axios.get('/api/hospitals/departments');
      if (res.data.success) {
        setDepartments(res.data.data);
        setAllDepartments(res.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDepartments = async (hospitalId) => {
    try {
      const res = await axios.get(`/api/hospitals/${hospitalId}/departments`);
      if (res.data.success) setDepartments(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchHospitalsByDept = async (deptId) => {
    try {
      const res = await axios.get(`/api/hospitals/departments/${deptId}`);
      if (res.data.success) setHospitals(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDoctors = async (hospitalId, deptId) => {
    try {
      const res = await axios.get(`/api/hospitals/${hospitalId}/departments/${deptId}/doctors`);
      if (res.data.success) setDoctors(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMyAppointments = async () => {
    try {
      const res = await axios.get('/api/appointments');
      if (res.data.success) {
        setMyAppointments(res.data.data);
        // Find if check-in exists for today to auto-track
        const todayAppt = res.data.data.find(
          (appt) => appt.status === 'confirmed' || appt.status === 'pending'
        );
        if (todayAppt) {
          setMyApptDetail(todayAppt);
          setTrackingDoctorId(todayAppt.doctor._id);
          fetchLiveQueue(todayAppt.doctor._id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLiveQueue = async (doctorId) => {
    try {
      const res = await axios.get(`/api/queue/live/${doctorId}`);
      if (res.data.success) {
        setLiveQueue(res.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const runAiSuggestions = async (hospId, deptId) => {
    if (!hospId || !deptId) return;
    setLoadingSuggestions(true);
    try {
      const res = await axios.get(`/api/appointments/suggest?hospitalId=${hospId}&departmentId=${deptId}`);
      if (res.data.success) setSuggestions(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const selectRecommendDoctor = (rec) => {
    const docObj = doctors.find(d => String(d._id) === String(rec.doctor.id));
    if (docObj) {
      setSelectedDoctor(docObj);
      if (rec.recommendedSlots && rec.recommendedSlots.length > 0) {
        setSelectedSlot(rec.recommendedSlots[0]);
      }
    }
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    
    // Validate all required fields
    if (!selectedHospital) {
      setBookingErrorMsg('Please select a hospital');
      return;
    }
    if (!selectedDept) {
      setBookingErrorMsg('Please select a department');
      return;
    }
    if (!selectedDoctor) {
      setBookingErrorMsg('Please select a doctor');
      return;
    }
    if (!selectedSlot) {
      setBookingErrorMsg('Please select a time slot');
      return;
    }
    if (!dateTime) {
      setBookingErrorMsg('Please select an appointment date');
      return;
    }

    setBookingLoading(true);
    setBookingSuccessMsg('');
    setBookingErrorMsg('');

    try {
      // Combine date with slot time to create full datetime
      const [time, period] = selectedSlot.split(' ');
      const [hours, minutes] = time.split(':').map(Number);
      const adjustedHours = period === 'PM' && hours !== 12 ? hours + 12 : hours;
      const fullDateTime = new Date(`${dateTime}T${String(adjustedHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`);

      const payload = {
        doctorId: selectedDoctor._id,
        hospitalId: selectedHospital,
        departmentId: selectedDept,
        dateTime: fullDateTime.toISOString(),
        slot: selectedSlot,
        priority,
      };

      const res = await axios.post('/api/appointments', payload);
      if (res.data.success) {
        setBookingSuccessMsg('Appointment Booked Successfully!');
        fetchMyAppointments();
        // Reset form
        setSelectedDoctor(null);
        setSelectedSlot('');
        setDateTime('');
        
        setTimeout(() => {
          setBookingSuccessMsg('');
          navigate('/appointments');
        }, 1500);
      }
    } catch (err) {
      console.error(err);
      const errorMsg = err.response?.data?.error || err.message || 'Booking failed. Please try again.';
      setBookingErrorMsg(errorMsg);
    } finally {
      setBookingLoading(false);
    }
  };

  const handleSelfCheckin = async (apptId) => {
    try {
      const res = await axios.post('/api/queue/checkin', { appointmentId: apptId });
      if (res.data.success) {
        fetchMyAppointments();
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Check-in failed');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <h2>Welcome, {user?.name}!</h2>
      <p className="text-xs text-slate-400 -mt-4">Patient Control Suite</p>

      {/* Emergency Delay Alert Banner */}
      {emergencyAlertMsg && (
        <div className="bg-yellow-500/10 border-2 border-yellow-500 text-yellow-600 dark:text-yellow-400 p-4 rounded-2xl flex gap-3 text-sm animate-pulse">
          <AlertTriangle className="w-6 h-6 shrink-0" />
          <div>
            <p className="font-bold">Queue Prioritization Shift</p>
            <p>{emergencyAlertMsg}</p>
          </div>
        </div>
      )}

      {/* Live tracking room & estimations */}
      {liveQueue && (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute right-0 top-0 opacity-10">
              <Tv className="w-60 h-60" />
            </div>

            <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400">Live Status Tracker</span>
            <h3 className="text-xl font-bold mt-1">Doctor: {liveQueue.doctor?.user?.name || 'Dr Jenkins'}</h3>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-4">
                <span className="text-[10px] text-indigo-300">Serving Token</span>
                <p className="text-2xl font-black text-emerald-400">{liveQueue.currentToken || '--'}</p>
              </div>
              <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-4">
                <span className="text-[10px] text-indigo-300">Waiting Ahead</span>
                <p className="text-2xl font-black text-white">{liveQueue.patientsAheadCount ?? '--'}</p>
              </div>
              <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-4">
                <span className="text-[10px] text-indigo-300">My Position</span>
                <p className="text-2xl font-black text-indigo-300">{liveQueue.patientPosition !== -1 ? `#${liveQueue.patientPosition}` : '--'}</p>
              </div>
              <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-4">
                <span className="text-[10px] text-indigo-300">Est. Wait Time</span>
                <p className="text-2xl font-black text-emerald-400">{liveQueue.estimatedWaitTime ?? 0}m</p>
              </div>
            </div>
            
            {myApptDetail?.status === 'confirmed' && liveQueue.patientPosition === -1 && (
              <div className="mt-6 flex justify-between items-center bg-white/5 backdrop-blur p-4 rounded-2xl border border-white/5">
                <p className="text-xs text-slate-300">Ready to enter the clinic? Perform online check-in now to gain your token position.</p>
                <button
                  onClick={() => handleSelfCheckin(myApptDetail._id)}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs py-2 px-4 rounded-xl transition"
                >
                  Join Queue Room
                </button>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-md">
            <h4 className="font-bold mb-4 dark:text-white">Active Waiting Ring</h4>
            <div className="space-y-2.5 overflow-y-auto max-h-60">
              {liveQueue.activeQueue?.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">Waiting room is currently empty.</p>
              ) : (
                liveQueue.activeQueue?.map((pat, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between p-3 border rounded-2xl text-xs transition ${
                      String(pat.patient?._id) === String(user?.id)
                        ? 'border-indigo-500 bg-indigo-500/10 font-bold dark:text-white'
                        : 'border-slate-100 bg-slate-50/50 dark:border-slate-700 dark:bg-slate-900/10 dark:text-slate-200'
                    }`}
                  >
                    <span>{pat.tokenNumber}</span>
                    <span className="capitalize">{pat.patient?.name || 'Walkin Case'}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] uppercase font-semibold ${
                        pat.priority === 'critical'
                          ? 'bg-red-500 text-white'
                          : pat.priority === 'emergency'
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {pat.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Booking and AI panel */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Reservation Engine */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-md">
          <h4 className="font-bold text-lg mb-6 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-500" />
            <span>Book New Appointment</span>
          </h4>

          {bookingSuccessMsg && (
            <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-600 rounded-xl p-4 text-xs dark:bg-emerald-950/20 dark:border-emerald-900 dark:text-emerald-400">
              {bookingSuccessMsg}
            </div>
          )}

          {bookingErrorMsg && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-600 rounded-xl p-4 text-xs dark:bg-red-950/20 dark:border-red-900 dark:text-red-400">
              {bookingErrorMsg}
            </div>
          )}

          <form onSubmit={handleBookSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Hospital</label>
                <select
                  required
                  value={selectedHospital}
                  onChange={(e) => {
                    const hospId = e.target.value;
                    setSelectedHospital(hospId);
                    setSelectedDoctor(null);
                    setDoctors([]);
                    
                    if (hospId) {
                      if (!selectedDept) {
                        fetchDepartments(hospId);
                      } else {
                        fetchDoctors(hospId, selectedDept);
                        runAiSuggestions(hospId, selectedDept);
                      }
                    } else {
                      setHospitals(allHospitals);
                      if (selectedDept) {
                        fetchHospitalsByDept(selectedDept);
                      } else {
                        setDepartments(allDepartments);
                      }
                    }
                  }}
                  className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                >
                  <option value="">Select Hospital</option>
                  {hospitals.map(h => <option key={h._id} value={h._id}>{h.name}</option>)}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Department</label>
                <select
                  required
                  value={selectedDept}
                  onChange={(e) => {
                    const deptId = e.target.value;
                    setSelectedDept(deptId);
                    setSelectedDoctor(null);
                    setDoctors([]);

                    if (deptId) {
                      if (!selectedHospital) {
                        fetchHospitalsByDept(deptId);
                      } else {
                        fetchDoctors(selectedHospital, deptId);
                        runAiSuggestions(selectedHospital, deptId);
                      }
                    } else {
                      setDepartments(allDepartments);
                      if (selectedHospital) {
                        fetchDepartments(selectedHospital);
                      } else {
                        setHospitals(allHospitals);
                      }
                    }
                  }}
                  className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                >
                  <option value="">Select Department</option>
                  {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Select Doctor</label>
                 <select
                  required
                  value={selectedDoctor ? selectedDoctor._id : ''}
                  disabled={!selectedDept}
                  onChange={(e) => {
                    const doc = doctors.find(d => String(d._id) === String(e.target.value));
                    setSelectedDoctor(doc || null);
                  }}
                  className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                >
                  {doctors.length === 0 ? (
                    <option value="">No specialists available</option>
                  ) : (
                    <>
                      <option value="">Choose Doctor</option>
                      {doctors.map(d => (
                        <option key={d._id} value={d._id}>
                          {d.user?.name} - {d.specialization}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Select Slot</label>
                <select
                  required
                  value={selectedSlot}
                  onChange={(e) => setSelectedSlot(e.target.value)}
                  className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                >
                  <option value="">Choose Slot Time</option>
                  {selectedDoctor?.availability?.[0]?.slots.map((s, idx) => (
                    <option key={idx} value={s}>{s}</option>
                  ))}
                  <option value="09:00 AM">09:00 AM (Recommend)</option>
                  <option value="10:00 AM">10:00 AM</option>
                  <option value="11:00 AM">11:00 AM</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Appointment Date</label>
                <input
                  type="date"
                  required
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Urgency Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white"
                >
                  <option value="normal">Normal (Standard consult)</option>
                  <option value="emergency">Emergency (Triaged ahead)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={bookingLoading}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-3.5 rounded-xl shadow-lg transition-all text-xs uppercase"
            >
              Submit Booking Reservation
            </button>
          </form>
        </div>

        {/* AI Load suggestions panel */}
        <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-md flex flex-col">
          <h4 className="font-bold text-lg mb-4 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-500" />
            <span>AI Crowd load recommendations</span>
          </h4>
          <p className="text-xs text-slate-400 mb-4">Suggests the best available slots based on doctor active queues and rating indexes.</p>
          
          <div className="space-y-3 flex-1 overflow-y-auto max-h-64">
            {loadingSuggestions ? (
              <p className="text-xs text-slate-500 text-center py-10">AI Algorithm is running suggestions...</p>
            ) : suggestions.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-10">Select a department to calculate recommendations.</p>
            ) : (
              suggestions.map((rec, idx) => (
                <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-xs font-bold dark:text-white">{rec.doctor.name}</p>
                      <p className="text-[10px] text-slate-400">{rec.doctor.specialization}</p>
                    </div>
                    <span className="bg-indigo-500/10 text-indigo-600 text-[10px] font-bold px-2 py-0.5 rounded-lg">Match: {rec.matchScore}%</span>
                  </div>
                  
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-500">Crowd size: {rec.activeQueueLength} patients waiting</span>
                    <button
                      type="button"
                      onClick={() => selectRecommendDoctor(rec)}
                      className="text-primary-500 font-bold hover:underline"
                    >
                      Bypass Select
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* History timeline */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-md">
        <h4 className="font-bold text-lg mb-6 dark:text-white flex items-center gap-2">
          <Heart className="w-5 h-5 text-indigo-500" />
          <span>My Medical History Timeline</span>
        </h4>

        <div className="space-y-4">
          {myAppointments.filter(a => a.status === 'completed').length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No completed appointments found in your medical history.</p>
          ) : (
            myAppointments.filter(a => a.status === 'completed').map((appt, i) => (
              <div key={i} className="flex gap-4 items-start border-l-2 border-slate-100 dark:border-slate-700 pl-4 pb-4">
                <div className="w-3 h-3 bg-indigo-500 rounded-full mt-1.5 -ml-[23px] ring-4 ring-white dark:ring-slate-800"></div>
                <div className="flex-1 bg-slate-50 dark:bg-slate-900/50 p-4 border border-slate-100 dark:border-slate-750 rounded-2xl">
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-bold dark:text-white">Cardiology Consult - Dr. Sarah Jenkins</p>
                    <span className="text-[10px] text-slate-400">{new Date(appt.dateTime).toLocaleDateString()}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">Diagnosis: Patient reports mild chest tightness. Prescribed rest and medication.</p>
                  
                  <div className="mt-4 flex justify-between items-center">
                    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-[10px] max-w-xs">
                      <span className="font-bold">Prescription:</span> Aspirin 75mg (1-0-1), 30 Days.
                    </div>
                    <button className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-xs px-3 py-1.5 rounded-lg text-slate-700 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-650 transition">
                      <Download className="w-4 h-4" />
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default PatientDashboard;
