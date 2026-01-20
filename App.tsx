
import React, { useState, useMemo, useEffect } from 'react';
import { UserRole, Issue, IssueStatus } from './types';
import { ReportForm } from './components/ReportForm';
import { IssueCard } from './components/IssueCard';
import { IssueDetailModal } from './components/IssueDetailModal';
import { DashboardStats } from './components/DashboardStats';
import { Sidebar, ViewType } from './components/Sidebar';
import { SettingsModal } from './components/SettingsModal';
import { PasswordModal } from './components/PasswordModal';
import { Search, RefreshCw, Filter, Inbox, GraduationCap, Shield } from 'lucide-react';
import { getIssuesFromSheet, saveIssueToSheet, deleteIssueFromSheet, getScriptUrl, updateIssueStatusInSheet, editIssueInSheet, getMyIssueIds } from './services/sheetService';

const WelcomeHeader = ({ role, issueCount }: { role: UserRole, issueCount: number }) => {
    const isStaff = role === UserRole.STAFF;
    const gradientText = isStaff 
        ? "bg-gradient-to-r from-amber-300 to-orange-400" 
        : "bg-gradient-to-r from-cyan-300 to-blue-500";

    return (
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12 animate-in slide-in-from-top-4 fade-in duration-700">
            <div className="relative pl-2">
                <div className={`absolute -top-10 -left-10 w-32 h-32 rounded-full blur-[60px] opacity-20 ${isStaff ? 'bg-amber-500' : 'bg-blue-500'}`}></div>
                
                <div className="flex items-center gap-3 mb-2">
                     <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-white/10 bg-white/5 backdrop-blur-md flex items-center gap-2 ${isStaff ? 'text-amber-400' : 'text-blue-400'}`}>
                        {isStaff ? <Shield size={12}/> : <GraduationCap size={12} />}
                        {isStaff ? 'Staff Access / เจ้าหน้าที่' : 'Student Portal / นักศึกษา'}
                     </span>
                </div>
                
                <h1 className="text-5xl md:text-7xl font-extrabold text-white tracking-tight leading-none relative z-10 drop-shadow-2xl font-['Sarabun']">
                    ระบบ<span className={`text-transparent bg-clip-text ${gradientText}`}>แจ้งซ่อม</span>
                </h1>
                
                <p className="text-slate-400 mt-3 font-medium text-sm flex items-center gap-3 pl-1">
                    PATTAYA TECHNICAL COLLEGE // วิทยาลัยเทคนิคพัทยา
                </p>
            </div>
            
            <div className="glass-card p-5 rounded-2xl flex gap-8 items-center border-l-4 border-l-cyan-500">
                 <div className="text-right">
                     <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">System Status</p>
                     <p className="text-emerald-400 font-bold text-sm flex items-center justify-end gap-2">
                         <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_#34d399]"></span> OPERATIONAL / ปกติ
                     </p>
                 </div>
                 <div className="w-[1px] h-10 bg-white/10"></div>
                 <div className="text-right">
                     <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Active Tickets</p>
                     <p className="text-white font-black text-2xl leading-none">{issueCount}</p>
                 </div>
            </div>
        </div>
    )
}

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const [role, setRole] = useState<UserRole>(UserRole.STUDENT);
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  
  const [issues, setIssues] = useState<Issue[]>([]);
  const [myReportedIds, setMyReportedIds] = useState<string[]>([]);
  const [isLoadingIssues, setIsLoadingIssues] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<IssueStatus | 'ALL'>('ALL');

  useEffect(() => {
    loadIssues();
    setMyReportedIds(getMyIssueIds());
  }, []);

  useEffect(() => {
    if (role === UserRole.STAFF && (currentView === 'report' || currentView === 'history')) setCurrentView('dashboard');
    if (role === UserRole.STUDENT && currentView === 'staff_list') setCurrentView('dashboard');

    if (currentView === 'staff_list') setStatusFilter('ALL');
    else if (currentView === 'history') setStatusFilter(IssueStatus.PENDING);
    else setStatusFilter('ALL');
  }, [role, currentView]);

  const loadIssues = async () => {
    if (!getScriptUrl()) return;
    setIsLoadingIssues(true);
    const data = await getIssuesFromSheet();
    if (data.length > 0) setIssues(data);
    setIsLoadingIssues(false);
  };

  const filteredIssues = useMemo(() => {
    let filtered = issues;
    // Removed the filter for myReportedIds so history shows all issues from the sheet
    // if (currentView === 'history') filtered = filtered.filter(i => myReportedIds.includes(i.id));

    if (searchTerm) {
        filtered = filtered.filter(issue => 
            issue.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
            issue.location.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }
    if ((currentView === 'history' || currentView === 'staff_list') && statusFilter !== 'ALL') {
        filtered = filtered.filter(i => i.status === statusFilter);
    }
    return filtered;
  }, [issues, searchTerm, currentView, statusFilter]); // removed myReportedIds dependency

  const handleReportSubmit = async (submittedIssue: Issue) => {
    const reporterName = role === UserRole.STUDENT ? "นักศึกษา" : "เจ้าหน้าที่";
    const issueWithUser = { ...submittedIssue, reporterName };

    if (currentView === 'report' && selectedIssue) { 
        await editIssueInSheet(issueWithUser);
        setIssues(prev => prev.map(i => i.id === issueWithUser.id ? issueWithUser : i));
        setSelectedIssue(null);
        setCurrentView('dashboard');
    } else {
        const success = await saveIssueToSheet(issueWithUser);
        if(success) {
            setMyReportedIds(getMyIssueIds());
            setIssues([issueWithUser, ...issues]);
            setCurrentView('dashboard');
        }
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: IssueStatus) => {
    setIssues(issues.map(i => i.id === id ? { ...i, status: newStatus, updatedAt: new Date() } : i));
    setSelectedIssue(prev => prev ? { ...prev, status: newStatus } : null);
    await updateIssueStatusInSheet(id, newStatus);
  };

  const handleDeleteIssue = async (id: string) => {
    await deleteIssueFromSheet(id);
    setIssues(issues.filter(i => i.id !== id));
    setSelectedIssue(null);
  };

  const toggleRole = () => {
      if (role === UserRole.STAFF) setRole(UserRole.STUDENT);
      else setIsPasswordModalOpen(true);
  };

  const renderStatusTabs = (showAll: boolean) => {
    const tabs = [
        ...(showAll ? [{ label: "ALL", th: "ทั้งหมด", value: 'ALL' }] : []),
        { label: "PENDING", th: "รอรับเรื่อง", value: IssueStatus.PENDING },
        { label: "WORKING", th: "กำลังซ่อม", value: IssueStatus.IN_PROGRESS },
        { label: "DONE", th: "เสร็จสิ้น", value: IssueStatus.COMPLETED },
    ];

    const activeBg = role === UserRole.STAFF ? 'bg-amber-500' : 'bg-blue-600';
    const activeShadow = role === UserRole.STAFF ? 'shadow-amber-500/40' : 'shadow-blue-500/40';

    return (
        <div className="flex p-1.5 glass-card rounded-2xl mb-10 w-full md:w-auto overflow-hidden shadow-inner overflow-x-auto">
            {tabs.map((tab) => (
                <button
                    key={tab.value}
                    onClick={() => setStatusFilter(tab.value as IssueStatus | 'ALL')}
                    className={`flex-1 md:flex-none px-6 py-3 flex flex-col items-center justify-center transition-all duration-300 rounded-xl min-w-[100px] ${
                        statusFilter === tab.value
                            ? `${activeBg} text-white shadow-lg ${activeShadow}` 
                            : 'text-slate-500 hover:text-white hover:bg-white/5'
                    }`}
                >
                    <span className="text-[10px] font-black tracking-[0.15em] uppercase leading-none">{tab.label}</span>
                    <span className="text-[9px] font-normal mt-1 opacity-80 leading-none">{tab.th}</span>
                </button>
            ))}
        </div>
    );
  };

  return (
    <div className="flex min-h-screen text-slate-200">
      <Sidebar 
        currentView={currentView}
        role={role}
        onChangeView={setCurrentView}
        onToggleRole={toggleRole}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Main Content */}
      <main className="flex-1 md:ml-80 min-h-screen relative p-4 md:p-10 pb-28 transition-all duration-300">
        <div className="max-w-7xl mx-auto">
          
          <WelcomeHeader role={role} issueCount={issues.filter(i => i.status === IssueStatus.PENDING).length} />

          {currentView === 'dashboard' && (
            <>
              <DashboardStats issues={issues} />
              
              <div className="flex items-end justify-between mb-8 mt-16 border-b border-white/5 pb-4">
                <div>
                    <h3 className="text-2xl font-bold text-white flex items-center gap-3 tracking-tight">
                        Recent Activity <span className="text-sm font-normal text-slate-500 self-end mb-1">/ กิจกรรมล่าสุด</span>
                    </h3>
                </div>
                <button 
                    onClick={loadIssues}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all text-xs font-bold uppercase tracking-wider active:scale-95 shadow-sm"
                >
                    <RefreshCw size={14} className={isLoadingIssues ? 'animate-spin' : ''} />
                    Sync Data / อัปเดต
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {isLoadingIssues ? (
                     [...Array(3)].map((_, i) => (
                         <div key={i} className="h-64 rounded-[2rem] bg-white/5 border border-white/5 animate-pulse"></div>
                     ))
                 ) : issues.length === 0 ? (
                     <div className="col-span-full py-24 text-center rounded-[2.5rem] bg-white/5 border border-dashed border-white/10 backdrop-blur-sm">
                         <div className="w-20 h-20 bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-6 border border-white/5 shadow-inner">
                             <Inbox className="text-slate-700" size={32} />
                         </div>
                         <p className="text-white font-bold text-lg tracking-wide uppercase">System Nominal / ระบบปกติ</p>
                         <p className="text-slate-500 text-sm mt-1">No active reports found in database</p>
                     </div>
                 ) : (
                     issues.slice(0, 6).map(issue => (
                        <div key={issue.id} className="animate-in fade-in zoom-in-95 duration-500">
                            <IssueCard 
                                issue={issue} 
                                role={role} 
                                onClick={setSelectedIssue} 
                            />
                        </div>
                     ))
                 )}
              </div>
            </>
          )}

          {currentView === 'report' && (
              <div className="max-w-3xl mx-auto pt-4 animate-in slide-in-from-bottom-10 fade-in duration-700">
                  <ReportForm 
                    initialData={selectedIssue}
                    onSubmit={handleReportSubmit} 
                    onCancel={() => {
                        setSelectedIssue(null);
                        setCurrentView('dashboard');
                    }}
                  />
              </div>
          )}

          {(currentView === 'history' || currentView === 'staff_list') && (
            <div className="space-y-8 animate-in slide-in-from-bottom-10 fade-in duration-700">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-white/10">
                    <div>
                        <h2 className="text-4xl font-black text-white tracking-tighter leading-none uppercase">
                            {currentView === 'history' ? 'ACCESS LOGS' : 'TASK QUEUE'}
                        </h2>
                        <p className="text-slate-500 font-bold text-sm mt-2 uppercase tracking-widest">
                            {currentView === 'history' ? 'ประวัติการแจ้งซ่อม' : 'คิวงานซ่อมบำรุงเจ้าหน้าที่'}
                        </p>
                    </div>

                    <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
                        <div className="relative group flex-1 md:w-80">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-white transition-colors" size={18} />
                            <input 
                                type="text" 
                                placeholder="Search Protocol... / ค้นหา"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-12 pr-4 py-4 bg-black/40 border border-white/10 rounded-2xl focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all font-bold text-sm text-white placeholder:text-slate-600 uppercase tracking-wider"
                            />
                        </div>
                    </div>
                </div>

                {renderStatusTabs(currentView === 'staff_list')}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredIssues.length === 0 ? (
                         <div className="col-span-full py-32 text-center">
                             <div className="w-24 h-24 bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-6 border border-white/5">
                                <Filter className="text-slate-700" size={32} />
                             </div>
                             <p className="text-white font-black text-xl uppercase tracking-widest">NO DATA FOUND</p>
                             <p className="text-slate-500 text-sm font-medium mt-1">ไม่พบข้อมูลที่ตรงกับเงื่อนไข</p>
                         </div>
                    ) : (
                        filteredIssues.map(issue => (
                            <IssueCard 
                                key={issue.id}
                                issue={issue} 
                                role={role} 
                                onClick={setSelectedIssue} 
                            />
                        ))
                    )}
                </div>
            </div>
          )}
        </div>
      </main>

      {/* Modals */}
      {selectedIssue && (
          <IssueDetailModal 
            issue={selectedIssue} 
            role={role}
            isOwner={myReportedIds.includes(selectedIssue.id)}
            onClose={() => setSelectedIssue(null)}
            onUpdateStatus={handleUpdateStatus}
            onDelete={handleDeleteIssue}
            onEdit={(issue) => {
                setSelectedIssue(issue);
                setCurrentView('report');
            }}
          />
      )}

      {isSettingsOpen && (
          <SettingsModal 
            onClose={() => setIsSettingsOpen(false)} 
            onSave={loadIssues}
          />
      )}

      <PasswordModal 
        isOpen={isPasswordModalOpen} 
        onClose={() => setIsPasswordModalOpen(false)}
        onSuccess={() => {
            setRole(UserRole.STAFF);
            setIsPasswordModalOpen(false);
        }}
      />
    </div>
  );
}
    