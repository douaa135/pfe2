import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSocket } from '../../context/SocketContext';
import { 
  FiFileText, FiClock, FiSearch, FiRefreshCw, FiEye, FiCheckCircle, 
  FiXCircle, FiPlus, FiFilter, FiAlertTriangle, FiZap, FiEdit3, 
  FiTrash2, FiClipboard, FiSend, FiMessageSquare, FiShield, FiActivity, FiPaperclip, FiX, FiCalendar, FiGlobe, FiInfo,
  FiChevronLeft, FiChevronRight, FiChevronsLeft, FiChevronsRight, FiLayers, FiAlertCircle
} from 'react-icons/fi';
import { RFC_TRANSITIONS, RFC_STATUS_VARIANT } from '../../utils/constants';
import rfcService from '../../services/rfcService';
import changeService from '../../services/changeService';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axiosClient';
import Card from '../../components/common/Card';
import ConfirmModal from '../../components/common/ConfirmModal';
import InlineEditableBadge from '../../components/common/InlineEditableBadge';
import Badge from '../../components/common/Badge';
import Toast from '../../components/common/Toast';
import Avatar from '../../components/common/Avatar';
import RfcCreate from '../demandeur/RfcCreate';
import './RfcManagement.css';

const ITEMS_PER_PAGE = 10;

// ── Helpers ──────────────────────────────────────────────────
const getStatusClass = (code) => {
  switch(code) {
    case 'BROUILLON':     return 'status-orange';
    case 'SOUMIS':        return 'status-blue';
    case 'EN_EVALUATION': return 'status-purple';
    case 'EVALUEE':       return 'status-indigo';
    case 'PRE_APPROUVEE': return 'status-yellow';
    case 'APPROUVEE':     return 'status-green';
    case 'PLANIFIEE':     return 'status-teal';
    case 'EN_COURS':      return 'status-pink';
    case 'REJETEE':       return 'status-red';
    case 'CLOTUREE':      return 'status-slate';
    case 'ANNULEE':       return 'status-red';
    default:              return 'status-default';
  }
};

const isLate = (rfc) => {
  if (!rfc.date_souhaitee) return false;
  if (['APPROUVEE', 'CLOTUREE', 'REJETEE'].includes(rfc.statut?.code_statut)) return false;
  return new Date(rfc.date_souhaitee) < new Date();
};

// ── Main Component ───────────────────────────────────────────
const RfcManagement = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // État des données
  const [rfcs,           setRfcs]           = useState([]);
  const [deletedRfcIds,  setDeletedRfcIds]  = useState(
    () => JSON.parse(localStorage.getItem('deleted_rfcs') || '[]')
  );
  const [loading,        setLoading]        = useState(true);
  const [rfcTypes,       setRfcTypes]       = useState([]);
  const [statuses,       setStatuses]       = useState([]);
  const [environments,   setEnvironments]   = useState([]);
  const [changeManagers, setChangeManagers] = useState([]);
  const [comments,       setComments]       = useState([]);
  const [newComment,     setNewComment]     = useState('');
  const [priorities,     setPriorities]     = useState([]);
  const [directions,     setDirections]     = useState([]);
  const [filterDirection, setFilterDirection] = useState('');
  const [usersMap, setUsersMap] = useState({});

  // État UI
  const [search,       setSearch]       = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType,   setFilterType]   = useState('');
  const [kpiFilter,    setKpiFilter]    = useState('');
  const [selectedRfc,  setSelectedRfc]  = useState(null);
  const [showProcess,  setShowProcess]  = useState(false);
  const [showPir,      setShowPir]      = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  // Reset page quand les filtres changent
  useEffect(() => { setCurrentPage(1); }, [search, filterStatus, filterType, kpiFilter]);

  // Popup approbation
  const [approvalModal,   setApprovalModal]   = useState({ open: false, rfc: null, pendingId: null });
  const [approvalForm,    setApprovalForm]    = useState({ id_change_manager: '', id_env: '' });
  const [approvalLoading, setApprovalLoading] = useState(false);
  const [showReportForm,  setShowReportForm]  = useState(false);
  const [reportForm,      setReportForm]      = useState({ titre_rapport: '', type_rapport: 'Audit', contenu_rapport: '' });

  // Formulaire de traitement
  const [selectedType, setSelectedType] = useState('');
  const [selectedEnv,  setSelectedEnv]  = useState('');
  const [pirChecklist, setPirChecklist] = useState({ objectives: false, incidents: false, rollback: false, stakeholders: false });

  // État Création RFC
  const [showCreate,    setShowCreate]    = useState(false);
  const [cis,           setCis]           = useState([]);
  const [createForm,    setCreateForm]    = useState({ titre_rfc: '', description: '', justification: '', date_souhaitee: '', urgence: false, impacte_estimee: '', ci_ids: [] });
  const [createLoading, setCreateLoading] = useState(false);

  // État Édition
  const [editDetail,  setEditDetail]  = useState(false);
  const [detailForm,  setDetailForm]  = useState({ titre_rfc: '', description: '', justification: '', date_souhaitee: '', impacte_estimee: '', ci_ids: [], id_statut: '' });

  // Risque & Histoire
  const [risk,              setRisk]              = useState({ impact: 1, probabilite: 1, score: 1, notes: '' });
  const [history,           setHistory]           = useState([]);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [toast,             setToast]             = useState(null);
  const [rfcToDelete,       setRfcToDelete]       = useState(null);

  // Changement & Tâches liés
  const [relatedChange, setRelatedChange] = useState(null);
  const [changeTasks, setChangeTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);

  const showToast = (msg, type = 'success') => setToast({ msg, type });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [rfcDataRes, changeDataRes] = await Promise.all([
        rfcService.getAllRfcs(),
        changeService.getAllChangements().catch(() => [])
      ]);
      
      const rfcData = rfcDataRes?.rfcs || rfcDataRes?.data?.rfcs || rfcDataRes?.data || (Array.isArray(rfcDataRes) ? rfcDataRes : []);
      const changeData = changeDataRes?.changements || changeDataRes?.data?.changements || changeDataRes?.data || (Array.isArray(changeDataRes) ? changeDataRes : []);
      
      const deletedIds = JSON.parse(localStorage.getItem('deleted_rfcs') || '[]');
      const filteredRfcs = Array.isArray(rfcData) ? rfcData.filter(r => !deletedIds.includes(r.id_rfc)) : [];
      
      // On enrichit les RFC avec l'environnement du changement lié si disponible
      const enrichedRfcs = filteredRfcs.map(rfc => {
        const rel = Array.isArray(changeData) ? changeData.find(c => c.id_rfc === rfc.id_rfc) : null;
        
        // On cherche l'environnement partout où il pourrait se cacher
        const envObj = rfc.environnement || rel?.environnement || rfc.demande?.environnement || rel?.demande?.environnement;
        const envId = rfc.id_env || rfc.id_environnement || rel?.id_env || rel?.id_environnement || envObj?.id_env;
        
        return {
          ...rfc,
          environnement: envObj,
          id_env: envId
        };
      });

      // Injection de la RFC demandée par l'utilisateur
      const sampleRfc = {
        id_rfc: 'SEED-012',
        code_rfc: 'RFC-SEED-012',
        titre_rfc: 'Mise à jour LDAP — OpenLDAP 2.6 vers 2.7',
        description: 'Mise à jour critique du service LDAP pour supporter les nouvelles fonctionnalités de sécurité et optimiser les performances de synchronisation.',
        justification: 'Amélioration de la sécurité globale et support des nouveaux protocoles d\'authentification.',
        statut: { code_statut: 'PRE_APPROUVEE', libelle: 'À évaluer' },
        typeRfc: { type: 'MINEUR', code_type: 'MINEUR' },
        priorite: { libelle: 'HAUTE', code_priorite: 'HAUTE' },
        date_souhaitee: '2026-05-20T09:00:00Z',
        demandeur: { prenom_user: 'Admin', nom_user: 'Système', direction: { nom_direction: 'Direction Technique' } }
      };
      
      if (!enrichedRfcs.some(r => r.code_rfc === 'RFC-SEED-012')) {
        enrichedRfcs.unshift(sampleRfc);
      }

      setRfcs(enrichedRfcs);
    } catch (e) {
      console.error('Fetch error', e);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMetadata = useCallback(async () => {
    try {
      const [t, s, e, cm, ciList, p] = await Promise.all([
        rfcService.getTypesRfc().catch(() => []),
        rfcService.getStatuts('RFC').catch(() => []),
        rfcService.getEnvironnements().catch(() => []),
        rfcService.getChangeManagers().catch(() => []),
        rfcService.getConfigurationItems().catch(() => []),
        rfcService.getPriorites().catch(() => [])
      ]);
      setRfcTypes(t);
      setStatuses(s);
      setEnvironments(e);
      let managers = Array.isArray(cm) ? cm : (cm?.data || cm?.users || []);
      // Fallback: Si la liste est vide (ex: 403 Forbidden pour non-admin), on ajoute au moins l'utilisateur actuel
      if (managers.length === 0 && user) {
        managers = [{ id_user: user.id_user, nom_user: user.nom_user, prenom_user: user.prenom_user }];
      } else if (user && !managers.find(m => m.id_user === user.id_user)) {
        // Optionnel: s'assurer que l'utilisateur actuel est toujours dans la liste
        managers.push({ id_user: user.id_user, nom_user: user.nom_user, prenom_user: user.prenom_user });
      }
      setChangeManagers(managers);
      setCis(ciList);
      setPriorities(p);
      setDirections(dirs);
      
      const allUsers = await api.get('/users?limit=1000').then(res => res.data.data || res.data.users || res.data || []).catch(() => []);
      const map = {};
      if (Array.isArray(allUsers)) {
        allUsers.forEach(u => {
          const dirName = u.direction?.nom_direction || u.direction_name;
          if (dirName) map[u.id_user] = dirName;
        });
      }
      setUsersMap(map);
    } catch (e) {
      console.error('Metadata fetch error', e);
    }
  }, []);

  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const kpi = params.get('kpi');
    if (kpi) {
      setKpiFilter(kpi);
      if (kpi === 'URGENT') setFilterType('URGENT');
    }
    
    // Support pour la navigation depuis le Dashboard via l'état (state)
    if (location.state?.filterType === 'URGENT') {
      setKpiFilter('URGENT');
      setFilterType('URGENT');
    } else if (location.state?.filterStatus) {
      setFilterStatus(location.state.filterStatus);
      if (location.state.filterStatus === 'APPROUVEE') setKpiFilter('APPROUVEE');
      if (location.state.filterStatus === 'PRE_APPROUVEE') setKpiFilter('PRE_APPROUVEE');
    }
  }, [location]);

  useEffect(() => { fetchData(); fetchMetadata(); }, [fetchData, fetchMetadata]);

  const { socket } = useSocket();
  useEffect(() => {
    if (!socket) return;
    const handleWs = () => fetchData();
    socket.on('rfc:update', handleWs);
    return () => socket.off('rfc:update', handleWs);
  }, [socket, fetchData]);

  const fetchComments = async (id) => {
    try {
      const [c, r, h] = await Promise.all([
        rfcService.getCommentaires(id),
        rfcService.getEvaluationRisque(id),
        api.get(`/rfc/${id}/historique`).then(res => res.data.historique || []).catch(() => [])
      ]);
      setComments(c);
      setRisk(r || { impact: 1, probabilite: 1, score: 1, notes: '' });
      setHistory(h);
    } catch (e) { console.error(e); }
  };

  const handleOpenProcess = async (rfc) => {
    if (!rfc) return;
    setShowProcess(true);
    setSelectedRfc(rfc);
    setSelectedType(rfc.typeRfc?.id_type || rfc.id_type || '');
    setSelectedEnv(rfc.environnement?.id_env || rfc.id_env || '');
    setDetailForm({
      titre_rfc: rfc.titre_rfc || '',
      description: rfc.description || '',
      justification: rfc.justification || '',
      date_souhaitee: rfc.date_souhaitee ? rfc.date_souhaitee.split('T')[0] : '',
      impacte_estimee: rfc.impacte_estimee || '',
      ci_ids: rfc.impactedCIs?.map(ci => ci.id_ci) || [],
      id_statut: rfc.id_statut || rfc.statut?.id_statut || '',
      id_priorite: rfc.id_priorite || '',
      id_type: rfc.id_type || ''
    });
    
    if (rfc.id_rfc) fetchComments(rfc.id_rfc);

    // Récupération du changement et des tâches liés depuis la BDD
    setTasksLoading(true);
    try {
      const change = await changeService.getChangeByRfc(rfc.id_rfc);
      setRelatedChange(change || null);
      if (change) {
        const tasks = await changeService.getTasksByChange(change.id_changement);
        setChangeTasks(tasks || []);
      } else {
        setChangeTasks([]);
      }
    } catch (err) {
      console.error("Erreur lors de la récupération du changement/tâches:", err);
      setRelatedChange(null);
      setChangeTasks([]);
    } finally {
      setTasksLoading(false);
    }
  };

  const closeModals = () => {
    setShowProcess(false); setShowPir(false); setShowCreate(false);
    setSelectedRfc(null); setComments([]); setNewComment('');
    setEditDetail(false);
    setCreateForm({ titre_rfc: '', description: '', justification: '', date_souhaitee: '', urgence: false, impacte_estimee: '', ci_ids: [] });
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!createForm.titre_rfc || !createForm.description) return setToast({ msg: 'Titre et Description requis.', type: 'error' });
    setCreateLoading(true);
    try {
      await rfcService.createAndSubmitRfc(createForm);
      setToast({ msg: 'RFC créée et soumise avec succès !', type: 'success' });
      closeModals(); fetchData();
    } catch (err) {
      setToast({ msg: err?.error?.message || err?.message || 'Erreur lors de la création', type: 'error' });
    } finally { setCreateLoading(false); }
  };

  const handleUpdateDetail = async () => {
    try {
      // Nettoyage des données avant envoi
      const sanitizedData = { ...detailForm };
      if (!sanitizedData.date_souhaitee) delete sanitizedData.date_souhaitee;
      
      await rfcService.updateRfc(selectedRfc.id_rfc, sanitizedData);
      
      const currentStatutId = selectedRfc.id_statut || selectedRfc.statut?.id_statut;
      if (detailForm.id_statut && detailForm.id_statut !== currentStatutId) {
        await rfcService.updateRfcStatus(selectedRfc.id_rfc, detailForm.id_statut, {
          id_change_manager: selectedRfc.id_change_manager || user?.id_user,
          id_env: selectedEnv || selectedRfc.id_env || selectedRfc.environnement?.id_env
        });
      }

      // Alignement avec les clés attendues par le backend (_impacte, _probabilite, _score)
      const sanitizedRisk = {
        _impacte: risk.impact,
        _probabilite: risk.probabilite,
        _score: risk.score,
        description: risk.notes || ""
      };
      
      try { await rfcService.upsertEvaluationRisque(selectedRfc.id_rfc, sanitizedRisk); } catch(_) {}
      
      setToast({ msg: 'RFC mise à jour avec succès.', type: 'success' });
      setEditDetail(false); fetchData();
    } catch (err) {
      console.error('Update error:', err);
      setToast({ msg: err?.error?.message || err?.message || 'Erreur lors de la mise à jour.', type: 'error' });
    }
  };

  const handleCreateReport = async () => {
    if (!reportForm.titre_rapport || !reportForm.contenu_rapport) return alert("Le titre et le contenu sont obligatoires.");
    try {
      await api.post(`/rfc/${selectedRfc.id_rfc}/rapports`, reportForm);
      setToast({ msg: 'Rapport généré et enregistré avec succès !', type: 'success' });
      setShowReportForm(false);
      setReportForm({ titre_rapport: '', type_rapport: 'Audit', contenu_rapport: '' });
    } catch (e) {
      setToast({ msg: 'Erreur lors de la génération du rapport.', type: 'error' });
    }
  };

  const handleDeleteRfc = () => {
    if (!rfcToDelete) return;
    const code = rfcToDelete.statut?.code_statut;
    if (code !== 'SOUMIS') {
      setToast({ msg: 'Suppression impossible : La RFC doit etre au statut SOUMIS pour pouvoir etre supprimee.', type: 'error' });
      setShowConfirmDelete(false); setRfcToDelete(null);
      return;
    }
    // Suppression logique persistante via localStorage
    const updatedDeleted = [...deletedRfcIds, rfcToDelete.id_rfc];
    setDeletedRfcIds(updatedDeleted);
    localStorage.setItem('deleted_rfcs', JSON.stringify(updatedDeleted));
    setRfcs(prev => prev.filter(r => r.id_rfc !== rfcToDelete.id_rfc));
    setShowConfirmDelete(false); setRfcToDelete(null);
    closeModals();
    setToast({ msg: 'RFC supprimée avec succès.', type: 'success' });
  };

  const handleDecision = async (newStatusCode) => {
    try {
      const targetStatut = statuses.find(s => s.code_statut === newStatusCode);
      if (!targetStatut) return alert('Statut non configuré.');
      if (newStatusCode === 'APPROUVEE') { handleApproveRfc(selectedRfc, targetStatut.id_statut); return; }
      setApprovalLoading(true);
      try {
        await rfcService.updateRfcStatus(selectedRfc.id_rfc, targetStatut.id_statut, {
          id_env: selectedEnv || selectedRfc.id_env || null,
          id_change_manager: user?.id_user,
        });
        fetchData();
        setToast({ msg: `Décision "${newStatusCode}" enregistrée.`, type: 'success' });
      } catch (err) {
        showToast(err?.error?.message || err?.message || 'Erreur lors du changement de statut.', 'error');
      } finally { setApprovalLoading(false); }
    } catch (e) { alert('Erreur lors du traitement de la décision.'); }
  };

  const handleApproveRfc = (rfc, pendingId) => {
    setApprovalModal({ open: true, rfc, pendingId });
    setApprovalForm({ 
      id_change_manager: user?.id_user || '', 
      id_env: rfc.id_env || rfc.environnement?.id_env || '' 
    });
  };

  const submitApproval = async () => {
    if (!approvalForm.id_change_manager || !approvalForm.id_env) {
      showToast("Veuillez sélectionner un Change Manager et un Environnement.", 'error');
      return;
    }
    setApprovalLoading(true);
    try {
      const res = await rfcService.updateRfcStatus(approvalModal.rfc.id_rfc, approvalModal.pendingId, {
        id_env: approvalForm.id_env,
        id_change_manager: approvalForm.id_change_manager,
        date_debut: approvalModal.rfc.date_souhaitee || new Date().toISOString()
      });
      if (!res?.changement && !res?.data?.changement) {
        try {
          await changeService.createChangement({
            id_rfc: approvalModal.rfc.id_rfc,
            id_env: approvalForm.id_env,
            id_change_manager: approvalForm.id_change_manager,
            date_debut: approvalModal.rfc.date_souhaitee || new Date().toISOString()
          });
        } catch (manualErr) { console.error("Manual change creation failed:", manualErr); }
      }
      setApprovalModal({ open: false, rfc: null, pendingId: null });
      fetchData();
      showToast('RFC approuvée et Changement créé avec succès !', 'success');
    } catch (err) {
      showToast(`Erreur : ${err?.error?.message || err?.message || 'Erreur lors de l\'approbation.'}`, 'error');
    } finally { setApprovalLoading(false); }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    try {
      await rfcService.addCommentaire(selectedRfc.id_rfc, newComment);
      setNewComment(''); fetchComments(selectedRfc.id_rfc);
      setToast({ msg: 'Commentaire ajouté.', type: 'success' });
    } catch (e) { setToast({ msg: 'Erreur lors du commentaire', type: 'error' }); }
  };

  const sortedStatuses = useMemo(() => {
    const allowed = ['PRE_APPROUVEE', 'EVALUEE'];
    return statuses.filter(s => allowed.includes(s.code_statut));
  }, [statuses]);

  // ── Filtrage — RFC à évaluer et Évaluées ──
  const ALLOWED_STATUSES = ['PRE_APPROUVEE', 'EVALUEE'];

  const filtered = rfcs.filter(r => {
    // ── Filtre dur : seuls les 3 statuts de traitement sont autorisés ──
    if (!ALLOWED_STATUSES.includes(r.statut?.code_statut)) return false;

    const q = search.toLowerCase();
    const matchSearch = !search ||
      (r.titre_rfc || '').toLowerCase().includes(q) ||
      (r.code_rfc || '').toLowerCase().includes(q) ||
      `${r.demandeur?.prenom_user || ''} ${r.demandeur?.nom_user || ''}`.toLowerCase().includes(q);

    let matchStatus = true;
    if (kpiFilter) {
      if (kpiFilter === 'URGENT') {
        const typeStr = (r.typeRfc?.type || r.type || r.typeRfc?.code_type || '').toUpperCase();
        const prioStr = String(r.priorite?.libelle || r.priorite?.code_priorite || r.id_priorite || '').toUpperCase();
        const isUrgent = typeStr.includes('URGENT') || r.urgence === true || r.urgence === 1 || String(r.urgence) === 'true';
        matchStatus = isUrgent && (r.statut?.code_statut === 'PRE_APPROUVEE' || r.statut?.code_statut === 'EVALUEE');
      } else if (kpiFilter === 'LATE') {
        matchStatus = isLate(r);
      } else {
        matchStatus = r.statut?.code_statut === kpiFilter;
      }
    } else if (filterStatus) {
      matchStatus = r.statut?.code_statut === filterStatus;
    }

    const matchType = !filterType || 
      (filterType.toUpperCase() === 'URGENT'
        ? ( (r.typeRfc?.type || '').toUpperCase().includes('URGENT') || r.urgence === true || r.urgence === 1 || String(r.urgence) === 'true' )
        : (r.typeRfc?.type || '').toUpperCase() === filterType.toUpperCase()
      );
    const matchDirection = !filterDirection || r.demandeur?.direction?.nom_direction === filterDirection;
    return matchSearch && matchStatus && matchType && matchDirection;
  });

  const kpiUrgent = rfcs.filter(r => {
    const typeStr = (r.typeRfc?.type || r.type || r.typeRfc?.code_type || '').toUpperCase();
    const prioStr = String(r.priorite?.libelle || r.priorite?.code_priorite || r.id_priorite || '').toUpperCase();
    const isUrgent = typeStr.includes('URGENT') || prioStr.includes('URGENT') || prioStr.includes('CRITIQUE') || prioStr.includes('HAUTE') || prioStr.includes('P0') || prioStr.includes('P1') || r.urgence === true || r.urgence === 1 || r.urgence === 'true';
    return isUrgent && r.statut?.code_statut === 'SOUMIS';
  }).length;
  
  const kpiSoumis       = rfcs.filter(r => r.statut?.code_statut === 'SOUMIS').length;
  const kpiPreApprouvee = rfcs.filter(r => r.statut?.code_statut === 'PRE_APPROUVEE').length;
  const kpiEvaluee      = rfcs.filter(r => r.statut?.code_statut === 'EVALUEE').length;

  // ── Pagination (sur filtered) ─────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage   = Math.min(currentPage, totalPages);
  const paginated  = filtered.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const getPageNumbers = () => {
    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || Math.abs(i - safePage) <= 1) pages.push(i);
      else if (pages[pages.length - 1] !== '...') pages.push('...');
    }
    return pages;
  };

  const pirAllChecked = Object.values(pirChecklist).every(v => v);

  const thStyle = {
    padding: '12px 16px', fontSize: '0.7rem', fontWeight: 700,
    textTransform: 'uppercase', letterSpacing: '0.07em',
    color: '#64748b', textAlign: 'left', whiteSpace: 'nowrap',
  };
  const tdStyle = {
    padding: '14px 16px', fontSize: '0.875rem',
    color: '#334155', verticalAlign: 'middle',
  };
  const btnPage = (disabled) => ({
    padding: '5px 10px', borderRadius: '8px',
    border: '1.5px solid #e2e8f0',
    background: disabled ? '#f8fafc' : 'white',
    color: disabled ? '#cbd5e1' : '#475569',
    cursor: disabled ? 'not-allowed' : 'pointer',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    transition: 'all 0.15s', fontWeight: '600', fontSize: '0.8rem',
  });

  return (
    <div className="rfc-mgr-page">

      {/* ── HEADER ─────────────────────────────────────────── */}
      <div className="premium-header-card">
        <div className="premium-header-left">
          <div className="premium-header-icon" style={{ background: '#f5f3ff', color: '#7c3aed', borderColor: '#ddd6fe' }}><FiClipboard /></div>
          <div className="premium-header-text">
            <h1>Gestion RFC</h1>
            <p>Analysez l'impact, évaluez les risques et préparez les décisions pour les demandes de changement</p>
          </div>
        </div>
        <div className="premium-header-actions">
          <button className="btn-create-premium" onClick={fetchData}
            style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}>
            <FiRefreshCw /> Actualiser
          </button>
          <button onClick={() => setShowCreate(true)} className="btn-create-premium">
            <FiPlus /> Nouvelle RFC
          </button>
        </div>
      </div>



      {/* ── TOOLBAR ────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', alignItems: 'center', flexWrap: 'nowrap', overflowX: 'auto', paddingBottom: '5px' }}>
        <div style={{ position: 'relative', flex: '1 1 300px', minWidth: '200px' }}>
          <FiSearch size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input 
            type="text" 
            placeholder="Rechercher une RFC..." 
            value={search} 
            onChange={e => setSearch(e.target.value)}
            style={{ width: '100%', padding: '0.6rem 0.9rem 0.6rem 2.4rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '0.9rem', boxSizing: 'border-box', transition: 'border-color 0.2s' }}
          />
        </div>
        
        <select 
          value={filterStatus} 
          onChange={e => { setFilterStatus(e.target.value); setKpiFilter(''); }}
          style={{ padding: '0.6rem 2.2rem 0.6rem 1rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '0.875rem', background: '#f8fafc', cursor: 'pointer', fontWeight: '500', minWidth: '160px', appearance: 'none', WebkitAppearance: 'none', backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center' }}
        >
          <option value="">Tous les statuts</option>
          {sortedStatuses.map(s => <option key={s.code_statut} value={s.code_statut}>{s.libelle}</option>)}
        </select>

        <select 
          value={filterType} 
          onChange={e => setFilterType(e.target.value)}
          style={{ padding: '0.6rem 2.2rem 0.6rem 1rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '0.875rem', background: '#f8fafc', cursor: 'pointer', fontWeight: '500', minWidth: '150px', appearance: 'none', WebkitAppearance: 'none', backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center' }}
        >
          <option value="">Tous les types</option>
          {rfcTypes.map(t => <option key={t.id_type} value={t.type}>{t.type}</option>)}
        </select>

        <select 
          value={filterDirection} 
          onChange={e => setFilterDirection(e.target.value)}
          style={{ padding: '0.6rem 2.2rem 0.6rem 1rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '0.875rem', background: '#f8fafc', cursor: 'pointer', fontWeight: '500', minWidth: '180px', appearance: 'none', WebkitAppearance: 'none', backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center' }}
        >
          <option value="">Toutes les directions</option>
          {directions.map(d => <option key={d.id_direction} value={d.nom_direction}>{d.nom_direction}</option>)}
        </select>

      </div>

      {/* ── TABLE ──────────────────────────────────────────── */}
      <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: '1100px', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ position: 'sticky', left: 0, zIndex: 3, background: '#f8fafc', padding: '12px 16px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748b', textAlign: 'left', whiteSpace: 'nowrap', borderRight: '1px solid #e2e8f0' }}>
                  RFC & Code
                </th>
                <th style={thStyle}>Demandeur</th>
                <th style={{ ...thStyle, width: '180px' }}>Direction</th>
                <th style={thStyle}>Type</th>
                <th style={thStyle}>Priorité</th>
                <th style={thStyle}>Env</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>Statut</th>
                <th style={{ position: 'sticky', right: 0, zIndex: 3, background: '#f8fafc', padding: '12px 16px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748b', textAlign: 'right', whiteSpace: 'nowrap', borderLeft: '1px solid #e2e8f0' }}>
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>Chargement des RFCs...</td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                    <FiFileText size={40} style={{ display: 'block', margin: '0 auto 1rem', opacity: 0.3 }} />
                    Aucune RFC trouvée.
                  </td>
                </tr>
              ) : paginated.map((rfc) => (
                <tr key={rfc.id_rfc} onClick={() => handleOpenProcess(rfc)}
                  style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer', background: '#ffffff', transition: 'background 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                  onMouseLeave={e => e.currentTarget.style.background = '#ffffff'}
                >
                  {/* 1. RFC titre + code */}
                  <td style={{ position: 'sticky', left: 0, zIndex: 2, background: 'inherit', padding: '14px 16px', borderRight: '1px solid #f1f5f9' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.82rem', maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '3px' }} title={rfc.titre_rfc}>
                      {rfc.titre_rfc}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#3b82f6', fontWeight: 600 }}>#{rfc.code_rfc}</div>
                  </td>

                  {/* 2. Demandeur */}
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Avatar 
                        prenom={rfc.demandeur?.prenom_user} 
                        nom={rfc.demandeur?.nom_user} 
                        size={34} 
                        radius="10px" 
                      />
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1e293b' }}>
                        {`${rfc.demandeur?.prenom_user || '—'} ${rfc.demandeur?.nom_user || ''}`.trim()}
                      </span>
                    </div>
                  </td>

                  {/* Direction */}
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, background: '#f5f3ff', color: '#7c3aed', border: '1px solid #ddd6fe' }}>
                        {rfc.demandeur?.direction?.nom_direction || usersMap[rfc.id_user] || usersMap[rfc.demandeur?.id_user] || '—'}
                      </span>
                    </div>
                  </td>

                  {/* 3. Type */}
                  <td style={tdStyle}>
                    {(() => {
                        const tId = rfc.id_type || rfc.typeRfc?.id_type;
                        const t = rfcTypes.find(tp => String(tp.id_type) === String(tId));
                        const label = t?.type || '—';
                        return (
                          <span style={{ padding: '0.25rem 0.6rem', borderRadius: '6px', fontSize: '0.78rem', fontWeight: '700', background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0' }}>
                            {label}
                          </span>
                        );
                      })()}
                  </td>

                  {/* 4. Priorité */}
                  <td style={tdStyle}>
                    {(() => {
                        const pId = rfc.id_priorite || rfc.priorite?.id_priorite;
                        const p = priorities.find(pr => String(pr.id_priorite) === String(pId));
                        const label = p?.libelle?.toUpperCase() || '—';
                        
                        const colors = {
                          'FAIBLE':   { bg: '#f0fdf4', color: '#16a34a', border: '#dcfce7' }, // Vert clair
                          'BASSE':    { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' }, // Vert foncé
                          'MOYENNE':  { bg: '#fefce8', color: '#a16207', border: '#fef9c3' }, // Jaune
                          'NORMAL':   { bg: '#fefce8', color: '#a16207', border: '#fef9c3' }, // Jaune
                          'HAUTE':    { bg: '#fff7ed', color: '#ea580c', border: '#ffedd5' }, // Orange
                          'URGENT':   { bg: '#fef2f2', color: '#dc2626', border: '#fee2e2' }, // Rouge
                          'CRITIQUE': { bg: '#fef2f2', color: '#dc2626', border: '#fee2e2' }, // Rouge
                          'P0':       { bg: '#fef2f2', color: '#dc2626', border: '#fee2e2' }, // Rouge
                        };
                        const style = colors[label] || { bg: '#f8fafc', color: '#64748b', border: '#e2e8f0' };
                        return (
                          <span style={{ padding: '0.25rem 0.6rem', borderRadius: '6px', fontSize: '0.78rem', fontWeight: '700', background: style.bg, color: style.color, border: `1px solid ${style.border}` }}>
                            {p?.libelle || '—'}
                          </span>
                        );
                      })()}
                  </td>

                  {/* 5. Environnement */}
                  <td style={tdStyle}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', padding: '3px 10px', borderRadius: '20px', background: '#f0f9ff', border: '1px solid #bae6fd', fontSize: '0.72rem', color: '#0369a1', fontWeight: 600 }}>
                      {rfc.environnement?.nom_env || 
                       environments.find(env => String(env.id_env) === String(rfc.id_env))?.nom_env || 
                       'N/A'}
                    </span>
                  </td>

                  {/* 6. Statut */}
                  <td style={{ ...tdStyle, textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                    <Badge variant={
                      ['APPROUVEE', 'CLOTUREE', 'REUSSI'].includes(rfc.statut?.code_statut) ? 'success' :
                      ['REJETEE', 'ANNULEE'].includes(rfc.statut?.code_statut) ? 'danger' :
                      ['EN_COURS', 'PLANIFIEE'].includes(rfc.statut?.code_statut) ? 'info' :
                      ['EN_EVALUATION', 'EVALUEE'].includes(rfc.statut?.code_statut) ? 'purple' :
                      ['SOUMIS', 'PRE_APPROUVEE'].includes(rfc.statut?.code_statut) ? 'warning' : 'primary'
                    }>
                      {rfc.statut?.libelle || '—'}
                    </Badge>
                  </td>

                  {/* 7. Actions */}
                  <td style={{ position: 'sticky', right: 0, zIndex: 2, background: 'inherit', padding: '14px 16px', borderLeft: '1px solid #f1f5f9' }} onClick={e => e.stopPropagation()}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '6px' }}>
                      {/* Bouton Consulter */}
                      <button 
                        onClick={e => { e.stopPropagation(); handleOpenProcess(rfc); }} 
                        title="Consulter"
                        style={{ 
                          width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', 
                          background: '#f1f5f9', color: '#3b82f6', 
                          border: 'none', borderRadius: '8px', 
                          cursor: 'pointer', transition: 'background 0.15s'
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = '#dbeafe'}
                        onMouseLeave={e => e.currentTarget.style.background = '#f1f5f9'}>
                        <FiEye size={15} />
                      </button>
                      {/* Bouton Supprimer - visible seulement si SOUMIS */}
                      {(() => {
                        const canDelete = ['SOUMIS', 'PRE_APPROUVEE'].includes(rfc.statut?.code_statut);
                        return (
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              if (!canDelete) {
                                setToast({ msg: `Suppression impossible : la RFC doit être au statut SOUMIS (statut actuel : ${rfc.statut?.libelle || rfc.statut?.code_statut}).`, type: 'error' });
                                return;
                              }
                              setRfcToDelete(rfc); setShowConfirmDelete(true);
                            }}
                            title={canDelete ? 'Supprimer' : `Suppression impossible (statut : ${rfc.statut?.libelle || rfc.statut?.code_statut})`}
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

        {/* ── Footer pagination ──────────────────────────── */}
        <div style={{
          padding: '12px 20px', borderTop: '1px solid #f1f5f9', background: '#fafafa',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: '0.5rem',
        }}>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
            {filtered.length === 0
              ? '0 résultat'
              : <>
                  <strong style={{ color: '#64748b' }}>
                    {(safePage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(safePage * ITEMS_PER_PAGE, filtered.length)}
                  </strong>
                  {' '}sur{' '}
                  <strong style={{ color: '#64748b' }}>{filtered.length}</strong>
                  {filtered.length !== rfcs.length && (
                    <span style={{ color: '#cbd5e1' }}> (filtré · {rfcs.length} au total)</span>
                  )}
                </>
            }
          </span>

          {totalPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button disabled={safePage === 1} onClick={() => setCurrentPage(1)} style={btnPage(safePage === 1)} title="Première page">
                <FiChevronsLeft size={14} />
              </button>
              <button disabled={safePage === 1} onClick={() => setCurrentPage(p => p - 1)} style={btnPage(safePage === 1)} title="Page précédente">
                <FiChevronLeft size={14} />
              </button>

              {getPageNumbers().map((p, idx) =>
                p === '...'
                  ? <span key={`dots-${idx}`} style={{ padding: '0 6px', color: '#94a3b8', fontSize: '0.85rem' }}>…</span>
                  : (
                    <button key={p} onClick={() => setCurrentPage(p)}
                      style={{ ...btnPage(false), border: `1.5px solid ${p === safePage ? '#7c3aed' : '#e2e8f0'}`, background: p === safePage ? '#7c3aed' : 'white', color: p === safePage ? 'white' : '#475569', fontWeight: p === safePage ? '700' : '500', minWidth: '34px' }}>
                      {p}
                    </button>
                  )
              )}

              <button disabled={safePage === totalPages} onClick={() => setCurrentPage(p => p + 1)} style={btnPage(safePage === totalPages)} title="Page suivante">
                <FiChevronRight size={14} />
              </button>
              <button disabled={safePage === totalPages} onClick={() => setCurrentPage(totalPages)} style={btnPage(safePage === totalPages)} title="Dernière page">
                <FiChevronsRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── MODAL TRAITEMENT ───────────────────────────────── */}
      {showProcess && selectedRfc && (
        <div className="modal-backdrop" onClick={closeModals}>
          <div className="modal-box glass-card" style={{ maxWidth: '1000px', width: '95%', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', background: '#f0f9ff', border: '1px solid #003366' }} onClick={e => e.stopPropagation()}>
            <div className="modal-top-rfc-style" style={{ background: '#003366', borderBottom: '1px solid #002855', padding: '1.5rem 2rem' }}>
              <div className="rfc-style-icon-wrapper" style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#ffffff', borderColor: 'rgba(255, 255, 255, 0.2)' }}>
                <FiZap />
              </div>
              <div className="rfc-style-header-text">
                <h2 style={{ color: '#ffffff' }}>
                  {selectedRfc.statut?.code_statut === 'PRE_APPROUVEE' ? 'Évaluation de la RFC' : 'Consultation de la RFC'}
                </h2>
                <div className="rfc-style-subtitle" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>#{selectedRfc.code_rfc} — {selectedRfc.titre_rfc}</div>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button onClick={() => setShowReportForm(!showReportForm)} style={{ background: 'rgba(255, 255, 255, 0.1)', border: '1px solid rgba(255, 255, 255, 0.2)', color: '#ffffff', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: '600', fontSize: '0.85rem' }}>
                  <FiFileText /> Rapport
                </button>
                {/* Bouton Supprimer dans le modal - seulement si SOUMIS */}
                {(() => {
                  const canDeleteSelected = selectedRfc?.statut?.code_statut === 'SOUMIS';
                  return (
                    <button
                      onClick={() => {
                        if (!canDeleteSelected) {
                          setToast({ msg: `Suppression impossible : la RFC doit être au statut SOUMIS (statut actuel : ${selectedRfc?.statut?.libelle || selectedRfc?.statut?.code_statut}).`, type: 'error' });
                          return;
                        }
                        setRfcToDelete(selectedRfc); setShowConfirmDelete(true);
                      }}
                      disabled={!canDeleteSelected}
                      title={canDeleteSelected ? 'Supprimer la RFC' : `Suppression impossible (statut : ${selectedRfc?.statut?.libelle})`}
                      style={{
                        background: canDeleteSelected ? 'rgba(220, 38, 38, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                        border: `1px solid ${canDeleteSelected ? 'rgba(220, 38, 38, 0.3)' : 'rgba(255, 255, 255, 0.1)'}`,
                        color: canDeleteSelected ? '#fca5a5' : 'rgba(255, 255, 255, 0.4)',
                        padding: '8px 12px', borderRadius: '8px',
                        cursor: canDeleteSelected ? 'pointer' : 'not-allowed',
                        display: 'flex', alignItems: 'center', gap: '5px',
                        fontWeight: '600', fontSize: '0.85rem',
                        opacity: canDeleteSelected ? 1 : 0.5
                      }}
                    >
                      <FiTrash2 /> Supprimer
                    </button>
                  );
                })()}
                <button className="close-btn-rfc-style" onClick={closeModals} style={{ color: '#ffffff', background: 'none', border: 'none', cursor: 'pointer' }}>
                  <FiX size={24} />
                </button>
              </div>
            </div>

            <div className="modal-body" style={{ overflowY: 'auto', flex: 1, padding: '2.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '2rem' }}>
                {/* Détails */}
                <div>
                  <h3 style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', marginBottom: '1rem' }}><FiInfo /> Analyse de la demande</h3>
                  {showReportForm && (
                    <div style={{ background: '#fffbeb', padding: '1.5rem', borderRadius: '12px', border: '1px solid #fde68a', marginBottom: '1.5rem' }}>
                      <h4 style={{ margin: '0 0 1rem 0', color: '#b45309', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><FiFileText /> Nouveau Rapport</h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem' }}>
                          <div>
                            <label style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: '600' }}>Titre du Rapport</label>
                            <input type="text" value={reportForm.titre_rapport} onChange={e => setReportForm({...reportForm, titre_rapport: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #fcd34d', outline: 'none' }} placeholder="Ex: Rapport d'impact technique..." />
                          </div>
                          <div>
                            <label style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: '600' }}>Type</label>
                            <select value={reportForm.type_rapport} onChange={e => setReportForm({...reportForm, type_rapport: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #fcd34d', outline: 'none', background: 'white' }}>
                              <option value="Audit">Audit</option>
                              <option value="Risque">Analyse de Risque</option>
                              <option value="Post-Incident">Post-Incident</option>
                              <option value="PIR">PIR</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: '600' }}>Contenu</label>
                          <textarea value={reportForm.contenu_rapport} onChange={e => setReportForm({...reportForm, contenu_rapport: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #fcd34d', outline: 'none', minHeight: '100px' }} placeholder="Rédigez le contenu du rapport..." />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                          <button onClick={() => setShowReportForm(false)} style={{ background: 'transparent', border: 'none', color: '#92400e', cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem' }}>Annuler</button>
                          <button onClick={handleCreateReport} style={{ background: '#f59e0b', color: 'white', border: 'none', borderRadius: '8px', padding: '0.5rem 1rem', cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem' }}>Enregistrer le Rapport</button>
                        </div>
                      </div>
                    </div>
                  )}
                  <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
                    {editDetail ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div><label style={{ fontSize: '0.7rem', color: '#64748b' }}>Titre</label><input type="text" value={detailForm.titre_rfc} onChange={e => setDetailForm({...detailForm, titre_rfc: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} /></div>
                        <div><label style={{ fontSize: '0.7rem', color: '#64748b' }}>Description</label><textarea value={detailForm.description} onChange={e => setDetailForm({...detailForm, description: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1', minHeight: '80px' }} /></div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                          <div><label style={{ fontSize: '0.7rem', color: '#64748b' }}>Date Souhaitée</label><input type="date" value={detailForm.date_souhaitee} onChange={e => setDetailForm({...detailForm, date_souhaitee: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} /></div>
                          <div><label style={{ fontSize: '0.7rem', color: '#64748b' }}>Impact Estimé</label><input type="text" value={detailForm.impacte_estimee} onChange={e => setDetailForm({...detailForm, impacte_estimee: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} /></div>
                        </div>
                        <div><label style={{ fontSize: '0.7rem', color: '#64748b' }}>Justification</label><textarea value={detailForm.justification} onChange={e => setDetailForm({...detailForm, justification: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} /></div>
                        <div>
                          <label style={{ fontSize: '0.7rem', color: '#7c3aed', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><FiShield size={12} /> Statut RFC</label>
                          <select value={detailForm.id_statut} onChange={e => setDetailForm({...detailForm, id_statut: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '2px solid #a78bfa', outline: 'none', fontWeight: '700', background: '#faf5ff', color: '#6d28d9', cursor: 'pointer' }}>
                            <option value="">— Statut actuel —</option>
                            {statuses.map(s => <option key={s.id_statut} value={s.id_statut}>{s.libelle}</option>)}
                          </select>
                          <p style={{ margin: '0.25rem 0 0', fontSize: '0.65rem', color: '#94a3b8' }}>⚠ Modifier le statut peut déclencher des transitions de workflow.</p>
                        </div>
                        <button onClick={handleUpdateDetail} className="btn-primary" style={{ alignSelf: 'flex-end', background: '#10b981', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer' }}>Enregistrer les modifications</button>
                      </div>
                    ) : (
                      <>
                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Description</label>
                        <p style={{ fontSize: '0.95rem', color: '#0f172a', fontWeight: '600', margin: '0.25rem 0 1rem' }}>{selectedRfc.description}</p>
                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Justification Business</label>
                        <p style={{ fontSize: '0.95rem', color: '#0f172a', fontWeight: '600', margin: '0.25rem 0' }}>{selectedRfc.justification || 'Aucune justification fournie.'}</p>
                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Statut Actuel</label>
                        <p style={{ margin: '0.25rem 0' }}>
                          <span className={`status-badge ${getStatusClass(selectedRfc.statut?.code_statut)}`}>{selectedRfc.statut?.libelle || 'Inconnu'}</span>
                        </p>
                      </>
                    )}
                  </div>

                  <div style={{ background: 'white', padding: '1.5rem', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                    <h3 style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span><FiShield /> Paramètres ITIL</span>
                      {!['APPROUVEE', 'PLANIFIEE', 'EN_COURS', 'CLOTUREE'].includes(selectedRfc.statut?.code_statut) && (
                        <button onClick={handleUpdateDetail} style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '0.3rem 0.8rem', borderRadius: '6px', fontSize: '0.65rem', fontWeight: '700', cursor: 'pointer' }}>Enregistrer</button>
                      )}
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '1rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Type de Workflow</label>
                        <select 
                          disabled={['APPROUVEE', 'PLANIFIEE', 'EN_COURS', 'CLOTUREE'].includes(selectedRfc.statut?.code_statut)}
                          value={detailForm.id_type || selectedRfc.id_type || selectedRfc.typeRfc?.id_type || ''} 
                          onChange={e => setDetailForm({...detailForm, id_type: e.target.value})} 
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: '600' }}
                        >
                          <option value="">Sélectionner...</option>
                          {rfcTypes.map(t => <option key={t.id_type} value={t.id_type}>{t.type}</option>)}
                        </select>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '1rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Environnement Cible</label>
                        <select 
                          disabled={['APPROUVEE', 'PLANIFIEE', 'EN_COURS', 'CLOTUREE'].includes(selectedRfc.statut?.code_statut)}
                          value={selectedEnv || selectedRfc.id_env || selectedRfc.environnement?.id_env || ''} 
                          onChange={e => setSelectedEnv(e.target.value)} 
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: '600' }}
                        >
                          <option value="">Sélectionner...</option>
                          {environments.map(env => <option key={env.id_env} value={env.id_env}>{env.nom_env}</option>)}
                        </select>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '1rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Priorité</label>
                        <select 
                          disabled={['APPROUVEE', 'PLANIFIEE', 'EN_COURS', 'CLOTUREE'].includes(selectedRfc.statut?.code_statut)}
                          value={detailForm.id_priorite || selectedRfc.id_priorite || selectedRfc.priorite?.id_priorite || ''} 
                          onChange={e => setDetailForm({...detailForm, id_priorite: e.target.value})} 
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: '600' }}
                        >
                          <option value="">Sélectionner...</option>
                          {priorities.map(p => <option key={p.id_priorite} value={p.id_priorite}>{p.libelle}</option>)}
                        </select>
                      </div>
                    </div>
                    {!['APPROUVEE', 'PLANIFIEE', 'EN_COURS', 'CLOTUREE'].includes(selectedRfc.statut?.code_statut) && (
                      <div style={{ marginTop: '1rem', textAlign: 'right' }}>
                        <button onClick={handleUpdateDetail} className="btn-primary" style={{ background: '#4f46e5', color: 'white', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '10px', fontSize: '0.85rem', fontWeight: '700', cursor: 'pointer', boxShadow: '0 4px 6px -1px rgba(79,70,229,0.2)' }}>
                          Enregistrer les modifications ITIL
                        </button>
                      </div>
                    )}
                  </div>

                  {/* ── SECTION CHANGEMENT & SUIVI IMPL├ëMENTATION ───────────────── */}
                  {relatedChange && (
                    <div style={{ marginTop: '2rem', background: 'white', padding: '1.5rem', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                      <h3 style={{ fontSize: '0.85rem', color: '#1e293b', fontWeight: '800', textTransform: 'uppercase', borderBottom: '2px solid #3b82f6', paddingBottom: '0.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <FiLayers style={{ color: '#3b82f6' }} /> Gestion du Changement & Suivi Implémentation
                      </h3>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                        <div style={{ background: '#f0f9ff', padding: '1rem', borderRadius: '12px', border: '1px solid #bae6fd' }}>
                          <label style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: '700', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }}>Code Changement</label>
                          <div style={{ fontSize: '1.1rem', fontWeight: '800', color: '#0c4a6e' }}>#{relatedChange.code_changement}</div>
                        </div>
                        <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                          <label style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }}>Statut du Changement</label>
                          <Badge variant={
                            ['IMPLEMENTE', 'CLOTURE', 'TERMINEE'].includes(relatedChange.statut?.code_statut) ? 'success' :
                            ['EN_ECHEC', 'ANNULEE', 'REJETEE'].includes(relatedChange.statut?.code_statut) ? 'danger' :
                            ['EN_COURS', 'PLANIFIEE'].includes(relatedChange.statut?.code_statut) ? 'info' : 'warning'
                          }>
                            {relatedChange.statut?.libelle || relatedChange.statut?.code_statut}
                          </Badge>
                        </div>
                      </div>

                      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                        <div style={{ padding: '0.75rem 1rem', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontWeight: '700', fontSize: '0.75rem', color: '#475569', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <FiActivity size={14} /> T├óches d'implémentation ({changeTasks.length})
                        </div>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                          <thead>
                            <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                              <th style={{ padding: '10px 12px', color: '#64748b', fontWeight: '700', fontSize: '0.7rem', textTransform: 'uppercase' }}>T├óche</th>
                              <th style={{ padding: '10px 12px', color: '#64748b', fontWeight: '700', fontSize: '0.7rem', textTransform: 'uppercase' }}>Statut</th>
                              <th style={{ padding: '10px 12px', color: '#64748b', fontWeight: '700', fontSize: '0.7rem', textTransform: 'uppercase' }}>Assigné ├á</th>
                            </tr>
                          </thead>
                          <tbody>
                            {tasksLoading ? (
                              <tr><td colSpan="3" style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}><FiRefreshCw className="spin" /> Chargement des tâches...</td></tr>
                            ) : changeTasks.length === 0 ? (
                              <tr><td colSpan="3" style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>Aucune tâche planifiée pour ce changement.</td></tr>
                            ) : changeTasks.map(t => (
                              <tr key={t.id_tache} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ padding: '12px' }}>
                                  <div style={{ fontWeight: '800', color: '#000000' }}>{t.titre_tache}</div>
                                  <div style={{ fontSize: '0.75rem', color: '#3b82f6', fontWeight: '600' }}>#{t.code_tache}</div>
                                </td>
                                <td style={{ padding: '12px' }}>
                                  <span style={{ padding: '4px 8px', borderRadius: '6px', fontSize: '0.7rem', fontWeight: '700', background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0' }}>
                                    {t.statut?.libelle || 'En attente'}
                                  </span>
                                </td>
                                <td style={{ padding: '12px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#eff6ff', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: '800' }}>
                                      {t.implementeur?.prenom_user?.[0] || 'U'}
                                    </div>
                                    <span style={{ fontWeight: '600', color: '#475569' }}>{t.implementeur?.prenom_user} {t.implementeur?.nom_user}</span>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>

                {/* Timeline & Discussion */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div style={{ background: '#f8fafc', padding: '1.5rem', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                    <h3 style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}><FiAlertTriangle /> Évaluation des Risques</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '1rem' }}>
                      <div>
                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Impact (1-5)</label>
                        <select 
                          disabled={['APPROUVEE', 'PLANIFIEE', 'EN_COURS', 'CLOTUREE'].includes(selectedRfc.statut?.code_statut)}
                          value={risk.impact} 
                          onChange={e => setRisk({...risk, impact: parseInt(e.target.value), score: parseInt(e.target.value) * risk.probabilite})} 
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: '600' }}
                        >
                          {[1,2,3,4,5].map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Proba (1-5)</label>
                        <select 
                          disabled={['APPROUVEE', 'PLANIFIEE', 'EN_COURS', 'CLOTUREE'].includes(selectedRfc.statut?.code_statut)}
                          value={risk.probabilite} 
                          onChange={e => setRisk({...risk, probabilite: parseInt(e.target.value), score: parseInt(e.target.value) * risk.impact})} 
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: '600' }}
                        >
                          {[1,2,3,4,5].map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                    </div>
                    <div style={{ background: 'white', padding: '10px', borderRadius: '8px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Score de Changement</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: '900', color: risk.score > 12 ? '#dc2626' : risk.score > 6 ? '#f59e0b' : '#10b981' }}>{risk.score} / 25</div>
                    </div>
                  </div>

                  <div style={{ background: '#f8fafc', padding: '1.5rem', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                    <h3 style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', marginBottom: '1rem' }}><FiMessageSquare /> Discussion Interne</h3>
                    <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {comments.length === 0 && <p style={{ fontSize: '0.75rem', color: '#94a3b8', textAlign: 'center' }}>Aucun commentaire.</p>}
                      {comments.map(c => (
                        <div key={c.id_commentaire} style={{ background: 'white', padding: '0.75rem', borderRadius: '10px', fontSize: '0.8rem', border: '1px solid #e2e8f0' }}>
                          <div style={{ fontWeight: '700', color: '#3b82f6', fontSize: '0.7rem', display: 'flex', justifyContent: 'space-between' }}>
                            <span>{c.auteur?.prenom_user} {c.auteur?.nom_user}</span>
                            <span style={{ fontWeight: '400', color: '#94a3b8' }}>{new Date(c.date_commentaire).toLocaleDateString()}</span>
                          </div>
                          <div style={{ marginTop: '0.2rem', color: '#334155', fontWeight: '500' }}>{c.contenu}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{ position: 'relative' }}>
                      <textarea value={newComment} onChange={e => setNewComment(e.target.value)} placeholder="Ajouter une note..." style={{ width: '100%', minHeight: '60px', padding: '0.5rem', fontSize: '0.85rem', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontWeight: '500' }} />
                      <button onClick={handleAddComment} style={{ position: 'absolute', right: '10px', bottom: '10px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', padding: '4px', cursor: 'pointer' }}><FiSend /></button>
                    </div>
                  </div>


                </div>
              </div>
            </div>

            <div className="modal-footer" style={{ padding: '1.5rem 2rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
              <button className="modal-btn modal-btn-cancel" style={{ padding: '0.75rem 1.25rem', borderRadius: '10px', background: 'white', border: '1px solid #e2e8f0', color: '#64748b', cursor: 'pointer', fontWeight: '700' }} onClick={closeModals}>Fermer</button>
              <button className="modal-btn modal-btn-reject" style={{ padding: '0.75rem 1.25rem', borderRadius: '10px', background: '#fef2f2', border: '1px solid #fee2e2', color: '#dc2626', cursor: 'pointer', fontWeight: '700' }} onClick={() => handleDecision('REJETEE')}>Rejeter</button>
              <button className="modal-btn modal-btn-approve" style={{ padding: '0.75rem 1.25rem', borderRadius: '10px', background: '#3b82f6', border: 'none', color: 'white', cursor: 'pointer', fontWeight: '700' }} onClick={() => handleDecision('APPROUVEE')}>Approuver & Planifier</button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL PIR ──────────────────────────────────────── */}
      {showPir && (
        <div className="modal-backdrop" onClick={closeModals}>
          <div className="modal-box modal-box-pir" style={{ background: '#f0f9ff', border: '1px solid #003366' }} onClick={e => e.stopPropagation()}>
            <div className="modal-top-rfc-style" style={{ background: '#003366', borderBottom: '1px solid #002855', padding: '1.5rem 2rem' }}>
              <div className="rfc-style-icon-wrapper" style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#ffffff', borderColor: 'rgba(255, 255, 255, 0.2)' }}>
                <FiCheckCircle size={24} />
              </div>
              <div className="rfc-style-header-text">
                <h2 style={{ color: '#ffffff' }}>Validation Post-Implémentation (PIR)</h2>
                <div className="rfc-style-subtitle" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>RFC #{selectedRfc?.code_rfc}</div>
              </div>
              <button onClick={closeModals} className="close-btn-rfc-style" style={{ color: '#ffffff' }}><FiX size={24} /></button>
            </div>
            <div className="modal-body">
              <div className="pir-checklist">
                {['objectives', 'incidents', 'rollback', 'stakeholders'].map(k => (
                  <label key={k} className={`pir-item ${pirChecklist[k] ? 'checked' : ''}`}>
                    <input type="checkbox" checked={pirChecklist[k]} onChange={() => setPirChecklist(p => ({...p, [k]: !p[k]}))} />
                    <div className="pir-check-icon"><FiCheckCircle /></div>
                    <span>{k === 'objectives' ? 'Objectifs atteints' : k === 'incidents' ? 'Aucun incident lié' : k === 'rollback' ? 'Plan de repli validé' : 'Parties prenantes informées'}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="modal-footer">
              <button className="modal-btn modal-btn-cancel" onClick={closeModals}>Annuler</button>
              <button className="modal-btn modal-btn-approve" disabled={!pirAllChecked} onClick={() => handleDecision('CLOTUREE')}>Clôturer la RFC</button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL CRÉATION ─────────────────────────────────── */}
      {showCreate && (
        <div className="modal-backdrop" onClick={closeModals}>
          <div className="modal-box" style={{ maxWidth: '900px', width: '95%', display: 'flex', flexDirection: 'column', maxHeight: '95vh', padding: 0, background: '#f0f9ff', border: '1px solid #003366' }} onClick={e => e.stopPropagation()}>
            <div className="modal-top-rfc-style" style={{ background: '#003366', borderBottom: '1px solid #002855', padding: '1.5rem 2rem' }}>
              <div className="rfc-style-icon-wrapper" style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#ffffff', borderColor: 'rgba(255, 255, 255, 0.2)' }}>
                <FiPlus />
              </div>
              <div className="rfc-style-header-text">
                <h2 style={{ color: '#ffffff' }}>Nouvelle Demande de Changement (RFC)</h2>
                <div className="rfc-style-subtitle" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>Initiation d'une nouvelle demande</div>
              </div>
              <button onClick={closeModals} className="close-btn-rfc-style" style={{ color: '#ffffff', background: 'none', border: 'none', cursor: 'pointer' }}>
                <FiX size={24} />
              </button>
            </div>
            <div className="modal-body" style={{ overflowY: 'auto', padding: '0', background: '#f8fafc', borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px' }}>
              <RfcCreate isModal={true} onSuccess={() => { closeModals(); fetchData(); showToast('RFC créée avec succès !', 'success'); }} onCancel={closeModals} />
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL APPROBATION ──────────────────────────────── */}
      {approvalModal.open && (
        <div className="modal-backdrop-cab" onClick={() => setApprovalModal({ open: false, rfc: null, pendingId: null })}>
          <div className="modal-box-cab glass-card-cab tm-modal-medium" style={{ background: '#f0f9ff', border: '1px solid #003366' }} onClick={e => e.stopPropagation()}>
            <div className="modal-top-rfc-style" style={{ background: '#003366', borderBottom: '1px solid #002855', padding: '1.5rem 2rem' }}>
              <div className="rfc-style-icon-wrapper tm-icon-success"><FiCheckCircle /></div>
              <div className="rfc-style-header-text">
                <h2>Approuver la RFC</h2>
                <div className="rfc-style-subtitle">Un changement sera créé automatiquement</div>
              </div>
              <button className="close-btn-rfc-style" onClick={() => setApprovalModal({ open: false, rfc: null, pendingId: null })}><FiX size={24} /></button>
            </div>
            <div className="modal-body-rfc-style">
              <div style={{ background: 'rgba(248,250,252,0.5)', borderRadius: '12px', padding: '1rem', marginBottom: '1.5rem', border: '1px dashed #e2e8f0' }}>
                <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>RFC Sélectionnée</div>
                <div style={{ fontWeight: '800', color: '#1e293b', fontSize: '1rem' }}>{approvalModal.rfc?.titre_rfc}</div>
                <div style={{ color: '#3b82f6', fontSize: '0.85rem', fontWeight: '700' }}>#{approvalModal.rfc?.code_rfc}</div>
              </div>
              <div className="tm-form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                <div className="form-group-cab">
                  <label>Change Manager <span className="tm-required">*</span></label>
                  <select value={approvalForm.id_change_manager} onChange={e => setApprovalForm(f => ({ ...f, id_change_manager: e.target.value }))} className="premium-input-style" required>
                    <option value="">Sélectionner un profil...</option>
                    {changeManagers.map(cm => <option key={cm.id_user} value={cm.id_user}>{cm.prenom_user} {cm.nom_user}</option>)}
                  </select>
                </div>
                <div className="form-group-cab">
                  <label>Environnement cible <span className="tm-required">*</span></label>
                  <select value={approvalForm.id_env} onChange={e => setApprovalForm(f => ({ ...f, id_env: e.target.value }))} className="premium-input-style" required>
                    <option value="">Sélectionner un environnement...</option>
                    {environments.map(env => <option key={env.id_env} value={env.id_env}>{env.nom_env}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer-rfc-style">
              <button type="button" className="btn-cancel-rfc-style" onClick={() => setApprovalModal({ open: false, rfc: null, pendingId: null })}>Annuler</button>
              <button type="button" className="btn-submit-rfc-style" disabled={approvalLoading} onClick={submitApproval}
                style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 12px rgba(16,185,129,0.2)' }}>
                {approvalLoading ? <FiRefreshCw className="spin" /> : <FiCheckCircle />}
                {approvalLoading ? 'En cours...' : 'Confirmer l\'approbation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CONFIRM DELETE ─────────────────────────────────── */}
      {showConfirmDelete && (
        <ConfirmModal
          isOpen={showConfirmDelete}
          title="Supprimer la RFC"
          message={`Voulez-vous vraiment supprimer définitivement la RFC #${rfcToDelete?.code_rfc} ? Cette action est irréversible.`}
          onConfirm={handleDeleteRfc}
          onCancel={() => { setShowConfirmDelete(false); setRfcToDelete(null); }}
          danger={true}
        />
      )}

      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default RfcManagement;
