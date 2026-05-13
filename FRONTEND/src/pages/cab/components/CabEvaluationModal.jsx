import React from 'react';
import { FiX, FiFileText, FiCheck, FiCheckCircle, FiTrendingUp } from 'react-icons/fi';

const CabEvaluationModal = ({
  show,
  onClose,
  rfc,
  evaluation,
  setEvaluation,
  submittingEval,
  handleSubmitEvaluation,
  handleVote,
  votes,
  decisions,
  currentUser
}) => {
  if (!show || !rfc) return null;

  const rfcVotes = votes.filter(v => v.id_rfc === rfc.id_rfc);
  const myVote = rfcVotes.find(v => (v.utilisateur?.id_user || v.id_user) === currentUser.id_user);
  const isClosed = decisions.some(d => d.id_rfc === rfc.id_rfc);

  return (
    <div className="cab-modal-backdrop" onClick={onClose}>
      <div className="cab-modal cab-modal--xl premium-evaluation" onClick={e => e.stopPropagation()}>
        <div className="modal-top-rfc-style premium">
          <div className="rfc-style-icon-wrapper">
            <FiFileText size={20} />
          </div>
          <div className="rfc-style-header-text">
            <h2>Évaluation Détaillée — #{rfc.code_rfc}</h2>
            <div className="rfc-style-subtitle">{rfc.titre_rfc}</div>
          </div>
          <button className="close-btn-rfc-style" onClick={onClose}><FiX size={24} /></button>
        </div>
        <div className="cab-modal-body">
          <div className="evaluation-form">
            
            {/* Détails RFC */}
            <div className="eval-section">
              <h3>📋 Détails de la RFC</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6', display: 'inline-block' }} />
                    Description
                  </div>
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.875rem 1rem', fontSize: '0.875rem', lineHeight: '1.7', color: rfc.description ? '#334155' : '#94a3b8', fontStyle: rfc.description ? 'normal' : 'italic', userSelect: 'text', minHeight: '72px' }}>
                    {rfc.description || 'Aucune description fournie.'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#8b5cf6', display: 'inline-block' }} />
                    Justification Business
                  </div>
                  <div style={{ background: '#faf5ff', border: '1px solid #e9d5ff', borderRadius: '10px', padding: '0.875rem 1rem', fontSize: '0.875rem', lineHeight: '1.7', color: rfc.justification ? '#4c1d95' : '#94a3b8', fontStyle: rfc.justification ? 'normal' : 'italic', userSelect: 'text', minHeight: '60px' }}>
                    {rfc.justification || 'Aucune justification fournie.'}
                  </div>
                </div>
              </div>
            </div>

            {/* Risque */}
            <div className="eval-section">
              <h3>⚠️ Évaluation des Risques</h3>
              <div className="risk-buttons" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {['FAIBLE', 'MOYEN', 'ELEVE', 'CRITIQUE'].map(risk => (
                  <button
                    key={risk}
                    type="button"
                    className={`risk-btn ${evaluation.niveau_risque === risk ? 'active' : ''}`}
                    onClick={() => setEvaluation({...evaluation, niveau_risque: risk})}
                    style={{ 
                      padding: '0.5rem 1rem', borderRadius: '8px', border: '2px solid transparent', cursor: 'pointer', fontWeight: '700', fontSize: '0.8rem',
                      '--risk-color': risk === 'FAIBLE' ? '#10b981' : risk === 'MOYEN' ? '#f59e0b' : risk === 'ELEVE' ? '#ef4444' : '#7c2d12',
                      borderColor: evaluation.niveau_risque === risk ? 'var(--risk-color)' : '#e2e8f0',
                      backgroundColor: evaluation.niveau_risque === risk ? 'var(--risk-color)' : 'white',
                      color: evaluation.niveau_risque === risk ? 'white' : '#64748b'
                    }}
                  >
                    {risk}
                  </button>
                ))}
              </div>
            </div>

            {/* Recommandations */}
            <div className="eval-section">
              <h3>💡 Recommandations & Conditions</h3>
              <div className="impact-grid">
                <div className="impact-field">
                  <label>Conditions d'exécution</label>
                  <textarea value={evaluation.conditions} onChange={e => setEvaluation({...evaluation, conditions: e.target.value})} rows={2} placeholder="Quelles sont les conditions impératives ?" />
                </div>
                <div className="impact-field">
                  <label>Sécurité / Rollback</label>
                  <textarea value={evaluation.securite_rollback} onChange={e => setEvaluation({...evaluation, securite_rollback: e.target.value})} rows={2} placeholder="Plan de secours..." />
                </div>
                <div className="impact-field">
                  <label>Précautions</label>
                  <textarea value={evaluation.precautions} onChange={e => setEvaluation({...evaluation, precautions: e.target.value})} rows={2} placeholder="Précautions techniques..." />
                </div>
              </div>
              <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn-primary" onClick={() => handleSubmitEvaluation(false)} disabled={submittingEval} style={{ background: '#7c3aed', borderColor: '#7c3aed', padding: '0.6rem 1.5rem', borderRadius: '10px' }}>
                  <FiCheck /> {submittingEval ? 'Enregistrement...' : 'Enregistrer mon avis'}
                </button>
              </div>
            </div>

            {/* VOTE SECTION */}
            {isClosed ? (
              <div className="eval-section" style={{ borderTop: '2px dashed #e2e8f0', paddingTop: '1.5rem', marginTop: '1.5rem', textAlign: 'center' }}>
                <h3 style={{ color: '#64748b' }}><FiCheckCircle /> Session Clôturée</h3>
                <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Une décision finale a déjà été prise pour cette RFC.</p>
              </div>
            ) : myVote ? (
              <div className="eval-section" style={{ borderTop: '2px dashed #e2e8f0', paddingTop: '1.5rem', marginTop: '1.5rem', textAlign: 'center' }}>
                <h3 style={{ color: '#10b981' }}><FiCheck /> Votre vote est enregistré</h3>
                <div style={{ marginTop: '0.5rem' }}>
                  <span className={`cm-v-tag ${myVote.valeur_vote.toLowerCase()}`} style={{ fontSize: '1rem', padding: '8px 24px' }}>
                    {myVote.valeur_vote}
                  </span>
                </div>
              </div>
            ) : (
              <div className="eval-section" style={{ borderTop: '2px dashed #e2e8f0', paddingTop: '1.5rem', marginTop: '1.5rem' }}>
                <h3 style={{ color: '#7c3aed' }}><FiTrendingUp /> Exprimer votre vote</h3>
                <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                  <button 
                    className="btn-vote-modal approve"
                    onClick={async () => {
                      const ok = await handleVote(rfc.id_rfc, 'APPROUVER');
                      if (ok) handleSubmitEvaluation();
                    }}
                    style={{ flex: 1, padding: '0.75rem', borderRadius: '10px', border: 'none', background: '#10b981', color: 'white', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                  >
                    <FiCheck /> APPROUVER
                  </button>
                  <button 
                    className="btn-vote-modal reject"
                    onClick={async () => {
                      const ok = await handleVote(rfc.id_rfc, 'REJETER');
                      if (ok) handleSubmitEvaluation();
                    }}
                    style={{ flex: 1, padding: '0.75rem', borderRadius: '10px', border: 'none', background: '#ef4444', color: 'white', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                  >
                    <FiX /> REJETER
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CabEvaluationModal;
