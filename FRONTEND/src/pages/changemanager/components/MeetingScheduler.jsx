import React from 'react';
import { FiCalendar, FiX, FiCheck, FiUserPlus } from 'react-icons/fi';

const MeetingScheduler = ({
  showCreateReunion,
  setShowCreateReunion,
  newReunion,
  setNewReunion,
  newReunionParticipants,
  setNewReunionParticipants,
  allCabProfiles,
  cabMembers,
  loading,
  handleCreateReunion,
  isCabMember,
  initials
}) => {
  if (!showCreateReunion) return null;

  return (
    <div className="cab-modal-backdrop" onClick={() => { setShowCreateReunion(false); setNewReunionParticipants([]); }}>
      <div className="cab-modal cab-modal--wide premium-evaluation" onClick={e => e.stopPropagation()}>
        <div className="modal-top-rfc-style premium">
          <div className="rfc-style-icon-wrapper">
            <FiCalendar size={20} />
          </div>
          <div className="rfc-style-header-text">
            <h2>Nouvelle Session CAB</h2>
            <div className="rfc-style-subtitle">Renseignez les informations de la session et sélectionnez les membres participants.</div>
          </div>
          <button className="close-btn-rfc-style" onClick={() => { setShowCreateReunion(false); setNewReunionParticipants([]); }}>
            <FiX size={24} />
          </button>
        </div>
        <form onSubmit={handleCreateReunion}>
          <div className="cab-modal-body create-reunion-body">
            {/* Colonne gauche : infos session */}
            <div className="create-col-left">
              <div className="cm-field">
                <label>Date de la session <span className="req">*</span></label>
                <input type="date" value={newReunion.date_reunion}
                  onChange={e => setNewReunion({ ...newReunion, date_reunion: e.target.value })} required />
              </div>
              <div className="cm-field-row">
                <div className="cm-field">
                  <label>Heure de début</label>
                  <input type="time" value={newReunion.heure_debut}
                    onChange={e => setNewReunion({ ...newReunion, heure_debut: e.target.value })} />
                </div>
                <div className="cm-field">
                  <label>Heure de fin</label>
                  <input type="time" value={newReunion.heure_fin}
                    onChange={e => setNewReunion({ ...newReunion, heure_fin: e.target.value })} />
                </div>
              </div>
              <div className="cm-field">
                <label>Ordre du jour</label>
                <textarea rows="4" value={newReunion.ordre_jour}
                  onChange={e => setNewReunion({ ...newReunion, ordre_jour: e.target.value })}
                  placeholder="Ex: Revue des RFC urgentes — Sprint 12" />
              </div>
            </div>

            {/* Colonne droite : sélection des participants */}
            <div className="create-col-right">
              <div className="participants-col-header">
                <label>Sélectionner des Comptes CAB</label>
                {newReunionParticipants.length > 0 && (
                  <span className="selected-count-badge">
                    {newReunionParticipants.length} sélectionné{newReunionParticipants.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>

              {/* Dropdown Select participants */}
              <div className="select-picker-container" style={{ marginBottom: '1.5rem' }}>
                <select 
                  className="premium-select"
                  disabled={allCabProfiles.length === 0}
                  onChange={(e) => {
                      const id = e.target.value;
                      if (!id) return;
                      const user = allCabProfiles.find(u => String(u.id_user) === String(id));
                      if (user && !newReunionParticipants.some(p => String(p.id_user) === String(id))) {
                          setNewReunionParticipants([...newReunionParticipants, user]);
                      }
                      e.target.value = ''; // Reset select
                  }}
                  style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '2px solid #bae6fd', background: 'white', fontSize: '0.9rem', cursor: 'pointer', outline: 'none', transition: 'all 0.2s' }}
                >
                  <option value="">
                    {loading ? '-- Chargement des comptes... --' : 
                     allCabProfiles.length === 0 ? '-- Aucun compte CAB trouvé en base --' : 
                     '-- Choisir un compte avec le rôle CAB --'}
                  </option>
                  {allCabProfiles
                    .filter(u => !newReunionParticipants.some(p => String(p.id_user) === String(u.id_user)))
                    .map(u => (
                      <option key={u.id_user} value={u.id_user}>
                        {u.prenom_user} {u.nom_user} ({u.direction?.nom_direction || u.email_user})
                      </option>
                    ))
                  }
                </select>
                {allCabProfiles.length === 0 && !loading && (
                  <div style={{ marginTop: '10px', padding: '10px', background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '8px', color: '#9a3412', fontSize: '0.8rem' }}>
                     <strong>Info :</strong> Aucun utilisateur avec le rôle technique 'MEMBRE_CAB' n'a été trouvé. Veuillez vérifier dans la gestion des utilisateurs (Admin).
                  </div>
                )}
                <p style={{ margin: '8px 0 0', fontSize: '0.75rem', color: '#64748b' }}>Seuls les utilisateurs ayant le rôle CAB sont listés ici.</p>
              </div>

              {/* List of selected participants */}
              <div className="selected-participants-list" style={{ maxHeight: '280px', overflowY: 'auto' }}>
                {newReunionParticipants.length === 0 ? (
                  <div className="cab-empty-list" style={{ padding: '2rem 1rem', background: '#f8fafc', borderRadius: '12px', border: '2px dashed #e2e8f0' }}>
                    <FiUserPlus size={32} style={{ color: '#cbd5e1', marginBottom: '12px' }} />
                    <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Aucun participant sélectionné.<br/>Utilisez la liste déroulante ci-dessus.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {newReunionParticipants.map(u => {
                      const isOfficial = isCabMember(u.id_user);
                      return (
                        <div key={u.id_user} className="selected-pilot-item" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: 'white', borderRadius: '10px', border: '1px solid #bae6fd', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ width: '32px', height: '32px', background: '#e0f2fe', color: '#0369a1', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '0.75rem' }}>{initials(u)}</div>
                            <div>
                              <div style={{ fontSize: '0.85rem', fontWeight: '700', color: '#1e293b' }}>
                                {u.prenom_user} {u.nom_user}
                                {isOfficial && <span style={{ marginLeft: '8px', fontSize: '0.65rem', background: '#dcfce7', color: '#166534', padding: '2px 6px', borderRadius: '4px' }}>Comité</span>}
                              </div>
                              <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{u.direction?.nom_direction || u.email_user}</div>
                            </div>
                          </div>
                          <button 
                            type="button"
                            onClick={() => setNewReunionParticipants(prev => prev.filter(p => p.id_user !== u.id_user))}
                            style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '6px', borderRadius: '6px', cursor: 'pointer', display: 'flex' }}
                          >
                            <FiX size={16} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

          </div>
          <div className="cab-modal-footer">
            <span className="member-count-info">
              {newReunionParticipants.length}/{cabMembers.length} membres sélectionnés
            </span>
            <button type="button" className="btn-cancel-modal" onClick={() => { setShowCreateReunion(false); setNewReunionParticipants([]); }}>Annuler</button>
            <button type="submit" className="btn-submit-modal"><FiCheck /> Créer la session</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MeetingScheduler;
