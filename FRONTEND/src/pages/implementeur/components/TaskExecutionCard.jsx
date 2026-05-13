import React from 'react';
import { 
  FiFileText, FiX, FiUser, FiCalendar, FiClock, 
  FiPlay, FiAlertCircle, FiCheckCircle 
} from 'react-icons/fi';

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

const TaskExecutionCard = ({ 
  showModal, 
  setShowModal, 
  selectedTask, 
  user, 
  handleUpdateStatus, 
  handleDeclarrerResultat 
}) => {
  if (!showModal || !selectedTask) return null;

  return (
    <div className="modal-overlay" onClick={() => setShowModal(false)}>
      <div className="modal-box-cab glass-card-cab tm-modal-large" style={{ maxWidth: '680px', background: '#f0f9ff', border: '1px solid #bae6fd' }} onClick={e => e.stopPropagation()}>

        {/* ── Header ── */}
        <div className="modal-top-rfc-style" style={{ background: '#003366', borderBottom: '1px solid #002855', padding: '1.5rem 2rem' }}>
          <div className="rfc-style-icon-wrapper" style={{ background: 'rgba(255,255,255,0.1)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.2)' }}>
            <FiFileText />
          </div>
          <div className="rfc-style-header-text">
            <h2 style={{ color: '#ffffff' }}>Détails de la Tâche</h2>
            <div className="rfc-style-subtitle" style={{ color: 'rgba(255,255,255,0.75)' }}>
              {selectedTask.code_tache} &bull; {selectedTask.changement?.code_changement || '—'}
              {selectedTask.changement?.rfc?.typeRfc?.type && (
                <span style={{ marginLeft: '8px', background: selectedTask.changement.rfc.typeRfc.type === 'URGENT' ? 'rgba(239,68,68,0.25)' : 'rgba(255,255,255,0.15)', padding: '1px 8px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700 }}>
                  {selectedTask.changement.rfc.typeRfc.type}
                </span>
              )}
              {selectedTask.changement?.rfc?.code_rfc && <span style={{ marginLeft: '8px' }}>&bull; {selectedTask.changement.rfc.code_rfc}</span>}
            </div>
          </div>
          <button className="close-btn-rfc-style" onClick={() => setShowModal(false)} style={{ color: '#ffffff' }}><FiX size={22} /></button>
        </div>

        {/* ── Corps ── */}
        <div className="modal-body" style={{ background: 'transparent' }}>
          <div className="tm-detail-grid">
            <div className="form-group-cab tm-col-span-2" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 700, margin: 0 }}>Titre de la Tâche</label>
              <div className="tm-detail-box tm-title-box">{selectedTask.titre_tache}</div>
            </div>
            <div className="form-group-cab tm-col-span-2" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 700, margin: 0 }}>Description</label>
              <div className="tm-detail-box tm-description-box">
                {selectedTask.description || 'Aucune description fournie.'}
              </div>
            </div>
            <div className="form-group-cab" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 700, margin: 0 }}>Statut</label>
              <div className="tm-detail-box">
                <span className={`status-badge status-badge-md ${getTaskStatusClass(selectedTask.statut?.code_statut)}`}>
                  {selectedTask.statut?.libelle || 'N/A'}
                </span>
              </div>
            </div>
            <div className="form-group-cab" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 700, margin: 0 }}>Priorité</label>
              <div className="tm-detail-box">
                <span style={{
                  padding: '3px 10px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: '700',
                  background: (selectedTask.priorite_code === 'CRITIQUE' || selectedTask.priorite_code === 'P5') ? '#fef2f2' : (selectedTask.priorite_code === 'HAUTE' || selectedTask.priorite_code === 'P4') ? '#fff7ed' : '#f0fdf4',
                  color: (selectedTask.priorite_code === 'CRITIQUE' || selectedTask.priorite_code === 'P5') ? '#ef4444' : (selectedTask.priorite_code === 'HAUTE' || selectedTask.priorite_code === 'P4') ? '#f97316' : '#22c55e'
                }}>
                  {selectedTask.priorite_code || 'NORMALE'}
                </span>
              </div>
            </div>
            <div className="form-group-cab" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 700, margin: 0 }}>Référence / Changement</label>
              <div className="tm-detail-box" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ color: '#2563eb', fontWeight: 800 }}>{selectedTask.code_tache}</span>
                {selectedTask.changement?.code_changement && (
                  <span style={{ fontSize: '0.8rem', background: '#e2e8f0', padding: '2px 6px', borderRadius: '4px', color: '#475569', fontWeight: 600 }}>{selectedTask.changement.code_changement}</span>
                )}
              </div>
            </div>
            <div className="form-group-cab" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 700, margin: 0 }}>Assigné à</label>
              <div className="tm-detail-box tm-detail-with-icon" style={{ display: 'flex', alignItems: 'center' }}>
                <FiUser className="tm-muted-icon"/>
                {user?.prenom_user} {user?.nom_user}
              </div>
            </div>
            <div className="form-group-cab" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 700, margin: 0 }}>Début prévu</label>
              <div className="tm-detail-box tm-detail-with-icon" style={{ display: 'flex', alignItems: 'center' }}>
                <FiCalendar className="tm-muted-icon"/>
                {selectedTask.date_debut_prevue ? new Date(selectedTask.date_debut_prevue).toLocaleString() : new Date(selectedTask.date_creation).toLocaleDateString()}
              </div>
            </div>
            <div className="form-group-cab" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 700, margin: 0 }}>Fin prévue</label>
              <div className="tm-detail-box tm-detail-with-icon" style={{ display: 'flex', alignItems: 'center' }}>
                <FiClock className="tm-muted-icon"/>
                {selectedTask.date_fin_prevue ? new Date(selectedTask.date_fin_prevue).toLocaleString() : selectedTask.duree ? `${selectedTask.duree}h estimées` : 'Non définie'}
              </div>
            </div>
          </div>
          
          {/* Actions */}
          <div className="modal-actions" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', width: '100%', gap: '1rem', marginTop: '1.5rem' }}>
            {selectedTask.statut?.code_statut === 'EN_ATTENTE' ? (
              <button className="btn-select" style={{ flex: 1, padding: '0.85rem' }} onClick={() => handleUpdateStatus(selectedTask.id_tache, 'EN_COURS')}>
                <FiPlay className="btn-icon-gap" /> Démarrer la tâche
              </button>
            ) : selectedTask.statut?.code_statut === 'EN_COURS' ? (
              <>
                <button className="btn-probleme" onClick={() => handleDeclarrerResultat(false)} style={{ flex: 1 }}>
                  <FiAlertCircle /> Signaler un Échec (Rollback)
                </button>
                <button className="btn-cloturer" onClick={() => handleDeclarrerResultat(true)} style={{ flex: 1 }}>
                  <FiCheckCircle /> Terminer l'exécution (Succès)
                </button>
              </>
            ) : (
              <div style={{ flex: 1, textAlign: 'center', color: '#64748b', fontWeight: 600, padding: '0.85rem', background: '#f1f5f9', borderRadius: '8px' }}>
                Tâche {selectedTask.statut?.libelle || 'Clôturée'}
              </div>
            )}
          </div>
          <div className="modal-note" style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#64748b' }}>
            <p><strong>Info:</strong> Vous devez d'abord démarrer la tâche. Si l'implémentation échoue, le Change Manager sera informé et la tâche sera marquée pour rollback.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskExecutionCard;
