import React from 'react';
import { FiSearch } from 'react-icons/fi';

const CabMeetingList = ({ meetings, selectedMeetingId, searchTerm, setSearchTerm, onSelectMeeting, loading }) => {
  return (
    <div className="cm-sidebar">
      <div className="cm-sidebar-title">
        Sessions Planifiées<span className="cm-sidebar-badge">{meetings.length}</span>
      </div>
      <div className="cm-sidebar-search">
        <FiSearch className="cm-search-icon" />
        <input 
          type="text" 
          placeholder="Rechercher..." 
          value={searchTerm} 
          onChange={e => setSearchTerm(e.target.value)} 
        />
      </div>
      <div className="cm-scroll-list">
        {loading ? (
          <div className="cm-loading">Chargement...</div>
        ) : meetings.length === 0 ? (
          <div className="cm-loading" style={{ opacity: 0.7 }}>Aucune session trouvée</div>
        ) : (
          meetings.map(meeting => (
            <div 
              key={meeting.id_reunion} 
              className={`cm-meeting-item ${selectedMeetingId === meeting.id_reunion ? 'selected' : ''}`} 
              onClick={() => onSelectMeeting(meeting)}
            >
              <div className="cm-date-badge">
                <span className="cm-day">{new Date(meeting.date_reunion).getDate()}</span>
                <span className="cm-month">{new Date(meeting.date_reunion).toLocaleDateString('fr-FR', { month: 'short' })}</span>
              </div>
              <div className="cm-meeting-info">
                <div className="cm-meeting-title">{meeting.ordre_jour || 'Session CAB'}</div>
                <div className="cm-meeting-meta">{meeting.cab_nom}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default CabMeetingList;
