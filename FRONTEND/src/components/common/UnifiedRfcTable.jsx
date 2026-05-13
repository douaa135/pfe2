import React from 'react';
import { FiFileText, FiEye, FiZap, FiActivity } from 'react-icons/fi';
import Badge from './Badge';
import Avatar from './Avatar';
import { useNavigate } from 'react-router-dom';

const getStatusClassDefault = (code) => {
  switch (code) {
    case 'SOUMIS':    return 'status-working';
    case 'PRE_APPROUVEE': return 'status-working';
    case 'EVALUEE':   return 'status-working';
    case 'APPROUVEE': return 'status-success';
    case 'REJETEE':   return 'status-danger';
    case 'CLOTUREE':  return 'status-neutral';
    default:          return 'status-neutral';
  }
};

const UnifiedRfcTable = ({
  data,
  loading,
  variant = 'hub', // 'hub' ou 'monitoring'
  onRowClick,
  priorities = [],
  environnements = [],
  selectedRowId = null
}) => {
  const navigate = useNavigate();

  const thStyle = {
    padding: '12px 16px', 
    fontSize: '0.7rem', 
    fontWeight: 700, 
    textTransform: 'uppercase', 
    letterSpacing: '0.07em', 
    color: '#64748b', 
    textAlign: 'left', 
    whiteSpace: 'nowrap'
  };

  const tdStyle = {
    padding: '14px 16px', 
    fontSize: '0.875rem', 
    color: '#334155', 
    verticalAlign: 'middle'
  };

  if (loading) {
    return <div className="table-loading" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>Chargement des données...</div>;
  }

  if (data.length === 0) {
    return (
      <div className="table-empty" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
        <FiFileText size={40} style={{ display: 'block', margin: '0 auto 1rem', opacity: 0.3 }} />
        Aucune RFC trouvée.
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', minWidth: '1000px', borderCollapse: 'collapse' }} className="rfc-table">
        <thead>
          <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
            {variant === 'hub' ? (
              <>
                <th style={{ position: 'sticky', left: 0, zIndex: 3, background: '#f8fafc', padding: '12px 16px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748b', textAlign: 'left', whiteSpace: 'nowrap', borderRight: '1px solid #e2e8f0' }}>RFC & Code</th>
                <th style={thStyle}>Demandeur</th>
                <th style={thStyle}>Type</th>
                <th style={thStyle}>Priorité</th>
                <th style={thStyle}>Env</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>Statut</th>
                <th style={{ position: 'sticky', right: 0, zIndex: 3, background: '#f8fafc', padding: '12px 16px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748b', textAlign: 'right', whiteSpace: 'nowrap', borderLeft: '1px solid #e2e8f0' }}>Actions</th>
              </>
            ) : (
              <>
                <th style={thStyle}>Code RFC</th>
                <th style={thStyle}>Titre</th>
                <th style={thStyle}>Demandeur</th>
                <th style={thStyle}>Type</th>
                <th style={thStyle}>Statut</th>
                <th style={thStyle}>Date</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {data.map(rfc => (
            <tr 
              key={rfc.id_rfc} 
              onClick={() => onRowClick && onRowClick(rfc)}
              className={selectedRowId === rfc.id_rfc ? 'selected-active' : ''}
              style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer', background: '#ffffff', transition: 'background 0.15s' }}
              onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
              onMouseLeave={e => e.currentTarget.style.background = '#ffffff'}
            >
              {variant === 'hub' ? (
                <>
                  <td style={{ position: 'sticky', left: 0, zIndex: 2, background: 'inherit', padding: '14px 16px', borderRight: '1px solid #f1f5f9' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.82rem', maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '3px' }} title={rfc.titre_rfc}>
                      {rfc.titre_rfc}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#3b82f6', fontWeight: 600 }}>#{rfc.code_rfc}</div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Avatar prenom={rfc.demandeur?.prenom_user} nom={rfc.demandeur?.nom_user} size={34} radius="10px" />
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1e293b' }}>
                        {`${rfc.demandeur?.prenom_user || '—'} ${rfc.demandeur?.nom_user || ''}`.trim()}
                      </span>
                    </div>
                  </td>
                  <td style={tdStyle}>
                    <span style={{ padding: '4px 10px', borderRadius: '6px', background: '#f1f5f9', color: '#475569', fontSize: '0.75rem', fontWeight: 600 }}>
                      {rfc.typeRfc?.type || '—'}
                    </span>
                  </td>
                  <td style={tdStyle}>
                    {(() => {
                      const pId = rfc.id_priorite || rfc.priorite?.id_priorite;
                      const p = priorities.find(pr => String(pr.id_priorite) === String(pId));
                      const label = p?.libelle?.toUpperCase() || '—';
                      const colors = {
                        'FAIBLE':   { bg: '#f0fdf4', color: '#16a34a', border: '#dcfce7' },
                        'BASSE':    { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' },
                        'MOYENNE':  { bg: '#fefce8', color: '#a16207', border: '#fef9c3' },
                        'NORMAL':   { bg: '#fefce8', color: '#a16207', border: '#fef9c3' },
                        'HAUTE':    { bg: '#fff7ed', color: '#ea580c', border: '#ffedd5' },
                        'URGENT':   { bg: '#fef2f2', color: '#dc2626', border: '#fee2e2' },
                        'CRITIQUE': { bg: '#fef2f2', color: '#dc2626', border: '#fee2e2' },
                        'P0':       { bg: '#fef2f2', color: '#dc2626', border: '#fee2e2' },
                        'P1':       { bg: '#fef2f2', color: '#dc2626', border: '#fee2e2' },
                      };
                      const style = colors[label] || { bg: '#f8fafc', color: '#64748b', border: '#e2e8f0' };
                      return (
                        <span style={{ padding: '0.25rem 0.6rem', borderRadius: '6px', fontSize: '0.78rem', fontWeight: '700', background: style.bg, color: style.color, border: `1px solid ${style.border}` }}>
                          {p?.libelle || '—'}
                        </span>
                      );
                    })()}
                  </td>
                  <td style={tdStyle}>
                    <span style={{ padding: '4px 10px', borderRadius: '6px', background: '#f8fafc', color: '#475569', fontSize: '0.75rem', fontWeight: 600, border: '1px solid #e2e8f0' }}>
                      {rfc.environnement?.nom_env || environnements.find(e => String(e.id_env) === String(rfc.id_env))?.nom_env || '—'}
                    </span>
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <Badge variant={
                        rfc.statut?.code_statut === 'APPROUVEE' || rfc.statut?.code_statut === 'CLOTUREE' ? 'success' :
                        rfc.statut?.code_statut === 'REJETEE' ? 'danger' :
                        ['PLANIFIEE', 'EN_COURS', 'PRE_APPROUVEE', 'EVALUEE'].includes(rfc.statut?.code_statut) ? 'primary' : 'warning'
                      }>
                        {rfc.statut?.libelle || '—'}
                      </Badge>
                    </div>
                  </td>
                  <td style={{ position: 'sticky', right: 0, zIndex: 2, background: 'inherit', padding: '14px 16px', borderLeft: '1px solid #f1f5f9', textAlign: 'right' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                      <button 
                        onClick={(e) => { e.stopPropagation(); onRowClick && onRowClick(rfc); }}
                        style={{ padding: '6px 12px', borderRadius: '6px', background: '#eff6ff', color: '#2563eb', border: '1px solid #bfdbfe', fontWeight: 600, fontSize: '0.75rem', cursor: 'pointer', transition: 'all 0.2s' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#dbeafe'}
                        onMouseLeave={e => e.currentTarget.style.background = '#eff6ff'}
                        title="Qualifier la demande"
                      >
                        <FiZap /> Qualifier
                      </button>
                    </div>
                  </td>
                </>
              ) : (
                <>
                  <td style={{ ...tdStyle, fontWeight: '700', color: '#1e40af' }}>#{rfc.code_rfc || rfc.id_rfc?.slice(0,8)}</td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: '600' }}>{rfc.titre_rfc}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{rfc.typeRfc?.type}</div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontSize: '0.85rem' }}>{rfc.demandeur?.prenom_user} {rfc.demandeur?.nom_user}</div>
                    <div style={{ fontSize: '0.7rem', color: '#adafb5' }}>{rfc.demandeur?.direction?.nom_direction || 'Service Interne'}</div>
                  </td>
                  <td style={tdStyle}>
                    <span className={`type-badge type-${rfc.typeRfc?.type?.toLowerCase() || 'standard'}`} style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600 }}>
                      {rfc.typeRfc?.type || '—'}
                    </span>
                  </td>
                  <td style={tdStyle}>
                    <span className={`status-pill ${getStatusClassDefault(rfc.statut?.code_statut)}`}>
                      {rfc.statut?.libelle}
                    </span>
                  </td>
                  <td style={{ ...tdStyle, fontSize: '0.85rem', color: '#64748b' }}>
                    {new Date(rfc.date_creation).toLocaleDateString('fr-FR')}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right' }}>
                    <div className="actions-cell" style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button 
                        className="act-btn act-view" 
                        title="Consulter"
                        onClick={(e) => { e.stopPropagation(); navigate(`/rfcs/${rfc.id_rfc}`); }}
                        style={{ padding: '6px', borderRadius: '6px', background: '#f1f5f9', color: '#3b82f6', border: '1px solid #e2e8f0', cursor: 'pointer' }}
                      >
                        <FiEye size={16} />
                      </button>
                      {rfc.statut?.code_statut === 'SOUMIS' && (
                        <button 
                          className="act-btn act-eval" 
                          title="Vérifier / Évaluer"
                          style={{ padding: '6px', borderRadius: '6px', background: '#f59e0b', color: 'white', border: 'none', cursor: 'pointer' }}
                          onClick={(e) => { e.stopPropagation(); onRowClick && onRowClick(rfc); }} 
                        >
                          <FiActivity size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default UnifiedRfcTable;
