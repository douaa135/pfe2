import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import changeService from '../../services/changeService';
import dashboardService from '../../services/dashboardService';
import { 
    FiRefreshCw, FiTrendingUp, FiActivity, FiXCircle, 
    FiSearch, FiEye, FiClock, FiCheckCircle, FiFileText, FiX, FiInfo, FiEdit3, FiPlus, FiTrash2, FiEdit, FiUser, FiCalendar,
    FiChevronLeft, FiChevronRight, FiChevronsLeft, FiChevronsRight
} from 'react-icons/fi';
import Badge from '../../components/common/Badge';
import InlineEditableBadge from '../../components/common/InlineEditableBadge';
import rfcService from '../../services/rfcService';
import { useSocket } from '../../context/SocketContext';
import api from '../../api/axiosClient';
import Card from '../../components/common/Card';
import ConfirmModal from '../../components/common/ConfirmModal';
import Toast from '../../components/common/Toast';
import { CHANGE_TRANSITIONS, TACHE_TRANSITIONS, CHANGE_STATUS_LABELS, TACHE_STATUS_LABELS } from '../../utils/constants';
import '../changemanager/RfcManagement.css';
import './AdminChangementList.css';

// ── Constantes ───────────────────────────────────────────────
const ITEMS_PER_PAGE = 10;



// ── Styles partagés ──────────────────────────────────────────
const thStyle = {
    padding: '12px 16px',
    fontSize: '0.7rem', fontWeight: 700,
    textTransform: 'uppercase', letterSpacing: '0.07em',
    color: '#64748b', textAlign: 'left', whiteSpace: 'nowrap',
};

const tdStyle = {
    padding: '14px 16px',
    fontSize: '0.875rem',
    color: '#334155',
    verticalAlign: 'middle',
};

// ── Avatar initiales ─────────────────────────────────────────
const AVATAR_COLORS = [
    { bg: '#dbeafe', color: '#1d4ed8' },
    { bg: '#d1fae5', color: '#065f46' },
    { bg: '#fef3c7', color: '#92400e' },
    { bg: '#ede9fe', color: '#5b21b6' },
    { bg: '#fce7f3', color: '#9d174d' },
    { bg: '#e0f2fe', color: '#0369a1' },
];

const Avatar = ({ prenom = '', nom = '' }) => {
    const initiales = `${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase();
    const palette   = AVATAR_COLORS[(prenom.charCodeAt(0) || 0) % AVATAR_COLORS.length];
    return initiales ? (
        <div style={{ width: 34, height: 34, borderRadius: '10px', flexShrink: 0, background: palette.bg, color: palette.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.03em' }}>
            {initiales}
        </div>
    ) : (
        <div style={{ width: 34, height: 34, borderRadius: '10px', flexShrink: 0, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FiUser size={14} color="#94a3b8" />
        </div>
    );
};

// ── Style bouton pagination ───────────────────────────────────
const pageBtnStyle = (disabled) => ({
    padding: '5px 10px', borderRadius: '8px', border: '1.5px solid #e2e8f0',
    background: disabled ? '#f8fafc' : 'white',
    color: disabled ? '#cbd5e1' : '#475569',
    cursor: disabled ? 'not-allowed' : 'pointer',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    transition: 'all 0.15s', fontWeight: '600', fontSize: '0.8rem',
});

// ============================================================
const AdminChangementList = () => {
    const { socket } = useSocket();
    const [changements,    setChangements]    = useState([]);
    const [kpi,            setKpi]            = useState(null);
    const [loading,        setLoading]        = useState(true);
    const [searchTerm,     setSearchTerm]     = useState('');
    const [filterStatut,   setFilterStatut]   = useState('');
    const [filterEnv,      setFilterEnv]      = useState('');
    const [filterType,     setFilterType]     = useState('');
    const [kpiStatutFilter,setKpiStatutFilter]= useState('');
    const [environments,   setEnvironments]   = useState([]);
    const [changeManagers, setChangeManagers] = useState([]);
    const [implementeurs,  setImplementeurs]  = useState([]);
    const [priorities,     setPriorities]     = useState([]);
    const [usersMap,       setUsersMap]       = useState({});
    const [directions,     setDirections]     = useState([]);
    const [filterDirection, setFilterDirection] = useState('');
    const [saving,         setSaving]         = useState(false);

    // ── Pagination ────────────────────────────────────────────
    const [currentPage, setCurrentPage] = useState(1);

    const [showCreateChange, setShowCreateChange] = useState(false);
    const [createForm, setCreateForm] = useState({
        titre: '', description: '', priorite: 'BASSE',
        date_debut_prevue: '', date_fin_prevue: '', id_env: '', id_manager: ''
    });

    const [selectedChangement, setSelectedChangement] = useState(null);
    const [showProcess,        setShowProcess]        = useState(false);
    const [showReportForm,     setShowReportForm]     = useState(false);
    const [reportForm, setReportForm] = useState({ titre_rapport: '', type_rapport: 'Audit', contenu_rapport: '' });
    const [editMode,    setEditMode]    = useState(false);
    const [changeStatuses, setChangeStatuses] = useState([]);
    const [taskStatuses,   setTaskStatuses]   = useState([]);
    const [newStatutId,    setNewStatutId]    = useState('');
    const [editForm, setEditForm] = useState({
        titre: '', description: '', priorite: '', date_debut: '', date_fin: '', environnement: '', id_manager: ''
    });
    const [confirmDel, setConfirmDel] = useState(null);
    const [toast,      setToast]      = useState(null);
    const [showTasksModal,   setShowTasksModal]   = useState(false);
    const [tasksToShow,      setTasksToShow]      = useState([]);
    const [showNewTaskForm,  setShowNewTaskForm]  = useState(false);
    const [newTaskForm, setNewTaskForm] = useState({
        titre_tache: '', description: '', priorite: 'MOYENNE',
        id_user: '', id_statut: '', date_debut_prevue: '', date_fin_prevue: ''
    });

    // Initialization
    useEffect(() => {
        // Data is loaded in the dedicated useEffect below
    }, []);

    const location = useLocation();
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const kpi = params.get('kpi');
        if (kpi) {
            setKpiStatutFilter(kpi);
            if (kpi === 'URGENT') setFilterType('URGENT');
        }
    }, [location.search]);

    useEffect(() => { setCurrentPage(1); }, [searchTerm, filterStatut, filterEnv, filterType, kpiStatutFilter, filterDirection]);

    // ── Handlers modals ───────────────────────────────────────
    const handleOpenProcess = (c) => { setSelectedChangement(c); setNewStatutId(c.statut?.id_statut || ''); setShowProcess(true); };

    const closeModals = () => {
        setShowProcess(false); setSelectedChangement(null); setShowReportForm(false);
        setEditMode(false); setShowCreateChange(false); setShowTasksModal(false); setShowNewTaskForm(false);
    };

    const handleShowTasks = async (changement) => {
        try {
            setSelectedChangement(changement);
            const tasks = await changeService.getTasksByChange(changement.id_changement);
            setTasksToShow(Array.isArray(tasks) ? tasks : []);
            
            // Pré-remplissage de la priorité en fonction du type de changement
            const chType = (changement.rfc?.typeRfc?.type || changement.type || '').toUpperCase();
            let p = 'MOYENNE';
            if (chType === 'URGENT') p = 'CRITIQUE';
            setNewTaskForm({ titre_tache: '', description: '', priorite: p, id_user: '', date_debut_prevue: '' });

            setShowTasksModal(true);
        } catch (err) {
            setToast({ msg: 'Erreur lors du chargement des tâches.', type: 'error' });
        }
    };

    const handleCreateTask = async (e) => {
        e.preventDefault();
        if (!selectedChangement) return;
        setSaving(true);
        try {
            if (!newTaskForm.titre_tache) throw new Error('Le titre est obligatoire.');
            if (!newTaskForm.id_user)     throw new Error('Veuillez sélectionner un utilisateur.');
            await changeService.createTache(selectedChangement.id_changement, {
                titre_tache: newTaskForm.titre_tache.trim(),
                description: newTaskForm.description || '',
                id_user:     newTaskForm.id_user,
                ordre_tache: Number(tasksToShow.length + 1)
            });
            setToast({ msg: 'Tâche créée avec succès !', type: 'success' });
            const tasks = await changeService.getTasksByChange(selectedChangement.id_changement);
            setTasksToShow(Array.isArray(tasks) ? tasks : []);
            setShowNewTaskForm(false);
            setNewTaskForm({ titre_tache: '', description: '', priorite: 'MOYENNE', id_user: '', id_statut: '', date_debut_prevue: '', date_fin_prevue: '' });
            const data = await changeService.getAllChangements({ limit: 1000 });
            const changesWithTasks = await Promise.all(data.map(async (c) => {
                try {
                    const tasks = await changeService.getTasksByChange(c.id_changement);
                    return { ...c, taches: tasks };
                } catch { return c; }
            }));
            setChangements(changesWithTasks);
        } catch (err) {
            setToast({ msg: 'Erreur lors de la création de la tâche.', type: 'error' });
        } finally { setSaving(false); }
    };

    const handleDeleteTask = (idTache) => setConfirmDel({ title: 'Supprimer la tâche', message: 'Êtes-vous sûr de vouloir supprimer cette tâche ?', id: idTache, isTask: true });

    const handleUpdateTaskStatus = async (idTache, idStatut) => {
        try {
            await changeService.updateTacheStatut(idTache, idStatut);
            if (selectedChangement) {
                const tasks = await changeService.getTasksByChange(selectedChangement.id_changement);
                setTasksToShow(Array.isArray(tasks) ? tasks : []);
            }
            // Rafraîchir la liste globale pour mettre à jour le compteur "active"
            const data = await changeService.getAllChangements({ limit: 1000 });
            const changesWithTasks = await Promise.all(data.map(async (c) => {
                try {
                    const tasks = await changeService.getTasksByChange(c.id_changement);
                    return { ...c, taches: tasks };
                } catch { return c; }
            }));
            setChangements(changesWithTasks);
            setToast({ msg: 'Statut de la tâche mis à jour.', type: 'success' });
        } catch (err) {
            setToast({ msg: 'Erreur lors de la mise à jour du statut de la tâche.', type: 'error' });
        }
    };

    const handleDeleteChangement = (id) => setConfirmDel({ title: 'Supprimer le changement', message: 'Êtes-vous sûr de vouloir supprimer ce changement ?', id, isTask: false });

    const confirmDelete = async () => {
        if (!confirmDel) return;
        const { id, isTask } = confirmDel;
        setSaving(true);
        try {
            if (isTask) {
                await changeService.deleteTache(id);
                setToast({ msg: 'Tâche supprimée !', type: 'error' });
                setTasksToShow(prev => prev.filter(t => t.id_tache !== id));
            } else {
                await changeService.deleteChangement(id);
                setToast({ msg: 'Changement supprimé !', type: 'error' });
            }
            const data = await changeService.getAllChangements({ limit: 1000 });
            const changesWithTasks = await Promise.all(data.map(async (c) => {
                try {
                    const tasks = await changeService.getTasksByChange(c.id_changement);
                    return { ...c, taches: tasks };
                } catch { return c; }
            }));
            setChangements(changesWithTasks);
        } catch (err) {
            setToast({ msg: err?.response?.data?.message || err.message || 'Impossible de supprimer.', type: 'error' });
        } finally { setSaving(false); setConfirmDel(null); }
    };

    const handleOpenEditDirectly = (c) => {
        setSelectedChangement(c);
        setNewStatutId(c.statut?.id_statut || '');
        const fmt = (iso) => { if (!iso) return ''; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
        setEditForm({
            titre:        c.rfc?.titre_rfc || c.planChangement?.titre_plan || '',
            description:  c.planChangement?.etapes_plan || c.rfc?.description || '',
            priorite:     c.rfc?.urgence ? 'HAUTE' : (c.priorite || 'BASSE'),
            date_debut:   fmt(c.date_debut),
            date_fin:     fmt(c.date_fin_prevu),
            environnement:c.environnement?.id_env || c.id_env || '',
            id_manager:   c.implementeur?.id_user || c.id_user || ''
        });
        setEditMode(true);
        setShowProcess(true);
    };

    const handleSaveEdit = async () => {
        if (!selectedChangement) return;
        setSaving(true);
        try {
            await changeService.updateChangement(selectedChangement.id_changement, {
                date_debut:      editForm.date_debut || null,
                date_fin_prevue: editForm.date_fin   || null,
                id_env:          editForm.environnement || undefined,
                id_user:         editForm.id_manager    || undefined,
                priorite:        editForm.priorite,
                plan_changement: { titre_plan: editForm.titre || 'Changement Standard', etapes_plan: editForm.description || '' }
            });
            if (newStatutId && String(newStatutId) !== String(selectedChangement.statut?.id_statut)) {
                await changeService.updateChangementStatus(selectedChangement.id_changement, newStatutId);
            }
            const updated = await changeService.getAllChangements();
            setChangements(updated);
            setEditMode(false); setShowProcess(false);
            setToast({ msg: 'Changement modifié avec succès !', type: 'success' });
        } catch (error) {
            setToast({ msg: error.message || 'Erreur lors de la sauvegarde.', type: 'error' });
        } finally { setSaving(false); }
    };

    const handleCreateChangement = async (e) => {
        e.preventDefault();
        if (!createForm.id_env) return setToast({ msg: 'Veuillez sélectionner un environnement.', type: 'error' });
        setSaving(true);
        try {
            const newC = await changeService.createChangement({ id_env: createForm.id_env, date_debut: createForm.date_debut_prevue || null, date_fin_prevu: createForm.date_fin_prevue || null });
            if (!newC?.id_changement) throw new Error('Impossible de mettre à jour le plan.');
            await changeService.updateChangement(newC.id_changement, { plan_changement: { titre_plan: createForm.titre || 'Changement Standard', etapes_plan: createForm.description || '' } });
            const updated = await changeService.getAllChangements();
            setChangements(updated);
            setToast({ msg: 'Changement créé avec succès !', type: 'success' });
            setShowCreateChange(false);
            setCreateForm({ titre: '', description: '', priorite: 'BASSE', date_debut_prevue: '', date_fin_prevue: '', id_env: '', id_manager: '' });
        } catch (err) {
            setToast({ msg: err.message || 'Erreur lors de la création.', type: 'error' });
        } finally { setSaving(false); }
    };

    const handleCreateReport = async () => {
        if (!reportForm.titre_rapport || !reportForm.contenu_rapport)
            return setToast({ msg: 'Le titre et le contenu sont obligatoires.', type: 'error' });
        try {
            await api.post(`/changements/${selectedChangement.id_changement}/rapports`, reportForm);
            setToast({ msg: 'Rapport enregistré avec succès !', type: 'success' });
            setShowReportForm(false);
            setReportForm({ titre_rapport: '', type_rapport: 'Audit', contenu_rapport: '' });
        } catch (e) {
            setToast({ msg: 'Erreur lors de la génération du rapport.', type: 'error' });
        }
    };

    // ── Load data ─────────────────────────────────────────────
    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const [kpiRes, changesData, statusesRes, envsRes, taskStatRes, prioritiesRes] = await Promise.all([
                    dashboardService.getKpiChangements().catch(() => null),
                    changeService.getAllChangements().catch(() => []),
                    api.get('/statuts?contexte=CHANGEMENT').catch(() => null),
                    api.get('/environnements').catch(() => null),
                    api.get('/statuts?contexte=TACHE').catch(() => null),
                    api.get('/priorites').catch(() => null)
                ]);
                const kpiData = kpiRes?.data || kpiRes || null;
                setKpi(kpiData || { total: 0, en_cours: 0, taux_reussite: '0%', echecs: 0 });

                // Robust extraction of changes
                const rawChanges = changesData?.changements || changesData?.data?.changements || changesData?.data || (Array.isArray(changesData) ? changesData : []);
                const changesArray = Array.isArray(rawChanges) ? rawChanges : [];
                
                // Charger les tâches pour chaque changement pour avoir le décompte actif cohérent
                const changesWithTasks = await Promise.all(changesArray.map(async (c) => {
                    try {
                        const tasks = await changeService.getTasksByChange(c.id_changement);
                        return { ...c, taches: tasks };
                    } catch { return c; }
                }));
                setChangements(changesWithTasks);

                const statusesData = statusesRes?.data?.statuts || statusesRes?.data || statusesRes || [];
                setChangeStatuses(Array.isArray(statusesData) ? statusesData : []);
                const envsData = envsRes?.data?.environnements || envsRes?.data || envsRes || [];
                setEnvironments(Array.isArray(envsData) ? envsData : []);
                setTaskStatuses(Array.isArray(taskStatRes?.data?.statuts || taskStatRes?.data || taskStatRes) ? (taskStatRes?.data?.statuts || taskStatRes?.data || taskStatRes) : []);
                setPriorities(Array.isArray(prioritiesRes?.data?.priorites || prioritiesRes?.data || prioritiesRes) ? (prioritiesRes?.data?.priorites || prioritiesRes?.data || prioritiesRes) : []);
                const cmRes  = await api.get('/users?nom_role=CHANGE_MANAGER').catch(() => null);
                const impRes = await api.get('/users?nom_role=IMPLEMENTEUR').catch(() => null);
                setChangeManagers(Array.isArray(cmRes?.data?.data  || cmRes?.data)  ? (cmRes?.data?.data  || cmRes?.data)  : []);
                setImplementeurs( Array.isArray(impRes?.data?.data || impRes?.data) ? (impRes?.data?.data || impRes?.data) : []);
                
                // Fetch all users to have a fallback for direction mapping
                const allUsersRes = await api.get('/users?limit=1000').catch(() => null);
                const allUsers = allUsersRes?.data?.data || allUsersRes?.data || [];
                const uMap = {};
                if (Array.isArray(allUsers)) {
                    allUsers.forEach(u => {
                        uMap[u.id_user] = u.direction?.nom_direction;
                    });
                }
                setUsersMap(uMap);
                
                const dirsRes = await api.get('/directions').catch(() => null);
                setDirections(Array.isArray(dirsRes?.data?.directions || dirsRes?.data) ? (dirsRes?.data?.directions || dirsRes?.data) : []);
            } catch (err) {
                console.warn('Mode secours activé');
            } finally { setLoading(false); }
        };
        loadData();
        if (!socket) return;
        const handleWs = () => loadData();
        socket.on('changement:update', handleWs);
        socket.on('rfc:update', handleWs);
        return () => { socket.off('changement:update', handleWs); socket.off('rfc:update', handleWs); };
    }, [socket]);

    // ── Helpers ───────────────────────────────────────────────
    const getStatusColor = (code) => {
        const s = (code || '').toUpperCase();
        if (s.includes('REUSSI') || s.includes('TERMINE') || s.includes('APPROUV') || s.includes('IMPLEMENTE') || s.includes('TESTE') || s === 'CLOTUREE') return 'success';
        if (s.includes('REJET')  || s.includes('ECHEC')   || s.includes('ANNULE'))  return 'danger';
        if (s.includes('PLANIF') || s.includes('COURS')   || s.includes('ATTENTE') || s.includes('SOUMIS')) return 'warning';
        if (s.includes('EVALU'))  return 'primary';
        return 'default';
    };

    const uniqueStatuts = Array.isArray(changeStatuses) ? [...changeStatuses].sort((a, b) => {
        const order = ['SOUMIS', 'PLANIFIE', 'EN_COURS', 'TERMINE', 'REUSSI', 'ECHEC', 'ANNULE'];
        return (order.indexOf(a?.code_statut) === -1 ? 99 : order.indexOf(a?.code_statut)) - (order.indexOf(b?.code_statut) === -1 ? 99 : order.indexOf(b?.code_statut));
    }) : [];

    const uniqueTypes = ['STANDARD', 'NORMAL', 'URGENT'];

    // ── Filtre ────────────────────────────────────────────────
    const filtered = Array.isArray(changements) ? changements.filter(c => {
        if (!c) return false;
        const q = (searchTerm || '').toLowerCase();
        const matchSearch = (c.code_changement?.toLowerCase() || '').includes(q) || (c.titre?.toLowerCase() || '').includes(q) || (c.rfc?.titre_rfc?.toLowerCase() || '').includes(q) || (c.environnement?.nom_env?.toLowerCase() || '').includes(q);
        const activeStatut = filterStatut || kpiStatutFilter;
        const isUrgent = (c.rfc?.typeRfc?.type || 'STANDARD').toUpperCase().includes('URGENT') || 
                        (c.type || '').toUpperCase().includes('URGENT') || 
                        c.rfc?.urgence === true || c.rfc?.urgence === 1 || String(c.rfc?.urgence) === 'true' ||
                        ['HAUTE', 'CRITIQUE', 'P0', 'P1', 'P4', 'P5', 'URGENT'].includes((c.priorite || '').toUpperCase()) ||
                        ['HAUTE', 'CRITIQUE', 'P0', 'P1', 'P4', 'P5', 'URGENT'].includes((c.rfc?.priorite?.code_priorite || c.rfc?.id_priorite || '').toUpperCase());

        let matchStatut = true;
        if (activeStatut === 'URGENT') {
            matchStatut = isUrgent;
        } else if (activeStatut) {
            matchStatut = c.statut?.code_statut === activeStatut;
        }

        const matchEnv     = filterEnv  ? c.environnement?.nom_env === filterEnv : true;
        const matchType    = filterType 
            ? (filterType.toUpperCase() === 'URGENT' ? isUrgent : (c.rfc?.typeRfc?.type || 'STANDARD').toUpperCase() === filterType.toUpperCase())
            : true;
        const matchDir = filterDirection 
            ? (c.rfc?.demandeur?.direction?.nom_direction === filterDirection || usersMap[c.rfc?.id_user] === filterDirection || usersMap[c.id_user] === filterDirection)
            : true;
        return matchSearch && matchStatut && matchEnv && matchType && matchDir && !['CLOTUREE', 'CLOTURE', 'IMPLEMENTE', 'TERMINEE', 'REUSSI', 'ECHEC', 'ANNULEE', 'REJETEE'].includes(c.statut?.code_statut);
    }) : [];

    // ── Pagination ────────────────────────────────────────────
    const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
    const safePage   = Math.min(currentPage, totalPages);
    const paginated  = filtered.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE);

    const getPageNumbers = () => {
        const pages = [];
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || Math.abs(i - safePage) <= 1) pages.push(i);
            else if (pages[pages.length - 1] !== '...') pages.push('...');
        }
        return pages;
    };

    // ── Render ────────────────────────────────────────────────
    return (
        <div className="rfc-mgr-page">
            <style>{`.page-btn:hover:not(:disabled){border-color:#7c3aed!important;color:#7c3aed!important;background:#f5f3ff!important}`}</style>

            {/* HEADER ─────────────────────────────────────── */}
            <div className="premium-header-card">
                <div className="premium-header-left">
                    <div className="premium-header-icon" style={{ background: '#f5f3ff', color: '#7c3aed', borderColor: '#ddd6fe' }}><FiRefreshCw /></div>
                    <div className="premium-header-text">
                        <h1>Gestion des Changements</h1>
                        <p>Configurez le flux des changements et supervisez l'état global du système ITIL</p>
                    </div>
                </div>
                <div className="premium-header-actions">
                    <button className="btn-create-premium" onClick={() => window.location.reload()} style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}>
                        <FiRefreshCw /> Actualiser
                    </button>
                    <button onClick={() => setShowCreateChange(true)} className="btn-create-premium"><FiPlus /> Nouveau Changement</button>
                </div>
            </div>

            {/* KPI Row Removed as requested */}

            {/* TOOLBAR ────────────────────────────────────── */}
            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', alignItems: 'center', flexWrap: 'nowrap', overflowX: 'auto', paddingBottom: '5px' }}>
                <div style={{ position: 'relative', flex: '1 1 300px', minWidth: '200px' }}>
                    <FiSearch size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input type="text" placeholder="Rechercher par code, titre..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                        style={{ width: '100%', padding: '0.6rem 0.9rem 0.6rem 2.4rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '0.9rem', boxSizing: 'border-box' }} />
                </div>
                {[
                    { value: filterStatut,  onChange: e => { setFilterStatut(e.target.value); setKpiStatutFilter(''); }, options: uniqueStatuts.map(s => ({ v: s?.code_statut, l: s?.libelle || 'Inconnu' })), placeholder: 'Tous les statuts' },
                    { value: filterType,    onChange: e => setFilterType(e.target.value),    options: uniqueTypes.map(t => ({ v: t, l: t })), placeholder: 'Tous les types' },
                    { value: filterEnv,     onChange: e => setFilterEnv(e.target.value),     options: environments.map(env => ({ v: env?.nom_env, l: env?.nom_env })), placeholder: 'Environnements' },
                    { value: filterDirection, onChange: e => setFilterDirection(e.target.value), options: directions.map(d => ({ v: d.nom_direction, l: d.nom_direction })), placeholder: 'Toutes les directions' },
                ].map((sel, i) => (
                    <select key={i} value={sel.value} onChange={sel.onChange}
                        style={{ padding: '0.6rem 2.2rem 0.6rem 1rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '0.875rem', background: '#f8fafc', cursor: 'pointer', fontWeight: '500', minWidth: '160px', appearance: 'none', WebkitAppearance: 'none', backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center' }}>
                        <option value="">{sel.placeholder}</option>
                        {sel.options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                    </select>
                ))}
                {(searchTerm || filterStatut || filterType || filterEnv || kpiStatutFilter || filterDirection) && (
                    <button onClick={() => { setSearchTerm(''); setFilterStatut(''); setFilterType(''); setFilterEnv(''); setKpiStatutFilter(''); setFilterDirection(''); }}
                        style={{ padding: '0.6rem 1rem', borderRadius: '10px', border: '1px solid #7c3aed', fontSize: '0.875rem', background: '#f5f3ff', color: '#7c3aed', cursor: 'pointer', fontWeight: '600', whiteSpace: 'nowrap' }}>
                        Réinitialiser
                    </button>
                )}
            </div>

            {/* TABLE ──────────────────────────────────────── */}
            <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', minWidth: '1100px', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                <th className="sticky-col-first" style={{ position: 'sticky', left: 0, zIndex: 3, background: '#f8fafc', padding: '12px 16px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748b', textAlign: 'left', whiteSpace: 'nowrap', borderRight: '1px solid #e2e8f0' }}>Changement & Code</th>
                                <th style={thStyle}>RFC Liée & Code</th>
                                <th style={thStyle}>Demandeur</th>
                                <th style={thStyle}>Direction</th>
                                <th style={thStyle}>Responsable</th>
                                <th style={thStyle}>Type</th>
                                <th style={thStyle}>Priorité</th>
                                <th style={thStyle}>Score Risque</th>
                                <th style={thStyle}>Environnement</th>
                                <th style={{ ...thStyle, textAlign: 'center' }}>Statut</th>
                                <th style={{ ...thStyle, textAlign: 'center' }}>Tâches</th>
                                <th className="sticky-col-last" style={{ position: 'sticky', right: 0, zIndex: 3, background: '#f8fafc', padding: '12px 16px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748b', textAlign: 'right', whiteSpace: 'nowrap', borderLeft: '1px solid #e2e8f0' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={11} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>Chargement...</td></tr>
                            ) : paginated.length === 0 ? (
                                <tr>
                                    <td colSpan={11} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                                        <FiFileText size={40} style={{ display: 'block', margin: '0 auto 1rem', opacity: 0.3 }} />
                                        Aucun changement trouvé.
                                    </td>
                                </tr>
                            ) : paginated.map((c) => (
                                <tr key={c.id_changement} onClick={() => handleOpenProcess(c)}
                                    style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer', background: '#ffffff', transition: 'background 0.15s' }}
                                    onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                    onMouseLeave={e => e.currentTarget.style.background = '#ffffff'}>

                                    {/* 1. Titre + Code */}
                                    <td className="sticky-col-first" style={{ position: 'sticky', left: 0, zIndex: 2, background: 'inherit', padding: '14px 16px', borderRight: '1px solid #f1f5f9' }}>
                                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.82rem', maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '3px' }} title={c.planChangement?.titre_plan || 'Changement Standard'}>
                                            {c.planChangement?.titre_plan || 'Changement Standard'}
                                        </div>
                                        <div style={{ fontSize: '0.72rem', color: '#3b82f6', fontWeight: 600 }}>#{c.code_changement}</div>
                                    </td>

                                    {/* RFC Liée */}
                                    <td style={tdStyle}>
                                        {c.rfc ? (
                                            <>
                                                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.82rem', maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '3px' }} title={c.rfc.titre_rfc}>
                                                    {c.rfc.titre_rfc}
                                                </div>
                                                <div style={{ fontSize: '0.72rem', color: '#6366f1', fontWeight: 600 }}>#{c.rfc.code_rfc}</div>
                                            </>
                                        ) : (
                                            <span style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: '0.8rem' }}>Aucune RFC liée</span>
                                        )}
                                    </td>

                                    {/* 2. Demandeur */}
                                    <td style={tdStyle}>
                                        {(() => {
                                            const prenom = c.rfc ? (c.rfc.demandeur?.prenom_user || '') : (c.changeManager?.prenom_user || '');
                                            const nom    = c.rfc ? (c.rfc.demandeur?.nom_user    || '') : (c.changeManager?.nom_user    || '');
                                            return (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    <Avatar prenom={prenom} nom={nom} />
                                                    <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1e293b' }}>{`${prenom || '—'} ${nom}`.trim()}</span>
                                                </div>
                                            );
                                        })()}
                                    </td>

                                    {/* Direction (Changement) */}
                                    <td style={tdStyle}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, background: '#f5f3ff', color: '#7c3aed', border: '1px solid #ddd6fe' }}>
                                                {c.rfc?.demandeur?.direction?.nom_direction || usersMap[c.rfc?.id_user] || usersMap[c.id_user] || '—'}
                                            </span>
                                        </div>
                                    </td>

                                    {/* 3. Responsable */}
                                    <td style={tdStyle}>
                                        {(() => {
                                            const prenom = c.changeManager?.prenom_user || '';
                                            const nom    = c.changeManager?.nom_user    || '';
                                            return (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    <Avatar prenom={prenom} nom={nom} />
                                                    <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1e293b' }}>{`${prenom || '—'} ${nom}`.trim() || 'Non assigné'}</span>
                                                </div>
                                            );
                                        })()}
                                    </td>

                                    {/* 4. Type */}
                                    <td style={tdStyle}>
                                        {(() => {
                                            const type = (c.rfc?.typeRfc?.type || c.type || 'STANDARD').toUpperCase();
                                            const colors = { URGENT: { bg: '#fef2f2', color: '#ef4444', border: '#fee2e2' }, NORMAL: { bg: '#eff6ff', color: '#3b82f6', border: '#dbeafe' }, STANDARD: { bg: '#f8fafc', color: '#64748b', border: '#e2e8f0' } };
                                            const s = colors[type] || colors.STANDARD;
                                            return <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, background: s.bg, color: s.color, border: `1px solid ${s.border}`, whiteSpace: 'nowrap' }}>{type}</span>;
                                        })()}
                                    </td>

                                    {/* 5. Priorité */}
                                    <td style={tdStyle}>
                                        {(() => {
                                            const prio = c.priorite || (c.rfc?.typeRfc?.type === 'URGENT' ? 'HAUTE' : c.rfc?.typeRfc?.type === 'NORMAL' ? 'MOYENNE' : 'BASSE');
                                            const colors = { CRITIQUE: { bg: '#fef2f2', color: '#ef4444', border: '#fee2e2' }, HAUTE: { bg: '#fff7ed', color: '#f97316', border: '#ffedd5' }, MOYENNE: { bg: '#fefce8', color: '#ca8a04', border: '#fef9c3' }, BASSE: { bg: '#f0fdf4', color: '#22c55e', border: '#dcfce7' } };
                                            const s = colors[prio] || { bg: '#f8fafc', color: '#64748b', border: '#e2e8f0' };
                                            return <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, background: s.bg, color: s.color, border: `1px solid ${s.border}`, whiteSpace: 'nowrap' }}>{prio}</span>;
                                        })()}
                                    </td>

                                    {/* 5. Score Risque */}
                                    <td style={tdStyle}>
                                        <Badge variant={c.rfc?.evaluationRisque?.score_risque > 15 ? 'danger' : c.rfc?.evaluationRisque?.score_risque > 8 ? 'warning' : 'success'}>
                                            {c.rfc?.evaluationRisque?.score_risque || '—'}
                                        </Badge>
                                    </td>

                                    {/* 6. Environnement */}
                                    <td style={tdStyle}>
                                        <span style={{ display: 'inline-flex', alignItems: 'center', padding: '3px 10px', borderRadius: '20px', background: '#f0f9ff', border: '1px solid #bae6fd', fontSize: '0.72rem', color: '#0369a1', fontWeight: 600 }}>
                                            {c.environnement?.nom_env || 'N/A'}
                                        </span>
                                    </td>

                                    {/* 7. Statut */}
                                    <td style={{ ...tdStyle, textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                                        <InlineEditableBadge
                                            currentValue={changeStatuses.find(s => s.code_statut === c.statut?.code_statut)?.id_statut || c.statut?.id_statut || ''}
                                            label={CHANGE_STATUS_LABELS[c.statut?.code_statut] || c.statut?.libelle || 'N/A'}
                                            currentCode={c.statut?.code_statut}
                                            options={uniqueStatuts.map(s => ({ value: s.id_statut, label: CHANGE_STATUS_LABELS[s.code_statut] || s.libelle, code: s.code_statut }))}
                                            allowedCodes={CHANGE_TRANSITIONS[c.statut?.code_statut] || []}
                                            getVariant={(val) => { const s = uniqueStatuts.find(st => st.id_statut == val); return s ? getStatusColor(s.code_statut) : 'default'; }}
                                            onUpdate={async (newId) => {
                                                try {
                                                    await changeService.updateChangementStatus(c.id_changement, newId, '');
                                                    const updated = await changeService.getAllChangements();
                                                    setChangements(updated);
                                                } catch (err) {
                                                    setToast({ msg: err?.response?.data?.message || err?.message || 'Erreur.', type: 'error' });
                                                }
                                            }}
                                            isEditable={!['CLOTUREE'].includes(c.statut?.code_statut)}
                                            dropdownPosition="down"
                                        />
                                    </td>

                                    <td style={{ ...tdStyle, textAlign: 'center' }} onClick={e => { e.stopPropagation(); handleShowTasks(c); }}>
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 10px', borderRadius: '20px', cursor: 'pointer', background: '#eff6ff', border: '1px solid #bfdbfe', fontSize: '0.75rem', fontWeight: 600, color: '#3b82f6', whiteSpace: 'nowrap', textDecoration: 'underline', textUnderlineOffset: '2px' }}>
                                            {(c.taches || []).filter(t => !['TERMINEE', 'CLOTUREE', 'SUCCES', 'ANNULEE', 'REJETEE'].includes(t.statut?.code_statut || t.statut)).length} active{(c.taches || []).filter(t => !['TERMINEE', 'CLOTUREE', 'SUCCES', 'ANNULEE', 'REJETEE'].includes(t.statut?.code_statut || t.statut)).length !== 1 ? 's' : ''}
                                        </span>
                                    </td>

                                    {/* 9. Actions */}
                                    <td className="sticky-col-last" style={{ position: 'sticky', right: 0, zIndex: 2, background: 'inherit', padding: '14px 16px', borderLeft: '1px solid #f1f5f9' }} onClick={e => e.stopPropagation()}>
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '6px' }}>
                                            <button onClick={e => { e.stopPropagation(); handleOpenEditDirectly(c); }} title="Modifier"
                                                style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', color: '#3b82f6', border: 'none', borderRadius: '8px', cursor: 'pointer', transition: 'background 0.15s' }}
                                                onMouseEnter={e => e.currentTarget.style.background = '#dbeafe'} onMouseLeave={e => e.currentTarget.style.background = '#f1f5f9'}>
                                                <FiEdit size={15} />
                                            </button>
                                            <button onClick={e => { e.stopPropagation(); handleDeleteChangement(c.id_changement); }} title="Supprimer"
                                                style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fef2f2', color: '#ef4444', border: 'none', borderRadius: '8px', cursor: 'pointer', transition: 'background 0.15s' }}
                                                onMouseEnter={e => e.currentTarget.style.background = '#fee2e2'} onMouseLeave={e => e.currentTarget.style.background = '#fef2f2'}>
                                                <FiTrash2 size={15} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* ── Footer pagination ─────────────────── */}
                <div style={{ padding: '0.75rem 1.25rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        {filtered.length === 0 ? '0 résultat' : (
                            <><strong style={{ color: '#475569' }}>{(safePage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(safePage * ITEMS_PER_PAGE, filtered.length)}</strong> sur <strong style={{ color: '#475569' }}>{filtered.length}</strong>{filtered.length !== changements.length && <span style={{ color: '#94a3b8' }}> (filtré · {changements.length} au total)</span>}</>
                        )}
                    </span>

                    {totalPages > 1 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <button className="page-btn" disabled={safePage === 1} onClick={() => setCurrentPage(1)} style={pageBtnStyle(safePage === 1)}><FiChevronsLeft size={14} /></button>
                            <button className="page-btn" disabled={safePage === 1} onClick={() => setCurrentPage(p => p - 1)} style={pageBtnStyle(safePage === 1)}><FiChevronLeft size={14} /></button>
                            {getPageNumbers().map((p, idx) =>
                                p === '...'
                                    ? <span key={`d${idx}`} style={{ padding: '0 6px', color: '#94a3b8', fontSize: '0.85rem' }}>…</span>
                                    : <button key={p} className="page-btn" onClick={() => setCurrentPage(p)} style={{ ...pageBtnStyle(false), border: `1.5px solid ${p === safePage ? '#7c3aed' : '#e2e8f0'}`, background: p === safePage ? '#7c3aed' : 'white', color: p === safePage ? 'white' : '#475569', fontWeight: p === safePage ? '700' : '500', minWidth: '34px' }}>{p}</button>
                            )}
                            <button className="page-btn" disabled={safePage === totalPages} onClick={() => setCurrentPage(p => p + 1)} style={pageBtnStyle(safePage === totalPages)}><FiChevronRight size={14} /></button>
                            <button className="page-btn" disabled={safePage === totalPages} onClick={() => setCurrentPage(totalPages)} style={pageBtnStyle(safePage === totalPages)}><FiChevronsRight size={14} /></button>
                        </div>
                    )}
                </div>
            </div>

            {/* ── MODAL TRAITEMENT ──────────────────────── */}
            {showProcess && selectedChangement && (
                <div className="modal-backdrop" onClick={closeModals}>
                    <div className="modal-box glass-card" style={{ maxWidth: '700px', width: '100%', maxHeight: '90vh', overflowY: 'auto', background: '#f0f9ff', border: '1px solid #003366' }} onClick={e => e.stopPropagation()}>
                        <div className="modal-top-rfc-style" style={{ background: '#003366', borderBottom: '1px solid #002855', padding: '1.5rem 2rem' }}>
                            <div className="rfc-style-icon-wrapper" style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#ffffff', borderColor: 'rgba(255, 255, 255, 0.2)' }}><FiRefreshCw /></div>
                            <div className="rfc-style-header-text">
                                <h2 style={{ color: '#ffffff' }}>Détails du Changement</h2>
                                <div className="rfc-style-subtitle" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>#{selectedChangement.code_changement} — {selectedChangement.rfc?.titre_rfc || selectedChangement.planChangement?.titre_plan || 'Changement Standard'}</div>
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                <button onClick={() => { setSelectedChangement(selectedChangement); handleOpenEditDirectly(selectedChangement); }} className="acl-modal-btn edit" style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#ffffff', border: '1px solid rgba(255, 255, 255, 0.2)' }}><FiEdit3 /> Modifier</button>
                                <button onClick={() => setShowReportForm(!showReportForm)} className="acl-modal-btn report" style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#ffffff', border: '1px solid rgba(255, 255, 255, 0.2)' }}><FiFileText /> Rapport</button>
                                <button onClick={closeModals} className="close-btn-rfc-style" style={{ color: '#ffffff' }}><FiX size={24} /></button>
                            </div>
                        </div>
                        <div className="modal-body acl-modal-body">
                            {showReportForm && (
                                <div className="acl-panel acl-panel-report">
                                    <h4 className="acl-panel-title report"><FiFileText /> Nouveau Rapport</h4>
                                    <div className="acl-stack">
                                        <div className="acl-grid-2-1">
                                            <div><label className="acl-label-xs report">Titre</label><input type="text" value={reportForm.titre_rapport} onChange={e => setReportForm({ ...reportForm, titre_rapport: e.target.value })} className="acl-input-report" placeholder="Ex: Rapport d'implémentation..." /></div>
                                            <div><label className="acl-label-xs report">Type</label><select value={reportForm.type_rapport} onChange={e => setReportForm({ ...reportForm, type_rapport: e.target.value })} className="acl-input-report acl-bg-white"><option value="Audit">Audit</option><option value="Risque">Analyse de Risque</option><option value="Post-Incident">Post-Incident</option><option value="PIR">PIR</option></select></div>
                                        </div>
                                        <div><label className="acl-label-xs report">Contenu</label><textarea value={reportForm.contenu_rapport} onChange={e => setReportForm({ ...reportForm, contenu_rapport: e.target.value })} className="acl-input-report acl-textarea-report" placeholder="Rédigez le contenu..." /></div>
                                        <div className="acl-actions-end">
                                            <button onClick={() => setShowReportForm(false)} className="acl-link-btn report">Annuler</button>
                                            <button onClick={handleCreateReport} className="acl-solid-btn report">Enregistrer</button>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {editMode && (
                                <div style={{ background: '#f0f9ff', padding: '1.5rem', borderRadius: '12px', border: '1px solid #bae6fd', marginBottom: '1.5rem' }}>
                                    <h4 style={{ margin: '0 0 1rem 0', color: '#0369a1', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><FiEdit3 /> Modifier le Changement</h4>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                            <div><label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Titre</label><input type="text" value={editForm.titre} onChange={e => setEditForm({ ...editForm, titre: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none' }} /></div>
                                            <div><label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Priorité</label><select value={editForm.priorite} onChange={e => setEditForm({ ...editForm, priorite: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none', background: 'white' }}><option value="">Sélectionner...</option><option value="BASSE">Basse</option><option value="MOYENNE">Moyenne</option><option value="HAUTE">Haute</option><option value="CRITIQUE">Critique</option></select></div>
                                        </div>
                                        <div><label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Description</label><textarea value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none', minHeight: '80px' }} /></div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                            <div><label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Date début</label><input type="datetime-local" value={editForm.date_debut} onChange={e => setEditForm({ ...editForm, date_debut: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none' }} /></div>
                                            <div><label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Date fin</label><input type="datetime-local" value={editForm.date_fin} onChange={e => setEditForm({ ...editForm, date_fin: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none' }} /></div>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                            <div><label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Environnement</label><select value={editForm.environnement} onChange={e => setEditForm({ ...editForm, environnement: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none', background: 'white' }}><option value="">Sélectionner...</option>{environments.map(env => <option key={env.id_env} value={env.id_env}>{env.nom_env}</option>)}</select></div>
                                            <div><label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Statut</label><select value={newStatutId} onChange={e => setNewStatutId(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none', background: 'white' }}>{uniqueStatuts.map(s => <option key={s?.id_statut} value={s?.id_statut}>{s?.libelle}</option>)}</select></div>
                                        </div>
                                        <div><label style={{ display: 'block', fontSize: '0.7rem', color: '#0369a1', fontWeight: '600', marginBottom: '0.4rem' }}>Change Manager</label><select value={editForm.id_manager} onChange={e => setEditForm({ ...editForm, id_manager: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none', background: 'white' }}><option value="">Sélectionner...</option>{changeManagers.map(m => <option key={m?.id_user} value={m?.id_user}>{m?.prenom_user} {m?.nom_user}</option>)}</select></div>
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                                            <button onClick={() => setEditMode(false)} style={{ background: 'transparent', border: 'none', color: '#0369a1', cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem' }}>Annuler</button>
                                            <button onClick={handleSaveEdit} style={{ background: '#0ea5e9', color: 'white', border: 'none', borderRadius: '8px', padding: '0.5rem 1rem', cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem' }}>Enregistrer</button>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                {[
                                    { label: 'Environnement', value: selectedChangement.environnement?.nom_env || 'N/A' },
                                    { label: 'Date de création', value: new Date(selectedChangement.date_creation).toLocaleDateString() },
                                    { label: 'Change Manager', value: selectedChangement.changeManager ? `${selectedChangement.changeManager.prenom_user || ''} ${selectedChangement.changeManager.nom_user || ''}`.trim() : 'Non assigné' },
                                    { label: 'Lié à la RFC', value: selectedChangement.rfc ? `#${selectedChangement.rfc.code_rfc}` : 'Non lié', blue: !!selectedChangement.rfc },
                                ].map((item, i) => (
                                    <div key={i}>
                                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>{item.label}</label>
                                        <p style={{ fontSize: '0.95rem', color: item.blue ? '#3b82f6' : '#0f172a', fontWeight: '600', margin: '0.25rem 0' }}>{item.value}</p>
                                    </div>
                                ))}
                                <div>
                                    <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Statut</label>
                                    <p style={{ margin: '0.25rem 0' }}><span className={`status-badge status-${getStatusColor(selectedChangement.statut?.code_statut)}`}>{selectedChangement.statut?.libelle || 'Inconnu'}</span></p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ── MODAL CRÉATION ────────────────────────── */}
            {showCreateChange && (
                <div className="modal-backdrop" onClick={closeModals}>
                    <div className="modal-box glass-card" style={{ maxWidth: '600px', width: '100%', maxHeight: '90vh', overflowY: 'auto', background: '#f0f9ff', border: '1px solid #003366' }} onClick={e => e.stopPropagation()}>
                        <div className="modal-top" style={{ background: '#003366', borderBottom: '1px solid #002855', padding: '1.5rem 2rem', borderTopLeftRadius: '24px', borderTopRightRadius: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <FiPlus style={{ color: '#ffffff', fontSize: '1.5rem' }} />
                                <h2 style={{ color: 'white', margin: 0, fontSize: '1.25rem' }}>Nouveau Changement</h2>
                            </div>
                            <button onClick={closeModals} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}><FiX size={24} /></button>
                        </div>
                        <form onSubmit={handleCreateChangement} className="acl-form-col">
                            <div className="modal-body acl-modal-body">
                                <div className="acl-stack-lg">
                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#1e293b', marginBottom: '0.5rem' }}>Titre du changement <span style={{ color: '#ef4444' }}>*</span></label>
                                        <input type="text" value={createForm.titre} onChange={e => setCreateForm({ ...createForm, titre: e.target.value })} style={{ width: '100%', padding: '0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none' }} placeholder="Ex: Déploiement de la mise à jour..." required />
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#1e293b', marginBottom: '0.5rem' }}>Priorité</label>
                                            <select value={createForm.priorite} onChange={e => setCreateForm({ ...createForm, priorite: e.target.value })} style={{ width: '100%', padding: '0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none', background: 'white' }}>
                                                <option value="BASSE">Basse</option><option value="MOYENNE">Moyenne</option><option value="HAUTE">Haute</option><option value="CRITIQUE">Critique</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#1e293b', marginBottom: '0.5rem' }}>Environnement <span style={{ color: '#ef4444' }}>*</span></label>
                                            <select value={createForm.id_env} onChange={e => setCreateForm({ ...createForm, id_env: e.target.value })} style={{ width: '100%', padding: '0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none', background: 'white' }} required>
                                                <option value="">Sélectionner...</option>
                                                {environments.map(env => <option key={env.id_env} value={env.id_env}>{env.nom_env}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                        <div><label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#1e293b', marginBottom: '0.5rem' }}>Date de début prévue</label><input type="datetime-local" value={createForm.date_debut_prevue} onChange={e => setCreateForm({ ...createForm, date_debut_prevue: e.target.value })} style={{ width: '100%', padding: '0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none' }} /></div>
                                        <div><label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#1e293b', marginBottom: '0.5rem' }}>Date de fin prévue</label><input type="datetime-local" value={createForm.date_fin_prevue} onChange={e => setCreateForm({ ...createForm, date_fin_prevue: e.target.value })} style={{ width: '100%', padding: '0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none' }} /></div>
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#1e293b', marginBottom: '0.5rem' }}>Description détaillée</label>
                                        <textarea value={createForm.description} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} style={{ width: '100%', padding: '0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none', minHeight: '100px' }} placeholder="Description complète du changement..." />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#1e293b', marginBottom: '0.5rem' }}>Implémenteur</label>
                                        <select value={createForm.id_manager} onChange={e => setCreateForm({ ...createForm, id_manager: e.target.value })} style={{ width: '100%', padding: '0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none', background: 'white' }}>
                                            <option value="">Sélectionner un implémenteur...</option>
                                            {changeManagers.map(m => <option key={m?.id_user} value={m?.id_user}>{m?.prenom_user} {m?.nom_user}</option>)}
                                        </select>
                                    </div>
                                </div>
                            </div>
                            <div className="modal-footer-rfc-style">
                                <button type="button" className="btn-cancel-rfc-style" onClick={closeModals}>Annuler</button>
                                <button type="submit" className="btn-submit-rfc-style" disabled={saving}>{saving ? 'Création...' : 'Créer le changement'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ── MODAL TÂCHES ──────────────────────────── */}
            {showTasksModal && (
                <div className="modal-backdrop" onClick={closeModals}>
                    <div className="modal-box glass-card" style={{ maxWidth: '700px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
                        <div className="modal-top-rfc-style" style={{ background: '#003366', borderBottom: '1px solid #002855', padding: '1.5rem 2rem' }}>
                            <div className="rfc-style-icon-wrapper" style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#ffffff', borderColor: 'rgba(255, 255, 255, 0.2)' }}><FiFileText /></div>
                            <div className="rfc-style-header-text">
                                <h2 style={{ color: '#ffffff' }}>Tâches du Changement</h2>
                                <div className="rfc-style-subtitle" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>Suivi opérationnel des interventions techniques</div>
                            </div>
                            <button onClick={closeModals} className="close-btn-rfc-style" style={{ color: '#ffffff' }}><FiX size={24} /></button>
                        </div>
                        <div className="modal-body acl-modal-body" style={{ padding: '1.5rem' }}>
                            {showNewTaskForm && (
                                <div style={{ background: '#f8fafc', padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1.5rem' }}>
                                    <h4 style={{ margin: '0 0 1rem 0', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}><FiPlus /> Créer une nouvelle tâche</h4>
                                    <form onSubmit={handleCreateTask}>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                                            <div><label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.4rem' }}>Titre *</label><input type="text" value={newTaskForm.titre_tache} onChange={e => setNewTaskForm({ ...newTaskForm, titre_tache: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none' }} required /></div>
                                            <div><label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.4rem' }}>Priorité</label><select value={newTaskForm.priorite} onChange={e => setNewTaskForm({ ...newTaskForm, priorite: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', background: 'white' }}><option value="BASSE">Basse</option><option value="MOYENNE">Moyenne</option><option value="HAUTE">Haute</option><option value="CRITIQUE">Critique</option></select></div>
                                        </div>
                                        <div style={{ marginBottom: '1rem' }}><label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.4rem' }}>Description</label><textarea value={newTaskForm.description} onChange={e => setNewTaskForm({ ...newTaskForm, description: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', minHeight: '60px' }} /></div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                                            <div><label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.4rem' }}>Assigné à *</label><select value={newTaskForm.id_user} onChange={e => setNewTaskForm({ ...newTaskForm, id_user: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', background: 'white' }} required><option value="">Sélectionner...</option>{implementeurs.map(m => <option key={m.id_user} value={m.id_user}>{m.prenom_user} {m.nom_user}</option>)}</select></div>
                                            <div><label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.4rem' }}>Début prévu (Optionnel)</label><input type="datetime-local" value={newTaskForm.date_debut_prevue} onChange={e => setNewTaskForm({ ...newTaskForm, date_debut_prevue: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none' }} /></div>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                                            <button type="button" onClick={() => setShowNewTaskForm(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontWeight: '600' }}>Annuler</button>
                                            <button type="submit" disabled={saving} className="btn-create-premium" style={{ padding: '8px 20px', borderRadius: '10px' }}>{saving ? 'Création...' : 'Créer la tâche'}</button>
                                        </div>
                                    </form>
                                </div>
                            )}
                            {tasksToShow.length > 0 ? (
                                <div className="table-scroll-container" style={{ overflowX: 'auto', marginBottom: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                                    <table className="acl-table" style={{ width: '100%', minWidth: '600px' }}>
                                        <thead>
                                            <tr className="acl-head-row">
                                                <th className="acl-th" style={{ background: '#f8fafc' }}>Code</th>
                                                <th className="acl-th">Titre</th>
                                                <th className="acl-th">Type</th>
                                                <th className="acl-th">Priorité</th>
                                                <th className="acl-th">Statut</th>
                                                <th className="acl-th">Assigné à</th>
                                                <th className="acl-th" style={{ textAlign: 'right', background: '#f8fafc' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {tasksToShow.filter(t => !['TERMINEE', 'CLOTUREE', 'SUCCES', 'ANNULEE', 'REJETEE'].includes(t.statut?.code_statut || t.statut)).map((task, idx) => (
                                                <tr key={task.id_tache} className={idx % 2 === 0 ? 'even' : 'odd'}>
                                                    <td className="acl-td" style={{ fontWeight: 700, color: '#3b82f6' }}>{task.code_tache || '—'}</td>
                                                    <td className="acl-td" style={{ fontWeight: 600, color: '#1e293b' }}>{task.titre_tache || '—'}</td>
                                                    <td className="acl-td">
                                                      {(() => {
                                                        const type = (selectedChangement?.rfc?.typeRfc?.type || selectedChangement?.type || 'STANDARD').toUpperCase();
                                                        const colors = { URGENT: { bg: '#fef2f2', color: '#ef4444', border: '#fee2e2' }, NORMAL: { bg: '#eff6ff', color: '#3b82f6', border: '#dbeafe' }, STANDARD: { bg: '#f8fafc', color: '#64748b', border: '#e2e8f0' } };
                                                        const s = colors[type] || colors.STANDARD;
                                                        return <span style={{ padding: '2px 8px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 700, background: s.bg, color: s.color, border: `1px solid ${s.border}`, whiteSpace: 'nowrap' }}>{type}</span>;
                                                      })()}
                                                    </td>
                                                    <td className="acl-td">
                                                        {(() => {
                                                            const prio = (selectedChangement?.priorite?.code_priorite || selectedChangement?.rfc?.priorite?.code_priorite || selectedChangement?.priorite || (selectedChangement?.rfc?.typeRfc?.type === 'URGENT' ? 'HAUTE' : selectedChangement?.rfc?.typeRfc?.type === 'NORMAL' ? 'MOYENNE' : 'BASSE')).toUpperCase();
                                                            const colors = { CRITIQUE: { bg: '#fef2f2', color: '#ef4444', border: '#fee2e2' }, P5: { bg: '#fef2f2', color: '#ef4444', border: '#fee2e2' }, HAUTE: { bg: '#fff7ed', color: '#f97316', border: '#ffedd5' }, P4: { bg: '#fff7ed', color: '#f97316', border: '#ffedd5' }, MOYENNE: { bg: '#fefce8', color: '#ca8a04', border: '#fef9c3' }, BASSE: { bg: '#f0fdf4', color: '#22c55e', border: '#dcfce7' } };
                                                            const s = colors[prio] || { bg: '#f8fafc', color: '#64748b', border: '#e2e8f0' };
                                                            return <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, background: s.bg, color: s.color, border: `1px solid ${s.border}`, whiteSpace: 'nowrap' }}>{prio}</span>;
                                                        })()}
                                                    </td>
                                                    <td className="acl-td">
                                                        <InlineEditableBadge
                                                            currentValue={task.id_statut || task.statut?.id_statut || ''}
                                                            label={TACHE_STATUS_LABELS[task.statut?.code_statut] || task.statut?.libelle || 'N/A'}
                                                            options={taskStatuses.map(s => ({ value: s.id_statut, label: TACHE_STATUS_LABELS[s.code_statut] || s.libelle, code: s.code_statut }))}
                                                            allowedCodes={TACHE_TRANSITIONS[task.statut?.code_statut] || []}
                                                            dropdownPosition="down"
                                                            onUpdate={(newId) => handleUpdateTaskStatus(task.id_tache, newId)}
                                                            getVariant={(val) => { const s = taskStatuses.find(st => st.id_statut === val); const code = s?.code_statut || ''; if (code === 'TERMINEE' || code === 'REUSSI' || code === 'CLOTUREE') return 'success'; if (code === 'EN_COURS') return 'warning'; if (code === 'ECHEC' || code === 'REJETE' || code === 'ANNULEE') return 'danger'; return 'default'; }}
                                                        />
                                                    </td>
                                                    <td className="acl-td">{task.implementeur?.prenom_user} {task.implementeur?.nom_user || '—'}</td>
                                                    <td className="acl-td" style={{ textAlign: 'right' }}>
                                                        <button onClick={e => { e.stopPropagation(); handleDeleteTask(task.id_tache); }} style={{ background: '#fef2f2', color: '#ef4444', border: 'none', padding: '0.3rem', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center' }} title="Supprimer"><FiTrash2 size={16} /></button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <p style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>Aucune tâche assignée à ce changement.</p>
                            )}
                        </div>
                        <div className="modal-footer" style={{ padding: '1.5rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px' }}>
                            <button type="button" onClick={closeModals} style={{ padding: '0.75rem 1.5rem', borderRadius: '10px', background: 'white', border: '1px solid #cbd5e1', color: '#64748b', cursor: 'pointer', fontWeight: '700' }}>Fermer</button>
                            <button onClick={() => setShowNewTaskForm(!showNewTaskForm)} style={{ padding: '0.75rem 1.5rem', fontSize: '0.85rem', background: '#f59e0b', color: 'white', border: 'none', cursor: 'pointer', borderRadius: '10px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 12px rgba(245,158,11,0.2)' }}>
                                <FiPlus /> Nouvelle Tâche
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {confirmDel && <ConfirmModal title={confirmDel.title} message={confirmDel.message} danger loading={saving} onConfirm={confirmDelete} onCancel={() => setConfirmDel(null)} />}
            {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
};

export default AdminChangementList;