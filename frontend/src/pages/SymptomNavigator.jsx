import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Compass, Send, ShieldAlert, Sparkles, User, Calendar, Clock, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const SymptomNavigator = () => {
  const navigate = useNavigate();
  const [symptomChips, setSymptomChips] = useState([]);
  const [selectedChips, setSelectedChips] = useState([]);
  const [inputText, setInputText] = useState('');
  
  const [chatHistory, setChatHistory] = useState([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Hello! I am your AI Care Navigator. Describe what symptoms you are experiencing (or select chips below) so I can guide you to the right specialist.',
      timestamp: new Date()
    }
  ]);

  const [analyzing, setAnalyzing] = useState(false);
  const [recommendationResult, setRecommendationResult] = useState(null);
  
  // Booking modal
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [bookingDate, setBookingDate] = useState('');
  const [bookingSlot, setBookingSlot] = useState('09:00 AM');
  const [bookingUrgency, setBookingUrgency] = useState('normal');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  useEffect(() => {
    fetchSymptomChips();
  }, []);

  const fetchSymptomChips = async () => {
    try {
      const res = await axios.get('/api/symptoms');
      if (res.data.success) {
        setSymptomChips(res.data.data.filter(s => s.common));
      }
    } catch (err) {
      console.error('Error fetching symptoms:', err);
    }
  };

  const handleChipClick = (chip) => {
    if (selectedChips.find(c => c._id === chip._id)) {
      setSelectedChips(prev => prev.filter(c => c._id !== chip._id));
    } else {
      setSelectedChips(prev => [...prev, chip]);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputText.trim() && selectedChips.length === 0) return;

    const userQueryText = inputText.trim() || `Selected: ${selectedChips.map(c => c.name).join(', ')}`;
    
    // Add user message to chat
    const userMsg = {
      id: Math.random().toString(),
      sender: 'user',
      text: userQueryText,
      timestamp: new Date()
    };

    setChatHistory(prev => [...prev, userMsg]);
    setInputText('');
    setAnalyzing(true);
    setRecommendationResult(null);

    try {
      // Analyze symptoms
      const res = await axios.post('/api/symptoms/analyze', {
        text: userQueryText,
        symptomIds: selectedChips.map(c => c._id)
      });

      if (res.data.success) {
        const { recommendation, availableDoctors } = res.data.data;
        
        setRecommendationResult({
          recommendation,
          doctors: availableDoctors
        });

        // Add Bot recommendation message
        const botMsg = {
          id: Math.random().toString(),
          sender: 'bot',
          text: `Based on your symptoms, I recommend consulting a ${recommendation.recommendedSpecialist} in the ${recommendation.recommendedDepartment} department.`,
          timestamp: new Date(),
          isRecommendation: true
        };

        setChatHistory(prev => [...prev, botMsg]);

        // Log recommendation query to database history
        await axios.post('/api/symptoms/recommendation', {
          symptomsInput: userQueryText,
          recommendedDepartment: recommendation.recommendedDepartment,
          urgencyLevel: recommendation.urgencyLevel,
          reason: recommendation.reason
        });
      }
    } catch (err) {
      console.error('Analysis failed:', err);
      setChatHistory(prev => [...prev, {
        id: Math.random().toString(),
        sender: 'bot',
        text: 'Apologies, I encountered an error checking your symptoms. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setAnalyzing(false);
      setSelectedChips([]);
    }
  };

  const startBooking = (doc) => {
    setSelectedDoc(doc);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setBookingDate(tomorrow.toISOString().substring(0, 10));
    setBookingSlot(doc.slots?.[0] || '09:00 AM');
    setBookingUrgency(recommendationResult?.recommendation?.urgencyLevel === 'red' ? 'critical' : 'normal');
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDoc || !bookingDate || !bookingSlot) return;
    
    setBookingSubmitting(true);
    try {
      const res = await axios.post('/api/appointments', {
        hospitalId: selectedDoc.hospitalId,
        doctorId: selectedDoc.doctorId,
        departmentId: selectedDoc.departmentId,
        dateTime: bookingDate,
        slot: bookingSlot,
        priority: bookingUrgency
      });

      if (res.data.success) {
        alert('Appointment successfully reserved! Your wait queue token is active.');
        setSelectedDoc(null);
        navigate('/appointments');
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Booking creation failed');
    } finally {
      setBookingSubmitting(false);
    }
  };

  const getUrgencyBadgeColor = (level) => {
    switch (level) {
      case 'red': return 'bg-red-500 text-white animate-pulse';
      case 'orange': return 'bg-orange-500 text-white';
      case 'yellow': return 'bg-amber-400 text-slate-900';
      default: return 'bg-emerald-500 text-white';
    }
  };

  return (
    <div className="space-y-6 text-slate-800 dark:text-white max-w-4xl mx-auto animate-fade-in">
      <div>
        <h2>AI Care Navigator</h2>
        <p className="text-xs text-slate-400 uppercase">Symptom-Triage & Specialist Recommendation Assistant</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Chat window */}
        <div className="md:col-span-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-sm flex flex-col h-[520px]">
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4">
            {chatHistory.map((msg) => (
              <div key={msg.id} className={`flex items-start gap-2.5 ${msg.sender === 'user' ? 'justify-end' : ''}`}>
                {msg.sender === 'bot' && (
                  <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-indigo-950/40 text-primary-600 dark:text-indigo-400 flex items-center justify-center border border-primary-200 dark:border-indigo-800/40">
                    <Compass className="w-4 h-4" />
                  </div>
                )}
                <div className={`p-4 rounded-2xl max-w-[85%] text-xs leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-primary-600 text-white rounded-br-none shadow-md'
                    : 'bg-slate-50 dark:bg-slate-900/60 rounded-bl-none border border-slate-100 dark:border-slate-700/60'
                }`}>
                  <p>{msg.text}</p>
                </div>
              </div>
            ))}

            {analyzing && (
              <div className="flex items-center gap-2 text-xs text-slate-400 pl-10">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-indigo-600 border-t-transparent"></div>
                <span>Analyzing clinical symptoms...</span>
              </div>
            )}
          </div>

          {/* Chat Form & Chips */}
          <div className="space-y-4 border-t border-slate-100 dark:border-slate-700/60 pt-4">
            {/* Common Symptom Chips */}
            <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto py-0.5">
              {symptomChips.map((chip) => {
                const isSelected = selectedChips.find(c => c._id === chip._id);
                return (
                  <button
                    key={chip._id}
                    type="button"
                    onClick={() => handleChipClick(chip)}
                    className={`px-3 py-1.5 rounded-full text-[10px] font-semibold transition-all ${
                      isSelected
                        ? 'bg-primary-500 text-white border border-primary-600 shadow-md shadow-primary-500/10'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-350 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-850'
                    }`}
                  >
                    {chip.name}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSend} className="flex gap-2 relative">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Or type symptoms in natural language (e.g. chest pain, mild fever)..."
                className="flex-1 px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs dark:text-white focus:outline-none focus:ring-1 focus:ring-primary-500 pr-10"
              />
              <button
                type="submit"
                disabled={analyzing || (!inputText.trim() && selectedChips.length === 0)}
                className="absolute right-2 top-1.5 p-1.5 rounded-xl bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-30 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* AI Recommendation Sidebar Display */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm flex flex-col h-[520px] overflow-y-auto">
          {!recommendationResult ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
              <Sparkles className="w-12 h-12 text-primary-500 animate-pulse bg-primary-50 dark:bg-indigo-950/20 p-2.5 rounded-2xl" />
              <div>
                <h4 className="text-sm font-bold">Analysis Pending</h4>
                <p className="text-[10px] text-slate-400 max-w-[200px] mt-1 mx-auto leading-relaxed">
                  Enter your symptoms in the chatbot to generate a specialist triage profile.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Urgency Badge */}
              <div className="flex justify-between items-center">
                <span className="font-bold text-[10px] uppercase text-slate-400">Triage Profile</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[9px] uppercase font-bold ${getUrgencyBadgeColor(recommendationResult.recommendation.urgencyLevel)}`}>
                  {recommendationResult.recommendation.urgencyLevel} Priority
                </span>
              </div>

              {/* Emergency message block if RED */}
              {recommendationResult.recommendation.urgencyLevel === 'red' && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 p-4 rounded-2xl flex gap-2">
                  <ShieldAlert className="w-5 h-5 flex-shrink-0" />
                  <div className="text-[11px] leading-relaxed font-bold">
                    {recommendationResult.recommendation.alertMessage || 'Seek emergency medical attention immediately.'}
                  </div>
                </div>
              )}

              {/* Recommended department */}
              <div className="bg-slate-50 dark:bg-slate-900/50 p-4 border border-slate-100 dark:border-slate-700/50 rounded-2xl">
                <span className="text-[9px] text-slate-400 font-semibold uppercase">Recommended Specialist</span>
                <p className="text-base font-bold text-primary-600 dark:text-primary-400 mt-0.5">
                  {recommendationResult.recommendation.recommendedSpecialist}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-300 font-medium">
                  {recommendationResult.recommendation.recommendedDepartment} Dept
                </p>
              </div>

              {/* Reason */}
              <div>
                <span className="text-[9px] text-slate-400 font-semibold uppercase">Triage Assessment</span>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {recommendationResult.recommendation.reason}
                </p>
              </div>

              {/* Clinicial Disclaimer */}
              <div className="text-[9px] text-slate-400 dark:text-slate-450 bg-slate-50 dark:bg-slate-900/30 p-3.5 border border-slate-100 dark:border-slate-700/30 rounded-2xl leading-relaxed italic">
                <strong>Disclaimer:</strong> This recommendation is intended only to help you choose the appropriate specialist. It is NOT a medical diagnosis. Always consult a qualified healthcare professional.
              </div>

              {/* Available specialist list */}
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-700/60">
                <h4 className="text-xs font-bold uppercase text-slate-400">Staffed Specialists</h4>
                
                {recommendationResult.doctors.length === 0 ? (
                  <p className="text-[10px] text-slate-400">No active doctors available in this department currently.</p>
                ) : (
                  recommendationResult.doctors.map((doc) => (
                    <div key={doc.doctorId} className="bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-700/40 p-3.5 rounded-2xl space-y-3 transition hover:border-primary-400">
                      <div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold">{doc.name}</span>
                          <span className="text-[10px] font-bold text-slate-500">Fee: ₹{doc.consultationFee}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium">{doc.hospitalName}</p>
                      </div>

                      <div className="flex justify-between items-center text-[10px] text-slate-500 bg-white dark:bg-slate-800 p-2 rounded-xl border border-slate-100 dark:border-slate-700/30">
                        <span>Waiting: {doc.queueLength} Patient(s)</span>
                        <span className="font-bold text-primary-500">Wait: {doc.estimatedWaitingTime}m</span>
                      </div>

                      <button
                        onClick={() => startBooking(doc)}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold py-2 rounded-xl transition"
                      >
                        Book Appointment
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Booking Form Overlay Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-8 max-w-sm w-full shadow-2xl relative">
            <h3 className="text-base font-bold mb-1">Confirm Triage Booking</h3>
            <p className="text-[10px] text-slate-400 capitalize mb-4">Under Doctor: {selectedDoc.name}</p>

            <form onSubmit={handleBookingSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Consultation Date</label>
                <input
                  type="date"
                  required
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Available Time Slot</label>
                <select
                  value={bookingSlot}
                  onChange={(e) => setBookingSlot(e.target.value)}
                  className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
                >
                  {selectedDoc.slots?.map((slot, idx) => (
                    <option key={idx} value={slot}>{slot}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Priority Placement</label>
                <select
                  value={bookingUrgency}
                  onChange={(e) => setBookingUrgency(e.target.value)}
                  className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
                >
                  <option value="normal">Normal priority</option>
                  <option value="emergency">Emergency priority</option>
                  <option value="critical">Critical priority</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedDoc(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-xs font-bold py-2.5 rounded-xl transition text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookingSubmitting}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 rounded-xl transition shadow-lg disabled:opacity-50"
                >
                  {bookingSubmitting ? 'Booking...' : 'Confirm Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SymptomNavigator;
