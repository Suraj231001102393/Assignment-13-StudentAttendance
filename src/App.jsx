import React, { useState, useMemo, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  GraduationCap,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  Edit3,
  Trash2,
  Download,
  BarChart3,
  Calendar,
  AlertTriangle,
  Activity,
  X,
  Save,
  RotateCcw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  addStudent,
  updateStudent,
  deleteStudent,
  selectAllStudents,
  selectFilteredStudents,
} from './store/studentsSlice';
import {
  markAttendance,
  saveAttendanceAsync,
  setThreshold,
  selectAllRecords,
  selectThreshold,
  selectSaveStatus,
  selectStudentStats,
  selectDashboardKPIs,
  selectSubjectChartData,
} from './store/attendanceSlice';
import { setFilter, resetStudentFilters } from './store/filtersSlice';
import { getLogs, subscribeLogs } from './store/middleware';
import './App.css';

const SUBJECTS = ['React & Redux', 'Database Systems', 'Cloud Computing', 'Operating Systems'];
const DEPARTMENTS = ['All', 'CSE', 'IT', 'ECE'];
const SEMESTERS = ['All', '4th', '6th', '8th'];
const SECTIONS = ['All', 'A', 'B'];
const STATUS_OPTIONS = [
  { code: 'P', label: 'Present (P)' },
  { code: 'A', label: 'Absent (A)' },
  { code: 'L', label: 'Late (L)' },
  { code: 'PL', label: 'Internship (PL)' },
  { code: 'E', label: 'Official (E)' },
];

export default function App() {
  const dispatch = useDispatch();
  const [activeTab, setActiveTab] = useState('attendance');
  const [showLogs, setShowLogs] = useState(false);
  const [logs, setLogs] = useState(getLogs());
  const [toast, setToast] = useState('');

  const allStudents = useSelector(selectAllStudents);
  const filteredStudents = useSelector(selectFilteredStudents);
  const records = useSelector(selectAllRecords);
  const threshold = useSelector(selectThreshold);
  const saveStatus = useSelector(selectSaveStatus);
  const studentStats = useSelector(selectStudentStats);
  const kpis = useSelector(selectDashboardKPIs);
  const subjectChartData = useSelector(selectSubjectChartData);
  const filters = useSelector((s) => s.filters);

  const [editingStudent, setEditingStudent] = useState(null);
  const [form, setForm] = useState({ id: '', name: '', department: 'CSE', semester: '6th', section: 'A', email: '' });
  const [draftStatuses, setDraftStatuses] = useState({});

  useEffect(() => subscribeLogs((updated) => setLogs([...updated])), []);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  const classStudents = useMemo(() => {
    return allStudents.filter(
      (s) => s.semester === filters.classSemester && s.section === filters.classSection
    );
  }, [allStudents, filters.classSemester, filters.classSection]);

  const getExistingStatus = (studentId) => {
    const key = `${filters.classDate}_${filters.classSubject}_${studentId}`;
    return records.find((r) => r.key === key)?.status || '';
  };

  const handleMarkSingle = (studentId, status) => {
    setDraftStatuses((prev) => ({ ...prev, [studentId]: status }));
    dispatch(
      markAttendance({
        date: filters.classDate,
        subject: filters.classSubject,
        studentId,
        status,
      })
    );
  };

  const handleSaveBatch = async () => {
    const entries = classStudents.map((stu) => ({
      date: filters.classDate,
      subject: filters.classSubject,
      studentId: stu.id,
      status: draftStatuses[stu.id] || getExistingStatus(stu.id) || 'P',
    }));
    await dispatch(saveAttendanceAsync(entries));
    notify(`Saved attendance for ${entries.length} students!`);
  };

  const handleStudentSubmit = (e) => {
    e.preventDefault();
    if (editingStudent) {
      dispatch(updateStudent(form));
      notify(`Updated ${form.name}`);
      setEditingStudent(null);
    } else {
      dispatch(addStudent(form));
      notify(`Added ${form.name}`);
    }
    setForm({ id: '', name: '', department: 'CSE', semester: '6th', section: 'A', email: '' });
  };

  const pieData = useMemo(
    () => [
      { name: 'Present / Official', value: kpis.present, color: '#10b981' },
      { name: 'Absent', value: kpis.absent, color: '#f43f5e' },
      { name: 'Late', value: kpis.late, color: '#f59e0b' },
    ].filter((d) => d.value > 0),
    [kpis]
  );

  const filteredReports = useMemo(() => {
    return records.filter((r) => {
      const stu = allStudents.find((s) => s.id === r.studentId);
      if (filters.reportStudent !== 'All' && r.studentId !== filters.reportStudent) return false;
      if (filters.reportSubject !== 'All' && r.subject !== filters.reportSubject) return false;
      if (filters.reportSemester !== 'All' && stu?.semester !== filters.reportSemester) return false;
      if (filters.reportFrom && r.date < filters.reportFrom) return false;
      if (filters.reportTo && r.date > filters.reportTo) return false;
      return true;
    });
  }, [records, allStudents, filters]);

  const exportCSV = () => {
    const header = 'Date,Subject,Student ID,Student Name,Semester,Section,Status\n';
    const rows = filteredReports
      .map((r) => {
        const stu = allStudents.find((s) => s.id === r.studentId);
        return `${r.date},"${r.subject}",${r.studentId},"${stu?.name || 'Unknown'}",${stu?.semester || ''},${stu?.section || ''},${r.status}`;
      })
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-report-${filters.reportMode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('CSV Report Exported!');
  };

  return (
    <div className="att-shell">
      <div className="att-wrap">
        <div className="att-header">
          <div>
            <h1 style={{ margin: 0, fontSize: '1.85rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
              <GraduationCap size={32} color="#10b981" /> AttendPulse
            </h1>
            <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: '0.9rem' }}>
              Student Attendance Management System • Redux Toolkit & Recharts
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="secondary-btn" onClick={() => setShowLogs(true)}>
              <Activity size={16} color="#10b981" /> Redux Logs ({logs.length})
            </button>
            <button className="primary-btn" onClick={exportCSV}>
              <Download size={16} /> Export CSV
            </button>
          </div>
        </div>

        <div className="kpi-grid">
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', fontSize: '0.84rem' }}>
              <span>Total Students</span> <Users size={18} color="#38bdf8" />
            </div>
            <div className="kpi-val">{kpis.totalStudents}</div>
          </div>
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', fontSize: '0.84rem' }}>
              <span>Present / PL / E</span> <CheckCircle2 size={18} color="#10b981" />
            </div>
            <div className="kpi-val" style={{ color: '#34d399' }}>{kpis.present}</div>
          </div>
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', fontSize: '0.84rem' }}>
              <span>Absent Entries</span> <XCircle size={18} color="#f43f5e" />
            </div>
            <div className="kpi-val" style={{ color: '#fb7185' }}>{kpis.absent}</div>
          </div>
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', fontSize: '0.84rem' }}>
              <span>Late Entries</span> <Clock size={18} color="#f59e0b" />
            </div>
            <div className="kpi-val" style={{ color: '#fbbf24' }}>{kpis.late}</div>
          </div>
        </div>

        <div className="tabs-row">
          {[
            { id: 'attendance', label: 'Mark Attendance', icon: <Calendar size={16} /> },
            { id: 'students', label: 'Students (CRUD)', icon: <Users size={16} /> },
            { id: 'analytics', label: 'Analytics & Charts', icon: <BarChart3 size={16} /> },
            { id: 'reports', label: 'Reports & CSV', icon: <Download size={16} /> },
          ].map((t) => (
            <button key={t.id} className={`tab-btn ${activeTab === t.id ? 'active' : ''}`} onClick={() => setActiveTab(t.id)}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'attendance' && (
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Class Attendance Register</h2>
              <button className="primary-btn" onClick={handleSaveBatch} disabled={saveStatus === 'loading'}>
                <Save size={16} /> {saveStatus === 'loading' ? 'Saving...' : 'Save Class Attendance'}
              </button>
            </div>

            <div className="controls-grid">
              <input
                type="date"
                className="dark-input"
                value={filters.classDate}
                onChange={(e) => dispatch(setFilter({ key: 'classDate', value: e.target.value }))}
              />
              <select
                className="dark-select"
                value={filters.classSubject}
                onChange={(e) => dispatch(setFilter({ key: 'classSubject', value: e.target.value }))}
              >
                {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select
                className="dark-select"
                value={filters.classSemester}
                onChange={(e) => dispatch(setFilter({ key: 'classSemester', value: e.target.value }))}
              >
                {['4th', '6th', '8th'].map((s) => <option key={s} value={s}>Semester {s}</option>)}
              </select>
              <select
                className="dark-select"
                value={filters.classSection}
                onChange={(e) => dispatch(setFilter({ key: 'classSection', value: e.target.value }))}
              >
                {['A', 'B'].map((s) => <option key={s} value={s}>Section {s}</option>)}
              </select>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="att-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Name</th>
                    <th>Dept</th>
                    <th>Mark Status (Duplicate-Safe)</th>
                  </tr>
                </thead>
                <tbody>
                  {classStudents.length === 0 ? (
                    <tr><td colSpan={4} style={{ textAlign: 'center', color: '#64748b', padding: 30 }}>No students registered in Semester {filters.classSemester} Section {filters.classSection}.</td></tr>
                  ) : (
                    classStudents.map((stu) => {
                      const current = getExistingStatus(stu.id);
                      return (
                        <tr key={stu.id}>
                          <td style={{ fontWeight: 700, color: '#34d399' }}>{stu.id}</td>
                          <td>{stu.name}</td>
                          <td>{stu.department}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {STATUS_OPTIONS.map((opt) => (
                                <button
                                  key={opt.code}
                                  className={`status-btn ${opt.code} ${current === opt.code ? 'active' : ''}`}
                                  onClick={() => handleMarkSingle(stu.id, opt.code)}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'students' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <form className="glass-card" onSubmit={handleStudentSubmit}>
              <h3 style={{ margin: '0 0 14px' }}>{editingStudent ? `Edit Student (${editingStudent})` : 'Add New Student'}</h3>
              <div className="controls-grid">
                <input className="dark-input" placeholder="ID (e.g. STU-109)" value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} disabled={Boolean(editingStudent)} required />
                <input className="dark-input" placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                <input className="dark-input" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                <select className="dark-select" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                  {['CSE', 'IT', 'ECE'].map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <select className="dark-select" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
                  {['4th', '6th', '8th'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select className="dark-select" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}>
                  {['A', 'B'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <button className="primary-btn" type="submit">
                <Plus size={16} /> {editingStudent ? 'Update Student' : 'Add Student'}
              </button>
            </form>

            <div className="glass-card">
              <div className="controls-grid">
                <input
                  className="dark-input"
                  placeholder="Search by ID or Name..."
                  value={filters.searchQuery}
                  onChange={(e) => dispatch(setFilter({ key: 'searchQuery', value: e.target.value }))}
                />
                <select className="dark-select" value={filters.department} onChange={(e) => dispatch(setFilter({ key: 'department', value: e.target.value }))}>
                  {DEPARTMENTS.map((d) => <option key={d} value={d}>Dept: {d}</option>)}
                </select>
                <select className="dark-select" value={filters.semester} onChange={(e) => dispatch(setFilter({ key: 'semester', value: e.target.value }))}>
                  {SEMESTERS.map((s) => <option key={s} value={s}>Sem: {s}</option>)}
                </select>
                <select className="dark-select" value={filters.section} onChange={(e) => dispatch(setFilter({ key: 'section', value: e.target.value }))}>
                  {SECTIONS.map((s) => <option key={s} value={s}>Sec: {s}</option>)}
                </select>
                <button className="secondary-btn" onClick={() => dispatch(resetStudentFilters())}>
                  <RotateCcw size={14} /> Reset
                </button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="att-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Dept / Sem / Sec</th>
                      <th>Email</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((stu) => (
                      <tr key={stu.id}>
                        <td style={{ fontWeight: 700, color: '#38bdf8' }}>{stu.id}</td>
                        <td>{stu.name}</td>
                        <td>{stu.department} • {stu.semester} ({stu.section})</td>
                        <td style={{ color: '#94a3b8' }}>{stu.email}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              className="secondary-btn"
                              onClick={() => {
                                setEditingStudent(stu.id);
                                setForm(stu);
                              }}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              className="secondary-btn"
                              style={{ color: '#fb7185' }}
                              onClick={() => {
                                dispatch(deleteStudent(stu.id));
                                notify(`Deleted ${stu.name}`);
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div>
            <div className="charts-grid">
              <div className="glass-card">
                <h3 style={{ margin: '0 0 16px' }}>Subject-Wise Attendance %</h3>
                <div style={{ width: '100%', height: 290 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={subjectChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                      <XAxis dataKey="subject" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                      <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 10 }} />
                      <Bar dataKey="percentage" name="Attendance %" fill="#10b981" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-card">
                <h3 style={{ margin: '0 0 16px' }}>Overall Status Breakdown</h3>
                <div style={{ width: '100%', height: 290 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="46%" innerRadius={55} outerRadius={88} paddingAngle={4} dataKey="value">
                        {pieData.map((d) => <Cell key={d.name} fill={d.color} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 10 }} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertTriangle size={19} color="#f59e0b" /> Low Attendance Alert (Below {threshold}%)
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '0.84rem', color: '#94a3b8' }}>Threshold:</span>
                  <input
                    type="number"
                    min="10"
                    max="95"
                    className="dark-input"
                    style={{ width: 84 }}
                    value={threshold}
                    onChange={(e) => dispatch(setThreshold(e.target.value))}
                  />
                  <span>%</span>
                </div>
              </div>

              <table className="att-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Classes Attended</th>
                    <th>Percentage</th>
                    <th>Alert</th>
                  </tr>
                </thead>
                <tbody>
                  {studentStats.map((s) => (
                    <tr key={s.id}>
                      <td><strong>{s.name}</strong> ({s.id})</td>
                      <td>{s.attendedClasses} / {s.totalClasses}</td>
                      <td style={{ fontWeight: 700, color: s.isLow ? '#fb7185' : '#34d399' }}>{s.percentage}%</td>
                      <td>
                        {s.isLow ? (
                          <span style={{ color: '#fb7185', fontWeight: 700 }}>Below {threshold}%</span>
                        ) : (
                          <span style={{ color: '#34d399' }}>Good Standing</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
              <h2 style={{ margin: 0 }}>Daily & Monthly Attendance Reports</h2>
              <button className="primary-btn" onClick={exportCSV}>
                <Download size={16} /> Export Filtered CSV ({filteredReports.length})
              </button>
            </div>

            <div className="controls-grid">
              <select className="dark-select" value={filters.reportMode} onChange={(e) => dispatch(setFilter({ key: 'reportMode', value: e.target.value }))}>
                <option value="daily">Daily Report</option>
                <option value="monthly">Monthly Summary</option>
              </select>
              <select className="dark-select" value={filters.reportStudent} onChange={(e) => dispatch(setFilter({ key: 'reportStudent', value: e.target.value }))}>
                <option value="All">All Students</option>
                {allStudents.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}
              </select>
              <select className="dark-select" value={filters.reportSubject} onChange={(e) => dispatch(setFilter({ key: 'reportSubject', value: e.target.value }))}>
                <option value="All">All Subjects</option>
                {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input type="date" className="dark-input" value={filters.reportFrom} onChange={(e) => dispatch(setFilter({ key: 'reportFrom', value: e.target.value }))} />
              <input type="date" className="dark-input" value={filters.reportTo} onChange={(e) => dispatch(setFilter({ key: 'reportTo', value: e.target.value }))} />
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="att-table">
                <thead>
                  <tr>
                    <th>{filters.reportMode === 'monthly' ? 'Month' : 'Date'}</th>
                    <th>Subject</th>
                    <th>Student</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReports.map((r) => {
                    const stu = allStudents.find((s) => s.id === r.studentId);
                    return (
                      <tr key={r.key}>
                        <td>{filters.reportMode === 'monthly' ? r.date.slice(0, 7) : r.date}</td>
                        <td>{r.subject}</td>
                        <td>{stu?.name || r.studentId}</td>
                        <td><span className={`status-btn ${r.status} active`}>{r.status}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, background: '#10b981', color: '#fff', padding: '12px 18px', borderRadius: 12, fontWeight: 700, zIndex: 70 }}>
          {toast}
        </div>
      )}

      {showLogs && (
        <div className="modal-backdrop" onClick={() => setShowLogs(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>Redux Middleware Action Logs</h3>
              <button className="secondary-btn" onClick={() => setShowLogs(false)}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {logs.map((l) => (
                <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#0b1120', borderRadius: 8, fontSize: '0.82rem' }}>
                  <code style={{ color: '#34d399' }}>{l.type}</code>
                  <span style={{ color: '#64748b' }}>{l.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
