import React from 'react';
import { FiFileText, FiAlertCircle, FiX } from 'react-icons/fi';

const RecommendationList = ({ showRecDetails, setShowRecDetails, selectedRecs }) => {
  if (!showRecDetails) return null;

  return (
    <div className="cab-modal-backdrop" onClick={() => setShowRecDetails(false)}>
      <div className="cab-modal" style={{ background: '#f0f9ff', border: '1px solid #bae6fd' }} onClick={e => e.stopPropagation()}>
        <div className="cab-modal-header" style={{ 
          background: selectedRecs.empty ? '#fff1f2' : '#f0fdf4', 
          borderBottomColor: selectedRecs.empty ? '#fecaca' : '#bbf7d0' 
        }}>
          <div>
            <h2 style={{ color: selectedRecs.empty ? '#e11d48' : '#166534', display: 'flex', alignItems: 'center', gap: '10px' }}>
              {selectedRecs.empty ? <FiAlertCircle /> : <FiFileText />} 
              Recommandations du Comité
            </h2>
            <p>{selectedRecs.empty ? 'Aucune donnée disponible' : `RFC #${selectedRecs.code} · Mesures et conditions décidées`}</p>
          </div>
          <button className="modal-close" onClick={() => setShowRecDetails(false)}><FiX /></button>
        </div>
        
        <div className="cab-modal-body" style={{ padding: '2rem' }}>
          {selectedRecs.empty ? (
            <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
              <div style={{ fontSize: '3.5rem', color: '#fda4af', marginBottom: '1.5rem' }}>
                <FiAlertCircle />
              </div>
              <h3 style={{ color: '#1e293b', marginBottom: '0.5rem' }}>Aucune recommandation</h3>
              <p style={{ color: '#64748b', maxWidth: '300px', margin: '0 auto' }}>
                Le comité n'a pas encore enregistré de recommandations ou de conditions pour cette RFC.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: '12px', borderLeft: '4px solid #3b82f6' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>Conditions pour ce changement</label>
                <div style={{ fontSize: '0.95rem', color: '#1e293b', fontWeight: '600', lineHeight: '1.5' }}>
                  {selectedRecs.conditions}
                </div>
              </div>

              <div style={{ background: '#fff1f2', padding: '1.25rem', borderRadius: '12px', borderLeft: '4px solid #e11d48' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '800', color: '#991b1b', textTransform: 'uppercase', marginBottom: '8px' }}>Sécurité / Rollback</label>
                <div style={{ fontSize: '0.95rem', color: '#9f1239', fontWeight: '600', lineHeight: '1.5' }}>
                  {selectedRecs.securite_rollback}
                </div>
              </div>

              <div style={{ background: '#fefce8', padding: '1.25rem', borderRadius: '12px', borderLeft: '4px solid #ca8a04' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '800', color: '#854d0e', textTransform: 'uppercase', marginBottom: '8px' }}>Précautions à prendre</label>
                <div style={{ fontSize: '0.95rem', color: '#713f12', fontWeight: '600', lineHeight: '1.5' }}>
                  {selectedRecs.precautions}
                </div>
              </div>

              {selectedRecs.recommandations && (
                <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: '12px', borderLeft: '4px solid #6366f1' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '800', color: '#475569', textTransform: 'uppercase', marginBottom: '8px' }}>Notes additionnelles</label>
                  <div style={{ fontSize: '0.9rem', color: '#334155', fontStyle: 'italic' }}>
                    {selectedRecs.recommandations}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="cab-modal-footer">
          <button className={selectedRecs.empty ? "btn-danger" : "btn-primary"} style={{ width: '100%', padding: '0.8rem' }} onClick={() => setShowRecDetails(false)}>
            {selectedRecs.empty ? 'Compris' : 'Fermer'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RecommendationList;
