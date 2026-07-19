import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Calendar, Clock, AlertCircle, RefreshCw, XCircle, CheckCircle, Video, Play, Hospital } from 'lucide-react';

const Appointments = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Reschedule Modal state
  const [rescheduleItem, setRescheduleItem] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newSlot, setNewSlot] = useState('09:00 AM');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const res = await axios.get('/api/appointments');
      if (res.data.success) {
        setAppointments(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    try {
      const res = await axios.patch(`/api/appointments/${id}/cancel`);
      if (res.data.success) {
        alert('Appointment cancelled successfully.');
        fetchAppointments();
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Cancellation failed');
    }
  };

  const handleSelfCheckin = async (apptId) => {
    try {
      const res = await axios.post('/api/queue/checkin', { appointmentId: apptId });
      if (res.data.success) {
        alert('Successfully checked in! Proceed to live dashboard to track your queue position.');
        fetchAppointments();
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Check-in failed');
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!rescheduleItem || !newDate || !newSlot) return;
    setUpdating(true);
    try {
      const res = await axios.patch(`/api/appointments/${rescheduleItem._id}/reschedule`, {
        dateTime: newDate,
        slot: newSlot,
      });
      if (res.data.success) {
        alert('Appointment rescheduled successfully.');
        setRescheduleItem(null);
        fetchAppointments();
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Reschedule failed');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  // Filter lists for patient
  const upcoming = appointments.filter(
    (a) => a.status !== 'completed' && a.status !== 'cancelled'
  );
  const history = appointments.filter(
    (a) => a.status === 'completed' || a.status === 'cancelled'
  );

  return (
    <div className="space-y-6 animate-fade-in text-slate-800 dark:text-white">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2>Clinic Schedules</h2>
          <p className="text-xs text-slate-400 capitalize">{user?.role} Appointment & Consultation Records</p>
        </div>
        {user?.role === 'patient' && (
          <button
            onClick={() => navigate('/navigator')}
            className="bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs py-3 px-5 rounded-2xl flex items-center gap-2 shadow-lg transition-all"
          >
            <Calendar className="w-4 h-4" />
            <span>Book New Appointment</span>
          </button>
        )}
      </div>

      {user?.role === 'patient' ? (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Upcoming Consultations */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-md font-bold mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary-500" />
              <span>Upcoming Consultations</span>
            </h3>

            {upcoming.length === 0 ? (
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-8 text-center space-y-2">
                <p className="text-xs text-slate-400">No upcoming consultations booked.</p>
              </div>
            ) : (
              upcoming.map((appt) => {
                const apptDate = new Date(appt.dateTime);
                const isToday = apptDate.toDateString() === new Date().toDateString();

                return (
                  <div key={appt._id} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm space-y-4 transition-all hover:shadow-md">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <span className="bg-primary-500/10 text-primary-600 dark:text-primary-400 text-[10px] uppercase font-bold px-2 py-0.5 rounded-lg">
                          Token: {appt.tokenNumber}
                        </span>
                        <h4 className="text-base font-bold mt-1.5">
                          Dr. {appt.doctor?.user?.name || 'Specialist'}
                        </h4>
                        <p className="text-xs text-slate-450 dark:text-slate-400 font-medium -mt-0.5">
                          {appt.doctor?.specialization || 'Consultant'} | {appt.hospital?.name}
                        </p>
                      </div>

                      <span className={`px-2 py-0.5 rounded-full text-[9px] uppercase font-bold ${
                        appt.status === 'confirmed'
                          ? 'bg-emerald-500/10 text-emerald-600'
                          : appt.status === 'rescheduled'
                          ? 'bg-amber-500/10 text-amber-600'
                          : 'bg-slate-500/10 text-slate-500 dark:bg-slate-700/50 dark:text-slate-400'
                      }`}>
                        {appt.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-4 items-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-2xl">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-primary-500" />
                        <span>{apptDate.toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-primary-500" />
                        <span>{appt.slot}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Hospital className="w-4 h-4 text-primary-500" />
                        <span className="capitalize">{appt.priority} Priority</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center gap-3 pt-2">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleCancel(appt._id)}
                          className="bg-danger-50 hover:bg-danger-100 dark:bg-red-950/20 text-danger-600 dark:text-red-400 text-xs font-semibold py-2 px-4 rounded-xl transition"
                        >
                          Cancel Appointment
                        </button>
                        <button
                          onClick={() => {
                            setRescheduleItem(appt);
                            setNewDate(appt.dateTime.substring(0, 10));
                            setNewSlot(appt.slot);
                          }}
                          className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-750 dark:text-slate-200 text-xs font-semibold py-2 px-4 rounded-xl transition"
                        >
                          Reschedule
                        </button>
                      </div>

                      {isToday && appt.status !== 'completed' && (
                        <button
                          onClick={() => handleSelfCheckin(appt._id)}
                          className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold py-2 px-5 rounded-xl shadow-md transition"
                        >
                          Check-In Now
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* History / Log List */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm h-fit">
            <h3 className="text-md font-bold mb-4">Consultation History Log</h3>
            <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
              {history.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No history logs.</p>
              ) : (
                history.map((appt) => (
                  <div key={appt._id} className="border-b border-slate-100 dark:border-slate-700/60 pb-3 last:border-b-0 space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold">Dr. {appt.doctor?.user?.name || 'Specialist'}</span>
                      <span className={`text-[9px] font-bold uppercase ${
                        appt.status === 'completed' ? 'text-emerald-500' : 'text-danger-500'
                      }`}>{appt.status}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-slate-400">
                      <span>{new Date(appt.dateTime).toLocaleDateString()} at {appt.slot}</span>
                      <span>Token: {appt.tokenNumber}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Doctor / Admin Calendar Log View */
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm space-y-6">
          <h3 className="text-md font-bold flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-500" />
            <span>Today's Consultation Timetable</span>
          </h3>

          {appointments.length === 0 ? (
            <p className="text-xs text-slate-400 py-10 text-center">No appointments booked today.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700 text-slate-400 font-bold">
                    <th className="py-3 px-4">Token</th>
                    <th className="py-3 px-4">Patient Name</th>
                    <th className="py-3 px-4">Scheduled Slot</th>
                    <th className="py-3 px-4">Priority Status</th>
                    <th className="py-3 px-4">Booking Status</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((appt) => (
                    <tr key={appt._id} className="border-b border-slate-50 dark:border-slate-700/40 hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                      <td className="py-3.5 px-4 font-bold text-primary-500">{appt.tokenNumber}</td>
                      <td className="py-3.5 px-4 font-semibold capitalize">{appt.patient?.name || 'Walkin emergency'}</td>
                      <td className="py-3.5 px-4">{appt.slot}</td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] uppercase font-semibold ${
                          appt.priority === 'critical'
                            ? 'bg-red-500 text-white'
                            : appt.priority === 'emergency'
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-100 text-slate-650 dark:bg-slate-700 dark:text-slate-200'
                        }`}>
                          {appt.priority}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 capitalize">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] uppercase font-bold ${
                          appt.status === 'completed'
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : appt.status === 'cancelled'
                            ? 'bg-red-500/10 text-red-600'
                            : 'bg-amber-500/10 text-amber-600'
                        }`}>
                          {appt.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-8 max-w-sm w-full shadow-2xl relative">
            <h3 className="text-lg font-bold mb-4">Reschedule Consultation</h3>
            
            <form onSubmit={handleRescheduleSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">New Date</label>
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">New Time Slot</label>
                <select
                  value={newSlot}
                  onChange={(e) => setNewSlot(e.target.value)}
                  className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
                >
                  <option value="09:00 AM">09:00 AM</option>
                  <option value="09:30 AM">09:30 AM</option>
                  <option value="10:00 AM">10:00 AM</option>
                  <option value="10:30 AM">10:30 AM</option>
                  <option value="11:00 AM">11:00 AM</option>
                  <option value="11:30 AM">11:30 AM</option>
                  <option value="02:00 PM">02:00 PM</option>
                  <option value="02:30 PM">02:30 PM</option>
                  <option value="03:00 PM">03:00 PM</option>
                  <option value="03:30 PM">03:30 PM</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setRescheduleItem(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-xs font-bold py-2.5 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="flex-1 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold py-2.5 rounded-xl transition shadow-lg"
                >
                  Save Date
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Appointments;
