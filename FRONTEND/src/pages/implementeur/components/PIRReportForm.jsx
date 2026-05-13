import React from 'react';
import { FiAlertCircle, FiCheckCircle, FiX, FiSend } from 'react-icons/fi';

const PIRReportForm = ({ 
  pirForm, 
  setPirForm, 
  handleSubmitResult 
}) => {
  if (!pirForm.show) return null;

  return (
    <div className="modal-overlay" onClick={() => setPirForm({ show: false })}>
      <div className="modal-content" style={{ borderRadius: '20px', overflow: 'hidden', maxWidth: '640px' }} onClick={e => e.stopPropagation()}>
        <div className="modal-top-rfc-style" style={{ background: '#003366', borderBottom: '1px solid #002855', padding: '1.5rem 2rem' }}>
          <div className="rfc-style-icon-wrapper" style={{ background: 'rgba(255,255,255,0.1)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.2)' }}>
            {pirForm.isEchec ? <FiAlertCircle /> : <FiCheckCircle />}
          </div>
          <div className="rfc-style-header-text">
            <h2 style={{ color: '#ffffff' }}>{pirForm.isEchec ? "Déclaration d'Échec" : 'Validation de Succès'}</h2>
            <div className="rfc-style-subtitle" style={{ color: 'rgba(255,255,255,0.75)' }}>
              {pirForm.isEchec ? 'Signalez le problème et le rollback' : "Confirmez la réussite de l'implémentation"}
            </div>
          </div>
          <button className="close-btn-rfc-style" onClick={() => setPirForm({ show: false })} style={{ color: '#ffffff' }}>
            <FiX size={22} />
          </button>
        </div>
        <div className="modal-body" style={{ background: '#f0f9ff' }}>
          <textarea
            placeholder="Détaillez votre compte-rendu d'exécution..."
            value={pirForm.description}
            onChange={e => setPirForm({ ...pirForm, description: e.target.value })}
            rows={12}
            className="pir-textarea"
            style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #bae6fd', outline: 'none', resize: 'vertical' }}
          />
          <div className="modal-actions" style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button 
              className={pirForm.isEchec ? 'btn-probleme' : 'btn-submit'} 
              onClick={handleSubmitResult} 
              disabled={!pirForm.description.trim()}
              style={{
                background: pirForm.isEchec ? '#ef4444' : '#22c55e',
                color: 'white',
                border: 'none',
                padding: '0.75rem 1.5rem',
                borderRadius: '8px',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                opacity: !pirForm.description.trim() ? 0.5 : 1
              }}
            >
              <FiSend className="btn-icon-gap" />
              Confirmer le Résultat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PIRReportForm;
