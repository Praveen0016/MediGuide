import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';
import { Tv, Volume2, ShieldAlert, Users, Clock, Play } from 'lucide-react';

const WaitingRoomDisplay = () => {
  const { doctorId } = useParams();
  const [liveQueue, setLiveQueue] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const prevTokenRef = useRef(null);

  useEffect(() => {
    fetchQueueData();

    // Setup direct socket connection for public display
    const socketUrl = 'http://localhost:5000';
    const socket = io(socketUrl);

    socket.emit('join_queue_room', { doctorId });

    const handleUpdate = () => {
      fetchQueueData();
    };

    socket.on('queue_updated', handleUpdate);
    socket.on('emergency_alert', (data) => {
      // Highlight emergency warning banner
      fetchQueueData();
    });

    socket.on('connect', () => {
      console.log('[Kiosk Display] Connected to socket server');
    });

    return () => {
      socket.disconnect();
    };
  }, [doctorId]);

  const fetchQueueData = async () => {
    try {
      const res = await axios.get(`/api/queue/live/${doctorId}`);
      if (res.data.success) {
        const queueData = res.data.data;
        setLiveQueue(queueData);

        // Vocal announcement if current token changes
        if (queueData.currentToken && queueData.currentToken !== prevTokenRef.current) {
          announceToken(queueData.currentToken, queueData.doctor?.user?.name || 'Consulting Specialist');
          prevTokenRef.current = queueData.currentToken;
        }
      }
    } catch (err) {
      setErrorMsg('Failed to sync waiting room display feed.');
    }
  };

  const announceToken = (tokenNumber, doctorName) => {
    if ('speechSynthesis' in window) {
      // Cancel active voice to announce immediately
      window.speechSynthesis.cancel();
      
      const statement = new SpeechSynthesisUtterance(
        `Token number, ${tokenNumber.split('-').join(' ')}, please proceed to room, ${doctorName}`
      );
      statement.rate = 0.85; // slightly slower for clarity
      statement.pitch = 1.0;
      window.speechSynthesis.speak(statement);
    }
  };

  if (errorMsg) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <ShieldAlert className="w-16 h-16 text-danger-500 mx-auto" />
          <h2 className="text-2xl font-bold">Connection Terminated</h2>
          <p className="text-sm text-slate-400">{errorMsg}</p>
        </div>
      </div>
    );
  }

  if (!liveQueue) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="animate-pulse flex items-center gap-3">
          <Tv className="w-8 h-8 text-primary-500" />
          <span className="text-xl font-bold">Synchronizing Display Screen...</span>
        </div>
      </div>
    );
  }

  const waitingPatients = liveQueue.activeQueue?.filter(item => item.status === 'waiting') || [];

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans flex flex-col justify-between p-8 overflow-hidden select-none">
      {/* Header */}
      <header className="flex justify-between items-center border-b border-white/10 pb-6">
        <div className="flex items-center gap-3">
          <Tv className="w-8 h-8 text-primary-500 animate-pulse" />
          <div>
            <h1 className="text-2xl font-black tracking-wide">MediQueue LIVE SCREEN</h1>
            <p className="text-xs text-slate-400 uppercase font-semibold">
              Clinic: {liveQueue.doctor?.user?.name || 'Specialist'} | {liveQueue.doctor?.specialization}
            </p>
          </div>
        </div>
        <div className="bg-primary-600/20 border border-primary-500/30 px-5 py-2.5 rounded-2xl flex items-center gap-2 text-primary-400 font-bold text-sm">
          <Volume2 className="w-5 h-5 animate-bounce" />
          <span>Voice Token Enabled</span>
        </div>
      </header>

      {/* Main Grid */}
      <main className="grid lg:grid-cols-3 gap-8 my-8 flex-1">
        {/* Active Now */}
        <div className="lg:col-span-2 bg-gradient-to-br from-indigo-950 to-slate-900 border border-white/10 rounded-3xl p-8 flex flex-col justify-between relative shadow-2xl">
          <div className="absolute right-6 top-6 opacity-5">
            <Volume2 className="w-72 h-72" />
          </div>

          <div>
            <span className="text-sm font-black tracking-widest text-indigo-400 uppercase">Now Consulting</span>
            <p className="text-[120px] font-black text-emerald-400 leading-none mt-4 drop-shadow-[0_4px_30px_rgba(52,211,153,0.15)]">
              {liveQueue.currentToken || 'STAND-BY'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 border-t border-white/10 pt-8 mt-8">
            <div className="flex items-center gap-4">
              <Clock className="w-12 h-12 text-primary-500 bg-primary-500/10 p-3 rounded-2xl" />
              <div>
                <span className="text-xs text-slate-400 block font-bold uppercase">Estimated Wait</span>
                <p className="text-2xl font-black">{waitingPatients.length * (liveQueue.averageConsultationTime || 15)} mins</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Users className="w-12 h-12 text-emerald-500 bg-emerald-500/10 p-3 rounded-2xl" />
              <div>
                <span className="text-xs text-slate-400 block font-bold uppercase">Patients Waiting</span>
                <p className="text-2xl font-black">{waitingPatients.length} Cases</p>
              </div>
            </div>
          </div>
        </div>

        {/* Up Next List */}
        <div className="bg-slate-900 border border-white/10 rounded-3xl p-8 flex flex-col">
          <span className="text-xs font-black tracking-widest text-indigo-400 uppercase mb-6 block">Up Next (Queue Line)</span>
          <div className="space-y-4 flex-1 overflow-y-auto">
            {waitingPatients.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                No patients waiting in queue line.
              </div>
            ) : (
              waitingPatients.slice(0, 5).map((pat, idx) => (
                <div key={idx} className="flex justify-between items-center bg-white/5 border border-white/5 p-5 rounded-2xl">
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold uppercase">Position #{idx + 1}</span>
                    <p className="text-xl font-bold tracking-wide mt-0.5">{pat.tokenNumber}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[9px] uppercase font-bold tracking-wider ${
                    pat.priority === 'critical'
                      ? 'bg-red-500 text-white'
                      : pat.priority === 'emergency'
                      ? 'bg-amber-500 text-white'
                      : 'bg-white/10 text-slate-350'
                  }`}>
                    {pat.priority}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 pt-6 flex justify-between items-center text-xs text-slate-500">
        <span>Please remain in the waiting lounge. You will be announced vocally.</span>
        <span>MediQueue System Service Live Feed</span>
      </footer>
    </div>
  );
};

export default WaitingRoomDisplay;
