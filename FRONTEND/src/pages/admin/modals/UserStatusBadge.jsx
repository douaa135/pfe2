/**
 * UserStatusBadge.jsx
 * Composant partagé : badge de rôle, badge de direction, et badge de statut actif/inactif.
 */
import React from 'react';
import { FiShield, FiUsers, FiCheckCircle, FiUserPlus, FiClock } from 'react-icons/fi';

export const ROLE_META = {
  ADMIN:          { color: '#7c3aed', bg: '#f5f3ff', label: 'Admin' },
  CHANGE_MANAGER: { color: '#0369a1', bg: '#e0f2fe', label: 'Change Manager' },
  IMPLEMENTEUR:   { color: '#047857', bg: '#d1fae5', label: 'Implémenteur' },
  MEMBRE_CAB:     { color: '#b45309', bg: '#fef3c7', label: 'Membre CAB' },
  DEMANDEUR:      { color: '#0c3709', bg: '#f3f4f6', label: 'Demandeur' },
  SERVICE_DESK:   { color: '#0e7490', bg: '#cffafe', label: 'Service Desk' },
};

export const ROLE_UI = {
  ADMIN:          { color: 'purple', icon: <FiShield size={20} /> },
  CHANGE_MANAGER: { color: 'blue',   icon: <FiUsers size={20} /> },
  IMPLEMENTEUR:   { color: 'green',  icon: <FiCheckCircle size={20} /> },
  MEMBRE_CAB:     { color: 'amber',  icon: <FiUsers size={20} /> },
  DEMANDEUR:      { color: 'gray',   icon: <FiUserPlus size={20} /> },
  SERVICE_DESK:   { color: 'cyan',   icon: <FiClock size={20} /> },
};

/** Badge coloré pour le rôle d'un utilisateur */
export const RoleBadge = ({ role }) => {
  const meta = ROLE_META[role] || { color: '#64748b', bg: '#f8fafc', label: role };
  return (
    <span style={{
      padding: '0.15rem 0.5rem',
      borderRadius: '99px',
      fontSize: '0.6rem',
      fontWeight: '700',
      color: meta.color,
      background: meta.bg,
      border: `1px solid ${meta.color}30`,
      letterSpacing: '0.01em',
      whiteSpace: 'nowrap'
    }}>
      {meta.label}
    </span>
  );
};

/** Badge pour la direction d'un utilisateur */
export const DirectionBadge = ({ name }) => {
  if (!name) return <span style={{ color: '#cbd5e1', fontStyle: 'italic', fontSize: '0.65rem' }}>—</span>;
  return (
    <span style={{
      padding: '0.15rem 0.5rem',
      borderRadius: '6px',
      fontSize: '0.55rem',
      fontWeight: '600',
      color: '#475569',
      background: '#f1f5f9',
      border: '1px solid #e2e8f0',
      display: 'inline-block',
      wordBreak: 'break-word',
      whiteSpace: 'normal',
      verticalAlign: 'middle',
      maxWidth: '100%',
      lineHeight: '1.2'
    }} title={name}>
      {name}
    </span>
  );
};

/** Badge statut Actif / Désactivé */
export const StatusBadge = ({ actif }) => (
  <span style={{
    padding: '0.2rem 0.6rem',
    borderRadius: '99px',
    fontSize: '0.65rem',
    fontWeight: '700',
    color: actif ? '#059669' : '#dc2626',
    background: actif ? '#d1fae5' : '#fee2e2',
    border: `1px solid ${actif ? '#6ee7b7' : '#fca5a5'}`,
  }}>
    {actif ? 'Actif' : 'Désactivé'}
  </span>
);

export default RoleBadge;
