import React from 'react';
import { FiTrendingUp, FiCheck, FiX, FiFileText, FiEdit3 } from 'react-icons/fi';

const CabVotingTable = ({ 
  rfcs, 
  votes, 
  decisions, 
  currentUser, 
  handleEvaluationClick, 
  handleOpenRecommendations 
}) => {
  if (!rfcs || rfcs.length === 0) {
    return (
      <div className="cm-votes-view" style={{ display: 'flex', justifyContent: 'center', padding: '3rem', color: '#94a3b8' }}>
        Aucune RFC à évaluer pour cette session.
      </div>
    );
  }

  return (
    <div className="cm-votes-view">
      {rfcs.map(rfc => {
        const rfcVotes = votes.filter(v => v.id_rfc === rfc.id_rfc);
        const myVote = rfcVotes.find(v => (v.utilisateur?.id_user || v.id_user) === currentUser.id_user);
        const isClosed = decisions.some(d => d.id_rfc === rfc.id_rfc);
        const rfcDecision = decisions.find(d => d.id_rfc === rfc.id_rfc);

        return (
          <div 
            key={rfc.id_rfc} 
            className={`cm-rfc-vote-card ${isClosed ? 'closed' : ''}`} 
            onClick={() => handleEvaluationClick(rfc)} 
            style={{ cursor: 'pointer', position: 'relative' }}
          >
            <div className="cm-rvc-header">
              <div className="cm-rvc-title-box">
                <span className="cm-rfc-code">#{rfc.code_rfc}</span>
                <h4>{rfc.titre_rfc}</h4>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {rfcDecision && (
                  <div className={`cm-decision-badge ${rfcDecision.decision.toLowerCase()}`}>
                    {rfcDecision.decision}
                  </div>
                )}
                {myVote && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div className={`cm-v-tag ${myVote.valeur_vote.toLowerCase()}`}>
                      {myVote.valeur_vote}
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleOpenRecommendations(rfc); }}
                      className="cm-rec-icon-btn"
                      style={{ 
                        background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#6366f1', 
                        width: '28px', height: '28px', borderRadius: '6px', 
                        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' 
                      }}
                      title="Voir mes recommandations"
                    >
                      <FiFileText size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
            
            <div className="cm-rvc-stats-bar">
              <div className="cm-rvc-stat-item app">
                <span>{rfcVotes.filter(v => v.valeur_vote === 'APPROUVER').length}</span> Pour
              </div>
              <div className="cm-rvc-stat-item rej">
                <span>{rfcVotes.filter(v => v.valeur_vote === 'REJETER').length}</span> Contre
              </div>
            </div>
            
            {!isClosed && !myVote && (
              <div style={{ color: '#6366f1', fontSize: '0.85rem', fontWeight: 600, marginTop: '1rem', textAlign: 'right' }}>
                <FiEdit3 /> Évaluer et voter
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default CabVotingTable;
