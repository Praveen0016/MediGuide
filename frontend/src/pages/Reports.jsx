import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FileText, Download, ShieldAlert, FileHeart, Calendar, Stethoscope, Sparkles } from 'lucide-react';

const Reports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const res = await axios.get('/api/reports');
      if (res.data.success) {
        setReports(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching medical reports:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = (reportId) => {
    const token = localStorage.getItem('token');
    // Open in a new tab or trigger browser download directly
    window.open(`http://localhost:5000/api/reports/${reportId}/pdf?token=${token}`, '_blank');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in text-slate-800 dark:text-white">
      <div>
        <h2>Digital Prescriptions & Reports</h2>
        <p className="text-xs text-slate-400">View and print your official consultation summaries and Rx medical orders</p>
      </div>

      {reports.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-10 text-center space-y-4 shadow-sm">
          <FileHeart className="w-16 h-16 text-slate-350 dark:text-slate-650 mx-auto" />
          <h4 className="font-bold">No Medical Reports Yet</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Once you complete a consultation with one of our specialists, your digital prescriptions and clinical summaries will appear here.
          </p>
        </div>
      ) : (
        <div className="relative border-l-2 border-primary-200 dark:border-primary-900 ml-4 pl-8 space-y-8">
          {reports.map((report) => (
            <div key={report._id} className="relative bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-md transition-all hover:shadow-lg">
              {/* Timeline Indicator Ring */}
              <div className="absolute -left-[43px] top-7 w-6 h-6 bg-primary-600 rounded-full flex items-center justify-center ring-4 ring-slate-50 dark:ring-slate-900 shadow">
                <FileText className="w-3.5 h-3.5 text-white" />
              </div>

              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 dark:border-slate-700 pb-4 mb-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-primary-500 tracking-wider">Completed Consult</span>
                  <h3 className="text-lg font-bold mt-0.5">
                    Dr. {report.doctor?.user?.name || 'Specialist'}
                  </h3>
                  <p className="text-xs text-slate-400 capitalize">
                    {report.doctor?.specialization || 'Consultant'} | {report.doctor?.department?.name || 'Outpatient'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 dark:bg-slate-900/60 py-1.5 px-3 rounded-xl border border-slate-150 dark:border-slate-750">
                    <Calendar className="w-4 h-4 text-primary-500" />
                    <span>{new Date(report.createdAt).toLocaleDateString()}</span>
                  </div>
                  <button
                    onClick={() => handleDownloadPdf(report._id)}
                    className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs py-2 px-4 rounded-xl shadow transition"
                  >
                    <Download className="w-4 h-4" />
                    <span>Print Rx Order</span>
                  </button>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Symptom Log</span>
                    <p className="text-sm mt-1">{report.symptoms}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Diagnosis & Assessment</span>
                    <p className="text-sm font-semibold mt-1 text-indigo-600 dark:text-indigo-400">{report.diagnosis}</p>
                  </div>
                  
                  {report.aiSummary && (
                    <div className="bg-primary-50/30 dark:bg-primary-950/10 border border-primary-500/10 rounded-2xl p-4 space-y-2">
                      <div className="flex items-center gap-1.5 text-primary-600 dark:text-primary-400 font-bold text-xs">
                        <Sparkles className="w-4.5 h-4.5" />
                        <span>AI Consultation Summary Insights</span>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-650 dark:text-slate-350">{report.aiSummary}</p>
                    </div>
                  )}
                </div>

                <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-150 dark:border-slate-750 p-5 rounded-2xl space-y-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Rx Prescriptions</span>
                  <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                    {report.prescriptions && report.prescriptions.length > 0 ? (
                      report.prescriptions.map((med, idx) => (
                        <div key={idx} className="flex justify-between items-center bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700/60 p-3 rounded-xl">
                          <div>
                            <p className="text-xs font-bold">{med.medicineName}</p>
                            <p className="text-[10px] text-slate-400">Frequency: {med.frequency}</p>
                          </div>
                          <div className="text-right">
                            <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-lg">
                              {med.dosage}
                            </span>
                            <p className="text-[9px] text-slate-400 mt-0.5">{med.duration}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400 py-6 text-center">No medications prescribed.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Reports;
