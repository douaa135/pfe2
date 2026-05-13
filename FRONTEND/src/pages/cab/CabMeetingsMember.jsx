import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  FiCalendar, FiClock, FiCheckCircle, FiUsers, FiTrendingUp,
  FiCheck, FiX, FiInfo, FiPlus, FiLayers, FiHash, FiShield, FiSearch, FiAlertTriangle,
  FiFileText, FiAlertCircle, FiThumbsUp, FiThumbsDown, FiMinus, FiEdit3, FiSave, FiMessageSquare
} from 'react-icons/fi';
import api from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import ConfirmModal from '../../components/common/ConfirmModal';
import Toast from '../../components/common/Toast';
import '../changemanager/CabMeetings.css';

import CabMeetingList from './components/CabMeetingList';
import CabVotingTable from './components/CabVotingTable';
import CabParticipantList from './components/CabParticipantList';
import CabEvaluationModal from './components/CabEvaluationModal';
import CabRecommendationsModal from './components/CabRecommendationsModal';

const CabMeetingsMember = () => {
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [meetings, setMeetings]         = useState([]);
  const [cabs, setCabs]                 = useState([]);
  const [selectedCab, setSelectedCab]   = useState(null);
  const [loading, setLoading]           = useState(true);
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [rfcs, setRfcs]                 = useState([]);
  const [votes, setVotes]               = useState([]);
  const [participants, setParticipants] = useState([]);
  const [decisions, setDecisions]       = useState([]);
  const [activeTab, setActiveTab]       = useState('rfcs_votes');
  const [toast, setToast]               = useState(null);
  const [showRecModal, setShowRecModal] = useState(false);
  const [currentRecs, setCurrentRecs]   = useState(null);
  const [votingRfcId, setVotingRfcId]   = useState(null); 
  const [voteResultModal, setVoteResultModal] = useState(null);
  const [kpiFilter, setKpiFilter]       = useState('');
  const [searchTerm, setSearchTerm]     = useState('');

  // ── Evaluation Modal State ──
  const [showEvaluationModal, setShowEvaluationModal] = useState(false);
  const [selectedRfcForEval, setSelectedRfcForEval]   = useState(null);
  const [submittingEval, setSubmittingEval]           = useState(false);
  const [evaluation, setEvaluation] = useState({
    impact_business:   '',
    impact_technique:  '',
    impact_securite:   '',
    niveau_risque:     'FAIBLE',
    tests_valides:     false,
    conditions:        '',
    securite_rollback: '',
    precautions:       '',
  });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const cabsRes = await api.get('/cab');
      const allCabs = cabsRes?.data?.cabs || cabsRes?.cabs || [];
      setCabs(allCabs);

      const allMeetings = [];
      for (const cab of allCabs) {
        const isMember = cab.membres?.some(
          m => m.id_user === currentUser.id_user || m.utilisateur?.id_user === currentUser.id_user
        );
        if (!isMember) continue;

        try {
          const rRes = await api.get(`/cab/${cab.id_cab}/reunions`);
          const reunions = rRes?.data?.reunions || rRes?.reunions || [];
          reunions.forEach(r => allMeetings.push({
            ...r,
            id_cab:      cab.id_cab,
            cab_nom:     cab.nom_cab,
            cab_type:    cab.type_cab,
            cab_membres: cab.membres || []
          }));
        } catch (_) { }
      }
      setMeetings(allMeetings);
    } catch (error) {
      console.error('Erreur chargement:', error);
    } finally {
      setLoading(false);
    }
  }, [currentUser.id_user]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setKpiFilter(params.get('kpi') || '');
  }, [location.search]);

  const fetchMeetingDetails = useCallback(async (meetingId) => {
    try {
      const [rfcsRes, votesRes, partsRes, decsRes] = await Promise.all([
        api.get(`/reunions/${meetingId}/rfcs`),
        api.get(`/reunions/${meetingId}/votes`),
        api.get(`/reunions/${meetingId}/participants`),
        api.get(`/reunions/${meetingId}/decisions`),
      ]);
      setRfcs(rfcsRes?.data?.rfcs         || rfcsRes?.rfcs         || []);
      setVotes(votesRes?.data?.votes       || votesRes?.votes       || []);
      setParticipants(partsRes?.data?.participants || partsRes?.participants || []);
      setDecisions(decsRes?.data?.decisions || decsRes?.decisions   || []);
    } catch (error) {
      console.error('Erreur détails réunion:', error);
      setToast({ msg: 'Erreur lors du chargement des détails.', type: 'error' });
    }
  }, []);

  const handleSelectMeeting = (meeting) => {
    setSelectedMeeting(meeting);
    fetchMeetingDetails(meeting.id_reunion);
  };

  const handleVote = async (rfcId, voteValue) => {
    if (!selectedMeeting) return;
    setVotingRfcId(rfcId);
    try {
      await api.post(
        `/reunions/${selectedMeeting.id_reunion}/rfcs/${rfcId}/votes`,
        { id_user: currentUser.id_user, valeur_vote: voteValue }
      );
      
      // Success modal
      setVoteResultModal({
        type: voteValue === 'APPROUVER' ? 'success' : 'error',
        label: voteValue === 'APPROUVER' ? 'Vote « Approuver » enregistré !' : 'Vote « Rejeter » enregistré.'
      });

      await fetchMeetingDetails(selectedMeeting.id_reunion);
      return true;
    } catch (error) {
      const msg = error?.error?.message || error?.message || 'Erreur lors du vote';
      setToast({ msg, type: 'error' });
      return false;
    } finally {
      setVotingRfcId(null);
    }
  };

  const handleEvaluationClick = async (rfc) => {
    // 1. Fetch full RFC details
    try {
      const detailRes = await api.get(`/rfc/${rfc.id_rfc}`);
      const fullRfc = detailRes.data?.rfc || detailRes.data?.data?.rfc || detailRes.data;
      const rfcToUse = Array.isArray(fullRfc) ? fullRfc[0] : fullRfc;
      setSelectedRfcForEval(rfcToUse || rfc);
    } catch (e) {
      console.error("Erreur fetch RFC details:", e);
      setSelectedRfcForEval(rfc);
    }

    setEvaluation({
      impact_business:   '',
      impact_technique:  '',
      impact_securite:   '',
      niveau_risque:     'FAIBLE',
      tests_valides:     false,
      conditions:        '',
      securite_rollback: '',
      precautions:       '',
    });

    try {
      const riskRes = await api.get(`/rfc/${rfc.id_rfc}/evaluation-risque`);
      const globalEval = riskRes.data?.evaluation || riskRes.data?.data?.evaluation;
      if (globalEval && globalEval.description) {
        try {
          const p = JSON.parse(globalEval.description);
          setEvaluation(prev => ({
            ...prev,
            impact_business:  p.impact_business || '',
            impact_technique: p.impact_technique || '',
            niveau_risque:    p.niveau_risque || 'FAIBLE',
          }));
        } catch(e){}
      }
    } catch(e){}

    try {
      const commRes = await api.get(`/rfc/${rfc.id_rfc}/commentaires`);
      const allComments = commRes.data?.commentaires || commRes.data?.data?.commentaires || [];
      // Find the LATEST JSON comment from current user
      const myComment = [...allComments]
        .reverse()
        .find(c => (c.utilisateur?.id_user || c.id_user) === currentUser.id_user && c.contenu?.startsWith('{'));
        
      if (myComment) {
        try {
          const p = JSON.parse(myComment.contenu);
          setEvaluation(prev => ({
            ...prev,
            impact_business:   p.impact_business || '',
            impact_technique:  p.impact_technique || '',
            niveau_risque:     p.niveau_risque || 'FAIBLE',
            conditions:        p.conditions || '',
            securite_rollback: p.securite_rollback || '',
            precautions:       p.precautions || '',
          }));
        } catch(e){}
      } else {
        // Fallback: try to get global risk if no personal comment yet
        try {
          const riskRes = await api.get(`/rfc/${rfc.id_rfc}/evaluation-risque`);
          const globalEval = riskRes.data?.evaluation || riskRes.data?.data?.evaluation;
          if (globalEval && globalEval.description) {
            const p = JSON.parse(globalEval.description);
            setEvaluation(prev => ({
              ...prev,
              impact_business:  p.impact_business || '',
              impact_technique: p.impact_technique || '',
              niveau_risque:    p.niveau_risque || 'FAIBLE',
            }));
          }
        } catch(e){}
      }
    } catch(e){}

    setShowEvaluationModal(true);
  };

  const handleOpenRecommendations = async (rfc) => {
    try {
      const res = await api.get(`/rfc/${rfc.id_rfc}/commentaires`);
      const allComments = res.data?.commentaires || res.data?.data?.commentaires || [];
      // Look for the LATEST JSON comment
      const myComment = [...allComments].reverse().find(c => 
        (c.utilisateur?.id_user || c.id_user) === currentUser.id_user && 
        c.contenu && c.contenu.startsWith('{')
      );

      if (myComment) {
        const p = JSON.parse(myComment.contenu);
        setCurrentRecs({
          rfcCode: rfc.code_rfc,
          niveau_risque: p.niveau_risque || 'FAIBLE',
          impact_business: p.impact_business || '—',
          impact_technique: p.impact_technique || '—',
          conditions: p.conditions || '—',
          securite_rollback: p.securite_rollback || '—',
          precautions: p.precautions || '—',
          empty: false
        });
      } else {
        setCurrentRecs({ empty: true });
      }
      setShowRecModal(true);
    } catch (error) {
      setToast({ msg: "Impossible de charger les recommandations.", type: 'error' });
    }
  };

  const handleSubmitEvaluation = async (shouldClose = true) => {
    if (!selectedRfcForEval) return;
    setSubmittingEval(true);
    try {
      const motif = JSON.stringify({
        impact_business:   evaluation.impact_business,
        impact_technique:  evaluation.impact_technique,
        niveau_risque:     evaluation.niveau_risque,
        conditions:        evaluation.conditions,
        securite_rollback: evaluation.securite_rollback,
        precautions:       evaluation.precautions,
      });
      await api.post(`/rfc/${selectedRfcForEval.id_rfc}/commentaires`, { contenu: motif });
      
      if (shouldClose) {
        setShowEvaluationModal(false);
      }
      
      setToast({ msg: 'Recommandations enregistrées.', type: 'success' });
    } catch (error) {
      const msg = error?.error?.message || error?.message || 'Erreur lors de la sauvegarde';
      setToast({ msg, type: 'error' });
    } finally {
      setSubmittingEval(false);
    }
  };

  const sortedMeetings = [...meetings]
    .filter(m => {
      if (selectedCab && m.id_cab !== selectedCab.id_cab) return false;
      if (kpiFilter === 'UPCOMING') return new Date(m.date_reunion) > new Date();
      if (kpiFilter === 'PAST')     return new Date(m.date_reunion) <= new Date();
      if (kpiFilter === 'URGENT')   return ['URGENCE', 'URGENT'].includes(m.cab_type?.toUpperCase());
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        return m.ordre_jour?.toLowerCase().includes(term) || m.cab_nom?.toLowerCase().includes(term);
      }
      return true;
    })
    .sort((a, b) => new Date(b.date_reunion) - new Date(a.date_reunion));

  return (
    <div className="cm-page">
      {voteResultModal && (
        <div onClick={() => setVoteResultModal(null)} className="cab-modal-overlay">
          <div onClick={e => e.stopPropagation()} className="cab-modal" style={{ maxWidth: '380px', textAlign: 'center', padding: '2rem' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '1.5rem' }}>{voteResultModal.type === 'success' ? '✅' : '❌'}</div>
            <h2 style={{ color: voteResultModal.type === 'success' ? '#15803d' : '#b91c1c', margin: '0 0 0.5rem' }}>{voteResultModal.type === 'success' ? 'Vote Approuvé' : 'Vote Rejeté'}</h2>
            <p style={{ color: '#64748b', marginBottom: '2rem' }}>{voteResultModal.label}</p>
            <button onClick={() => setVoteResultModal(null)} className="btn-primary" style={{ width: '100%', background: voteResultModal.type === 'success' ? '#22c55e' : '#ef4444', justifyContent: 'center' }}>Fermer</button>
          </div>
        </div>
      )}

      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      <div className="premium-header-card" style={{ background: 'white' }}>
        <div className="premium-header-left">
          <div className="premium-header-icon" style={{ background: '#e0f2fe', color: '#003366', borderColor: '#bae6fd' }}><FiCalendar /></div>
          <div className="premium-header-text">
            <h1>Espace Réunions CAB</h1>
            <p>Participation aux votes et consultation des sessions</p>
          </div>
        </div>
        <div className="premium-header-actions">
          {cabs.length > 0 && (
            <select className="cm-cab-select" value={selectedCab?.id_cab || ''} onChange={e => setSelectedCab(e.target.value ? cabs.find(c => c.id_cab === e.target.value) : null)}>
              <option value="">Tous les comités</option>
              {cabs.map(c => <option key={c.id_cab} value={c.id_cab}>{c.nom_cab}</option>)}
            </select>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
        {[
          { label: 'Mes Sessions', value: meetings.length, filter: '', colorClass: 'blue', icon: <FiCalendar size={24} /> },
          { label: 'À venir', value: meetings.filter(m => new Date(m.date_reunion) > new Date()).length, filter: 'UPCOMING', colorClass: 'purple', icon: <FiClock size={24} /> },
          { label: 'Urgentes', value: meetings.filter(m => ['URGENT','URGENCE'].includes(m.cab_type?.toUpperCase())).length, filter: 'URGENT', colorClass: 'red', icon: <FiAlertTriangle size={24} /> },
        ].map(k => (
          <div key={k.filter} className={`stat-card ${k.colorClass} ${kpiFilter === k.filter ? 'active' : ''}`} onClick={() => setKpiFilter(k.filter)} style={{ cursor: 'pointer' }}>
            <div className="stat-icon-wrapper">{k.icon}</div>
            <div className="stat-info"><div className="stat-value">{k.value}</div><div className="stat-label">{k.label}</div></div>
          </div>
        ))}
      </div>

      <div className="cm-layout">
        <CabMeetingList 
          meetings={sortedMeetings}
          selectedMeetingId={selectedMeeting?.id_reunion}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          onSelectMeeting={handleSelectMeeting}
          loading={loading}
        />

        <div className="cm-workspace">
          {selectedMeeting ? (
            <div className="cm-workspace-inner">
              <div className="cm-workspace-header">
                <div style={{ flex: 1 }}>
                  <h2>{selectedMeeting.ordre_jour || 'Session sans titre'}</h2>
                  <div className="cm-meta-row">
                    <span><FiLayers /> {selectedMeeting.cab_nom}</span>
                    <span><FiUsers /> {participants.length} participants</span>
                  </div>
                </div>
                <button className="cm-close-btn" onClick={() => setSelectedMeeting(null)}><FiX /></button>
              </div>

              <div className="cm-tabs">
                <button className={`cm-tab-btn ${activeTab === 'rfcs_votes' ? 'active' : ''}`} onClick={() => setActiveTab('rfcs_votes')}><FiTrendingUp /> Changement & Vote</button>
                <button className={`cm-tab-btn ${activeTab === 'participants' ? 'active' : ''}`} onClick={() => setActiveTab('participants')}><FiUsers /> Participants</button>
              </div>

              <div className="cm-content">
                {activeTab === 'rfcs_votes' && (
                  <CabVotingTable 
                    rfcs={rfcs}
                    votes={votes}
                    decisions={decisions}
                    currentUser={currentUser}
                    handleEvaluationClick={handleEvaluationClick}
                    handleOpenRecommendations={handleOpenRecommendations}
                  />
                )}
                {activeTab === 'participants' && (
                  <CabParticipantList participants={participants} cabMembres={selectedMeeting.cab_membres} />
                )}
              </div>
            </div>
          ) : <div className="cm-placeholder"><h2>Sélectionnez une session</h2></div>}
        </div>
      </div>

      <CabEvaluationModal 
        show={showEvaluationModal}
        onClose={() => setShowEvaluationModal(false)}
        rfc={selectedRfcForEval}
        evaluation={evaluation}
        setEvaluation={setEvaluation}
        submittingEval={submittingEval}
        handleSubmitEvaluation={handleSubmitEvaluation}
        handleVote={handleVote}
        votes={votes}
        decisions={decisions}
        currentUser={currentUser}
      />

      <CabRecommendationsModal 
        show={showRecModal}
        onClose={() => setShowRecModal(false)}
        currentRecs={currentRecs}
      />
    </div>
  );
};

export default CabMeetingsMember;