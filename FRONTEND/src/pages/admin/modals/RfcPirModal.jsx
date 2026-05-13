import React from 'react';
import { FiCheckCircle, FiX } from 'react-icons/fi';

const RfcPirModal = ({
  selectedRfc,
  closeModals,
  pirChecklist,
  setPirChecklist,
  pirAllChecked,
  handleDecision
}) => {
  if (!selectedRfc) return null;

  const pirItems = [
    { key: 'objectives', label: 'Objectifs atteints' },
    { key: 'incidents',  label: 'Aucun incident lié' },
    { key: 'rollback',   label: 'Plan de repli validé' },
    { key: 'stakeholders', label: 'Parties prenantes informées' },
  ];

  return (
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
            {pirItems.map(({ key, label }) => (
              <label key={key} className={`pir-item ${pirChecklist[key] ? 'checked' : ''}`}>
                <input
                  type="checkbox"
                  checked={pirChecklist[key]}
                  onChange={() => setPirChecklist(p => ({ ...p, [key]: !p[key] }))}
                />
                <div className="pir-check-icon"><FiCheckCircle /></div>
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="modal-footer">
          <button className="modal-btn modal-btn-cancel" onClick={closeModals}>Annuler</button>
          <button
            className="modal-btn modal-btn-approve"
            disabled={!pirAllChecked}
            onClick={() => handleDecision('CLOTUREE')}
          >
            Clôturer la RFC
          </button>
        </div>
      </div>
    </div>
  );
};

export default RfcPirModal;
