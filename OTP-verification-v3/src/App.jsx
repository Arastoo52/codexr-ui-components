import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check } from 'lucide-react';
import './App.css';

const OTP_LENGTH = 4;
// Center inputs relative to 0. 4 inputs (56px) + 3 gaps (16px) = 272px.
const POSITIONS = [-108, -36, 36, 108];

export default function App() {
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
  const [activeOtpIndex, setActiveOtpIndex] = useState(0);
  const [step, setStep] = useState('idle'); // idle -> verifying -> tilting -> merging -> dropping -> success
  const inputRefs = useRef([]);

  const handleOnChange = (e, index) => {
    const { value } = e.target;
    if (!value) return;

    // Only numeric
    if (!/^\d+$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);

    if (index < OTP_LENGTH - 1) {
      setActiveOtpIndex(index + 1);
    } else {
      // Completed all inputs
      if (newOtp.every(v => v !== '')) {
        setActiveOtpIndex(-1);
        inputRefs.current[index]?.blur();
        setTimeout(() => setStep('verifying'), 200);
      }
    }
  };

  const handleOnKeyDown = (e, index) => {
    if (e.key === 'Backspace') {
      const newOtp = [...otp];
      if (newOtp[index]) {
        newOtp[index] = '';
        setOtp(newOtp);
      } else if (index > 0) {
        setActiveOtpIndex(index - 1);
        newOtp[index - 1] = '';
        setOtp(newOtp);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      setActiveOtpIndex(index - 1);
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      setActiveOtpIndex(index + 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text/plain').slice(0, OTP_LENGTH).replace(/\D/g, '');
    if (!pastedData) return;

    const newOtp = [...otp];
    let lastIndex = activeOtpIndex;
    for (let i = 0; i < pastedData.length; i++) {
      if (activeOtpIndex + i < OTP_LENGTH) {
        newOtp[activeOtpIndex + i] = pastedData[i];
        lastIndex = activeOtpIndex + i;
      }
    }
    setOtp(newOtp);

    if (newOtp.every(v => v !== '')) {
      setActiveOtpIndex(-1);
      setTimeout(() => setStep('verifying'), 200);
    } else {
      setActiveOtpIndex(lastIndex < OTP_LENGTH - 1 ? lastIndex + 1 : lastIndex);
    }
  };

  useEffect(() => {
    if (step === 'idle' && activeOtpIndex >= 0) {
      inputRefs.current[activeOtpIndex]?.focus();
    }
  }, [activeOtpIndex, step]);

  useEffect(() => {
    if (step === 'verifying') {
      // Wiggle phase: 1.2s
      const timer = setTimeout(() => setStep('tilting'), 1200);
      return () => clearTimeout(timer);
    } else if (step === 'tilting') {
      // Tilt phase: 0.4s
      const timer = setTimeout(() => setStep('merging'), 400);
      return () => clearTimeout(timer);
    } else if (step === 'merging') {
      // Merge phase: 0.4s
      const timer = setTimeout(() => setStep('dropping'), 400);
      return () => clearTimeout(timer);
    } else if (step === 'dropping') {
      // Water drop phase: 0.6s
      const timer = setTimeout(() => setStep('success'), 600);
      return () => clearTimeout(timer);
    }
  }, [step]);

  const handleReset = () => {
    setOtp(Array(OTP_LENGTH).fill(''));
    setStep('idle');
    setActiveOtpIndex(0);
  };

  return (
    <div className="container">
      <motion.div
        className="card"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="header">
          <motion.h1
            animate={{ opacity: step === 'success' ? 0 : 1, y: step === 'success' ? -10 : 0 }}
            transition={{ duration: 0.3 }}
            className="title"
          >
            Verification
          </motion.h1>
          <motion.p
            animate={{ opacity: step === 'success' ? 0 : 1, y: step === 'success' ? -10 : 0 }}
            transition={{ duration: 0.3, delay: 0.05 }}
            className="subtitle"
          >
            Enter the 4-digit code sent to your email.
          </motion.p>
        </div>

        <div className="otp-wrapper">
          {otp.map((digit, i) => (
            <motion.input
              key={i}
              ref={el => inputRefs.current[i] = el}
              value={digit}
              onChange={(e) => handleOnChange(e, i)}
              onKeyDown={(e) => handleOnKeyDown(e, i)}
              onPaste={handlePaste}
              onFocus={(e) => e.target.select()}
              disabled={step !== 'idle'}
              animate={{
                x: (step === 'idle' || step === 'verifying' || step === 'tilting') ? POSITIONS[i] : 0,
                rotate: step === 'verifying'
                  ? [0, -12, 12, -12, 12, -12, 12, -12, 12, 0]
                  : (step === 'tilting' || step === 'merging') ? (i < 2 ? 15 : -15) : 0,
                opacity: (step === 'dropping' || step === 'success') ? 0 : 1,
                scale: (step === 'dropping' || step === 'success') ? 0 : (step === 'merging' ? 0.5 : 1),
                backgroundColor: step === 'merging' ? '#3b82f6' : '#ffffff',
                color: step === 'merging' ? 'transparent' : '#111827',
                borderRadius: step === 'merging' ? '50%' : '16px'
              }}
              transition={{
                x: { type: 'spring', stiffness: 400, damping: 35 },
                rotate: step === 'verifying'
                  ? { duration: 1.2, ease: "easeInOut" }
                  : { type: 'spring', stiffness: 300, damping: 20 },
                opacity: { duration: 0.1 },
                scale: { duration: 0.3 },
                backgroundColor: { duration: 0.3 },
                borderRadius: { duration: 0.3 }
              }}
              className={`input-box ${digit ? 'filled' : ''}`}
              type="text"
              inputMode="numeric"
              maxLength={1}
            />
          ))}

          {/* Water Drop & Success Circle */}
          <motion.div
            initial={{ opacity: 0, scale: 0.4, y: 0 }}
            animate={{
              opacity: (step === 'dropping' || step === 'success') ? 1 : 0,
              scale: step === 'success' ? 1 : (step === 'dropping' ? 0.4 : 0.4),
              y: step === 'dropping' ? [0, -60, 0] : 0,
              backgroundColor: step === 'success' ? '#10b981' : '#3b82f6',
              boxShadow: step === 'success'
                ? '0 10px 30px -5px rgba(16, 185, 129, 0.4)'
                : (step === 'dropping' ? '0 10px 20px -5px rgba(59, 130, 246, 0.4)' : 'none')
            }}
            transition={{
              opacity: { duration: 0.1 },
              y: step === 'dropping' ? { duration: 0.6, times: [0, 0.5, 1], ease: ["easeOut", "easeIn"] } : { type: 'spring', stiffness: 400, damping: 30 },
              scale: { type: 'spring', stiffness: 400, damping: 25 },
              backgroundColor: { duration: 0.4 }
            }}
            className="status-circle"
          >
            {/* Success Checkmark */}
            <AnimatePresence>
              {step === 'success' && (
                <motion.div
                  initial={{ scale: 0, opacity: 0, rotate: -45 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25, delay: 0.1 }}
                >
                  <Check color="#ffffff" strokeWidth={3.5} size={32} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, height: 0, y: 10 }}
          animate={{
            opacity: step === 'success' ? 1 : 0,
            height: step === 'success' ? 'auto' : 0,
            y: step === 'success' ? 0 : 10,
            marginTop: step === 'success' ? 32 : 0
          }}
          transition={{ duration: 0.4, ease: "easeOut", delay: step === 'success' ? 0.2 : 0 }}
          className="success-text"
        >
          Verified Successfully
          <div className="reset-btn" onClick={handleReset}>
            Click to reset
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}