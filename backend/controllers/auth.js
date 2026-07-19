const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Queue = require('../models/Queue');
const { sendEmail } = require('../services/notification');

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role, ...profileDetails } = req.body;

    // Check if user exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ success: false, error: 'User already exists with this email' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    user = await User.create({
      name,
      email,
      password: passwordHash,
      role: role || 'patient',
    });

    // Create associated profile based on role
    if (user.role === 'patient') {
      const { dateOfBirth, gender, bloodType, emergencyContact } = profileDetails;
      
      // Validate all required fields including emergency contact nested properties
      const hasValidEmergencyContact = emergencyContact && 
        emergencyContact.name?.trim() && 
        emergencyContact.relationship?.trim() && 
        emergencyContact.phone?.trim();
      
      if (!dateOfBirth || !gender || !hasValidEmergencyContact) {
        // clean up created user if profile fails
        await User.findByIdAndDelete(user._id);
        return res.status(400).json({ success: false, error: 'Patient profile requires: dateOfBirth, gender, and emergencyContact (name, relationship, phone)' });
      }
      await Patient.create({
        user: user._id,
        dateOfBirth,
        gender,
        bloodType,
        emergencyContact,
      });
    } else if (user.role === 'doctor') {
      const { hospital, department, specialization, experience, consultationFee, availability } = profileDetails;
      if (!hospital || !department || !specialization || !experience || !consultationFee) {
        await User.findByIdAndDelete(user._id);
        return res.status(400).json({ success: false, error: 'Doctor profile requires hospital, department, specialization, experience, and consultationFee' });
      }
      const doctor = await Doctor.create({
        user: user._id,
        hospital,
        department,
        specialization,
        experience,
        consultationFee,
        availability: availability || [],
        status: 'offline', // default to offline
      });

      // Initialize doctor queue
      await Queue.create({
        doctor: doctor._id,
        hospital,
        department,
        currentToken: null,
        activeQueue: [],
        averageConsultationTime: 15,
      });
    }

    sendTokenResponse(user, 201, res);
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate email & password
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Please provide email and password' });
    }

    // Check for user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    // Check if password matches
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged in user profile
// @route   GET /api/auth/profile
// @access  Private
exports.getProfile = async (req, res, next) => {
  try {
    const user = req.user;
    let profile = null;

    if (user.role === 'patient') {
      profile = await Patient.findOne({ user: user._id });
    } else if (user.role === 'doctor') {
      profile = await Doctor.findOne({ user: user._id })
        .populate('hospital', 'name address')
        .populate('department', 'name');
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        profile,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get token from model, create cookie and send response
const sendTokenResponse = (user, statusCode, res) => {
  // Create token
  const token = jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET || 'supersecuremediqueuekey123!',
    { expiresIn: process.env.JWT_EXPIRE || '24h' }
  );

  const options = {
    expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    httpOnly: true,
  };

  if (process.env.NODE_ENV === 'production') {
    options.secure = true;
  }

  res
    .status(statusCode)
    .cookie('token', token, options)
    .json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
};

// @desc    Forgot Password
// @route   POST /api/auth/forgotpassword
// @access  Public
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found with this email' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(20).toString('hex');

    // Hash token and set to resetPasswordToken field
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    // Set expire (1 hour)
    user.resetPasswordExpires = Date.now() + 60 * 60 * 1000;

    await user.save();

    // Create reset URL (in real app, this points to frontend url, e.g. /reset-password/:token)
    const resetUrl = `http://localhost:5173/reset-password/${resetToken}`;

    const message = `You are receiving this email because you (or someone else) has requested the reset of a password. Please click on the link below or paste it into your browser to complete the process:\n\n ${resetUrl}\n\nIf you did not request this, please ignore this email.`;

    try {
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <div style="text-align: center; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; margin-bottom: 20px;">
            <h1 style="color: #1e3a8a; margin: 0;">MediGuide</h1>
            <p style="color: #64748b; margin: 5px 0 0 0;">Password Reset Service</p>
          </div>
          <p style="font-size: 16px; color: #334155; line-height: 1.5;">You are receiving this because you requested a password reset for your MediGuide account.</p>
          <div style="margin-top: 30px; text-align: center;">
            <a href="${resetUrl}" style="background-color: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Reset Password</a>
          </div>
          <p style="font-size: 12px; color: #64748b; margin-top: 20px;">Or copy and paste this link in your browser: <br/><a href="${resetUrl}">${resetUrl}</a></p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 30px 0 20px 0;" />
          <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 0;">
            If you did not request this reset, you can safely ignore this email.
          </p>
        </div>
      `;
      await sendEmail(user.email, 'MediGuide - Password Reset Token', message, html);

      res.status(200).json({ success: true, message: 'Email sent with reset instructions' });
    } catch (err) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();

      return res.status(500).json({ success: false, error: 'Email could not be sent' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Reset Password
// @route   PUT /api/auth/resetpassword/:resettoken
// @access  Public
exports.resetPassword = async (req, res, next) => {
  try {
    // Get hashed token
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.resettoken)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, error: 'Invalid or expired reset token' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(req.body.password, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

// @desc    Update profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const user = req.user;
    const { name, email, password, ...profileDetails } = req.body;

    if (name) user.name = name;
    if (email) {
      const emailExists = await User.findOne({ email });
      if (emailExists && String(emailExists._id) !== String(user._id)) {
        return res.status(400).json({ success: false, error: 'Email is already in use by another account' });
      }
      user.email = email;
    }
    if (password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
    }
    await user.save();

    let profile = null;
    if (user.role === 'patient') {
      const { dateOfBirth, gender, bloodType, emergencyContact } = profileDetails;
      profile = await Patient.findOne({ user: user._id });
      if (!profile) {
        profile = new Patient({ user: user._id });
      }
      if (dateOfBirth) profile.dateOfBirth = dateOfBirth;
      if (gender) profile.gender = gender;
      if (bloodType) profile.bloodType = bloodType;
      if (emergencyContact) profile.emergencyContact = emergencyContact;
      await profile.save();
    } else if (user.role === 'doctor') {
      const { specialization, experience, consultationFee, availability, status } = profileDetails;
      profile = await Doctor.findOne({ user: user._id });
      if (!profile) {
        return res.status(404).json({ success: false, error: 'Doctor profile not found' });
      }
      if (specialization) profile.specialization = specialization;
      if (experience) profile.experience = experience;
      if (consultationFee) profile.consultationFee = consultationFee;
      if (availability) profile.availability = availability;
      if (status) {
        profile.status = status;
        // Emit doctor online/offline event to socket
        const io = req.app.get('io');
        if (io) {
          io.emit('doctor_status_changed', { doctorId: profile._id, status });
        }
      }
      await profile.save();
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        profile,
      },
    });
  } catch (error) {
    next(error);
  }
};

