import React from 'react';
import { FiX, FiAlertCircle, FiFileText, FiAlertTriangle, FiCheckCircle, FiShield } from 'react-icons/fi';

const CabRecommendationsModal = ({ show, onClose, currentRecs }) => {
  if (!show || !currentRecs) return null;

  return (
    <div className="cab-modal-overlay" onClick={onClose}>
      <div className="cab-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
        <div className="cab-modal-header">
          <div className="header-with-icon">
            <div className="header-icon-circle" style={{ background: currentRecs.empty ? '#fff1f2' : '#eff6ff', color: currentRecs.empty ? '#e11d48' : '#3b82f6' }}>
              {currentRecs.empty ? <FiAlertCircle /> : <FiFileText />}
            </div>
            <div>
              <h2>Recommandations</h2>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>
                {currentRecs.empty ? 'Aucun avis enregistré' : `RFC #${currentRecs.rfcCode} · Vos analyses`}
              </p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}><FiX /></button>
        </div>
        <div className="cab-modal-body">
          {currentRecs.empty ? (
            <div style={{ textAlign: 'center', padding: '1rem' }}>
              <FiAlertTriangle size={48} color="#fca5a5" style={{ marginBottom: '1rem' }} />
              <p style={{ color: '#64748b' }}>Vous n'avez pas encore soumis de recommandations pour ce dossier.</p>
            </div>
          ) : (
            <div className="recommendations-grid">
              <div className="rec-item" style={{ gridColumn: '1 / -1', background: '#f8fafc', border: '1.5px solid #e2e8f0' }}>
                <div className="rec-label" style={{ color: '#1e293b' }}><FiAlertTriangle /> Niveau de Risque</div>
                <div className="rec-value">
                  <span style={{ 
                    padding: '4px 12px', borderRadius: '12px', background: '#334155', color: 'white', fontSize: '0.75rem', fontWeight: 800,
                    backgroundColor: currentRecs.niveau_risque === 'FAIBLE' ? '#10b981' : currentRecs.niveau_risque === 'MOYEN' ? '#f59e0b' : currentRecs.niveau_risque === 'ELEVE' ? '#ef4444' : '#7c2d12'
                  }}>
                    {currentRecs.niveau_risque}
                  </span>
                </div>
              </div>
              <div className="rec-item">
                <div className="rec-label"><FiCheckCircle /> Conditions d'exécution</div>
                <div className="rec-value">{currentRecs.conditions}</div>
              </div>
              <div className="rec-item">
                <div className="rec-label"><FiShield /> Sécurité / Rollback</div>
                <div className="rec-value">{currentRecs.securite_rollback}</div>
              </div>
              <div className="rec-item">
                <div className="rec-label"><FiAlertTriangle /> Précautions</div>
                <div className="rec-value">{currentRecs.precautions}</div>
              </div>
            </div>
          )}
        </div>
        <div className="cab-modal-footer">
          <button className="btn-close-rec" onClick={onClose}>Fermer</button>
        </div>
      </div>
    </div>
  );
};

export default CabRecommendationsModal;
