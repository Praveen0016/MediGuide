const nodemailer = require('nodemailer');
const Notification = require('../models/Notification');

// Mock or real mail transporter
const getTransporter = () => {
  // If credentials are not present, this creates a stub that logs to console
  if (!process.env.EMAIL_USER) {
    return {
      sendMail: async (options) => {
        console.log(`[STUB EMAIL] Sending to: ${options.to}`);
        console.log(`[STUB EMAIL] Subject: ${options.subject}`);
        console.log(`[STUB EMAIL] Content: ${options.text}`);
        return { messageId: `msg_${Date.now()}` };
      },
    };
  }

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.ethereal.email',
    port: process.env.EMAIL_PORT || 587,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

/**
 * Sends an email notification.
 */
const sendEmail = async (to, subject, text, html) => {
  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from: '"MediGuide" <no-reply@mediguide.ai>',
      to,
      subject,
      text,
      html,
    });
    console.log(`Email sent successfully: ID ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`SMTP Email dispatch failed to ${to}:`, error.message);
  }
};

/**
 * Creates in-app Notification database records, broadcasts over socket connection,
 * and calls SMTP email sender helper.
 */
const notifyUser = async (app, userId, email, message, type = 'general') => {
  try {
    // 1. Create DB notification
    const databaseNotif = await Notification.create({
      user: userId,
      message,
      type,
    });

    // 2. socket emit
    const io = app.get('io');
    if (io) {
      io.to(`user:${userId}`).emit('new_inapp_notification', databaseNotif);
      console.log(`[Socket Notification] Emitted to user:${userId}`);
    }

    // 3. email send
    if (email && !email.includes('.tmp')) {
      const subject = `MediGuide Alert - ${type.replace('_', ' ').toUpperCase()}`;
      const text = `${message}\n\nThis is an automated message. Please sign in to your dashboard for live tracking.`;
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <div style="text-align: center; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; margin-bottom: 20px;">
            <h1 style="color: #1e3a8a; margin: 0;">MediGuide</h1>
            <p style="color: #64748b; margin: 5px 0 0 0;">Smart Healthcare Queue System</p>
          </div>
          <p style="font-size: 16px; color: #334155; line-height: 1.5;">${message}</p>
          <div style="margin-top: 30px; text-align: center;">
            <a href="#" style="background-color: #3b82f6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">View My Dashboard</a>
          </div>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 30px 0 20px 0;" />
          <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 0;">
            This is an automated notification. Please do not reply directly to this email.
          </p>
        </div>
      `;
      await sendEmail(email, subject, text, html);
    }

    return databaseNotif;
  } catch (error) {
    console.error('Failed to dispatch user notification alerts:', error);
  }
};

module.exports = {
  sendEmail,
  notifyUser,
};
