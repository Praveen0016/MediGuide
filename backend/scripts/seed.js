const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Hospital = require('../models/Hospital');
const Department = require('../models/Department');
const Appointment = require('../models/Appointment');
const Queue = require('../models/Queue');
const Notification = require('../models/Notification');
const MedicalReport = require('../models/MedicalReport');
const Symptom = require('../models/Symptom');
const SymptomMapping = require('../models/SymptomMapping');
const EmergencyRule = require('../models/EmergencyRule');
const RecommendationHistory = require('../models/RecommendationHistory');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/mediqueue';

async function seed() {
  try {
    console.log('Connecting to MongoDB at:', MONGODB_URI);
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB successfully.');

    // Clear existing collections
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Patient.deleteMany({});
    await Doctor.deleteMany({});
    await Hospital.deleteMany({});
    await Department.deleteMany({});
    await Appointment.deleteMany({});
    await Queue.deleteMany({});
    await Notification.deleteMany({});
    await MedicalReport.deleteMany({});
    await Symptom.deleteMany({});
    await SymptomMapping.deleteMany({});
    await EmergencyRule.deleteMany({});
    await RecommendationHistory.deleteMany({});
    console.log('Database cleared.');

    // 1. Create Departments
    console.log('Creating Departments...');
    const departmentsData = [
      { name: 'Cardiology', description: 'Heart and cardiovascular health' },
      { name: 'Pediatrics', description: 'Infant, child, and adolescent medical care' },
      { name: 'General Medicine', description: 'General health and primary healthcare checkups' },
      { name: 'Dermatology', description: 'Skin, hair, nails, and related disorders' },
      { name: 'Orthopedics', description: 'Musculoskeletal system bones, joints, ligaments, tendons, and muscles' },
      { name: 'Neurology', description: 'Brain, spinal cord, nerves, and muscles' },
      { name: 'Oncology', description: 'Diagnosis and treatment of cancer' },
      { name: 'Gastroenterology', description: 'Digestive system and related organs' },
      { name: 'Gynecology & Obstetrics', description: 'Female reproductive health and pregnancy care' },
      { name: 'Urology', description: 'Urinary tract and male reproductive system' },
      { name: 'Ophthalmology', description: 'Eye health and vision care' },
      { name: 'ENT (Ear, Nose, & Throat)', description: 'Ear, nose, throat, head, and neck structures' },
      { name: 'Pulmonology', description: 'Respiratory system lungs and breathing health' },
      { name: 'Endocrinology', description: 'Hormonal glands and metabolism health' },
      { name: 'Nephrology', description: 'Kidney functions and renal care' },
      { name: 'Psychiatry', description: 'Mental, emotional, and behavioral disorders' },
      { name: 'Rheumatology', description: 'Joint, muscle, and autoimmune diseases' },
      { name: 'Emergency Medicine', description: 'Immediate clinical care for acute illnesses and injuries' },
      { name: 'General Surgery', description: 'Surgical operations on core abdominal structures' },
      { name: 'Plastic Surgery', description: 'Restoration, reconstruction, or alteration of human tissue' },
      { name: 'Dental & Maxillofacial', description: 'Teeth, jaws, mouth, and facial structures' },
      { name: 'Anesthesiology', description: 'Pain relief and anesthesia during surgeries' },
      { name: 'Hematology', description: 'Blood and blood-producing organs health' },
      { name: 'Radiology & Imaging', description: 'X-rays, MRIs, CT scans, and medical imaging diagnostics' },
      { name: 'Pathology & Lab Diagnostics', description: 'Laboratory tests and diagnostic analysis' },
      { name: 'Physiotherapy & Rehabilitation', description: 'Physical therapy and physical recovery services' },
      { name: 'Neonatology', description: 'Medical care of newborn infants, especially ill or premature' },
      { name: 'Vascular Surgery', description: 'Diseases of the vascular system (arteries and veins)' },
      { name: 'Geriatrics', description: 'Health care of elderly people' }
    ];
    const departments = await Department.insertMany(departmentsData);
    console.log(`Created ${departments.length} departments.`);

    // 2. Create Hospitals
    console.log('Creating Hospitals...');
    const hospitalData = [
      {
        name: 'Metro City General Hospital',
        address: '123 Health Ave, Downtown Medical District',
        contactNumber: '+1-555-0199',
        departments: departments.map(d => d._id),
      },
      {
        name: 'St. Jude Healthcare Clinic',
        address: '456 Wellness Boulevard, Northside Suburbs',
        contactNumber: '+1-555-0245',
        departments: departments.map(d => d._id),
      },
      {
        name: 'Fortis Hospital Jalandhar',
        address: '61-62, Garha Rd, near Jalandhar Cantt Railway Station, Jalandhar',
        contactNumber: '+91-181-2441000',
        departments: departments.map(d => d._id),
      },
      {
        name: 'Patel Hospital',
        address: 'Civil Lines, Jalandhar, Punjab',
        contactNumber: '+91-181-5241000',
        departments: departments.map(d => d._id),
      },
      {
        name: 'Johal Multispeciality Hospital',
        address: 'Rama Mandi, Jalandhar, Punjab',
        contactNumber: '+91-181-2244222',
        departments: departments.map(d => d._id),
      },
      {
        name: 'N.H.S Hospital',
        address: 'Kaporhtala Road, Jalandhar, Punjab',
        contactNumber: '+91-181-2333444',
        departments: departments.map(d => d._id),
      },
      {
        name: 'Capitol Hospital',
        address: 'NH-1, Jalandhar-Pathankot Road, Jalandhar',
        contactNumber: '+91-181-2777000',
        departments: departments.map(d => d._id),
      },
      {
        name: 'Sarvodya Hospital',
        address: 'Model Town, Jalandhar, Punjab',
        contactNumber: '+91-181-2555666',
        departments: departments.map(d => d._id),
      },
      {
        name: 'Oxford Hospital Pvt Ltd',
        address: 'Oxford Road, Lajpat Nagar, Jalandhar',
        contactNumber: '+91-181-2223000',
        departments: departments.map(d => d._id),
      },
      {
        name: 'Doaba Hospital Pvt. Ltd.',
        address: 'Garha Road, Jalandhar, Punjab',
        contactNumber: '+91-181-2443000',
        departments: departments.map(d => d._id),
      },
      {
        name: 'Thind Eye Hospital',
        address: 'Grand Trunk Rd, Jalandhar, Punjab',
        contactNumber: '+91-181-5050505',
        departments: departments.map(d => d._id),
      },
      {
        name: 'Orthonova Joint & Trauma Hospital',
        address: 'Link Road, Jalandhar, Punjab',
        contactNumber: '+91-181-2222333',
        departments: departments.map(d => d._id),
      },
      {
        name: 'Ankur Kids Superspeciality Hospital',
        address: '124 Nakodar Road, Jalandhar, Punjab',
        contactNumber: '+91-181-2224555',
        departments: departments.map(d => d._id),
      },
      {
        name: 'Guardian Hospital',
        address: '158 Cool Road, Model Town, Jalandhar',
        contactNumber: '+91-181-2445888',
        departments: departments.map(d => d._id),
      },
      {
        name: 'Ranjit Hospital',
        address: 'GT Road, near Bus Stand, Jalandhar',
        contactNumber: '+91-181-2234555',
        departments: departments.map(d => d._id),
      },
      {
        name: 'DMC Hospital & Trauma Centre',
        address: 'St. No 4, Lajpat Nagar, Jalandhar',
        contactNumber: '+91-181-2244555',
        departments: departments.map(d => d._id),
      },
      {
        name: 'Cloudnine Hospital Jalandhar',
        address: 'Mota Singh Nagar, Jalandhar, Punjab',
        contactNumber: '+91-181-3500200',
        departments: departments.map(d => d._id),
      }
    ];
    const hospitals = await Hospital.insertMany(hospitalData);
    console.log(`Created ${hospitals.length} hospitals.`);

    // 3. Create Users
    console.log('Creating Admin and Patient Users (hashed passwords)...');
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('password123', salt);

    const baseUsersData = [
      { name: 'System Admin', email: 'admin@mediqueue.com', password: passwordHash, role: 'admin' },
      { name: 'John Doe', email: 'john@mediqueue.com', password: passwordHash, role: 'patient' },
      { name: 'Alice Smith', email: 'alice@mediqueue.com', password: passwordHash, role: 'patient' },
    ];
    const baseUsers = await User.insertMany(baseUsersData);
    console.log(`Created base admin and patient users.`);

    // 4. Create Doctor Specialists dynamically
    console.log('Registering Doctor Specialists...');
    const doctorsToSeed = [
      { name: 'Dr. Sarah Jenkins', email: 'dr.jenkins@mediqueue.com', hospName: 'Metro City General Hospital', deptName: 'Cardiology', spec: 'Interventional Cardiology', fee: 150, exp: 12 },
      { name: 'Dr. Raj Patel', email: 'dr.patel@mediqueue.com', hospName: 'Metro City General Hospital', deptName: 'Pediatrics', spec: 'Pediatric Pulmonology', fee: 120, exp: 8 },
      { name: 'Dr. Emily Stone', email: 'dr.stone@mediqueue.com', hospName: 'St. Jude Healthcare Clinic', deptName: 'Dermatology', spec: 'Cosmetic Dermatology', fee: 180, exp: 15 },
      { name: 'Dr. Burhan Wani', email: 'dr.wani@mediqueue.com', hospName: 'Fortis Hospital Jalandhar', deptName: 'General Medicine', spec: 'Internal Medicine / Critical Care', fee: 140, exp: 10 },
      { name: 'Dr. Harmeet Singh', email: 'dr.harmeetsingh@mediqueue.com', hospName: 'Fortis Hospital Jalandhar', deptName: 'Oncology', spec: 'General & Surgical Oncology', fee: 160, exp: 14 },
      { name: 'Dr. Preeti Salhan', email: 'dr.salhan@mediqueue.com', hospName: 'Fortis Hospital Jalandhar', deptName: 'Gynecology & Obstetrics', spec: 'Obstetrics & Gynecology', fee: 130, exp: 9 },
      { name: 'Dr. Kamal Sachdeva', email: 'dr.sachdeva@mediqueue.com', hospName: 'Patel Hospital', deptName: 'Orthopedics', spec: 'Orthopedics & Robotic Joint Replacement', fee: 170, exp: 16 },
      { name: 'Dr. Shamit Chopra', email: 'dr.chopra@mediqueue.com', hospName: 'Patel Hospital', deptName: 'Oncology', spec: 'Surgical Oncology / Head & Neck Surgery', fee: 180, exp: 15 },
      { name: 'Dr. Varun Gupta', email: 'dr.varungupta@mediqueue.com', hospName: 'Patel Hospital', deptName: 'Gastroenterology', spec: 'Gastroenterology & Hepatology', fee: 140, exp: 11 },
      { name: 'Dr. Harnoor Singh Pruthi', email: 'dr.pruthi@mediqueue.com', hospName: 'Capitol Hospital', deptName: 'Cardiology', spec: 'Advanced Cardiac Sciences & Bypass Surgery', fee: 200, exp: 18 },
      { name: 'Dr. Prateek', email: 'dr.prateek@mediqueue.com', hospName: 'Capitol Hospital', deptName: 'Nephrology', spec: 'Nephrology & Kidney Care', fee: 130, exp: 8 },
      { name: 'Dr. Harshpreet Singh', email: 'dr.harshpreet@mediqueue.com', hospName: 'Capitol Hospital', deptName: 'Pulmonology', spec: 'Pulmonology & Chest Medicine', fee: 120, exp: 7 },
      { name: 'Dr. Shubhang Aggarwal', email: 'dr.shubhang@mediqueue.com', hospName: 'N.H.S Hospital', deptName: 'Orthopedics', spec: 'Robotic Joint Replacement Surgeon', fee: 160, exp: 15 },
      { name: 'Dr. Sandeep Goel', email: 'dr.sandeepgoel@mediqueue.com', hospName: 'N.H.S Hospital', deptName: 'Neurology', spec: 'Senior Neurologist', fee: 150, exp: 13 },
      { name: 'Dr. Sahil Sareen', email: 'dr.sareen@mediqueue.com', hospName: 'N.H.S Hospital', deptName: 'Cardiology', spec: 'Consultant Cardiologist', fee: 130, exp: 10 },
      { name: 'Dr. Swapnil Sharma', email: 'dr.swapnil@mediqueue.com', hospName: 'Oxford Hospital Pvt Ltd', deptName: 'Orthopedics', spec: 'Knee & Shoulder Replacement Specialist', fee: 140, exp: 11 },
      { name: 'Dr. Puneet Bali', email: 'dr.bali@mediqueue.com', hospName: 'Ankur Kids Superspeciality Hospital', deptName: 'Pediatrics', spec: 'Pediatrician & Neonatologist', fee: 110, exp: 9 },
      { name: 'Dr. Sanjiv Goel', email: 'dr.sanjivgoel@mediqueue.com', hospName: 'Guardian Hospital', deptName: 'Orthopedics', spec: 'Orthopedic & Spine Surgeon', fee: 150, exp: 14 },
      { name: 'Dr. Tarundeep Singh', email: 'dr.tarundeep@mediqueue.com', hospName: 'Ranjit Hospital', deptName: 'Orthopedics', spec: 'Hand, Upper Limb, & Orthopedic Surgeon', fee: 130, exp: 8 },
      { name: 'Dr. S.S. Dhingra', email: 'dr.dhingra@mediqueue.com', hospName: 'DMC Hospital & Trauma Centre', deptName: 'Orthopedics', spec: 'Joint Replacement & Orthopedic Surgeon', fee: 140, exp: 12 },
      { name: 'Dr. Harshit Kumar', email: 'dr.harshit@mediqueue.com', hospName: 'Cloudnine Hospital Jalandhar', deptName: 'Pediatrics', spec: 'Pediatrician & Neonatal Doctor', fee: 120, exp: 9 },
      { name: 'Dr. Rimmi Mahajan', email: 'dr.rimmi@mediqueue.com', hospName: 'Cloudnine Hospital Jalandhar', deptName: 'Gynecology & Obstetrics', spec: 'Fertility & IVF Specialist', fee: 160, exp: 11 }
    ];

    for (const doc of doctorsToSeed) {
      // 4.1 Create User account
      const docUser = await User.create({
        name: doc.name,
        email: doc.email,
        password: passwordHash,
        role: 'doctor',
      });

      // 4.2 Look up Hospital and Department IDs
      const hospitalObj = hospitals.find(h => h.name === doc.hospName);
      const deptObj = departments.find(d => d.name === doc.deptName);

      if (!hospitalObj || !deptObj) {
        console.error(`ERROR: Failed to map hospital [${doc.hospName}] or department [${doc.deptName}] for doctor: ${doc.name}`);
        continue;
      }

      // 4.3 Create Doctor profile
      const doctorProfile = await Doctor.create({
        user: docUser._id,
        hospital: hospitalObj._id,
        department: deptObj._id,
        specialization: doc.spec,
        experience: doc.exp,
        consultationFee: doc.fee,
        rating: parseFloat((4.5 + Math.random() * 0.5).toFixed(2)),
        status: 'active',
        availability: [
          { day: 'Monday', slots: ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM'] },
          { day: 'Wednesday', slots: ['02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM'] },
          { day: 'Friday', slots: ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '01:00 PM', '01:30 PM'] }
        ]
      });

      // 4.4 Initialize Queue
      await Queue.create({
        doctor: doctorProfile._id,
        hospital: hospitalObj._id,
        department: deptObj._id,
        currentToken: null,
        activeQueue: [],
        averageConsultationTime: 15,
      });
    }

    console.log(`Registered ${doctorsToSeed.length} doctor profiles and active queues.`);

    // 5. Create Patient Profiles
    console.log('Creating Patient profiles...');
    const dobJohn = new Date('1990-05-15');
    const dobAlice = new Date('1995-11-20');

    const patientsData = [
      {
        user: baseUsers[1]._id,
        dateOfBirth: dobJohn,
        gender: 'male',
        bloodType: 'O+',
        emergencyContact: { name: 'Jane Doe', relationship: 'Spouse', phone: '+1-555-0144' },
        medicalHistory: [{ condition: 'Mild Hypertension', diagnosedAt: new Date('2023-01-10') }],
      },
      {
        user: baseUsers[2]._id,
        dateOfBirth: dobAlice,
        gender: 'female',
        bloodType: 'A-',
        emergencyContact: { name: 'Bob Smith', relationship: 'Father', phone: '+1-555-0188' },
        medicalHistory: [{ condition: 'Seasonal Allergies', diagnosedAt: new Date('2019-06-15') }],
      },
    ];
    await Patient.insertMany(patientsData);
    console.log(`Created patient profiles.`);

    // 6. Create Symptom chips
    console.log('Seeding Symptoms...');
    const symptomsData = [
      { name: 'Fever', category: 'General', common: true },
      { name: 'Headache', category: 'Neurological', common: true },
      { name: 'Chest Pain', category: 'Cardiovascular', common: true },
      { name: 'Skin Rash', category: 'Dermatological', common: true },
      { name: 'Back Pain', category: 'Orthopedic', common: true },
      { name: 'Cough', category: 'Respiratory', common: true },
      { name: 'Difficulty Breathing', category: 'Respiratory', common: true },
      { name: 'Eye Pain', category: 'Ophthalmic', common: true },
      { name: 'Tooth Pain', category: 'Dental', common: true },
      { name: 'Ear Pain', category: 'ENT', common: true },
      { name: 'Vomiting', category: 'Gastrointestinal', common: true },
      { name: 'Stomach Pain', category: 'Gastrointestinal', common: true },
      { name: 'Joint Pain', category: 'Orthopedic', common: true },
      { name: 'Dizziness', category: 'Neurological', common: true }
    ];
    await Symptom.insertMany(symptomsData);

    // 7. Create Symptom Mappings
    console.log('Seeding Symptom Mappings...');
    const mappingsData = [
      { symptom: 'chest pain', departmentName: 'Cardiology', reason: 'Chest discomfort or pain can indicate cardiovascular issues such as cardiac ischemia.', defaultUrgency: 'red' },
      { symptom: 'skin rash', departmentName: 'Dermatology', reason: 'A skin rash, itching or hives are usually treated by a dermatologist.', defaultUrgency: 'green' },
      { symptom: 'eye pain', departmentName: 'Ophthalmology', reason: 'Eye irritation, pain or blurred vision requires specialized care from an ophthalmologist.', defaultUrgency: 'yellow' },
      { symptom: 'ear pain', departmentName: 'ENT (Ear, Nose, & Throat)', reason: 'Ear infections, hearing changes or throat pain are diagnosed by an ENT specialist.', defaultUrgency: 'green' },
      { symptom: 'tooth pain', departmentName: 'Dental & Maxillofacial', reason: 'Toothache or dental pain should be checked by a dentist.', defaultUrgency: 'green' },
      { symptom: 'headache', departmentName: 'Neurology', reason: 'Persistent, severe headache or migraines are diagnosed and treated by a neurologist.', defaultUrgency: 'yellow' },
      { symptom: 'fever', departmentName: 'General Medicine', reason: 'A standard fever or viral symptom is initially evaluated by a primary care physician.', defaultUrgency: 'yellow' },
      { symptom: 'cough', departmentName: 'General Medicine', reason: 'A persistent cough should be evaluated by a general practitioner.', defaultUrgency: 'green' },
      { symptom: 'difficulty breathing', departmentName: 'Pulmonology', reason: 'Shortness of breath or respiratory distress requires pulmonary or emergency care.', defaultUrgency: 'red' },
      { symptom: 'vomiting', departmentName: 'Gastroenterology', reason: 'Nausea, vomiting, or stomach pain is investigated by a gastroenterologist.', defaultUrgency: 'yellow' },
      { symptom: 'stomach pain', departmentName: 'Gastroenterology', reason: 'Abdominal discomfort or chronic pain relates to digestion.', defaultUrgency: 'yellow' },
      { symptom: 'joint pain', departmentName: 'Orthopedics', reason: 'Joint swelling, bone injury, or skeletal pain is evaluated by an orthopedist.', defaultUrgency: 'yellow' },
      { symptom: 'pregnancy', departmentName: 'Gynecology & Obstetrics', reason: 'Prenatal care and reproductive health require an obstetrician-gynecologist.', defaultUrgency: 'green' },
      { symptom: 'depression', departmentName: 'Psychiatry', reason: 'Mood disorders, anxiety, or depression are treated by a psychiatrist.', defaultUrgency: 'green' },
      { symptom: 'back pain', departmentName: 'Orthopedics', reason: 'Back or spinal discomfort is assessed by orthopedic specialists.', defaultUrgency: 'green' },
      { symptom: 'dizziness', departmentName: 'Neurology', reason: 'Dizziness or vertigo can indicate vestibulocochlear or neurological issues.', defaultUrgency: 'yellow' }
    ];
    await SymptomMapping.insertMany(mappingsData);

    // 8. Create Emergency Rules
    console.log('Seeding Emergency Rules...');
    const rulesData = [
      { keyword: 'difficulty breathing', alertMessage: 'Seek emergency medical attention immediately. Potential airway or pulmonary compromise.' },
      { keyword: 'chest pain', alertMessage: 'Seek emergency medical attention immediately. Potential acute coronary syndrome (heart attack).' },
      { keyword: 'heavy bleeding', alertMessage: 'Seek emergency medical attention immediately. Risk of hypovolemic shock.' },
      { keyword: 'loss of consciousness', alertMessage: 'Seek emergency medical attention immediately. Call emergency services.' }
    ];
    await EmergencyRule.insertMany(rulesData);

    console.log('Database seeded successfully!');
    mongoose.connection.close();
  } catch (error) {
    console.error('Error seeding database:', error);
    mongoose.connection.close();
    process.exit(1);
  }
}

seed();
