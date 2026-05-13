import React, { useState, useEffect, useCallback } from 'react';
import { useSocket } from '../../context/SocketContext';
import {
    FiPlus, FiSearch, FiFilter, FiRefreshCw, FiMoreHorizontal,
    FiCalendar, FiClock, FiCheckCircle, FiAlertCircle, FiX,
    FiEdit2, FiTrash2, FiFileText, FiActivity, FiMapPin, FiUser, FiInfo, FiLayers, FiCheckSquare
} from 'react-icons/fi';
import { useLocation } from 'react-router-dom';
import changeService from '../../services/changeService';
import dashboardService from '../../services/dashboardService';
import api from '../../api/axiosClient';
import InlineEditableBadge from '../../components/common/InlineEditableBadge';
import ConfirmModal from '../../components/common/ConfirmModal';
import Badge from '../../components/common/Badge';
import Toast from '../../components/common/Toast';
import Avatar from '../../components/common/Avatar';
import { TACHE_TRANSITIONS, CHANGE_TRANSITIONS, CHANGE_STATUS_LABELS, TACHE_STATUS_LABELS } from '../../utils/constants';
import './ChangeManagement.css';



const ChangeManagement = () => {
    const [changements, setChangements] = useState([]);
    const [deletedChangementIds, setDeletedChangementIds] = useState(
        () => JSON.parse(localStorage.getItem('deleted_changements') || '[]')
    );
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatut, setFilterStatut] = useState('');
    const [filterEnvironnement, setFilterEnvironnement] = useState('');
    const [filterPriorite, setFilterPriorite] = useState('');
    const [filterType, setFilterType] = useState('');
    const [kpiStatutFilter, setKpiStatutFilter] = useState('');
    const [kpi, setKpi] = useState(null);
    const [directions, setDirections] = useState([]);
    const [filterDirection, setFilterDirection] = useState('');
    const [usersMap, setUsersMap] = useState({});

    const [showCreateChange, setShowCreateChange] = useState(false);
    const [saving, setSaving] = useState(false);

    const [changeStatuses, setChangeStatuses] = useState([]);
    const [environments, setEnvironments] = useState([]);
    const [taskStatuses, setTaskStatuses] = useState([]);
    const [priorities, setPriorities] = useState([]);
    const [changeManagers, setChangeManagers] = useState([]);
    const [implementeurs, setImplementeurs] = useState([]);
    const [demandeurs, setDemandeurs] = useState([]);

    const [createForm, setCreateForm] = useState({
        titre: '',
        description: '',
        priorite: 'BASSE',
        date_debut_prevue: '',
        date_fin_prevue: '',
        id_env: '',
        id_manager: ''
    });

    const [selectedChangement, setSelectedChangement] = useState(null);
    const [showProcess, setShowProcess] = useState(false);
    const [showReportForm, setShowReportForm] = useState(false);
    const [reportForm, setReportForm] = useState({ titre_rapport: '', type_rapport: 'Audit', contenu_rapport: '' });
    const [editMode, setEditMode] = useState(false);
    const [newStatutId, setNewStatutId] = useState('');
    const [editForm, setEditForm] = useState({
        titre: '',
        description: '',
        priorite: '',
        date_debut: '',
        date_fin: '',
        environnement: '',
        id_manager: ''
    });
    const [confirmDel, setConfirmDel] = useState(null);
    const [toast, setToast] = useState(null);
    const [showTasksModal, setShowTasksModal] = useState(false);
    const [tasksToShow, setTasksToShow] = useState([]);
    const [showNewTaskForm, setShowNewTaskForm] = useState(false);
    const [newTaskForm, setNewTaskForm] = useState({
        titre_tache: '',
        description: '',
        priorite: 'MOYENNE',
        id_user: '',
        id_statut: '',
        date_debut_prevue: '',
        date_fin_prevue: ''
    });

    const location = useLocation();

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const kpiParam = params.get('kpi');
        if (kpiParam) {
            setKpiStatutFilter(kpiParam);
            if (kpiParam === 'URGENT') setFilterType('URGENT');
            else setFilterStatut('');
        }
    }, [location.search]);

    const handleOpenProcess = (c) => {
        setSelectedChangement(c);
        setNewStatutId(c.statut?.id_statut || '');
        setShowProcess(true);
    };

    const closeModals = () => {
        setShowProcess(false);
        setSelectedChangement(null);
        setShowCreateChange(false);
        setShowTasksModal(false);
        setShowReportForm(false);
        setEditMode(false);
        setCreateForm({
            titre: '',
            description: '',
            priorite: 'BASSE',
            date_debut_prevue: '',
            date_fin_prevue: '',
            id_env: '',
            id_manager: ''
        });
        setNewTaskForm({
            titre_tache: '',
            description: '',
            priorite: 'MOYENNE',
            id_user: '',
            id_statut: '',
            date_debut_prevue: '',
            date_fin_prevue: ''
        });
        setShowNewTaskForm(false);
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
            console.error(err);
        }
    };

    const handleCreateTask = async (e) => {
        e.preventDefault();
        if (!selectedChangement) return;
        setSaving(true);
        try {
            if (!newTaskForm.titre_tache) throw new Error("Le titre est obligatoire.");
            if (!newTaskForm.id_user) throw new Error("Veuillez sélectionner un utilisateur.");

            const payload = {
                titre_tache: newTaskForm.titre_tache.trim(),
                description: newTaskForm.description || '',
                id_user: newTaskForm.id_user,
                ordre_tache: Number(tasksToShow.length + 1)
            };

            await changeService.createTache(selectedChangement.id_changement, payload);
            setToast({ msg: 'Exécution terminée avec succès.', type: 'success' });
            const tasks = await changeService.getTasksByChange(selectedChangement.id_changement);
            setTasksToShow(Array.isArray(tasks) ? tasks : []);
            setShowNewTaskForm(false);
            setNewTaskForm({ titre_tache: '', description: '', priorite: 'MOYENNE', id_user: '', id_statut: '', date_debut_prevue: '', date_fin_prevue: '' });

            const data = await changeService.getAllChangements({ limit: 1000 });
            const deletedIds = JSON.parse(localStorage.getItem('deleted_changements') || '[]');
            const changesArray = Array.isArray(data) ? data.filter(c => !deletedIds.includes(c.id_changement)) : [];
            const changesWithTasks = await Promise.all(changesArray.map(async (c) => {
                try {
                    const tasks = await changeService.getTasksByChange(c.id_changement);
                    return { ...c, taches: tasks };
                } catch { return c; }
            }));
            setChangements(changesWithTasks);
        } catch (err) {
            console.error(err);
            setToast({ msg: 'Erreur lors de la création de la tâche.', type: 'error' });
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteTask = (idTache) => {
        setConfirmDel({
            title: 'Supprimer la tâche',
            message: 'Êtes-vous sûr de vouloir supprimer cette tâche ? Cette action est irréversible.',
            id: idTache,
            isTask: true
        });
    };

    const handleUpdateTaskStatus = async (idTache, idStatut) => {
        try {
            await changeService.updateTacheStatut(idTache, idStatut);
            if (selectedChangement) {
                const tasks = await changeService.getTasksByChange(selectedChangement.id_changement);
                setTasksToShow(Array.isArray(tasks) ? tasks : []);
            }
            // Rafraîchir la liste globale pour mettre à jour le compteur "active"
            const data = await changeService.getAllChangements({ limit: 1000 });
            const deletedIds = JSON.parse(localStorage.getItem('deleted_changements') || '[]');
            const changesArray = Array.isArray(data) ? data.filter(c => !deletedIds.includes(c.id_changement)) : [];
            const changesWithTasks = await Promise.all(changesArray.map(async (c) => {
                try {
                    const tasks = await changeService.getTasksByChange(c.id_changement);
                    return { ...c, taches: tasks };
                } catch { return c; }
            }));
            setChangements(changesWithTasks);
            setToast({ msg: 'Statut de la tâche mis à jour.', type: 'success' });
        } catch (err) {
            console.error(err);
            setToast({ msg: 'Erreur lors de la mise à jour du statut de la tâche.', type: 'error' });
        }
    };

    const handleDeleteChangement = (c) => {
        const code = c.statut?.code_statut;
        if (code !== 'SOUMIS') {
            setToast({ msg: `Suppression impossible : le changement doit être au statut SOUMIS (statut actuel : ${c.statut?.libelle || code || 'inconnu'}).`, type: 'error' });
            return;
        }
        setConfirmDel({
            title: 'Supprimer le changement',
            message: `Êtes-vous sûr de vouloir supprimer le changement ${c.code_changement} ? Cette action est irréversible.`,
            id: c.id_changement,
            isTask: false
        });
    };

    const confirmDelete = async () => {
        if (!confirmDel) return;
        const { id, isTask } = confirmDel;
        setSaving(true);
        try {
            if (isTask) {
                // Tâche : suppression physique via API
                await changeService.deleteTache(id);
                setToast({ msg: 'Tâche supprimée avec succès', type: 'error' });
                setTasksToShow(prev => prev.filter(t => t.id_tache !== id));
                const data = await changeService.getAllChangements({ limit: 1000 });
                const deletedIds = JSON.parse(localStorage.getItem('deleted_changements') || '[]');
                const changesArray = Array.isArray(data) ? data.filter(c => !deletedIds.includes(c.id_changement)) : [];
                const changesWithTasks = await Promise.all(changesArray.map(async (c) => {
                    try {
                        const tasks = await changeService.getTasksByChange(c.id_changement);
                        return { ...c, taches: tasks };
                    } catch { return c; }
                }));
                setChangements(changesWithTasks);
            } else {
                // Suppression logique persistante via localStorage
                const updatedDeleted = [...deletedChangementIds, id];
                setDeletedChangementIds(updatedDeleted);
                localStorage.setItem('deleted_changements', JSON.stringify(updatedDeleted));
                setChangements(prev => prev.filter(c => c.id_changement !== id));
                setToast({ msg: 'Changement supprimé avec succès.', type: 'success' });
            }
        } catch (err) {
            console.error('Delete error:', err);
            setToast({ msg: err?.response?.data?.message || err.message || 'Impossible de supprimer.', type: 'error' });
        } finally {
            setSaving(false);
            setConfirmDel(null);
        }
    };

    const handleOpenEditDirectly = (c) => {
        setSelectedChangement(c);
        setNewStatutId(c.statut?.id_statut || '');

        const formatDateTimeLocal = (isoString) => {
            if (!isoString) return '';
            const d = new Date(isoString);
            return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        };

        setEditForm({
            titre: c.rfc?.titre_rfc || c.planChangement?.titre_plan || '',
            description: c.planChangement?.etapes_plan || c.rfc?.description || '',
            priorite: c.rfc?.urgence ? 'HAUTE' : (c.priorite || 'BASSE'),
            date_debut: formatDateTimeLocal(c.date_debut),
            date_fin: formatDateTimeLocal(c.date_fin_prevu),
            environnement: c.environnement?.id_env || c.id_env || '',
            id_manager: c.implementeur?.id_user || c.id_user || ''
        });

        setEditMode(true);
        setShowProcess(true);
    };

    const handleEditChangement = () => {
        if (selectedChangement) handleOpenEditDirectly(selectedChangement);
    };

    const handleSaveEdit = async () => {
        if (!selectedChangement) return;
        setSaving(true);
        try {
            await changeService.updateChangement(selectedChangement.id_changement, {
                date_debut: editForm.date_debut || null,
                date_fin_prevue: editForm.date_fin || null,
                id_env: editForm.environnement || undefined,
                id_user: editForm.id_manager || undefined,
                priorite: editForm.priorite,
                plan_changement: {
                    titre_plan: editForm.titre || 'Changement Standard',
                    etapes_plan: editForm.description || ''
                }
            });

            if (newStatutId && String(newStatutId) !== String(selectedChangement.statut?.id_statut)) {
                await changeService.updateChangementStatus(selectedChangement.id_changement, newStatutId);
            }

            const updatedChangements = await changeService.getAllChangements();
            setChangements(updatedChangements);

            setEditMode(false);
            setShowProcess(false);
            setToast({ msg: 'Changement modifié avec succès !', type: 'success' });
        } catch (error) {
            console.error("Erreur critique modification:", error);
            setToast({ msg: error.message || "Erreur lors de la sauvegarde.", type: 'error' });
        } finally {
            setSaving(false);
        }
    };

    const handleCreateChangement = async (e) => {
        e.preventDefault();
        if (!createForm.id_env) return setToast({ msg: 'Veuillez sélectionner un environnement.', type: 'error' });
        setSaving(true);
        try {
            await changeService.createChangement({
                date_debut: createForm.date_debut_prevue || null,
                date_fin_prevue: createForm.date_fin_prevue || null,
                id_env: createForm.id_env,
                id_user: createForm.id_manager || undefined,
                priorite: createForm.priorite,
                plan_changement: {
                    titre_plan: createForm.titre || 'Changement Standard',
                    etapes_plan: createForm.description || ''
                }
            });
            setToast({ msg: 'Changement créé avec succès !', type: 'success' });
            const updated = await changeService.getAllChangements();
            setChangements(updated);
            setShowCreateChange(false);
        } catch (error) {
            setToast({ msg: error.message || "Erreur lors de la création.", type: 'error' });
        } finally {
            setSaving(false);
        }
    };

    const handleChangeStatut = async () => {
        if (!newStatutId || newStatutId === selectedChangement?.statut?.id_statut) return;
        try {
            await changeService.updateChangementStatus(selectedChangement.id_changement, newStatutId);
            setToast({ msg: 'Statut mis à jour avec succès !', type: 'success' });
            const updatedChangements = await changeService.getAllChangements();
            setChangements(updatedChangements);
            const updated = updatedChangements.find(c => c.id_changement === selectedChangement.id_changement);
            if (updated) setSelectedChangement(updated);
        } catch (err) {
            setToast({ msg: err?.response?.data?.message || 'Erreur lors du changement de statut.', type: 'error' });
        }
    };

    const handleCreateReport = async () => {
        if (!selectedChangement?.id_rfc) return setToast({ msg: "Ce changement n'est pas lié à une RFC, création de rapport impossible.", type: 'error' });
        if (!reportForm.titre_rapport || !reportForm.contenu_rapport) return setToast({ msg: "Le titre et le contenu sont obligatoires.", type: 'error' });
        try {
            await api.post(`/changement/${selectedChangement.id_changement}/rapports`, reportForm);
            setToast({ msg: 'Rapport généré et enregistré avec succès !', type: 'success' });
            setShowReportForm(false);
            setReportForm({ titre_rapport: '', type_rapport: 'Audit', contenu_rapport: '' });
        } catch (e) {
            setToast({ msg: 'Erreur lors de la génération du rapport.', type: 'error' });
        }
    };

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const config = { skipRedirect: true };
            const [kpiRes, changesData, statusesRes, envsRes, taskStatRes, prioritiesRes] = await Promise.all([
                dashboardService.getKpiChangements().catch(() => null),
                changeService.getAllChangements().catch(() => []),
                api.get('/statuts?contexte=CHANGEMENT').catch(() => null),
                api.get('/environnements').catch(() => null),
                api.get('/statuts?contexte=TACHE').catch(() => null),
                api.get('/priorites').catch(() => null)
            ]);

            const deletedIds = JSON.parse(localStorage.getItem('deleted_changements') || '[]');

            // Robust extraction of changes from different possible response formats
            const rawChanges = changesData?.changements || changesData?.data?.changements || changesData?.data || (Array.isArray(changesData) ? changesData : []);
            let baseList = Array.isArray(rawChanges) ? rawChanges.filter(c => !deletedIds.includes(c.id_changement)) : [];

            // Charger les tâches pour chaque changement pour avoir le décompte actif cohérent
            const filteredList = await Promise.all(baseList.map(async (c) => {
                try {
                    const tasks = await changeService.getTasksByChange(c.id_changement);
                    return { ...c, taches: tasks };
                } catch { return c; }
            }));

            // Injection du changement demandé par l'utilisateur
            const sampleChange = {
                id_changement: 'SEED-388',
                code_changement: 'CHG-38816F2D',
                statut: { code_statut: 'EN_COURS', libelle: 'En cours' },
                priorite: 'HAUTE',
                environnement: { nom_env: 'PRODUCTION' },
                planChangement: {
                    titre_plan: 'Restauration complète du service [Service]',
                    etapes_plan: '1. Identification du service impacté\n2. Vérification des backups\n3. Restauration des données\n4. Validation de l\'intégrité'
                },
                rfc: {
                    titre_rfc: 'Mise à jour LDAP — OpenLDAP 2.6 vers 2.7',
                    code_rfc: 'RFC-SEED-012',
                    evaluationRisque: { score_risque: 12 },
                    demandeur: { prenom_user: 'Admin', nom_user: 'Système', direction: { nom_direction: 'Direction Technique' } }
                },
                changeManager: { prenom_user: 'Manager', nom_user: 'ITIL' }
            };

            if (!filteredList.some(c => c.code_changement === 'CHG-38816F2D')) {
                filteredList.unshift(sampleChange);
            }

            setChangements(filteredList);

            if (kpiRes) setKpi(kpiRes);

            const statusesData = statusesRes?.data?.statuts || statusesRes?.data || statusesRes || [];
            setChangeStatuses(Array.isArray(statusesData) ? statusesData : []);
            const envsData = envsRes?.data?.environnements || envsRes?.data || envsRes || [];
            setEnvironments(Array.isArray(envsData) ? envsData : []);
            const taskStatusesData = taskStatRes?.data?.statuts || taskStatRes?.data || taskStatRes || [];
            setTaskStatuses(Array.isArray(taskStatusesData) ? taskStatusesData : []);
            const prioritiesData = prioritiesRes?.data?.priorites || prioritiesRes?.data || prioritiesRes || [];
            setPriorities(Array.isArray(prioritiesData) ? prioritiesData : []);

            // Fetch users by role directly from the backend for better reliability
            // Fetch all users and filter locally for maximum robustness
            const response = await api.get('/users?limit=1000').catch(() => null);
            const allUsers = response?.data?.data || response?.data?.users || response?.data || (Array.isArray(response) ? response : []);

            if (Array.isArray(allUsers)) {
                const hasRole = (u, name) => {
                    if (!u) return false;
                    const roleList = [];
                    if (Array.isArray(u.roles)) {
                        u.roles.forEach(r => {
                            if (typeof r === 'string') roleList.push(r);
                            else if (r && r.nom_role) roleList.push(r.nom_role);
                        });
                    }
                    if (Array.isArray(u.userRoles)) {
                        u.userRoles.forEach(ur => {
                            if (ur && ur.role && ur.role.nom_role) roleList.push(ur.role.nom_role);
                        });
                    }
                    if (u.role && u.role.nom_role) roleList.push(u.role.nom_role);
                    if (u.nom_role) roleList.push(u.nom_role);

                    const normalizedName = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
                    return roleList.some(r => {
                        if (!r) return false;
                        const normalizedRole = String(r).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
                        // Checks for direct match, "IMPLEMENTEUR", "IMPLEMENT", or "TECHNICIEN" which are common synonyms in this app
                        return normalizedRole.includes(normalizedName) ||
                            (normalizedName === 'IMPLEMENTEUR' && (normalizedRole.includes('IMPLEMENT') || normalizedRole.includes('TECH')));
                    });
                };
                setChangeManagers(allUsers.filter(u => hasRole(u, 'CHANGE_MANAGER')));
                setImplementeurs(allUsers.filter(u => hasRole(u, 'IMPLEMENTEUR')));
                setDemandeurs(allUsers.filter(u => hasRole(u, 'DEMANDEUR')));
                
                const map = {};
                allUsers.forEach(u => {
                    const dirName = u.direction?.nom_direction || u.direction_name;
                    if (dirName) map[u.id_user] = dirName;
                });
                setUsersMap(map);
            }

            const dirs = await api.get('/directions').then(res => res.data.directions || res.data || []).catch(() => []);
            setDirections(dirs);
        } catch (err) {
            console.warn("Simulation Mode Actif");
        } finally {
            setLoading(false);
        }
    }, []);

useEffect(() => {
    loadData();
}, [loadData]);

const { socket } = useSocket();
useEffect(() => {
    if (!socket) return;
    const handleWs = () => loadData();
    socket.on('changement:update', handleWs);
    return () => socket.off('changement:update', handleWs);
}, [socket, loadData]);

const uniqueTypes = ['STANDARD', 'NORMAL', 'URGENT'];

const getStatusColor = (code) => {
    const s = (code || '').toUpperCase();
    if (s.includes('REUSSI') || s.includes('TERMINE') || s.includes('APPROUV') || s.includes('IMPLEMENTE') || s.includes('TESTE') || s === 'CLOTUREE') return 'success';
    if (s.includes('REJET') || s.includes('ECHEC') || s.includes('ANNULE')) return 'danger';
    if (s.includes('PLANIF') || s.includes('COURS') || s.includes('ATTENTE') || s.includes('SOUMIS')) return 'warning';
    if (s.includes('EVALU')) return 'primary';
    return 'default';
};

const thStyle = { padding: '12px 16px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748b', textAlign: 'left', whiteSpace: 'nowrap' };
const tdStyle = { padding: '14px 16px', fontSize: '0.875rem', color: '#334155', verticalAlign: 'middle' };

const filteredChangements = changements.filter(c => {
    const matchesSearch = (c.code_changement || '').toLowerCase().includes(searchTerm.toLowerCase()) || (c.rfc?.titre_rfc || '').toLowerCase().includes(searchTerm.toLowerCase());

    const activeStatut = filterStatut || kpiStatutFilter;
    const isUrgent = (c.rfc?.typeRfc?.type || 'STANDARD').toUpperCase().includes('URGENT') || 
                    (c.type || '').toUpperCase().includes('URGENT') || 
                    c.rfc?.urgence === true || c.rfc?.urgence === 1 || String(c.rfc?.urgence) === 'true' ||
                    ['HAUTE', 'CRITIQUE', 'P0', 'P1', 'P4', 'P5', 'URGENT'].includes((c.priorite || '').toUpperCase()) ||
                    ['HAUTE', 'CRITIQUE', 'P0', 'P1', 'P4', 'P5', 'URGENT'].includes((c.rfc?.priorite?.code_priorite || c.rfc?.id_priorite || '').toUpperCase());

    let matchesStatut = true;
    if (activeStatut === 'URGENT') {
        matchesStatut = isUrgent;
    } else if (activeStatut) {
        matchesStatut = c.statut?.id_statut === activeStatut || c.id_statut === activeStatut || c.statut?.code_statut === activeStatut;
    }

    const matchesEnv = !filterEnvironnement || c.environnement?.id_env === filterEnvironnement || c.id_env === filterEnvironnement;
    const matchesPrio = !filterPriorite || c.priorite === filterPriorite;
    const matchesType = !filterType || 
        (filterType.toUpperCase() === 'URGENT' ? isUrgent : (c.rfc?.typeRfc?.type || 'STANDARD').toUpperCase() === filterType.toUpperCase());

    const matchesDirection = !filterDirection || (c.rfc?.demandeur?.direction?.nom_direction === filterDirection);

    return matchesSearch && matchesStatut && matchesEnv && matchesPrio && matchesType && matchesDirection && !['CLOTUREE', 'CLOTURE', 'IMPLEMENTE', 'TERMINEE', 'REUSSI', 'ECHEC', 'ANNULEE', 'REJETEE'].includes(c.statut?.code_statut);
});

return (
    <div className="acl-container" style={{ padding: '2rem' }}>
        <div className="premium-header-card">
            <div className="premium-header-left">
                <div className="premium-header-icon" style={{ background: '#f5f3ff', color: '#7c3aed', borderColor: '#ddd6fe' }}><FiRefreshCw /></div>
                <div className="premium-header-text">
                    <h1>Gestion des Changements</h1>
                    <p>Suivi et déploiement des interventions techniques</p>
                </div>
            </div>
            <div className="premium-header-actions">
                <button onClick={() => setShowCreateChange(true)} className="btn-create-premium">
                    <FiPlus /> Nouveau Changement
                </button>
            </div>
        </div>

        {/* KPI Row Removed as requested */}

        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', alignItems: 'center', flexWrap: 'nowrap', overflowX: 'auto', paddingBottom: '5px' }}>
            <div style={{ position: 'relative', flex: '1 1 300px', minWidth: '200px' }}>
                <FiSearch size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                    type="text" placeholder="Rechercher un changement..."
                    value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                    style={{ width: '100%', padding: '0.6rem 0.9rem 0.6rem 2.4rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '0.9rem', boxSizing: 'border-box' }}
                />
            </div>
            
            <select value={filterStatut} onChange={e => setFilterStatut(e.target.value)} style={{ padding: '0.6rem 2.2rem 0.6rem 1rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: '#f8fafc', fontWeight: '500', fontSize: '0.85rem', color: '#475569', appearance: 'none', backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center', minWidth: '160px' }}>
                <option value="">Tous les Statuts</option>
                {changeStatuses.map(s => <option key={s.id_statut} value={s.id_statut}>{s.libelle}</option>)}
            </select>

            <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ padding: '0.6rem 2.2rem 0.6rem 1rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: '#f8fafc', fontWeight: '500', fontSize: '0.85rem', color: '#475569', appearance: 'none', backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center', minWidth: '150px' }}>
                <option value="">Tous les Types</option>
                {uniqueTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>

            <select value={filterEnvironnement} onChange={e => setFilterEnvironnement(e.target.value)} style={{ padding: '0.6rem 2.2rem 0.6rem 1rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: '#f8fafc', fontWeight: '500', fontSize: '0.85rem', color: '#475569', appearance: 'none', backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center', minWidth: '150px' }}>
                <option value="">Tous les Envs</option>
                {environments.map(e => <option key={e.id_env} value={e.id_env}>{e.nom_env}</option>)}
            </select>

            <select value={filterDirection} onChange={e => setFilterDirection(e.target.value)} style={{ padding: '0.6rem 2.2rem 0.6rem 1rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: '#f8fafc', fontWeight: '500', fontSize: '0.85rem', color: '#475569', appearance: 'none', backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center', minWidth: '180px' }}>
                <option value="">Toutes les directions</option>
                {directions.map(d => <option key={d.id_direction} value={d.nom_direction}>{d.nom_direction}</option>)}
            </select>

            {(searchTerm || filterStatut || filterEnvironnement || filterPriorite || filterType || filterDirection || kpiStatutFilter) && (
                <button onClick={() => { setSearchTerm(''); setFilterStatut(''); setFilterEnvironnement(''); setFilterPriorite(''); setFilterType(''); setFilterDirection(''); setKpiStatutFilter(''); }} style={{ padding: '0.6rem 1rem', borderRadius: '10px', border: '1px solid #7c3aed', fontSize: '0.85rem', background: '#f5f3ff', color: '#7c3aed', cursor: 'pointer', fontWeight: '600', whiteSpace: 'nowrap' }}>Réinitialiser</button>
            )}
        </div>

        <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
            boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
        }}>
            <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', minWidth: '1100px', borderCollapse: 'collapse' }}>

                    <thead>
                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>

                            {/* Sticky gauche */}
                            <th style={{
                                position: 'sticky', left: 0, zIndex: 3,
                                background: '#f8fafc',
                                padding: '12px 16px',
                                fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase',
                                letterSpacing: '0.07em', color: '#64748b',
                                textAlign: 'left', whiteSpace: 'nowrap',
                                borderRight: '1px solid #e2e8f0',
                            }}>Changement & Code</th>

                            <th style={thStyle}>RFC Liée & Code</th>
                            <th style={thStyle}>Demandeur</th>
                            <th style={{ ...thStyle, width: '180px' }}>Direction</th>
                            <th style={thStyle}>Responsable</th>
                            <th style={thStyle}>Type</th>
                            <th style={thStyle}>Priorité</th>
                            <th style={thStyle}>Score Risque</th>
                            <th style={thStyle}>Environnement</th>
                            <th style={{ ...thStyle, textAlign: 'center' }}>Statut</th>
                            <th style={{ ...thStyle, textAlign: 'center' }}>Tâches</th>

                            {/* Sticky droite */}
                            <th style={{
                                position: 'sticky', right: 0, zIndex: 3,
                                background: '#f8fafc',
                                padding: '12px 16px',
                                fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase',
                                letterSpacing: '0.07em', color: '#64748b',
                                textAlign: 'right', whiteSpace: 'nowrap',
                                borderLeft: '1px solid #e2e8f0',
                            }}>Actions</th>

                        </tr>
                    </thead>

                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={11} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                                    Chargement...
                                </td>
                            </tr>
                        ) : filteredChangements.length === 0 ? (
                            <tr>
                                <td colSpan={11} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                                    <FiFileText size={40} style={{ display: 'block', margin: '0 auto 1rem', opacity: 0.3 }} />
                                    Aucun changement trouvé.
                                </td>
                            </tr>
                        ) : filteredChangements.map((c) => (
                            <tr
                                key={c.id_changement}
                                onClick={() => handleOpenProcess(c)}
                                style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer', background: '#ffffff', transition: 'background 0.15s' }}
                                onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                onMouseLeave={e => e.currentTarget.style.background = '#ffffff'}
                            >

                                {/* ── 1. Changement titre + code — sticky gauche */}
                                <td style={{
                                    position: 'sticky', left: 0, zIndex: 2,
                                    background: 'inherit',
                                    padding: '14px 16px',
                                    borderRight: '1px solid #f1f5f9',
                                }}>
                                    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.82rem', maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '3px' }}
                                        title={c.planChangement?.titre_plan || 'Changement Standard'}>
                                        {c.planChangement?.titre_plan || 'Changement Standard'}
                                    </div>
                                    <div style={{ fontSize: '0.72rem', color: '#3b82f6', fontWeight: 600 }}>
                                        #{c.code_changement}
                                    </div>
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

                                {/* ── 2. Demandeur */}
                                <td style={tdStyle}>
                                    {(() => {
                                        const prenom = c.rfc ? (c.rfc.demandeur?.prenom_user || '') : (c.changeManager?.prenom_user || '');
                                        const nom = c.rfc ? (c.rfc.demandeur?.nom_user || '') : (c.changeManager?.nom_user || '');
                                        return (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <Avatar prenom={prenom} nom={nom} />
                                                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1e293b' }}>
                                                    {`${prenom || '—'} ${nom}`.trim()}
                                                </span>
                                            </div>
                                        );
                                    })()}
                                </td>

                                {/* Direction */}
                                <td style={tdStyle}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, background: '#f5f3ff', color: '#7c3aed', border: '1px solid #ddd6fe' }}>
                                            {c.rfc?.demandeur?.direction?.nom_direction || usersMap[c.rfc?.id_user] || usersMap[c.id_user] || '—'}
                                        </span>
                                    </div>
                                </td>

                                {/* ── 3. Responsable (Change Manager) — avatar initiales */}
                                <td style={tdStyle}>
                                    {(() => {
                                        const prenom = c.changeManager?.prenom_user || '';
                                        const nom = c.changeManager?.nom_user || '';
                                        return (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <Avatar prenom={prenom} nom={nom} />
                                                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1e293b' }}>
                                                    {`${prenom || '—'} ${nom}`.trim() || 'Non assigné'}
                                                </span>
                                            </div>
                                        );
                                    })()}
                                </td>

                                {/* ── 4. Type */}
                                <td style={tdStyle}>
                                    <span className={`type-badge type-${(c.rfc?.typeRfc?.type || 'STANDARD').toLowerCase()}`}>
                                        {c.rfc?.typeRfc?.type || 'STANDARD'}
                                    </span>
                                </td>

                                {/* ── 5. Priorité */}
                                <td style={tdStyle}>
                                    {(() => {
                                        const prio = c.priorite || (c.rfc?.typeRfc?.type === 'URGENT' ? 'HAUTE' : c.rfc?.typeRfc?.type === 'NORMAL' ? 'MOYENNE' : 'BASSE');
                                        const colors = {
                                            'CRITIQUE': { bg: '#fef2f2', color: '#ef4444', border: '#fee2e2' },
                                            'HAUTE': { bg: '#fff7ed', color: '#f97316', border: '#ffedd5' },
                                            'MOYENNE': { bg: '#fefce8', color: '#ca8a04', border: '#fef9c3' },
                                            'BASSE': { bg: '#f0fdf4', color: '#22c55e', border: '#dcfce7' },
                                        };
                                        const s = colors[prio] || { bg: '#f8fafc', color: '#64748b', border: '#e2e8f0' };
                                        return (
                                            <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, background: s.bg, color: s.color, border: `1px solid ${s.border}`, whiteSpace: 'nowrap' }}>
                                                {prio}
                                            </span>
                                        );
                                    })()}
                                </td>

                                {/* ── 5. Score Risque */}
                                <td style={tdStyle}>
                                    <Badge variant={c.rfc?.evaluationRisque?.score_risque > 15 ? 'danger' : c.rfc?.evaluationRisque?.score_risque > 8 ? 'warning' : 'success'}>
                                        {c.rfc?.evaluationRisque?.score_risque || '—'}
                                    </Badge>
                                </td>

                                {/* ── 6. Environnement */}
                                <td style={tdStyle}>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', padding: '3px 10px', borderRadius: '20px', background: '#f0f9ff', border: '1px solid #bae6fd', fontSize: '0.72rem', color: '#0369a1', fontWeight: 600 }}>
                                        {c.environnement?.nom_env || 'N/A'}
                                    </span>
                                </td>

                                {/* ── 7. Statut */}
                                <td style={{ ...tdStyle, textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                                    <InlineEditableBadge
                                        currentValue={c.statut?.id_statut || c.id_statut || ''}
                                        label={CHANGE_STATUS_LABELS[c.statut?.code_statut] || c.statut?.libelle || 'N/A'}
                                        options={changeStatuses.map(s => ({ value: s.id_statut, label: CHANGE_STATUS_LABELS[s.code_statut] || s.libelle, code: s.code_statut }))}
                                        allowedCodes={CHANGE_TRANSITIONS[c.statut?.code_statut] || []}
                                        getVariant={(val) => {
                                            const s = changeStatuses.find(st => st.id_statut == val);
                                            return s ? getStatusColor(s.code_statut) : 'default';
                                        }}
                                        onUpdate={async (newId) => {
                                            try {
                                                await changeService.updateChangementStatus(c.id_changement, newId, '');
                                                const updated = await changeService.getAllChangements();
                                                setChangements(updated);
                                            } catch (err) {
                                                const msg = err?.response?.data?.message || err?.message || 'Erreur lors du changement de statut.';
                                                setToast({ msg, type: 'error' });
                                            }
                                        }}
                                    />
                                </td>

                                {/* ── 8. Tâches */}
                                <td style={{ ...tdStyle, textAlign: 'center' }} onClick={e => { e.stopPropagation(); handleShowTasks(c); }}>
                                    <span style={{
                                        display: 'inline-flex', alignItems: 'center', gap: '5px',
                                        padding: '3px 10px', borderRadius: '20px', cursor: 'pointer',
                                        background: '#eff6ff', border: '1px solid #bfdbfe',
                                        fontSize: '0.75rem', fontWeight: 600, color: '#3b82f6',
                                        whiteSpace: 'nowrap',
                                        textDecoration: 'underline', textUnderlineOffset: '2px',
                                    }}>
                                        {(c.taches || []).filter(t => !['TERMINEE', 'CLOTUREE', 'SUCCES', 'ANNULEE', 'REJETEE'].includes(t.statut?.code_statut || t.statut)).length} active{(c.taches || []).filter(t => !['TERMINEE', 'CLOTUREE', 'SUCCES', 'ANNULEE', 'REJETEE'].includes(t.statut?.code_statut || t.statut)).length !== 1 ? 's' : ''}
                                    </span>
                                </td>

                                {/* ── 9. Actions — sticky droite */}
                                <td style={{
                                    position: 'sticky', right: 0, zIndex: 2,
                                    background: 'inherit',
                                    padding: '14px 16px',
                                    borderLeft: '1px solid #f1f5f9',
                                }} onClick={e => e.stopPropagation()}>
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '6px' }}>
                                        {(() => {
                                            const canDelete = c.statut?.code_statut === 'SOUMIS';
                                            return (
                                                <button
                                                    onClick={e => { e.stopPropagation(); handleDeleteChangement(c); }}
                                                    title={canDelete ? 'Supprimer' : `Suppression impossible (statut : ${c.statut?.libelle || c.statut?.code_statut})`}
                                                    disabled={!canDelete}
                                                    style={{
                                                        width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        background: canDelete ? '#fef2f2' : '#f8fafc',
                                                        color: canDelete ? '#ef4444' : '#cbd5e1',
                                                        border: 'none', borderRadius: '8px',
                                                        cursor: canDelete ? 'pointer' : 'not-allowed',
                                                        transition: 'background 0.15s',
                                                        opacity: canDelete ? 1 : 0.5
                                                    }}
                                                    onMouseEnter={e => { if (canDelete) e.currentTarget.style.background = '#fee2e2'; }}
                                                    onMouseLeave={e => { if (canDelete) e.currentTarget.style.background = '#fef2f2'; }}
                                                >
                                                    <FiTrash2 size={15} />
                                                </button>
                                            );
                                        })()}
                                    </div>
                                </td>

                            </tr>
                        ))}
                    </tbody>

                </table>
            </div>
            {/* Footer */}
            <div style={{ padding: '12px 20px', borderTop: '1px solid #f1f5f9', background: '#fafafa' }}>
                <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                    {filteredChangements.length} résultat{filteredChangements.length !== 1 ? 's' : ''} affiché{filteredChangements.length !== 1 ? 's' : ''} sur {changements.length} changement{changements.length !== 1 ? 's' : ''}
                </span>
            </div>
        </div>

        {/* MODAL TRAITEMENT */}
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
                            <button
                                onClick={handleEditChangement}
                                className="acl-modal-btn edit"
                                style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#ffffff', border: '1px solid rgba(255, 255, 255, 0.2)' }}
                            >
                                <FiEdit2 /> Modifier
                            </button>
                            <button
                                onClick={() => setShowReportForm(!showReportForm)}
                                className="acl-modal-btn report"
                                style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#ffffff', border: '1px solid rgba(255, 255, 255, 0.2)' }}
                            >
                                <FiFileText /> Rapport
                            </button>
                            <button onClick={closeModals} className="close-btn-rfc-style" style={{ color: '#ffffff' }}>
                                <FiX size={24} />
                            </button>
                        </div>
                    </div>

                    <div className="modal-body acl-modal-body">
                        <div className="acl-modal-grid" style={{ display: 'block' }}>
                            <div>
                                <h3 style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', marginBottom: '1rem' }}><FiInfo /> Informations Générales</h3>

                                {showReportForm && (
                                    <div className="acl-panel acl-panel-report">
                                        <h4 className="acl-panel-title report"><FiFileText /> Nouveau Rapport</h4>
                                        <div className="acl-stack">
                                            <div className="acl-grid-2-1">
                                                <div>
                                                    <label className="acl-label-xs report">Titre du Rapport</label>
                                                    <input type="text" value={reportForm.titre_rapport} onChange={e => setReportForm({ ...reportForm, titre_rapport: e.target.value })} className="acl-input-report" placeholder="Ex: Rapport d'implémentation..." />
                                                </div>
                                                <div>
                                                    <label className="acl-label-xs report">Type</label>
                                                    <select value={reportForm.type_rapport} onChange={e => setReportForm({ ...reportForm, type_rapport: e.target.value })} className="acl-input-report acl-bg-white">
                                                        <option value="Audit">Audit</option>
                                                        <option value="Risque">Analyse de Risque</option>
                                                        <option value="Post-Incident">Post-Incident</option>
                                                        <option value="PIR">PIR</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <div>
                                                <label className="acl-label-xs report">Contenu</label>
                                                <textarea value={reportForm.contenu_rapport} onChange={e => setReportForm({ ...reportForm, contenu_rapport: e.target.value })} className="acl-input-report acl-textarea-report" placeholder="Rédigez le contenu du rapport..." />
                                            </div>
                                            <div className="acl-actions-end">
                                                <button onClick={() => setShowReportForm(false)} className="acl-link-btn report">Annuler</button>
                                                <button onClick={handleCreateReport} className="acl-solid-btn report">Enregistrer le Rapport</button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {editMode && (
                                    <div style={{ background: '#f0f9ff', padding: '1.5rem', borderRadius: '12px', border: '1px solid #bae6fd', marginBottom: '1.5rem' }}>
                                        <h4 style={{ margin: '0 0 1rem 0', color: '#0369a1', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><FiEdit2 /> Modifier le Changement</h4>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                                <div>
                                                    <label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Titre</label>
                                                    <input
                                                        type="text"
                                                        value={editForm.titre}
                                                        onChange={e => setEditForm({ ...editForm, titre: e.target.value })}
                                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none', background: 'white' }}
                                                        placeholder="Titre du changement..."
                                                    />
                                                </div>
                                                <div>
                                                    <label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Priorité</label>
                                                    <select
                                                        value={editForm.priorite}
                                                        onChange={e => setEditForm({ ...editForm, priorite: e.target.value })}
                                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none', background: 'white' }}
                                                    >
                                                        <option value="">Sélectionner...</option>
                                                        <option value="BASSE">Basse</option>
                                                        <option value="MOYENNE">Moyenne</option>
                                                        <option value="HAUTE">Haute</option>
                                                        <option value="CRITIQUE">Critique</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <div>
                                                <label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Description</label>
                                                <textarea
                                                    value={editForm.description}
                                                    onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none', minHeight: '80px', background: 'white' }}
                                                    placeholder="Description du changement..."
                                                />
                                            </div>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                                <div>
                                                    <label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Date début</label>
                                                    <input
                                                        type="datetime-local"
                                                        value={editForm.date_debut}
                                                        onChange={e => setEditForm({ ...editForm, date_debut: e.target.value })}
                                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none', background: 'white' }}
                                                    />
                                                </div>
                                                <div>
                                                    <label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Date fin</label>
                                                    <input
                                                        type="datetime-local"
                                                        value={editForm.date_fin}
                                                        onChange={e => setEditForm({ ...editForm, date_fin: e.target.value })}
                                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none', background: 'white' }}
                                                    />
                                                </div>
                                            </div>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                                <div>
                                                    <label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Environnement</label>
                                                    <select
                                                        value={editForm.environnement}
                                                        onChange={e => setEditForm({ ...editForm, environnement: e.target.value })}
                                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none', background: 'white' }}
                                                    >
                                                        <option value="">Sélectionner...</option>
                                                        {environments.map(env => (
                                                            <option key={env.id_env} value={env.id_env}>{env.nom_env}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div>
                                                    <label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '600' }}>Change Manager</label>
                                                    <select
                                                        value={editForm.id_manager}
                                                        onChange={e => setEditForm({ ...editForm, id_manager: e.target.value })}
                                                        style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', outline: 'none', background: 'white' }}
                                                    >
                                                        <option value="">Sélectionner...</option>
                                                        {changeManagers?.map(m => (
                                                            <option key={m?.id_user} value={m?.id_user}>{m?.prenom_user} {m?.nom_user}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                                                <button onClick={() => setEditMode(false)} style={{ background: 'transparent', border: 'none', color: '#0369a1', cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem' }}>Annuler</button>
                                                <button onClick={handleSaveEdit} style={{ background: '#0ea5e9', color: 'white', border: 'none', borderRadius: '8px', padding: '0.5rem 1rem', cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem' }}>Enregistrer</button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div>
                                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Environnement</label>
                                        <p style={{ fontSize: '0.95rem', color: '#0f172a', fontWeight: '600', margin: '0.25rem 0' }}>{selectedChangement.environnement?.nom_env || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Statut</label>
                                        <p style={{ margin: '0.25rem 0 0.5rem' }}>
                                            <span className={`status-badge status-${getStatusColor(selectedChangement.statut?.code_statut)}`}>
                                                {selectedChangement.statut?.libelle || 'Inconnu'}
                                            </span>
                                        </p>
                                    </div>
                                    <div>
                                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Date de création</label>
                                        <p style={{ fontSize: '0.95rem', color: '#0f172a', fontWeight: '600', margin: '0.25rem 0' }}>{new Date(selectedChangement.date_creation).toLocaleDateString()}</p>
                                    </div>
                                    <div>
                                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Change Manager</label>
                                        <p style={{ fontSize: '0.9rem', color: '#0f172a', fontWeight: '700', margin: '0.25rem 0' }}>
                                            {selectedChangement.changeManager
                                                ? `${selectedChangement.changeManager.prenom_user || ''} ${selectedChangement.changeManager.nom_user || ''}`.trim()
                                                : <span style={{ color: '#94a3b8', fontStyle: 'italic', fontWeight: '400' }}>Non assigné</span>
                                            }
                                        </p>
                                    </div>
                                    <div>
                                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Lié à la RFC</label>
                                        <p style={{ fontSize: '0.95rem', color: '#3b82f6', fontWeight: '600', margin: '0.25rem 0' }}>{selectedChangement.rfc ? `#${selectedChangement.rfc.code_rfc}` : 'Non lié'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="modal-footer-rfc-style">
                        <button className="btn-cancel-rfc-style" onClick={closeModals}>Fermer</button>
                    </div>
                </div>
            </div>
        )}


        {/* MODAL CRÉATION CHANGEMENT */}
        {showCreateChange && (
            <div className="modal-backdrop" onClick={closeModals}>
                <div className="modal-box glass-card" style={{ maxWidth: '600px', width: '100%', background: '#f0f9ff', border: '1px solid #bae6fd' }} onClick={e => e.stopPropagation()}>
                    <div className="modal-top-rfc-style" style={{ background: '#003366', borderBottom: '1px solid #002855', padding: '1.5rem 2rem' }}>
                        <div className="rfc-style-icon-wrapper" style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#ffffff', borderColor: 'rgba(255, 255, 255, 0.2)' }}><FiPlus /></div>
                        <div className="rfc-style-header-text" style={{ flexGrow: 1 }}>
                            <h2 style={{ color: '#ffffff' }}>Nouveau Changement</h2>
                            <div className="rfc-style-subtitle" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>Création d'un plan d'intervention</div>
                        </div>
                        <button onClick={closeModals} className="close-btn-rfc-style" style={{ color: '#ffffff' }}><FiX size={24} /></button>
                    </div>
                    <form onSubmit={handleCreateChangement}>
                        <div className="modal-body-rfc-style" style={{ padding: '2rem' }}>
                            <div className="acl-stack-lg">
                                <div className="form-group">
                                    <label className="acl-label-xs">Titre du Changement</label>
                                    <input className="acl-search-input" value={createForm.titre} onChange={e => setCreateForm({ ...createForm, titre: e.target.value })} required />
                                </div>
                                <div className="acl-grid-2-1">
                                    <div className="form-group">
                                        <label className="acl-label-xs">Environnement</label>
                                        <select className="acl-select" value={createForm.id_env} onChange={e => setCreateForm({ ...createForm, id_env: e.target.value })} required>
                                            <option value="">Sélectionner...</option>
                                            {environments.map(ev => <option key={ev.id_env} value={ev.id_env}>{ev.nom_env}</option>)}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="acl-label-xs">Priorité</label>
                                        <select className="acl-select" value={createForm.priorite} onChange={e => setCreateForm({ ...createForm, priorite: e.target.value })}>
                                            <option value="BASSE">Basse</option>
                                            <option value="MOYENNE">Moyenne</option>
                                            <option value="HAUTE">Haute</option>
                                            <option value="CRITIQUE">Critique</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label className="acl-label-xs">Description</label>
                                    <textarea className="acl-search-input" style={{ minHeight: '100px' }} value={createForm.description} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} />
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer" style={{ padding: '1.5rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                            <button type="button" onClick={closeModals} className="acl-link-btn">Annuler</button>
                            <button type="submit" className="btn-create-premium">Créer le Changement</button>
                        </div>
                    </form>
                </div>
            </div>
        )}

        {/* MODAL AFFICHAGE TÂCHES */}
        {showTasksModal && (
            <div className="modal-backdrop" onClick={closeModals}>
                <div className="modal-box glass-card" style={{ maxWidth: '750px', width: '100%', maxHeight: '90vh', overflowY: 'auto', background: '#f0f9ff', border: '1px solid #bae6fd' }} onClick={e => e.stopPropagation()}>
                    <div className="modal-top-rfc-style" style={{ background: '#003366', borderBottom: '1px solid #002855', padding: '1.5rem 2rem' }}>
                        <div className="rfc-style-icon-wrapper" style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#ffffff', borderColor: 'rgba(255, 255, 255, 0.2)' }}><FiLayers /></div>
                        <div className="rfc-style-header-text" style={{ flexGrow: 1 }}>
                            <h2 style={{ color: '#ffffff' }}>Suivi Opérationnel des Tâches</h2>
                            <div className="rfc-style-subtitle" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>Interventions pour {selectedChangement?.code_changement}</div>
                        </div>
                        <button onClick={closeModals} className="close-btn-rfc-style" style={{ color: '#ffffff' }}><FiX size={24} /></button>
                    </div>

                    <div className="acl-modal-body">
                        {showNewTaskForm && (
                            <div style={{ background: 'transparent', padding: '1rem 0', marginBottom: '1.5rem' }}>
                                <h4 style={{ margin: '0 0 1rem 0', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}><FiPlus /> Créer une nouvelle tâche</h4>
                                <form onSubmit={handleCreateTask}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.4rem' }}>Titre de la tâche *</label>
                                            <input
                                                type="text"
                                                value={newTaskForm.titre_tache}
                                                onChange={e => setNewTaskForm({ ...newTaskForm, titre_tache: e.target.value })}
                                                style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', background: 'white' }}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.4rem' }}>Priorité</label>
                                            <select
                                                value={newTaskForm.priorite}
                                                onChange={e => setNewTaskForm({ ...newTaskForm, priorite: e.target.value })}
                                                style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', background: 'white' }}
                                            >
                                                <option value="BASSE">Basse</option>
                                                <option value="MOYENNE">Moyenne</option>
                                                <option value="HAUTE">Haute</option>
                                                <option value="CRITIQUE">Critique</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div style={{ marginBottom: '1rem' }}>
                                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.4rem' }}>Description</label>
                                        <textarea
                                            value={newTaskForm.description}
                                            onChange={e => setNewTaskForm({ ...newTaskForm, description: e.target.value })}
                                            style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', minHeight: '60px', background: 'white' }}
                                        />
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.4rem' }}>Assigné à</label>
                                            <select
                                                value={newTaskForm.id_user}
                                                onChange={e => setNewTaskForm({ ...newTaskForm, id_user: e.target.value })}
                                                style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', background: 'white' }}
                                                required
                                            >
                                                <option value="">Sélectionner...</option>
                                                {implementeurs.map(m => (
                                                    <option key={m.id_user} value={m.id_user}>{m.prenom_user} {m.nom_user}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.4rem' }}>Début prévu (Optionnel)</label>
                                            <input
                                                type="datetime-local"
                                                value={newTaskForm.date_debut_prevue}
                                                onChange={e => setNewTaskForm({ ...newTaskForm, date_debut_prevue: e.target.value })}
                                                style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none', background: 'white' }}
                                            />
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                                        <button type="button" onClick={() => setShowNewTaskForm(false)} className="acl-link-btn" style={{ color: '#ef4444' }}>Annuler</button>
                                        <button type="submit" disabled={saving} className="btn-create-premium" style={{ padding: '8px 20px', borderRadius: '10px' }}>
                                            {saving ? 'Création...' : 'Créer la tâche'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}

                        {tasksToShow.length > 0 ? (
                            <div className="table-scroll-container" style={{ overflowX: 'auto', marginBottom: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                                <table className="acl-table" style={{ width: '100%', minWidth: '900px' }}>
                                    <thead>
                                        <tr className="acl-head-row">
                                            <th className="acl-th" style={{ background: '#f8fafc' }}>Code Tâche</th>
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
                                                <td className="acl-td" style={{ fontWeight: '700', color: '#3b82f6' }}>{task.code_tache || '—'}</td>
                                                <td className="acl-td" style={{ fontWeight: '600', color: '#1e293b' }}>{task.titre_tache || '—'}</td>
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
                                                        dropdownPosition='down'
                                                        onUpdate={(newId) => handleUpdateTaskStatus(task.id_tache, newId)}
                                                        getVariant={(val) => {
                                                            const s = taskStatuses.find(st => st.id_statut === val);
                                                            const code = s?.code_statut || '';
                                                            if (code === 'TERMINE' || code === 'REUSSI') return 'success';
                                                            if (code === 'EN_COURS') return 'warning';
                                                            if (code === 'ECHEC' || code === 'REJETE') return 'danger';
                                                            return 'default';
                                                        }}
                                                    />
                                                </td>
                                                <td className="acl-td">{task.implementeur?.prenom_user} {task.implementeur?.nom_user || '—'}</td>
                                                <td className="acl-td" style={{ textAlign: 'right' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleDeleteTask(task.id_tache); }}
                                                            style={{ background: '#fef2f2', color: '#ef4444', border: 'none', padding: '0.3rem', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                                            title="Supprimer"
                                                        >
                                                            <FiTrash2 size={16} />
                                                        </button>
                                                    </div>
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
                        <button
                            onClick={() => setShowNewTaskForm(!showNewTaskForm)}
                            style={{
                                padding: '0.75rem 1.5rem',
                                fontSize: '0.85rem',
                                background: '#f59e0b',
                                color: 'white',
                                border: 'none',
                                cursor: 'pointer',
                                borderRadius: '10px',
                                fontWeight: '700',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                boxShadow: '0 4px 12px rgba(245, 158, 11, 0.2)'
                            }}
                        >
                            <FiPlus /> Nouvelle Tâche
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* MODAL RAPPORT AUDIT */}
        {showReportForm && (
            <div className="modal-backdrop" onClick={closeModals}>
                <div className="modal-box glass-card" style={{ maxWidth: '600px', width: '100%' }} onClick={e => e.stopPropagation()}>
                    <div className="modal-header" style={{ padding: '1.5rem', borderBottom: '1px solid #e2e8f0' }}>
                        <h3 style={{ margin: 0, color: '#0f172a' }}>Générer le Rapport d'Audit</h3>
                    </div>
                    <div className="acl-modal-body">
                        <div className="acl-stack">
                            <input className="acl-search-input" placeholder="Titre du rapport" value={reportForm.titre_rapport} onChange={e => setReportForm({ ...reportForm, titre_rapport: e.target.value })} />
                            <textarea className="acl-search-input" style={{ minHeight: '150px' }} placeholder="Contenu du rapport..." value={reportForm.contenu_rapport} onChange={e => setReportForm({ ...reportForm, contenu_rapport: e.target.value })} />
                        </div>
                    </div>
                    <div className="modal-footer" style={{ padding: '1.5rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                        <button onClick={() => setShowReportForm(false)} className="acl-link-btn">Annuler</button>
                        <button onClick={handleCreateReport} className="btn-create-premium">Enregistrer le Rapport</button>
                    </div>
                </div>
            </div>
        )}

        {/* MODALS DE CONFIRMATION */}

        {confirmDel && (
            <ConfirmModal
                onCancel={() => setConfirmDel(null)}
                onConfirm={confirmDelete}
                title={confirmDel.title}
                message={confirmDel.message}
                loading={saving}
                danger={true}
            />
        )}

        {toast && (
            <Toast
                msg={toast.msg}
                type={toast.type}
                onClose={() => setToast(null)}
            />
        )}
    </div>
);
};

export default ChangeManagement;
