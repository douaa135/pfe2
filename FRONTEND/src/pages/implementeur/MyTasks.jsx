import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  FiSearch, FiFilter, FiCheckCircle, FiPlay, 
  FiMoreVertical, FiPlus, FiMessageSquare, FiClock,
  FiX, FiSend, FiActivity, FiAlertCircle, FiFileText, FiCheckSquare, FiAlertTriangle, FiArrowRight, FiRefreshCw,
  FiUser, FiCalendar
} from 'react-icons/fi';
import api from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/common/StatCard';
import Toast from '../../components/common/Toast';
import './MyTasks.css';
import '../changemanager/RfcManagement.css';
import { useTaskManagement } from '../../hooks/useTaskManagement';
import TaskExecutionCard from './components/TaskExecutionCard';
import PIRReportForm from './components/PIRReportForm';

const getTaskStatusClass = (code) => {
  switch(code) {
    case 'PLANIFIEE': return 'status-blue';
    case 'EN_ATTENTE': return 'status-indigo';
    case 'EN_COURS':  return 'status-pink';
    case 'TERMINEE':  return 'status-green';
    case 'ANNULEE':   return 'status-red';
    default:          return 'status-default';
  }
};

const MyTasks = () => {
  const { user } = useAuth();
  const location = useLocation();
  const { tasks, loading, fetchTasks, updateTaskStatus, declareTaskResult } = useTaskManagement();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [selectedTask, setSelectedTask] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [pirForm, setPirForm] = useState({ show: false, description: '' });
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [kpiFilter, setKpiFilter] = useState('');
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const filteredTasks = tasks
    .filter((task) => {
      const searchTerm = search.trim().toLowerCase();
      if (!searchTerm) return true;
      return (
        String(task.code_tache).toLowerCase().includes(searchTerm) ||
        String(task.titre_tache).toLowerCase().includes(searchTerm) ||
        String(task.changement?.code_changement || '').toLowerCase().includes(searchTerm) ||
        String(task.changement?.rfc?.code_rfc || '').toLowerCase().includes(searchTerm)
      );
    })
    .filter((task) => {
      if (statusFilter) return task.statut?.code_statut === statusFilter;
      if (filter === 'ALL') {
        return !['TERMINEE', 'ANNULEE', 'CLOTUREE', 'SUCCES'].includes(task.statut?.code_statut);
      }
      return task.statut?.code_statut === filter;
    })
    .filter((task) => {
      if (!typeFilter) return true;
      const rfcType = (task.changement?.rfc?.typeRfc?.type || '').toUpperCase();
      return rfcType === typeFilter.toUpperCase();
    })
    .filter((task) => {
      if (!kpiFilter || kpiFilter !== 'URGENT') return true;
      return ['EN_ATTENTE', 'EN_COURS'].includes(task.statut?.code_statut) &&
        (task.priorite_code === 'HAUTE' || task.priorite_code === 'CRITIQUE' || 
         task.priorite_code === 'P4' || task.priorite_code === 'P5' || task.is_change_urgent);
    });

  const handleSelectTask = (task) => {
    setSelectedTask(task);
    setShowModal(true);
  };

  useEffect(() => {
    fetchTasks();
  }, [user, fetchTasks]);

  // Lecture du paramètre kpi depuis l'URL (pour les alertes)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const kpi = params.get('kpi');
    if (kpi) {
      setFilter('ALL');
      setKpiFilter(kpi);
    }
  }, [location.search]);

  const handleUpdateStatus = async (taskId, nextStatusCode) => {
    try {
      await updateTaskStatus(taskId, nextStatusCode);
      if (selectedTask?.id_tache === taskId) {
        const response = await api.get(`/taches/${taskId}`);
        const tacheObj = response?.data?.tache || response?.tache || response;
        if (tacheObj && typeof tacheObj === 'object') {
          tacheObj.changement = selectedTask.changement;
          setSelectedTask(tacheObj);
        }
      }
    } catch (error) {
      alert(error.message);
    }
  };

  const handleDeclarrerResultat = (estSucces) => {
    setShowModal(false);
    if (!estSucces) {
      setPirForm({
        show: true,
        isEchec: true,
        description: `RAPPORT D'INCIDENT / ÉCHEC (Rollback Déclenché)

Action tentée: ${selectedTask.titre_tache}

Détail de l'incident technique:
- 

Cause racine estimée:
- 

Plan de Rollback exécuté (Oui/Non):
- 

Impact actuel sur le service:
- `
      });
    } else {
      setPirForm({
        show: true,
        isEchec: false,
        description: `Rapport de Succès de l'Implémentation

Tâche: ${selectedTask.titre_tache}

Actions réalisées avec succès:
- 

Vérifications post-implémentation effectuées:
- `
      });
    }
  };

  const handleSubmitResult = async () => {
    try {
      await declareTaskResult(selectedTask.id_tache, pirForm);
      showToast(pirForm.isEchec ? 'Incident signalé et transmis au Change Manager.' : 'Exécution terminée avec succès.', pirForm.isEchec ? 'error' : 'success');
      setPirForm({ show: false, description: '' });
      setShowModal(false);
    } catch (error) {
      showToast(error?.message || 'Erreur lors de la déclaration du résultat.', 'error');
    }
  };

  const stats = {
    total: tasks.length,
    pending: tasks.filter(t => t.statut?.code_statut === 'EN_ATTENTE').length,
    inProgress: tasks.filter(t => t.statut?.code_statut === 'EN_COURS').length,
    completed: tasks.filter(t => t.statut?.code_statut === 'TERMINEE').length,
    failed: tasks.filter(t => t.statut?.code_statut === 'ANNULEE').length,
    urgent: tasks.filter(t => 
      ['EN_ATTENTE', 'EN_COURS'].includes(t.statut?.code_statut) &&
      (t.priorite_code === 'HAUTE' || t.priorite_code === 'CRITIQUE' || 
       t.priorite_code === 'P4' || t.priorite_code === 'P5' || t.is_change_urgent)
    ).length
  };

  return (
    <div className="my-tasks-container">
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      <div className="premium-header-card">
        <div className="premium-header-left">
          <div className="premium-header-icon" style={{ background: '#f5f3ff', color: '#7c3aed', borderColor: '#ddd6fe' }}>
            <FiCheckSquare />
          </div>
          <div className="premium-header-text">
            <h1>Mes Assignations</h1>
            <p>Consultez et exécutez vos tâches d'implémentation · Temps réel ·</p>
          </div>
        </div>
        <div className="premium-header-actions">
           <button 
                className="btn-create-premium" 
                onClick={() => fetchTasks()}
                style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}
            >
                <FiRefreshCw className={loading ? 'spin-icon' : ''} /> Actualiser
            </button>
        </div>
      </div>

      {/* KPI Grid — Aligned with Dashboard CSS */}
      <div className="stats-grid" style={{ marginBottom: '2rem' }}>
        <StatCard 
          title="Total" 
          value={stats.total} 
          icon={<FiCheckSquare />} 
          color="blue" 
          onClick={() => setFilter('ALL')}
          active={filter === 'ALL'}
        />
        <StatCard 
          title="À faire" 
          value={stats.pending} 
          icon={<FiClock />} 
          color="amber" 
          onClick={() => setFilter('EN_ATTENTE')}
          active={filter === 'EN_ATTENTE'}
          trend={{ value: 'Priorité haute', type: 'warning' }}
        />
        <StatCard 
          title="En cours" 
          value={stats.inProgress} 
          icon={<FiPlay />} 
          color="purple" 
          onClick={() => setFilter('EN_COURS')}
          active={filter === 'EN_COURS'}
          trend={{ value: 'Exécution active', type: 'info' }}
        />
        <StatCard 
          title="Terminées" 
          value={stats.completed} 
          icon={<FiCheckCircle />} 
          color="green" 
          onClick={() => { setFilter('TERMINEE'); setKpiFilter(''); }}
          active={filter === 'TERMINEE'}
          trend={{ value: 'Succès', type: 'success' }}
        />
        <StatCard 
          title="Urgentes" 
          value={stats.urgent} 
          icon={<FiAlertTriangle />} 
          color="red" 
          onClick={() => { setFilter('ALL'); setKpiFilter('URGENT'); }}
          active={kpiFilter === 'URGENT'}
          trend={{ value: 'Prioritaire', type: 'danger' }}
        />
      </div>
      
      <div className="tasks-list-panel">
        <div className="panel-header" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
           <div style={{ position: 'relative', flex: 1, minWidth: '300px' }}>
             <FiSearch style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
             <input
               type="text"
               placeholder="Rechercher par code tâche, titre ou changement..."
               value={search}
               onChange={e => setSearch(e.target.value)}
               style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', borderRadius: '12px', border: '1.5px solid #e2e8f0', background: '#fff', fontSize: '0.95rem', boxShadow: '0 2px 4px rgba(0,0,0,0.02)', outline: 'none' }}
             />
           </div>
           <div style={{ display: 'flex', gap: '0.75rem' }}>
             <select
               value={statusFilter}
               onChange={e => { setStatusFilter(e.target.value); setFilter('ALL'); setKpiFilter(''); }}
               style={{ padding: '0.75rem 1rem', borderRadius: '12px', border: '1.5px solid #e2e8f0', background: '#fff', color: '#1e293b', fontWeight: '600', fontSize: '0.9rem', minWidth: '160px' }}
             >
               <option value="">Tous les statuts</option>
               <option value="EN_ATTENTE">En attente</option>
               <option value="EN_COURS">En cours</option>
               <option value="TERMINEE">Terminée</option>
               <option value="ANNULEE">Annulée</option>
             </select>
             <select
               value={typeFilter}
               onChange={e => setTypeFilter(e.target.value)}
               style={{ padding: '0.75rem 1rem', borderRadius: '12px', border: '1.5px solid #e2e8f0', background: '#fff', color: '#1e293b', fontWeight: '600', fontSize: '0.9rem', minWidth: '160px' }}
             >
               <option value="">Tous les types</option>
               <option value="NORMAL">Normal</option>
               <option value="URGENT">Urgent</option>
               <option value="STANDARD">Standard</option>
             </select>
             {(search || statusFilter || typeFilter || kpiFilter) && (
               <button
                 onClick={() => { setSearch(''); setStatusFilter(''); setTypeFilter(''); setFilter('ALL'); setKpiFilter(''); }}
                 style={{ padding: '0.75rem 1.25rem', borderRadius: '12px', background: '#fef2f2', color: '#dc2626', border: '1px solid #fee2e2', fontWeight: 700, cursor: 'pointer' }}
                 title="Réinitialiser les filtres"
               >
                 <FiX />
               </button>
             )}
           </div>
        </div>

        <div className="tasks-table-container">
          {loading ? (
             <div className="loading-state">Initialisation...</div>
          ) : filteredTasks.length === 0 ? (
             <div className="empty-state">Aucune tâche assignée.</div>
          ) : (
            <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
             <table className="tasks-table">
               <thead>
                 <tr>
                   <th>Titre</th>
                   <th>Code</th>
                   <th>Changement</th>
                   <th>RFC</th>
                   <th>Statut</th>
                   <th>Priorité</th>
                   <th>Date</th>
                   <th>Durée</th>
                   <th>Actions</th>
                 </tr>
               </thead>
               <tbody>
                 {filteredTasks.map(task => (
                   <tr
                     key={task.id_tache}
                     className={selectedTask?.id_tache === task.id_tache ? 'selected' : ''}
                     onClick={() => handleSelectTask(task)}
                   >
                     <td style={{ fontWeight: 800, color: '#000000' }}>{task.titre_tache}</td>
                     <td style={{ color: '#3b82f6', fontWeight: 600 }}>{task.code_tache}</td>
                     <td>
                       <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                         <span>{task.changement?.code_changement || '-'}</span>
                         {task.changement?.rfc?.typeRfc?.type && (
                           <span style={{ 
                             fontSize: '0.65rem', 
                             padding: '2px 6px', 
                             borderRadius: '8px', 
                             background: task.changement.rfc.typeRfc.type === 'URGENT' ? '#fef2f2' : '#eff6ff',
                             color: task.changement.rfc.typeRfc.type === 'URGENT' ? '#ef4444' : '#3b82f6',
                             border: `1px solid ${task.changement.rfc.typeRfc.type === 'URGENT' ? '#fecaca' : '#bfdbfe'}`,
                             width: 'fit-content',
                             fontWeight: 700
                           }}>
                             {task.changement.rfc.typeRfc.type}
                           </span>
                         )}
                       </div>
                     </td>
                     <td>{task.changement?.rfc?.code_rfc || '-'}</td>
                     <td>
                      <span className={`status-badge status-badge-sm ${getTaskStatusClass(task.statut?.code_statut)}`}>
                         {task.statut?.libelle}
                       </span>
                     </td>
                                           <td>
                        <span style={{ 
                          padding: '2px 8px', 
                          borderRadius: '10px', 
                          fontSize: '0.7rem', 
                          fontWeight: '700',
                          background: (task.priorite_code === 'CRITIQUE' || task.priorite_code === 'P5') ? '#fef2f2' : (task.priorite_code === 'HAUTE' || task.priorite_code === 'P4') ? '#fff7ed' : '#f0fdf4',
                          color: (task.priorite_code === 'CRITIQUE' || task.priorite_code === 'P5') ? '#ef4444' : (task.priorite_code === 'HAUTE' || task.priorite_code === 'P4') ? '#f97316' : '#22c55e',
                          border: `1px solid ${(task.priorite_code === 'CRITIQUE' || task.priorite_code === 'P5') ? '#fecaca' : (task.priorite_code === 'HAUTE' || task.priorite_code === 'P4') ? '#ffedd5' : '#dcfce7'}`
                        }}>
                          {task.priorite_code || 'NORMALE'}
                        </span>
                      </td>
                     <td>{new Date(task.date_creation).toLocaleDateString()}</td>
                     <td>{task.duree ? `${task.duree}h` : '-'}</td>
                     <td>
                       <button className="btn-select" onClick={(e) => { e.stopPropagation(); handleSelectTask(task); }}>
                         Ouvrir
                       </button>
                     </td>
                   </tr>
                  ))}
               </tbody>
             </table>
            </div>
          )}
        </div>
      </div>

      <TaskExecutionCard
        showModal={showModal}
        setShowModal={setShowModal}
        selectedTask={selectedTask}
        user={user}
        handleUpdateStatus={handleUpdateStatus}
        handleDeclarrerResultat={handleDeclarrerResultat}
      />

      <PIRReportForm
        pirForm={pirForm}
        setPirForm={setPirForm}
        handleSubmitResult={handleSubmitResult}
      />
    </div>
  );
};

export default MyTasks;