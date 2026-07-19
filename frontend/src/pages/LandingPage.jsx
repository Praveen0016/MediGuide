import React from 'react';
import { Link } from 'react-router-dom';
import { Stethoscope, ArrowRight, Shield, Zap, Sparkles, Activity, Clock, Users } from 'lucide-react';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans overflow-x-hidden selection:bg-indigo-500 selection:text-white">
      {/* Header */}
      <header className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between border-b border-slate-800/50">
        <div className="flex items-center gap-2 font-bold text-xl">
          <Stethoscope className="w-8 h-8" style={{ color: '#3B82F6' }} />
          <span 
            className="font-bold text-xl"
            style={{
              backgroundImage: 'linear-gradient(90deg, #3B82F6 0%, #14B8A6 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}
          >
            MediGuide
          </span>
        </div>
        <div className="flex gap-4">
          <Link to="/login" className="px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white transition">
            Sign In
          </Link>
          <Link to="/register" className="bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 px-4 py-2 text-sm font-semibold rounded-lg shadow-lg hover:shadow-cyan-500/30 transition-all">
            Join Platform
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-20 lg:py-32 flex flex-col lg:flex-row items-center justify-between gap-12">
        <div className="flex-1 space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 bg-blue-950/30 border border-blue-500/40 rounded-full px-4 py-1.5 text-xs font-semibold text-blue-300">
            <Sparkles className="w-4.5 h-4.5" />
            <span>Smart waiting room triage driven by AI</span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-none">
            Reduce Doctor Waiting Times by{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-300 via-blue-300 to-purple-300">
              up to 70%
            </span>
          </h1>
          <p className="text-slate-400 text-lg max-w-xl mx-auto lg:mx-0">
            MediGuide triages patients in real-time using priority queue algorithms, keeps active room metrics, and generates smart consultation notes dynamically.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-4">
            <Link
              to="/register"
              className="w-full sm:w-auto bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 hover:scale-[1.02] transform transition px-8 py-4 font-bold rounded-xl shadow-xl hover:shadow-blue-500/30 text-white flex items-center justify-center gap-2"
            >
              <span>Get Started Now</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to="/login"
              className="w-full sm:w-auto bg-slate-800 hover:bg-slate-700 px-8 py-4 font-semibold rounded-xl text-center transition"
            >
              Access Dashboard
            </Link>
          </div>
        </div>

        {/* Dynamic Cards Banner */}
        <div className="flex-1 relative w-full max-w-md lg:max-w-none">
          <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-blue-500 to-teal-500 opacity-20 blur-xl"></div>
          <div className="relative bg-slate-800/80 border border-slate-700 rounded-3xl p-8 space-y-6 shadow-2xl glassmorphism">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-400">LIVE QUEUE MONITOR</span>
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
            </div>

            <div className="flex items-center gap-4 bg-slate-900/50 p-4 border border-slate-700/50 rounded-2xl">
              <Activity className="w-10 h-10" style={{ color: '#3B82F6' }} />
              <div>
                <span className="text-xs text-slate-500 font-semibold uppercase">Currently Serving Token</span>
                <p className="text-2xl font-bold" style={{ color: '#3B82F6' }}>CARD-014</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-900/50 p-4 border border-slate-700/50 rounded-2xl">
                <Clock className="w-6 h-6 mb-1" style={{ color: '#14B8A6' }} />
                <span className="text-[10px] text-slate-500 font-semibold uppercase">Avg Wait Time</span>
                <p className="text-lg font-bold text-white">9 mins</p>
              </div>
              <div className="bg-slate-900/50 p-4 border border-slate-700/50 rounded-2xl">
                <Users className="w-6 h-6 mb-1" style={{ color: '#10B981' }} />
                <span className="text-[10px] text-slate-500 font-semibold uppercase">Active Queue</span>
                <p className="text-lg font-bold text-white">4 Patients</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Pillar */}
      <section className="bg-slate-950 py-20">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-3 gap-8">
          <div className="bg-slate-900/50 p-8 border border-slate-800 rounded-2xl space-y-4">
            <Zap className="w-12 h-12 bg-blue-500/10 p-2.5 rounded-xl" style={{ color: '#3B82F6' }} />
            <h3 className="text-xl font-bold">Priority Triage</h3>
            <p className="text-slate-400 text-sm">
              Critical and emergency walk-ins dynamically bypass the queuing order to ensure immediate treatment.
            </p>
          </div>
          <div className="bg-slate-900/50 p-8 border border-slate-800 rounded-2xl space-y-4">
            <Clock className="w-12 h-12 bg-teal-500/10 p-2.5 rounded-xl" style={{ color: '#14B8A6' }} />
            <h3 className="text-xl font-bold">Calculated Wait Estimates</h3>
            <p className="text-slate-400 text-sm">
              Know exactly when to arrive. EWT recalculates in real-time as doctor consultation speed shifts.
            </p>
          </div>
          <div className="bg-slate-900/50 p-8 border border-slate-800 rounded-2xl space-y-4">
            <Shield className="w-12 h-12 bg-emerald-500/10 p-2.5 rounded-xl" style={{ color: '#10B981' }} />
            <h3 className="text-xl font-bold">Secure Health Records</h3>
            <p className="text-slate-400 text-sm">
              Encrypted prescriptions, diagnoses history, and automated notes stored safely on MongoDB Atlas.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
