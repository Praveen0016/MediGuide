console.log('Verifying schemas...');
try {
  const User = require('../models/User');
  const Patient = require('../models/Patient');
  const Doctor = require('../models/Doctor');
  const Hospital = require('../models/Hospital');
  const Department = require('../models/Department');
  const Appointment = require('../models/Appointment');
  const Queue = require('../models/Queue');
  const Notification = require('../models/Notification');
  const MedicalReport = require('../models/MedicalReport');

  console.log('User schema loaded:', !!User);
  console.log('Patient schema loaded:', !!Patient);
  console.log('Doctor schema loaded:', !!Doctor);
  console.log('Hospital schema loaded:', !!Hospital);
  console.log('Department schema loaded:', !!Department);
  console.log('Appointment schema loaded:', !!Appointment);
  console.log('Queue schema loaded:', !!Queue);
  console.log('Notification schema loaded:', !!Notification);
  console.log('MedicalReport schema loaded:', !!MedicalReport);
  console.log('All schemas loaded successfully!');
} catch (error) {
  console.error('Schema verification failed:', error);
  process.exit(1);
}
