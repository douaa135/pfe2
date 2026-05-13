import React from 'react';

const ValidationWorkflow = ({
  selectedRfc,
  closeModals,
  handleDecision
}) => {
  const currentStatus = selectedRfc?.statut?.code_statut;
  const isPending = currentStatus === 'PRE_APPROUVEE' || currentStatus === 'SOUMIS';

  return (
    <div className="modal-footer" style={{ padding: '1.5rem 2rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
      <button 
        className="modal-btn modal-btn-cancel" 
        style={{ padding: '0.75rem 1.25rem', borderRadius: '10px', background: 'white', border: '1px solid #e2e8f0', color: '#64748b', cursor: 'pointer', fontWeight: '700' }} 
        onClick={closeModals}
      >
        Fermer
      </button>

      {isPending && (
        <>
          <button 
            className="modal-btn modal-btn-reject" 
            style={{ padding: '0.75rem 1.25rem', borderRadius: '10px', background: '#fef2f2', border: '1px solid #fee2e2', color: '#dc2626', cursor: 'pointer', fontWeight: '700' }} 
            onClick={() => handleDecision('REJETEE')}
          >
            Rejeter
          </button>
          
          <button 
            className="modal-btn modal-btn-approve" 
            style={{ padding: '0.75rem 1.25rem', borderRadius: '10px', background: '#3b82f6', border: 'none', color: 'white', cursor: 'pointer', fontWeight: '700' }} 
            onClick={() => handleDecision('APPROUVEE')}
          >
            Approuver & Planifier
          </button>
        </>
      )}
    </div>
  );
};

export default ValidationWorkflow;
