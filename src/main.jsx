import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import './styles.css';
import { attendanceApi, authApi, studentsApi } from './services/api';

const initialStudents = [
  { id: 1, name: 'Ananya Reddy', email: 'ananya@example.com', phone: '+91 98765 43210', rollNo: 'CS-301', course: 'Computer Science', year: '3rd Year', gender: 'Female', dob: '2004-05-12', status: 'Active' },
  { id: 2, name: 'Rahul Kumar', email: 'rahul@example.com', phone: '+91 98765 43211', rollNo: 'IT-204', course: 'Information Technology', year: '2nd Year', gender: 'Male', dob: '2005-02-18', status: 'Active' },
  { id: 3, name: 'Sneha Sharma', email: 'sneha@example.com', phone: '+91 98765 43212', rollNo: 'CS-401', course: 'Computer Science', year: '4th Year', gender: 'Female', dob: '2003-09-27', status: 'Active' },
  { id: 4, name: 'Arjun Prakash', email: 'arjun@example.com', phone: '+91 98765 43213', rollNo: 'EC-102', course: 'Electronics', year: '1st Year', gender: 'Male', dob: '2006-01-08', status: 'Active' },
  { id: 5, name: 'Divya Nair', email: 'divya@example.com', phone: '+91 98765 43214', rollNo: 'IT-305', course: 'Information Technology', year: '3rd Year', gender: 'Female', dob: '2004-11-21', status: 'Active' },
  { id: 6, name: 'Suhaas', email: 'suhaas@example.com', phone: '9876543215', rollNo: 'ST-006', course: 'Computer Science', year: '1st Year', gender: 'Male', dob: '2006-03-14', status: 'Active' },
  { id: 7, name: 'Samira Prakash', email: 'samira@example.com', phone: '9876543216', rollNo: 'ST-007', course: 'Information Technology', year: '1st Year', gender: 'Female', dob: '2006-07-22', status: 'Active' },
  { id: 8, name: 'Navin David', email: 'navin@example.com', phone: '9876543217', rollNo: 'ST-008', course: 'BCA', year: '2nd Year', gender: 'Male', dob: '2005-04-30', status: 'Active' },
  { id: 9, name: 'Ganesh', email: 'ganesh@example.com', phone: '9876543218', rollNo: 'ST-009', course: 'B.Tech', year: '2nd Year', gender: 'Male', dob: '2005-08-16', status: 'Active' },
  { id: 10, name: 'Ramu', email: 'ramu@example.com', phone: '9876543219', rollNo: 'ST-010', course: 'Electronics', year: '3rd Year', gender: 'Male', dob: '2004-12-05', status: 'Active' },
  { id: 11, name: 'Ramya', email: 'ramya@example.com', phone: '9876543220', rollNo: 'ST-011', course: 'BCA', year: '3rd Year', gender: 'Female', dob: '2004-06-10', status: 'Active' },
  { id: 12, name: 'Prathap', email: 'prathap@example.com', phone: '9876543221', rollNo: 'ST-012', course: 'B.Tech', year: '4th Year', gender: 'Male', dob: '2003-10-25', status: 'Active' },
  { id: 13, name: 'Pravin', email: 'pravin@example.com', phone: '9876543222', rollNo: 'ST-013', course: 'Computer Science', year: '4th Year', gender: 'Male', dob: '2003-05-19', status: 'Active' },
  { id: 14, name: 'Raji', email: 'raji@example.com', phone: '9876543223', rollNo: 'ST-014', course: 'Information Technology', year: '2nd Year', gender: 'Female', dob: '2005-01-29', status: 'Active' },
  { id: 15, name: 'Raju', email: 'raju@example.com', phone: '9876543224', rollNo: 'ST-015', course: 'Electronics', year: '1st Year', gender: 'Male', dob: '2006-09-03', status: 'Active' },
];

const courseOptions = [
  'Computer Science',
  'Information Technology',
  'Electronics and Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'B.Tech',
  'BCA',
  'BBA',
  'MCA',
  'MBA',
  'Other',
];

const getStudents = () => {
  const saved = JSON.parse(localStorage.getItem('students') || 'null');
  if (!saved) return initialStudents;
  const existingNames = new Set(saved.map((student) => student.name.toLowerCase()));
  return [...saved, ...initialStudents.filter((student) => !existingNames.has(student.name.toLowerCase()))];
};
const mergeSeedStudents = (students) => {
  const existingNames = new Set(students.map((student) => student.name.toLowerCase()));
  return [...students, ...initialStudents.filter((student) => !existingNames.has(student.name.toLowerCase()))];
};
const getAttendance = () => JSON.parse(localStorage.getItem('attendance') || 'null') || {};
const apiUnavailable = (error) => !error.response;
const responseData = (response) => response.data || {};
const normalizeStudent = (student) => ({ ...student, id: student.id || student._id });
const getSignedInUser = () => {
  try {
    return JSON.parse(sessionStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};
const getGreeting = () => {
  const hour = Number(new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  }).format(new Date()));
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const greeting = getGreeting();
  const user = getSignedInUser();
  const name = user?.name || 'User';
  const roleLabel = user?.role === 'admin' ? 'Principal' : 'Teacher';
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U';
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('attendance-theme') === 'dark');
  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    localStorage.setItem('attendance-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);
  return <div className="app-shell">
    <aside className="sidebar">
      <Link className="brand" to="/" aria-label="Go to dashboard"><span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3 42 10v12c0 11.3-7.4 19.3-18 23C13.4 41.3 6 33.3 6 22V10L24 3Z" fill="rgba(255,255,255,.12)" stroke="currentColor" strokeWidth="1.7" /><text x="24" y="28" textAnchor="middle" fill="currentColor" fontFamily="inherit" fontSize="15" fontWeight="800" letterSpacing="-1">SA</text><path d="M17 33h14" stroke="#f0c895" strokeLinecap="round" strokeWidth="1.8" /></svg></span><span>Student<br /><b>Attendance</b><small>MANAGEMENT SYSTEM</small></span></Link>
      <div className="user-card"><div className="avatar">{initials}</div><div><b>{name}</b><small>{roleLabel}</small></div></div>
      <nav className="side-nav">
        <p className="nav-label">MENU</p>
        <NavLink to="/" end><span className="nav-icon">⌂</span><span>Dashboard</span></NavLink>
        <NavLink to="/students"><span className="nav-icon">♙</span><span>Students</span></NavLink>
        <NavLink to="/attendance"><span className="nav-icon">✓</span><span>Attendance</span></NavLink>
      </nav>
      <button className="logout" onClick={() => { sessionStorage.removeItem('attendance-auth'); sessionStorage.removeItem('token'); sessionStorage.removeItem('user'); navigate('/login'); }}>↪ <span>Logout</span></button>
    </aside>
    <section className="content"><header><div><h2>{greeting}, {name.split(/\s+/)[0]}! <span className="wave">👋</span></h2><p>Here’s what’s happening with your students today.</p></div><div className="header-actions"><span className="bell" aria-hidden="true">🔔</span><button className="theme-toggle" type="button" aria-label={`Switch to ${darkMode ? 'light' : 'dark'} mode`} aria-pressed={darkMode} onClick={() => setDarkMode((current) => !current)}>{darkMode ? <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.9 13A8.5 8.5 0 0 1 11 3.1 8.5 8.5 0 1 0 20.9 13Z" /></svg>}</button><div className="mini-avatar">{initials}</div></div></header>{children}</section>
  </div>;
};

const Dashboard = () => {
  const students = getStudents();
  const attendance = getAttendance();
  const present = Object.values(attendance).filter((x) => x === 'Present').length;
  return <main className="dashboard-page">
    <div className="stats">
      <Stat icon="♙" color="blue" label="Total Students" value={students.length} note="+12% from last month" />
      <Stat icon="✓" color="green" label="Present Today" value={present} note={`${students.length ? Math.round((present / students.length) * 100) : 0}% attendance rate`} />
      <Stat icon="!" color="orange" label="Absent Today" value={Math.max(students.length - present, 0)} note={`${students.length ? Math.round(((students.length - present) / students.length) * 100) : 0}% of total students`} />
      <Stat icon="◷" color="purple" label="Avg. Attendance" value="87.5%" note="+3.2% from last month" />
    </div>
    <div className="grid-two"><div className="panel chart-panel"><div className="panel-title"><div><h3>Attendance Overview</h3><p>Weekly attendance statistics</p></div><select><option>This Week</option><option>This Month</option></select></div><div className="chart"><div className="bars">{[64,76,55,82,68,91,72].map((h, i) => <div className="bar-group" key={i}><div className="bar" style={{ height: `${h}%` }}></div><small>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]}</small></div>)}</div></div></div>
      <div className="panel"><div className="panel-title"><div><h3>Recent Activity</h3><p>Latest attendance updates</p></div><Link to="/attendance" className="view-link">View all</Link></div><Activity name="Ananya Reddy" text="marked present" time="2 mins ago" /><Activity name="Rahul Kumar" text="marked absent" time="18 mins ago" absent /><Activity name="Sneha Sharma" text="marked present" time="35 mins ago" /><Activity name="Arjun Prakash" text="marked late" time="1 hour ago" late /></div></div>
    <div className="panel quick-panel"><div><h3>Quick Actions</h3><p>Manage your attendance easily</p></div><div className="quick-actions"><Link to="/students" className="action blue-action">+ <span>Add New Student</span></Link><Link to="/attendance" className="action green-action">✓ <span>Mark Attendance</span></Link><Link to="/students" className="action purple-action">▤ <span>View Reports</span></Link></div></div>
  </main>;
};

const Stat = ({ icon, color, label, value, note }) => <div className="stat"><span className={`stat-icon ${color}`}>{icon}</span><div><p>{label}</p><strong>{value}</strong><small className={color === 'orange' ? 'negative' : ''}>{note}</small></div></div>;
const Activity = ({ name, text, time, absent, late }) => <div className="activity"><span className={`activity-dot ${absent ? 'absent' : late ? 'late' : ''}`}>{absent ? '!' : late ? '◷' : '✓'}</span><div><b>{name}</b><span> {text}</span><small>{time}</small></div></div>;

const Students = () => {
  const emptyForm = { name: '', email: '', phone: '', aadhaarNumber: '', rollNo: '', course: 'Computer Science', year: '1st Year', gender: 'Male', dob: '', status: 'Active', parentName: '', parentPhone: '', parentEmail: '', address: '', photo: '', signature: '' };
  const [students, setStudents] = useState(getStudents);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    studentsApi.list({ limit: 100 }).then((response) => setStudents(mergeSeedStudents((responseData(response).students || []).map(normalizeStudent)))).catch((requestError) => {
      setError(apiUnavailable(requestError) ? 'API unavailable. Showing local demo data.' : (requestError.response?.data?.message || 'Unable to load students.'));
    }).finally(() => setLoading(false));
  }, []);
  const filtered = useMemo(() => students.filter((s) => {
    const matchesSearch = `${s.name} ${s.email} ${s.course} ${s.rollNo || ''} ${s.phone || ''}`.toLowerCase().includes(query.toLowerCase());
    return matchesSearch && (statusFilter === 'All' || (s.status || 'Active') === statusFilter);
  }), [students, query, statusFilter]);
  const saveStudent = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const response = editingId ? await studentsApi.update(editingId, form) : await studentsApi.create(form);
      const savedStudent = responseData(response).student;
      const normalized = normalizeStudent(savedStudent);
      setStudents(editingId ? students.map((student) => student.id === editingId ? normalized : student) : [normalized, ...students]);
    } catch (requestError) {
      if (!apiUnavailable(requestError)) { setError(requestError.response?.data?.message || 'Unable to save student.'); return; }
      const next = editingId ? students.map((student) => student.id === editingId ? { ...student, ...form } : student) : [...students, { ...form, id: Date.now() }];
      setStudents(next); localStorage.setItem('students', JSON.stringify(next)); setError('API unavailable. Saved to local demo data.');
    }
    setForm(emptyForm); setEditingId(null); setShowForm(false);
  };
  const edit = (student) => { setForm({ ...emptyForm, ...student }); setEditingId(student.id); setShowForm(true); };
  const selectPhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    if (file.size > 2 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, photo: reader.result }));
    reader.readAsDataURL(file);
  };
  const selectSignature = (event) => {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, signature: reader.result }));
    reader.readAsDataURL(file);
  };
  const remove = async (id) => {
    setError('');
    try { await studentsApi.remove(id); setStudents(students.filter((s) => s.id !== id)); }
    catch (requestError) {
      if (!apiUnavailable(requestError)) { setError(requestError.response?.data?.message || 'Unable to delete student.'); return; }
      const next = students.filter((s) => s.id !== id); setStudents(next); localStorage.setItem('students', JSON.stringify(next)); setError('API unavailable. Removed from local demo data.');
    }
  };
  return <main className="students-page"><div className="page-heading"><div><h1>Students</h1><p>Manage profiles, contact details and enrollment status</p></div><button className="primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(!showForm); }}>+ Add Student</button></div>{loading && <div className="save-message">Loading students…</div>}{error && <div className="login-error">{error}</div>}
    <div className="student-summary"><div><b>{students.length}</b><span>Total enrolled</span></div><div><b>{students.filter((s) => (s.status || 'Active') === 'Active').length}</b><span>Active students</span></div><div><b>{new Set(students.map((s) => s.course)).size}</b><span>Departments</span></div><div><b>{students.filter((s) => !s.phone || !s.rollNo || !s.parentName || !s.address).length}</b><span>Profiles to complete</span></div></div>
    {showForm && <form className="panel student-form" onSubmit={saveStudent}><h3>{editingId ? 'Edit Student Profile' : 'Add New Student'}</h3><div className="form-section-title">Student photo, signature and details</div><label className="photo-upload"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={selectPhoto} />{form.photo ? <img src={form.photo} alt="Student preview" /> : <span className="photo-placeholder">+<small>Upload photo</small></span>}<span className="photo-help">Photo · max 2 MB</span></label><label className="signature-upload"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={selectSignature} />{form.signature ? <img src={form.signature} alt="Student signature preview" /> : <span className="signature-placeholder">✎<small>Upload signature</small></span>}<span className="photo-help">Signature · max 2 MB</span></label><input required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /><input required placeholder="Roll number" value={form.rollNo} onChange={(e) => setForm({ ...form, rollNo: e.target.value })} /><input required type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />    <input required placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /><input type="text" inputMode="numeric" autoComplete="off" maxLength={12} pattern="[0-9]{12}" title="Enter exactly 12 digits without spaces." aria-label="Aadhaar number (optional)" placeholder="Aadhaar number (optional)" value={form.aadhaarNumber || ''} onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })} /><input required type="date" aria-label="Date of birth" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /><select aria-label="Course" value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })}>{courseOptions.map((course) => <option key={course}>{course}</option>)}</select><select aria-label="Year" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option></select><select aria-label="Gender" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option>Male</option><option>Female</option></select><select aria-label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Active</option><option>Inactive</option></select><div className="form-section-title">Parent / guardian details</div><input placeholder="Parent / guardian full name" value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} /><input placeholder="Parent phone number" value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} /><input type="email" placeholder="Parent email address" value={form.parentEmail} onChange={(e) => setForm({ ...form, parentEmail: e.target.value })} /><div className="form-section-title">Full residential address</div><textarea className="address-field" rows="3" placeholder="House / flat no., street, village / city, district, state, PIN code" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /><button type="submit" className="primary">{editingId ? 'Update Student' : 'Save Student'}</button></form>}
    <div className="panel table-panel"><div className="table-tools"><h3>All Students <span className="count">{filtered.length}</span></h3><div className="table-filters"><select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option>All</option><option>Active</option><option>Inactive</option></select><input placeholder="⌕  Search name, roll no..." value={query} onChange={(e) => setQuery(e.target.value)} /></div></div><div className="table-wrap"><table><thead><tr><th>STUDENT</th><th>ROLL NO.</th><th>CONTACT</th><th>COURSE / YEAR</th><th>GENDER</th><th>DOB</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{filtered.map((s) => <tr key={s.id}><td><span className="table-avatar">{s.photo ? <img src={s.photo} alt="" /> : s.name.split(' ').map((x) => x[0]).join('')}</span><b>{s.name}</b></td><td>{s.rollNo || 'Not added'}</td><td><span>{s.email}</span><small className="phone-cell">{s.phone || 'Phone not added'}</small></td><td>{s.course}<small className="phone-cell">{s.year}</small></td><td>{s.gender || 'Not added'}</td><td>{s.dob || 'Not added'}</td><td><span className={`status-pill ${(s.status || 'Active').toLowerCase()}`}>{s.status || 'Active'}</span></td><td><button type="button" className="edit" onClick={() => edit(s)}>Edit</button><button type="button" className="delete" onClick={() => remove(s.id)}>Delete</button></td></tr>)}</tbody></table></div></div>
  </main>;
};

const Attendance = () => {
  const [students, setStudents] = useState(getStudents);
  const [records, setRecords] = useState(getAttendance);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [query, setQuery] = useState('');
  const [course, setCourse] = useState('All departments');
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    studentsApi.list({ limit: 100 }).then((response) => setStudents((responseData(response).students || []).map(normalizeStudent))).catch((requestError) => {
      setError(apiUnavailable(requestError) ? 'API unavailable. Showing local demo data.' : (requestError.response?.data?.message || 'Unable to load students.'));
    });
    attendanceApi.list(date).then((response) => {
      setRecords(Object.fromEntries((responseData(response).records || []).map((record) => [record.student?._id || record.student, record.status])));
    }).catch((requestError) => {
      if (apiUnavailable(requestError)) setRecords(getAttendance());
      else setError(requestError.response?.data?.message || 'Unable to load attendance.');
    }).finally(() => setLoading(false));
  }, [date]);
  const update = (id, status) => { setRecords({ ...records, [id]: status }); setSaved(false); };
  const markAllPresent = () => { setRecords(Object.fromEntries(students.map((student) => [student.id, 'Present']))); setSaved(false); };
  const saveAttendance = async () => {
    setError('');
    localStorage.setItem('attendance', JSON.stringify(records));
    localStorage.setItem('attendanceMeta', JSON.stringify({ date, notes }));
    setSaved(true);
    try {
      await Promise.all(Object.entries(records).map(([student, status]) => attendanceApi.save({ student, date: `${date}T00:00:00.000Z`, status, notes })));
      setError('');
    } catch (requestError) {
      setError(apiUnavailable(requestError)
        ? 'Saved on this device. Connect the database to sync attendance online.'
        : 'Saved on this device. The server could not sync this attendance.');
    }
  };
  const clearMarks = () => { setRecords({}); setSaved(false); };
  const departments = ['All departments', ...new Set(students.map((student) => student.course))];
  const filtered = students.filter((student) => `${student.name} ${student.rollNo || ''}`.toLowerCase().includes(query.toLowerCase()) && (course === 'All departments' || student.course === course));
  const statusCounts = students.reduce((counts, student) => {
    const status = records[student.id];
    if (status === 'Present') counts.present += 1;
    else if (status === 'Absent') counts.absent += 1;
    else if (status === 'Late') counts.late += 1;
    return counts;
  }, { present: 0, absent: 0, late: 0 });
  const markedCount = statusCounts.present + statusCounts.absent + statusCounts.late;
  const unmarkedCount = Math.max(students.length - markedCount, 0);
  return <main className="attendance-page"><div className="page-heading"><div><h1>Mark Attendance</h1><p>Choose a status for every student and save the daily record</p></div><label className="date-picker">Attendance date<input type="date" value={date} onChange={(e) => { setDate(e.target.value); setSaved(false); }} /></label></div>{loading && <div className="save-message">Loading attendance…</div>}{error && <div className="login-error">{error}</div>}<div className="attendance-summary-cards"><div className="summary-present"><span className="attendance-summary-icon" aria-hidden="true">✓</span><div className="attendance-summary-copy"><b>{statusCounts.present}</b><span>Present</span></div></div><div className="summary-absent"><span className="attendance-summary-icon" aria-hidden="true">!</span><div className="attendance-summary-copy"><b>{statusCounts.absent}</b><span>Absent</span></div></div><div className="summary-late"><span className="attendance-summary-icon" aria-hidden="true">◷</span><div className="attendance-summary-copy"><b>{statusCounts.late}</b><span>Late</span></div></div><div className="summary-unmarked"><span className="attendance-summary-icon" aria-hidden="true">○</span><div className="attendance-summary-copy"><b>{unmarkedCount}</b><span>Unmarked</span></div></div></div><div className="panel table-panel"><div className="attendance-toolbar"><div><h3>Student attendance</h3><p>{markedCount} of {students.length} students marked</p></div><div className="attendance-actions"><button className="secondary-action" onClick={markAllPresent}>✓ Mark all present</button><button className="clear-action" onClick={clearMarks}>Clear marks</button><button className="primary save-attendance" onClick={saveAttendance}>Save Attendance</button></div></div><div className="attendance-filters"><input placeholder="⌕ Search student or roll no." value={query} onChange={(e) => setQuery(e.target.value)} /><select value={course} onChange={(e) => setCourse(e.target.value)}>{departments.map((department) => <option key={department}>{department}</option>)}</select></div><div className="attendance-list">{filtered.map((s) => <div className="attendance-row" key={s.id}><span className="table-avatar">{s.name.split(' ').map((x) => x[0]).join('')}</span><div className="student-info"><b>{s.name}</b><small>{s.rollNo || 'No roll number'} · {s.course}</small></div><div className="status-buttons"><button type="button" className={records[s.id] === 'Present' ? 'selected present' : ''} onClick={() => update(s.id, 'Present')}>✓ Present</button><button type="button" className={records[s.id] === 'Absent' ? 'selected absent' : ''} onClick={() => update(s.id, 'Absent')}>! Absent</button><button type="button" className={records[s.id] === 'Late' ? 'selected late' : ''} onClick={() => update(s.id, 'Late')}>◷ Late</button></div></div>)}</div><label className="attendance-notes">Notes for this date<textarea rows="2" placeholder="Optional notes, exam day, holiday, or class remarks..." value={notes} onChange={(e) => setNotes(e.target.value)} /></label>{saved && <div className="save-message">✓ Attendance saved successfully for {new Date(`${date}T00:00:00`).toLocaleDateString()}.</div>}</div></main>;
};

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState(() => localStorage.getItem('teacher-email') || '');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState(() => localStorage.getItem('login-role') === 'headmaster' ? 'headmaster' : 'teacher');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const signIn = async (event) => {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Enter your email and password to continue.');
      return;
    }
    setError('');
    sessionStorage.removeItem('attendance-auth');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    try {
      const response = await authApi.login({ email, password });
      const user = responseData(response).user;
      const expectedRole = selectedRole === 'headmaster' ? 'admin' : 'teacher';
      if (user?.role !== expectedRole) {
        setError(`This account is not registered as a ${selectedRole === 'headmaster' ? 'principal' : 'teacher'}.`);
        return;
      }
      sessionStorage.setItem('token', responseData(response).token);
      sessionStorage.setItem('user', JSON.stringify(user));
      sessionStorage.setItem('attendance-auth', 'true');
      navigate('/');
    } catch (requestError) {
      if (apiUnavailable(requestError)) {
        sessionStorage.setItem('user', JSON.stringify({
          name: selectedRole === 'headmaster' ? 'Principal' : 'Teacher',
          email,
          role: selectedRole === 'headmaster' ? 'admin' : 'teacher',
        }));
        sessionStorage.setItem('attendance-auth', 'true');
        setError('API unavailable. Using local demo mode.');
        navigate('/');
      } else setError(requestError.response?.data?.message || 'Unable to sign in.');
    }
  };
  return <div className="login-page"><div className="login-card"><span className="brand-mark large" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3 42 10v12c0 11.3-7.4 19.3-18 23C13.4 41.3 6 33.3 6 22V10L24 3Z" fill="rgba(255,255,255,.12)" stroke="currentColor" strokeWidth="1.7" /><text x="24" y="28" textAnchor="middle" fill="currentColor" fontFamily="inherit" fontSize="15" fontWeight="800" letterSpacing="-1">SA</text><path d="M17 33h14" stroke="#f0c895" strokeLinecap="round" strokeWidth="1.8" /></svg></span><h1>Sign in</h1><p>Sign in to manage student attendance</p><form name="teacher-login" onSubmit={signIn} autoComplete="on"><label>Login as<select name="role" value={selectedRole} onChange={(event) => { setSelectedRole(event.target.value); localStorage.setItem('login-role', event.target.value); }}><option value="teacher">Teacher</option><option value="headmaster">Principal</option></select></label><label>Email address<input type="email" name="username" autoComplete="username" value={email} onChange={(event) => { setEmail(event.target.value); localStorage.setItem('teacher-email', event.target.value); }} placeholder="you@example.com" /></label><label>Password<span className="password-input-wrap"><input type={showPassword ? 'text' : 'password'} name="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter password" /><button className="password-visibility" type="button" aria-label={showPassword ? 'Release to hide password' : 'Hold to show password'} aria-pressed={showPassword} onPointerDown={(event) => { event.preventDefault(); setShowPassword(true); }} onPointerUp={() => setShowPassword(false)} onPointerLeave={() => setShowPassword(false)} onPointerCancel={() => setShowPassword(false)} onKeyDown={(event) => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); setShowPassword(true); } }} onKeyUp={(event) => { if (event.key === ' ' || event.key === 'Enter') setShowPassword(false); }} onBlur={() => setShowPassword(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{showPassword && <path d="m4 4 16 16" />}</svg></button></span></label>{error && <div className="login-error">{error}</div>}<button className="primary full" type="submit">Sign in</button><Link className="forgot-password-link" to="/forgot-password">Forgot password?</Link></form><p className="register-prompt">New teacher? <Link to="/register">Create a teacher account</Link></p></div></div>;
};

const RegisterTeacher = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState(() => localStorage.getItem('teacher-email') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const createAccount = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const response = await authApi.register({ name, email, password });
      sessionStorage.setItem('token', responseData(response).token);
      sessionStorage.setItem('user', JSON.stringify(responseData(response).user));
      sessionStorage.setItem('attendance-auth', 'true');
      localStorage.setItem('teacher-email', email);
      navigate('/');
    } catch (requestError) {
      setError(requestError.response?.data?.message || (apiUnavailable(requestError) ? 'Cannot connect to the server. Please try again later.' : 'Unable to create the teacher account.'));
    } finally {
      setSaving(false);
    }
  };

  return <div className="login-page"><div className="login-card"><span className="brand-mark large" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3 42 10v12c0 11.3-7.4 19.3-18 23C13.4 41.3 6 33.3 6 22V10L24 3Z" fill="rgba(255,255,255,.12)" stroke="currentColor" strokeWidth="1.7" /><text x="24" y="28" textAnchor="middle" fill="currentColor" fontFamily="inherit" fontSize="15" fontWeight="800" letterSpacing="-1">SA</text><path d="M17 33h14" stroke="#f0c895" strokeLinecap="round" strokeWidth="1.8" /></svg></span><h1>Create teacher account</h1><p>Register to manage student attendance.</p><form name="teacher-register" onSubmit={createAccount} autoComplete="on"><label>Full name<input type="text" name="name" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} /></label><label>Email address<input type="email" name="email" autoComplete="email" required value={email} onChange={(event) => { setEmail(event.target.value); localStorage.setItem('teacher-email', event.target.value); }} /></label><label>Password<input type="password" name="new-password" autoComplete="new-password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} /></label><label>Confirm password<input type="password" name="confirm-password" autoComplete="new-password" minLength={6} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>{error && <div className="login-error">{error}</div>}<button className="primary full" type="submit" disabled={saving}>{saving ? 'Creating account…' : 'Create account'}</button></form><Link className="forgot-password-link" to="/login">Back to sign in</Link></div></div>;
};

const ForgotPassword = () => {
  const [email, setEmail] = useState(() => localStorage.getItem('teacher-email') || '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const requestReset = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    setSending(true);
    try {
      const response = await authApi.requestPasswordReset({ email });
      setMessage(responseData(response).message || 'If an account exists for this email, a reset link has been sent.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || (apiUnavailable(requestError) ? 'Cannot connect to the server. Please try again later.' : 'Unable to request a password reset.'));
    } finally {
      setSending(false);
    }
  };

  return <div className="login-page"><div className="login-card"><span className="brand-mark large" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3 42 10v12c0 11.3-7.4 19.3-18 23C13.4 41.3 6 33.3 6 22V10L24 3Z" fill="rgba(255,255,255,.12)" stroke="currentColor" strokeWidth="1.7" /><text x="24" y="28" textAnchor="middle" fill="currentColor" fontFamily="inherit" fontSize="15" fontWeight="800" letterSpacing="-1">SA</text><path d="M17 33h14" stroke="#f0c895" strokeLinecap="round" strokeWidth="1.8" /></svg></span><h1>Forgot password?</h1><p>Enter your account email and we’ll send a secure reset link.</p><form onSubmit={requestReset}><label>Email address<input type="email" name="email" autoComplete="email" required value={email} onChange={(event) => { setEmail(event.target.value); localStorage.setItem('teacher-email', event.target.value); }} placeholder="you@example.com" /></label>{error && <div className="login-error">{error}</div>}{message && <div className="reset-success" role="status">{message}</div>}<button className="primary full" type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send reset link'}</button></form><Link className="forgot-password-link" to="/login">Back to sign in</Link></div></div>;
};

const ResetPassword = () => {
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const updatePassword = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const response = await authApi.resetPassword(token, { password });
      setMessage(responseData(response).message || 'Password updated. You can now sign in.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || (apiUnavailable(requestError) ? 'Cannot connect to the server. Please try again later.' : 'Unable to reset password.'));
    } finally {
      setSaving(false);
    }
  };

  return <div className="login-page"><div className="login-card"><span className="brand-mark large" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3 42 10v12c0 11.3-7.4 19.3-18 23C13.4 41.3 6 33.3 6 22V10L24 3Z" fill="rgba(255,255,255,.12)" stroke="currentColor" strokeWidth="1.7" /><text x="24" y="28" textAnchor="middle" fill="currentColor" fontFamily="inherit" fontSize="15" fontWeight="800" letterSpacing="-1">SA</text><path d="M17 33h14" stroke="#f0c895" strokeLinecap="round" strokeWidth="1.8" /></svg></span><h1>Set a new password</h1><p>Choose a password with at least 6 characters.</p>{message ? <div className="reset-success" role="status">{message}<Link className="forgot-password-link" to="/login">Back to sign in</Link></div> : <form onSubmit={updatePassword}><label>New password<input type="password" name="new-password" autoComplete="new-password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} /></label><label>Confirm new password<input type="password" name="confirm-password" autoComplete="new-password" minLength={6} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>{error && <div className="login-error">{error}</div>}<button className="primary full" type="submit" disabled={saving}>{saving ? 'Updating…' : 'Update password'}</button></form>}</div></div>;
};

const ProtectedApp = () => (sessionStorage.getItem('token') || sessionStorage.getItem('attendance-auth') === 'true')
  ? <Layout><Routes><Route path="/" element={<Dashboard />} /><Route path="/students" element={<Students />} /><Route path="/attendance" element={<Attendance />} /></Routes></Layout>
  : <Navigate to="/login" replace />;

const App = () => (
  <BrowserRouter>
    <Routes><Route path="/login" element={<Login />} /><Route path="/register" element={<RegisterTeacher />} /><Route path="/forgot-password" element={<ForgotPassword />} /><Route path="/reset-password/:token" element={<ResetPassword />} /><Route path="*" element={<ProtectedApp />} /></Routes>
  </BrowserRouter>
);

createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>,
);
