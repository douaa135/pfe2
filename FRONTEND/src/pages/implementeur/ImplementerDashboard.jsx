import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FiCheckCircle, FiClock, FiAlertCircle, 
  FiArrowRight, FiPlay, FiFileText, FiTrendingUp, FiCheckSquare, FiAlertTriangle
} from 'react-icons/fi';
import api from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/common/StatCard';
import { useTaskManagement } from '../../hooks/useTaskManagement';
import './Dashboard.css';

const ImplementerDashboard = () => {
  const navigate = useNavigate();
  const { tasks, loading, fetchTasks } = useTaskManagement();

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const stats = React.useMemo(() => {
    const counts = tasks.reduce((acc, t) => {
      const code = t.statut?.code_statut;
      if (code === 'EN_ATTENTE') acc.pending++;
      else if (code === 'EN_COURS') acc.inProgress++;
      else if (code === 'TERMINEE') acc.completed++;
      else if (code === 'ANNULEE') acc.failed++;
      return acc;
    }, { pending: 0, inProgress: 0, completed: 0, failed: 0 });
    
    counts.urgent = tasks.filter(t =>
      ['EN_ATTENTE', 'EN_COURS'].includes(t.statut?.code_statut) &&
      (t.priorite_code === 'HAUTE' || t.priorite_code === 'CRITIQUE' || t.is_change_urgent)
    ).length;
    
    return counts;
  }, [tasks]);

  const recentTasks = React.useMemo(() => {
    return tasks.slice(0, 5);
  }, [tasks]);

  // Calculate rotation for productivity circle
  const totalActives = stats.pending + stats.inProgress + stats.completed;
  const progressRatio = totalActives > 0 ? (stats.completed / totalActives) : 0;
  const progressDeg = progressRatio * 360;

  return (
    <div className="impl-dashboard">
      <div className="premium-header-card">
        <div className="premium-header-left">
          <div className="premium-header-icon" style={{ background: '#f5f3ff', color: '#7c3aed', borderColor: '#ddd6fe' }}><FiCheckSquare /></div>
          <div className="premium-header-text">
            <h1>Bon retour !</h1>
            <p>Vous avez <strong>{stats.pending + stats.inProgress}</strong> tâches actives sur votre liste d'assignations.</p>
          </div>
        </div>
        <div className="premium-header-actions">
           <button 
                className="btn-create-premium" 
                onClick={() => window.location.reload()}
                style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}
            >
                <FiRefreshCw /> Actualiser
            </button>
        </div>
      </div>

      {/* ── Alerte Tâches Urgentes ── */}
      {(stats.urgent > 0 || loading) && (
        <div
          onClick={() => { if (!loading) navigate('/implementer/tasks?kpi=URGENT') }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            padding: '1rem 1.5rem',
            background: loading ? '#f3f4f6' : 'linear-gradient(135deg, #fef2f2, #fff1f1)',
            border: loading ? '1.5px solid #e5e7eb' : '1.5px solid #fecaca',
            borderLeft: loading ? '4px solid #9ca3af' : '4px solid #ef4444',
            borderRadius: '14px',
            cursor: loading ? 'default' : 'pointer',
            animation: loading ? 'none' : 'urgentPulse 2s ease-in-out infinite',
            transition: 'box-shadow 0.2s, transform 0.2s',
            boxShadow: loading ? 'none' : '0 4px 14px rgba(239,68,68,0.15)',
            marginBottom: '1rem',
          }}
          onMouseEnter={e => {
            if(!loading) {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 20px rgba(239,68,68,0.25)';
            }
          }}
          onMouseLeave={e => {
            if(!loading) {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 14px rgba(239,68,68,0.15)';
            }
          }}
        >
          <div style={{
            width: '42px', height: '42px', borderRadius: '12px',
            background: loading ? '#9ca3af' : '#ef4444', color: 'white',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0, fontSize: '1.2rem',
          }}>
            <FiAlertTriangle size={20} className={loading && stats.urgent === 0 ? "spin-icon" : ""} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: '800', color: loading ? '#6b7280' : '#dc2626', fontSize: '0.95rem' }}>
              {loading && stats.urgent === 0 ? "Vérification des tâches urgentes..." : `⚠️ ${stats.urgent} tâche${stats.urgent > 1 ? 's' : ''} urgente${stats.urgent > 1 ? 's' : ''} en attente`}
            </div>
            <div style={{ fontSize: '0.8rem', color: loading ? '#9ca3af' : '#ef4444', fontWeight: '600', marginTop: '2px' }}>
              {loading ? "Veuillez patienter..." : "Cliquez pour voir les tâches prioritaires HAUTE / CRITIQUE"}
            </div>
          </div>
          <div style={{ color: loading ? '#9ca3af' : '#ef4444', display: 'flex', alignItems: 'center' }}>
            <FiArrowRight size={18} />
          </div>
        </div>
      )}

      <div className="stats-grid" style={{ marginBottom: '2rem' }}>
        <StatCard 
          title="À Faire" 
          value={stats.pending} 
          icon={<FiClock />} 
          color="blue" 
          onClick={() => navigate('/implementer/tasks')}
        />
        <StatCard 
          title="En Cours" 
          value={stats.inProgress} 
          icon={<FiPlay />} 
          color="amber" 
          onClick={() => navigate('/implementer/tasks')}
        />
        <StatCard 
          title="Succès" 
          value={stats.completed} 
          icon={<FiCheckCircle />} 
          color="green" 
          onClick={() => navigate('/implementer/tasks')}
        />
        <StatCard 
          title="Échec" 
          value={stats.failed} 
          icon={<FiAlertCircle />} 
          color="red" 
          onClick={() => navigate('/implementer/tasks')}
        />
        <StatCard 
          title="Urgentes" 
          value={stats.urgent} 
          icon={<FiAlertTriangle />} 
          color="red" 
          onClick={() => navigate('/implementer/tasks?kpi=URGENT')}
          trend={{ value: 'Prioritaires', type: 'danger' }}
        />
      </div>

      <div className="impl-dashboard-layout">
        <div className="impl-main-col">
          <div className="section-header">
            <h3><FiFileText /> Tâches Récentes</h3>
            <button className="btn-link" onClick={() => navigate('/implementer/tasks')}>
              Tout voir <FiArrowRight />
            </button>
          </div>
          
          <div className="impl-tasks-mini-list">
            {recentTasks.length === 0 ? (
              <div className="premium-glass-card empty-state-box">
                <FiFileText size={48} />
                <p>Aucune tâche assignée pour le moment.</p>
              </div>
            ) : (
              recentTasks.map(task => (
                <div key={task.id_tache} className="mini-task-card-premium" onClick={() => navigate('/implementer/tasks')}>
                  <div className={`status-indicator ${task.statut?.code_statut}`} />
                    <div className="task-meta">
                      <h4 style={{ color: '#000000', fontWeight: 800, margin: 0 }}>{task.titre_tache}</h4>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
                        <span className="task-id" style={{ color: '#3b82f6', fontWeight: 700 }}>#{task.code_tache}</span>
                        <span className={`task-badge ${task.statut?.code_statut?.toLowerCase()}`}>
                          {task.statut?.libelle}
                        </span>
                      </div>
                    </div>
                    <p style={{ marginTop: '8px' }}>{task.description || 'Aucune description'}</p>
                  <button className="btn-view-task">
                    <FiArrowRight />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="impl-side-col">
          <div className="premium-glass-card productivity-card">
            <h3 className="card-title"><FiTrendingUp /> Votre Productivité</h3>
            <div 
              className="productivity-circle" 
              style={{ '--progress': `${progressDeg}deg` }}
            >
               <div className="circle-inner">
                 <span className="count">{stats.completed}</span>
                 <span className="unit">Tâches</span>
               </div>
            </div>
            <p className="productivity-desc">Tâches finalisées avec succès sur l'ensemble de vos assignations.</p>
            <div className="impl-tip-box">
              <FiAlertCircle /> 
              <p>Chaque journal d'exécution ajouté aide au suivi de la mise en production.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImplementerDashboard;
