import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FiFileText, FiClock, FiCheckCircle, FiXCircle, 
  FiAlertCircle, FiArrowRight, FiUsers, FiCalendar, FiActivity 
} from 'react-icons/fi';
import api from '../../api/axiosClient';
import StatCard from '../../components/common/StatCard';
import './Dashboard.css';

const Dashboard = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState({
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        urgent: 0
    });
    const [recentRfcs, setRecentRfcs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                // Fetch stats and recent RFCs from backend
                const res = await api.get('/rfc');
                if (res.success) {
                    const rfcsRaw = res.data.rfcs || [];
                    const deletedIds = JSON.parse(localStorage.getItem('deleted_rfcs') || '[]');
                    const rfcs = rfcsRaw.filter(r => !deletedIds.includes(r.id_rfc));
                    // On récupère aussi les changements pour la cohérence de l'urgence
                    const resChg = await api.get('/changements').catch(() => null);
                    const allChgs = resChg?.data?.changements || resChg?.changements || [];
                    
                    const urgentRfcs = rfcs.filter(r => {
                        const typeStr = (r.typeRfc?.type || r.type || r.typeRfc?.code_type || '').toUpperCase();
                        const prioStr = (r.priorite?.libelle || r.priorite?.code_priorite || r.id_priorite || '').toUpperCase();
                        const isUrgent = typeStr.includes('URGENT') || prioStr.includes('URGENT') || prioStr.includes('CRITIQUE') || prioStr.includes('HAUTE') || prioStr.includes('P0') || prioStr.includes('P1') || r.urgence === true || r.urgence === 1 || r.urgence === 'true';
                        // Pour le Change Manager, on ne compte que PRE_APPROUVEE et EVALUEE (comme dans le bell et la table)
                        return isUrgent && ['PRE_APPROUVEE', 'EVALUEE'].includes(r.statut?.code_statut);
                    });

                    const urgentChanges = allChgs.filter(c => {
                        const typeStr = (c.rfc?.typeRfc?.type || c.type || c.rfc?.typeRfc?.code_type || '').toUpperCase();
                        const prioStr = (c.rfc?.priorite?.libelle || c.rfc?.priorite?.code_priorite || c.rfc?.id_priorite || '').toUpperCase();
                        const chgPrio = (c.priorite || '').toUpperCase();
                        const isUrgent = typeStr.includes('URGENT') || prioStr.includes('URGENT') || prioStr.includes('CRITIQUE') || prioStr.includes('HAUTE') || prioStr.includes('P0') || prioStr.includes('P1') || 
                                         chgPrio.includes('URGENT') || chgPrio.includes('CRITIQUE') || chgPrio.includes('HAUTE') ||
                                         c.rfc?.urgence === true || c.rfc?.urgence === 1 || c.rfc?.urgence === 'true';
                        return isUrgent && !['CLOTUREE', 'CLOTURE', 'IMPLEMENTE', 'TERMINEE', 'REUSSI', 'ECHEC', 'ANNULEE', 'REJETEE'].includes(c.statut?.code_statut);
                    });

                    // Pour la cohérence avec l'alerte globale, on compte aussi les tâches urgentes (actives)
                    let tasksCount = 0;
                    const resAllChgs = await api.get('/changements?limit=1000').catch(() => null);
                    const listAllChgs = resAllChgs?.data?.changements || resAllChgs?.changements || [];
                    
                    if (listAllChgs.length > 0) {
                        const taskPromises = listAllChgs.map(async (chg) => {
                            const tRes = await api.get(`/changements/${chg.id_changement}/taches`).catch(() => null);
                            const tasks = tRes?.data?.taches || tRes?.taches || [];
                            return tasks.filter(t => {
                                const isPending = ['EN_ATTENTE', 'EN_COURS'].includes(t.statut?.code_statut);
                                const rfcPrio = (chg.rfc?.priorite?.code_priorite || chg.rfc?.id_priorite || '').toUpperCase();
                                const rfcType = (chg.rfc?.typeRfc?.type || chg.rfc?.type || '').toUpperCase();
                                const taskPrio = (t.priorite || '').toUpperCase();
                                const chgPrio = (chg.priorite || '').toUpperCase();
                                
                                const isUrgentRfc = ['URGENCE', 'URGENT', 'HAUTE', 'CRITIQUE', 'P0', 'P1', 'P4', 'P5'].includes(rfcType) || 
                                                   ['HAUTE', 'CRITIQUE', 'P0', 'P1', 'P4', 'P5'].includes(rfcPrio) || 
                                                   chg.rfc?.urgence === true || chg.rfc?.urgence === 1 || chg.rfc?.urgence === 'true';
                                
                                const isUrgentTask = ['HAUTE', 'CRITIQUE', 'P0', 'P1'].includes(taskPrio) || 
                                                    ['HAUTE', 'CRITIQUE', 'P0', 'P1'].includes(chgPrio);
                                
                                return isPending && (isUrgentRfc || isUrgentTask);
                            }).length;
                        });
                        const results = await Promise.all(taskPromises);
                        tasksCount = results.reduce((a, b) => a + b, 0);
                    }

                    setStats({
                        total: rfcs.filter(r => ['PRE_APPROUVEE', 'EVALUEE'].includes(r.statut?.code_statut)).length,
                        pending: rfcs.filter(r => r.statut?.code_statut === 'PRE_APPROUVEE').length,
                        approved: rfcs.filter(r => r.statut?.code_statut === 'APPROUVEE').length,
                        rejected: rfcs.filter(r => r.statut?.code_statut === 'REJETEE').length,
                        // Uniquement les RFC pour le KPI principal "RFC Urgentes"
                        urgent: urgentRfcs.length,
                        // Métriques techniques pour les tendances
                        techUrgent: urgentChanges.length + tasksCount
                    });
                    setRecentRfcs(rfcs.slice(0, 5));
                }
            } catch (error) {
                console.error('Dashboard Load Error:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    if (loading) return <div className="loading-spinner">Chargement des données...</div>;

    return (
        <div className="manager-dashboard">
            <div className="premium-header-card">
                <div className="premium-header-left">
                    <div className="premium-header-icon" style={{ background: '#f5f3ff', color: '#7c3aed', borderColor: '#ddd6fe' }}><FiActivity /></div>
                    <div className="premium-header-text">
                        <h1>Vue d'ensemble de l'activité</h1>
                        <p>Suivi en temps réel du cycle de vie des changements.</p>
                    </div>
                </div>
                <div className="premium-header-actions">
                    <div className="header-date">
                        <FiCalendar style={{ marginRight: '8px' }} />
                        {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                    </div>
                </div>
            </div>

            {/* Support Grid for Stats — Coherent with Global System */}
            <div className="stats-grid">
                <StatCard title="RFC Actives" value={stats.total} icon={<FiFileText />} color="blue" onClick={() => navigate('/manager/rfcs')} />
                <StatCard title="En attente" value={stats.pending} icon={<FiClock />} color="amber" trend={{ value: 'Evaluation', type: 'warning' }} onClick={() => navigate('/manager/rfcs', { state: { filterStatus: 'PRE_APPROUVEE' } })} />
                <StatCard title="RFC Urgentes" value={stats.urgent} icon={<FiAlertCircle />} color="red" trend={{ value: 'Priorité Haute', type: 'danger' }} onClick={() => navigate('/manager/rfcs', { state: { filterType: 'URGENT' } })} />
                <StatCard title="Approuvées" value={stats.approved} icon={<FiCheckCircle />} color="green" trend={{ value: 'Prêt FSC', type: 'success' }} onClick={() => navigate('/manager/changements')} />
            </div>


            <div className="manager-dashboard-grid">
                {/* Recent RFCs Section */}
                <div className="premium-glass-card main-list-card">
                    <div className="card-header-main">
                        <h3 className="card-title"><FiFileText /> Dernières demandes</h3>
                        <button className="btn-view-all" onClick={() => navigate('/manager/rfcs')}>
                            Tout voir <FiArrowRight />
                        </button>
                    </div>
                    <div className="rfc-mini-list-premium">
                        {recentRfcs.map(rfc => (
                            <div key={rfc.id_rfc} className="rfc-item-premium" onClick={() => navigate(`/rfcs/${rfc.id_rfc}`)}>
                                <div className="rfc-item-left">
                                    <div className={`status-dot-indicator ${rfc.statut?.code_statut?.toLowerCase()}`} />
                                    <div className="rfc-text-box">
                                        <span className="rfc-id">#{rfc.code_rfc || rfc.id_rfc?.slice(0,8)}</span>
                                        <h4 className="rfc-title">{rfc.titre_rfc}</h4>
                                        <span className="rfc-subtext">Par {rfc.demandeur?.nom_user} • {new Date(rfc.date_creation).toLocaleDateString()}</span>
                                    </div>
                                </div>
                                <div className={`rfc-status-pill ${rfc.statut?.code_statut?.toLowerCase()}`}>
                                    {rfc.statut?.libelle}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Side Panels */}
                <div className="manager-side-panels">
                    <div className="premium-glass-card cab-panel">
                        <h3 className="card-title">Comité CAB</h3>
                        <div className="cab-preview-premium">
                            <FiUsers className="cab-illustration-icon" />
                            <p>Aucune session CAB planifiée aujourd'hui.</p>
                            <button className="btn-action-primary" onClick={() => navigate('/manager/cab')}>
                                Planifier un comité
                            </button>
                        </div>
                    </div>
                    
                    <div className="premium-glass-card calendar-panel">
                         <div className="panel-header">
                             <h4 className="panel-title">Calendrier FSC</h4>
                             <FiCalendar />
                         </div>
                         <div className="mini-calendar-strip">
                             <div className="calendar-day-item selected">
                                 <span className="day-name">LUN</span>
                                 <span className="day-num">12</span>
                             </div>
                             <div className="calendar-day-item">
                                 <span className="day-name">MAR</span>
                                 <span className="day-num">13</span>
                             </div>
                             <div className="calendar-day-item">
                                 <span className="day-name">MER</span>
                                 <span className="day-num">14</span>
                             </div>
                         </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
