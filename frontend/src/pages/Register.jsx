import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
const Register = () => {
  const navigate = useNavigate();
  const [role, setRole] = useState('patient');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Patient Sub-fields
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('male');
  const [bloodType, setBloodType] = useState('O+');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyRel, setEmergencyRel] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');

  // Doctor Sub-fields (default values mapped to seeded database links for simplicity)
  // seeded hospital 1: 'Metro City General' -> we pass mock IDs for registration in dev/demo
  const [specialization, setSpecialization] = useState('Cardiology Specialist');
  const [experience, setExperience] = useState(5);
  const [fee, setFee] = useState(100);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const payload = {
      name,
      email,
      password,
      role,
    };

    if (role === 'patient') {
      payload.dateOfBirth = dob;
      payload.gender = gender;
      payload.bloodType = bloodType;
      payload.emergencyContact = {
        name: emergencyName,
        relationship: emergencyRel,
        phone: emergencyPhone,
      };
    } else if (role === 'doctor') {
      // Mock references corresponding to seed script
      payload.hospital = '660000000000000000000001'; 
      payload.department = '660000000000000000000001';
      payload.specialization = specialization;
      payload.experience = Number(experience);
      payload.consultationFee = Number(fee);
    }

    try {
      const res = await axios.post('/api/auth/register', payload);
      if (res.data.success) {
        navigate('/login');
      }
    } catch (err) {
      setError(err?.response?.data?.error || 'Registration failed. Verify input parameters.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 px-6 py-12 transition-colors duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-8 shadow-xl">
        <div className="text-center space-y-2 mb-8">
          <Link to="/" 
            className="text-2xl font-bold"
            style={{
              backgroundImage: 'linear-gradient(90deg, #6366F1 0%, #14B8A6 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              display: 'inline-block'
            }}
          >
            MediGuide
          </Link>
          <p className="text-xs text-slate-400">Your Smart Healthcare Companion</p>
          <h2 className="text-xl font-semibold dark:text-white">Join Platform</h2>
          <p className="text-xs text-slate-400">Select role and submit registry metadata</p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-danger-600 rounded-xl p-4 text-xs dark:bg-red-950/20 dark:border-red-900 dark:text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Role Picker */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl">
            <button
              type="button"
              onClick={() => setRole('patient')}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                role === 'patient'
                  ? 'bg-white dark:bg-slate-800 text-primary-600 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-950 dark:text-slate-400'
              }`}
            >
              Patient
            </button>
            <button
              type="button"
              onClick={() => setRole('doctor')}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                role === 'doctor'
                  ? 'bg-white dark:bg-slate-800 text-primary-600 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-950 dark:text-slate-400'
              }`}
            >
              Doctor
            </button>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-semibold text-slate-500 uppercase">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full mt-1 px-4 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-500 uppercase">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john@example.com"
                  className="w-full mt-1 px-4 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-semibold text-slate-500 uppercase">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full mt-1 px-4 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
              />
            </div>

            {/* Patient Fields */}
            {role === 'patient' && (
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-700">
                <p className="text-[10px] font-bold text-primary-500 uppercase">Patient Information</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase">Date of Birth</label>
                    <input
                      type="date"
                      required
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full mt-1 px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full mt-1 px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase">Blood Type</label>
                    <select
                      value={bloodType}
                      onChange={(e) => setBloodType(e.target.value)}
                      className="w-full mt-1 px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                    >
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bt) => (
                        <option key={bt} value={bt}>{bt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] text-slate-400 uppercase">Emergency Contact</label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Contact Name"
                      value={emergencyName}
                      onChange={(e) => setEmergencyName(e.target.value)}
                      className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Relationship"
                      value={emergencyRel}
                      onChange={(e) => setEmergencyRel(e.target.value)}
                      className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Phone Number"
                      value={emergencyPhone}
                      onChange={(e) => setEmergencyPhone(e.target.value)}
                      className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Doctor Fields */}
            {role === 'doctor' && (
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-700">
                <p className="text-[10px] font-bold text-primary-500 uppercase">Doctor Specialization</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase">Specialization</label>
                    <input
                      type="text"
                      required
                      list="specialization-list"
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      className="w-full mt-1 px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                    />
                    <datalist id="specialization-list">
                      <option value="Cardiologist" />
                      <option value="Pediatrician" />
                      <option value="Dermatologist" />
                      <option value="Orthopedic Specialist" />
                      <option value="Neurologist" />
                      <option value="Oncologist" />
                      <option value="Gastroenterology & Hepatology" />
                      <option value="Gynecologist" />
                      <option value="Urologist" />
                      <option value="Ophthalmologist" />
                      <option value="ENT Specialist" />
                      <option value="Pulmonologist" />
                      <option value="Nephrologist" />
                      <option value="Psychiatrist" />
                      <option value="Dentist" />
                      <option value="General Physician" />
                    </datalist>
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase">Experience (Yrs)</label>
                    <input
                      type="number"
                      required
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      className="w-full mt-1 px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase">Consultation Fee (₹)</label>
                    <input
                      type="number"
                      required
                      value={fee}
                      onChange={(e) => setFee(e.target.value)}
                      className="w-full mt-1 px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg dark:text-white"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl shadow-lg transition-all text-xs uppercase tracking-wider mt-6"
          >
            Create Account
          </button>
        </form>

        <p className="text-xs text-center text-slate-400 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold hover:underline" style={{ color: '#3B82F6' }}>Sign In</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
