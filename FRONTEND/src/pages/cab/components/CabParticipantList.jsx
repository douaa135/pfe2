import React from 'react';

const CabParticipantList = ({ participants, cabMembres }) => {
  return (
    <div className="cm-participants-view">
      <div className="cm-section-card">
        <h4>Membres Permanents</h4>
        <div className="cm-members-grid">
          {cabMembres?.map(m => {
            const isPresident = m.role === 'PRESIDENT';
            return (
              <div key={m.id_user} className="cm-member-badge-card" style={isPresident ? { border: '2px solid #fbbf24', background: '#fffbeb' } : {}}>
                <div className="cm-mbc-avatar" style={isPresident ? { background: '#fbbf24' } : {}}>
                  {(m.utilisateur?.prenom_user || '?')[0]}
                </div>
                <div className="cm-mbc-body">
                  <span>{m.utilisateur?.prenom_user} {m.utilisateur?.nom_user}</span>
                  {isPresident && <span style={{ fontSize: '0.65rem', color: '#b45309', fontWeight: 800 }}>PRÉSIDENT</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CabParticipantList;
