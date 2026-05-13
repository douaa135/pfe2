import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FiCheckCircle, FiClock, FiAlertCircle, 
  FiArrowRight, FiPlay, FiFileText, FiTrendingUp, FiCheckSquare, FiAlertTriangle
} from 'react-icons/fi';
import api from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/common/StatCard';
import './Dashboard.css';

const ImplementerDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    pending: 0,
    inProgress: 0,
    completed: 0,
    urgent: 0,
  });
  const [recentTasks, setRecentTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const { user } = useAuth();

  useEffect(() => {
    const fetchDashboardData = async () => {
      const targetId = user?.id_user || user?.id;
      if (!targetId) return;
      
      setLoading(true);
      try {
        // 1. Récupérer tous les changements
        const res = await api.get('/changements?limit=1000');
        
        // Extraction robuste
        const data = res?.data || res;
        const allChanges = Array.isArray(data?.changements) ? data.changements : 
                          Array.isArray(data) ? data : 
                          Array.isArray(res?.changements) ? res.changements : [];
        
        if (allChanges.length === 0) {
          setStats({ pending: 0, inProgress: 0, completed: 0, failed: 0, urgent: 0 });
          setRecentTasks([]);
          setLoading(false);
          return;
        }

        const taskPromises = allChanges.map(async (change) => {
          try {
            // OPTIMISATION : Ne pas requêter si le changement n'a pas de tâches
            if (change._count && change._count.taches === 0) return [];

            const tRes = await api.get(`/changements/${change.id_changement}/taches`);
            const tData = tRes?.data || tRes;
            const rawTasks = Array.isArray(tData?.taches) ? tData.taches : 
                            Array.isArray(tData) ? tData : 
                            Array.isArray(tRes?.taches) ? tRes.taches : [];
            
            // Filtrer par implémenteur
            const myTasks = rawTasks.filter(t => {
              return (
                String(t.id_user) === String(targetId) || 
                String(t.implementeur?.id_user) === String(targetId)
              );
            });
            
            const changeType = (change.rfc?.typeRfc?.type || change.type_changement || '').toUpperCase();
            const rfcPrio = change.rfc?.priorite?.code_priorite || '';
            const isChangeUrgent = (
              changeType === 'URGENCE' || 
              changeType === 'URGENT' || 
              change.rfc?.urgence === true || 
              rfcPrio === 'HAUTE' || 
              rfcPrio === 'CRITIQUE' ||
              rfcPrio === 'P4' || 
              rfcPrio === 'P5'
            );

            return myTasks.map(t => ({
              ...t,
              changement: change,
              is_change_urgent: isChangeUrgent,
              priorite_code: rfcPrio || 'NORMALE'
            }));
          } catch (e) {
            console.error(`Dashboard task error for CHG ${change.id_changement}:`, e);
            return [];
          }
        });

        const settledResults = await Promise.allSettled(taskPromises);
        const userTasks = settledResults
          .filter(r => r.status === 'fulfilled')
          .flatMap(r => r.value || []);
        
        // Trier par date pour les tâches récentes
        const sortedTasks = [...userTasks].sort((a, b) => new Date(b.date_creation) - new Date(a.date_creation));
        setRecentTasks(sortedTasks.slice(0, 5));
        
        const counts = userTasks.reduce((acc, t) => {
          const code = t.statut?.code_statut;
          if (code === 'EN_ATTENTE') acc.pending++;
          else if (code === 'EN_COURS') acc.inProgress++;
          else if (code === 'TERMINEE') acc.completed++;
          else if (code === 'ANNULEE') acc.failed++;
          return acc;
        }, { pending: 0, inProgress: 0, completed: 0, failed: 0 });
        
        setStats({
          ...counts,
          urgent: userTasks.filter(t =>
            ['EN_ATTENTE', 'EN_COURS'].includes(t.statut?.code_statut) &&
            (t.priorite_code === 'HAUTE' || t.priorite_code === 'CRITIQUE' || t.is_change_urgent)
          ).length,
        });
      } catch (error) {
        console.error('Implementer Dashboard Error:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [user]);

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
