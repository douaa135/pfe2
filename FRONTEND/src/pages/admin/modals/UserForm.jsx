/**
 * UserForm.jsx
 * Formulaire partagé — utilisé pour la CRÉATION et la MODIFICATION d'un utilisateur.
 * Mode "create" : génération auto de l'email, mot de passe obligatoire.
 * Mode "edit"   : email éditable, pas de champ mot de passe.
 */
import React, { useState } from 'react';
import { FiUserPlus, FiEdit2, FiX, FiLoader, FiEye, FiEyeOff } from 'react-icons/fi';
import api from '../../../api/axiosClient';
import { ROLE_META } from './UserStatusBadge';

// ── Utilitaire email auto ─────────────────────────────────────
const generateEmail = (prenom, nom) => {
  const normalize = (str) =>
    str.toLowerCase().trim()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '.').replace(/[^a-z0-9.]/g, '');
  return `${normalize(prenom)}.${normalize(nom)}@casnos.dz`;
};

const fieldStyle = (hasErr) => ({
  width: '100%', padding: '0.65rem 0.9rem', borderRadius: '8px',
  border: `1.5px solid ${hasErr ? '#ef4444' : '#e2e8f0'}`,
  fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box',
  transition: 'border-color 0.2s',
});

// ══════════════════════════════════════════════════════════════
//  MODE CRÉATION
// ══════════════════════════════════════════════════════════════
export const CreateUserModal = ({ roles, directions, onClose, onCreated }) => {
  const [form, setForm] = useState({
    nom_user: '', prenom_user: '', email_user: '',
    mot_passe: '', nom_role: '', id_direction: '',
    date_naissance: '', telephone_user: '',
  });
  const [emailAuto, setEmailAuto] = useState(true);
  const [errors, setErrors]       = useState({});
  const [loading, setLoading]     = useState(false);
  const [apiError, setApiError]   = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => {
      const updated = { ...prev, [name]: value };
      if (emailAuto && (name === 'prenom_user' || name === 'nom_user')) {
        const prenom = name === 'prenom_user' ? value : prev.prenom_user;
        const nom    = name === 'nom_user'    ? value : prev.nom_user;
        if (prenom && nom) updated.email_user = generateEmail(prenom, nom);
        else if (prenom)   updated.email_user = `${prenom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '.')}@casnos.dz`;
        else               updated.email_user = '';
      }
      return updated;
    });
  };

  const validate = () => {
    const e = {};
    if (!form.prenom_user.trim()) e.prenom_user = 'Prénom requis';
    if (!form.nom_user.trim())    e.nom_user    = 'Nom requis';
    if (!form.email_user.trim() || !/\S+@\S+\.\S+/.test(form.email_user))
      e.email_user = 'Email valide requis';
    if (form.mot_passe.length < 6)  e.mot_passe  = 'Au moins 6 caractères';
    if (!form.nom_role) e.nom_role = 'Rôle requis';
    if (!form.date_naissance) e.date_naissance = 'Date requise';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    const payload = { ...form };
    if (!payload.id_direction) payload.id_direction = null;
    if (payload.telephone_user) payload.phone = payload.telephone_user;
    delete payload.telephone_user;
    try {
      const res = await api.post('/users', payload);
      if (res.success) { onCreated(res.user || res.data?.user || res.data); onClose(); }
      else setApiError(res.message || 'Erreur inconnue.');
    } catch (err) {
      setApiError(err?.message || err?.error?.message || 'Erreur lors de la création.');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-backdrop-cab" onClick={onClose}>
      <div className="modal-box-cab glass-card-cab" style={{ maxWidth: '520px', background: '#f0f9ff', border: '1px solid #003366' }} onClick={e => e.stopPropagation()}>
        <div className="modal-top-rfc-style" style={{ background: '#003366', borderBottom: '1px solid #002855', padding: '1.5rem 2rem' }}>
          <div className="rfc-style-icon-wrapper" style={{ background: 'rgba(255,255,255,0.1)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.2)' }}>
            <FiUserPlus size={20} />
          </div>
          <div className="rfc-style-header-text">
            <h2 style={{ color: '#ffffff' }}>Nouveau compte</h2>
            <div className="rfc-style-subtitle" style={{ color: 'rgba(255,255,255,0.7)' }}>Créer un nouvel utilisateur sur la plateforme</div>
          </div>
          <button className="close-btn-rfc-style" onClick={onClose} style={{ color: '#ffffff' }}><FiX size={24} /></button>
        </div>

        <div className="modal-body-rfc-style">
          {apiError && (
            <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: '8px', padding: '0.75rem 1rem', marginBottom: '1rem', color: '#b91c1c', fontSize: '0.875rem' }}>
              {apiError}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            {/* Prénom + Nom */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '0.4rem' }}>Prénom *</label>
                <input name="prenom_user" value={form.prenom_user} onChange={handleChange} style={fieldStyle(errors.prenom_user)} placeholder="Sara" />
                {errors.prenom_user && <span style={{ color: '#ef4444', fontSize: '0.75rem' }}>{errors.prenom_user}</span>}
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '0.4rem' }}>Nom *</label>
                <input name="nom_user" value={form.nom_user} onChange={handleChange} style={fieldStyle(errors.nom_user)} placeholder="Rahmani" />
                {errors.nom_user && <span style={{ color: '#ef4444', fontSize: '0.75rem' }}>{errors.nom_user}</span>}
              </div>
            </div>

            {/* Email auto-généré */}
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: '#475569' }}>Email *</label>
                <button type="button" onClick={() => setEmailAuto(v => !v)}
                  style={{ fontSize: '0.7rem', fontWeight: '600', color: emailAuto ? '#2563eb' : '#94a3b8', background: emailAuto ? '#eff6ff' : '#f8fafc', border: `1px solid ${emailAuto ? '#bfdbfe' : '#e2e8f0'}`, borderRadius: '6px', padding: '2px 8px', cursor: 'pointer' }}>
                  {emailAuto ? '✦ Auto' : '✎ Manuel'}
                </button>
              </div>
              <input name="email_user" type="email" value={form.email_user}
                onChange={emailAuto ? undefined : handleChange}
                readOnly={emailAuto}
                style={{ ...fieldStyle(errors.email_user), background: emailAuto ? '#eff6ff' : 'white', color: emailAuto ? '#2563eb' : '#0f172a', fontWeight: emailAuto ? '600' : '400' }}
                placeholder="sara.rahmani@casnos.dz" />
              {errors.email_user && <span style={{ color: '#ef4444', fontSize: '0.75rem' }}>{errors.email_user}</span>}
            </div>

            {/* Mot de passe + Téléphone */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '0.4rem' }}>Mot de passe *</label>
                <div style={{ position: 'relative' }}>
                  <input name="mot_passe" type={showPassword ? 'text' : 'password'} value={form.mot_passe} onChange={handleChange}
                    style={{ ...fieldStyle(errors.mot_passe), paddingRight: '2rem' }} placeholder="••••••••" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    style={{ position: 'absolute', right: '0.6rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', display: 'flex' }}>
                    {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                  </button>
                </div>
                {errors.mot_passe && <span style={{ color: '#ef4444', fontSize: '0.75rem' }}>{errors.mot_passe}</span>}
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '0.4rem' }}>Téléphone</label>
                <input name="telephone_user" type="tel" value={form.telephone_user} onChange={handleChange} style={fieldStyle(false)} />
              </div>
            </div>

            {/* Date de naissance */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '0.4rem' }}>Date de Naissance *</label>
              <input name="date_naissance" type="date" value={form.date_naissance} onChange={handleChange} style={fieldStyle(errors.date_naissance)} />
              {errors.date_naissance && <span style={{ color: '#ef4444', fontSize: '0.75rem' }}>{errors.date_naissance}</span>}
            </div>

            {/* Rôle + Direction */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.75rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '0.4rem' }}>Rôle *</label>
                <select name="nom_role" value={form.nom_role} onChange={handleChange} style={{ ...fieldStyle(errors.nom_role), background: 'white' }}>
                  <option value="">— Sélectionner —</option>
                  {roles.map(r => <option key={r.id_role} value={r.nom_role}>{ROLE_META[r.nom_role]?.label || r.nom_role}</option>)}
                </select>
                {errors.nom_role && <span style={{ color: '#ef4444', fontSize: '0.75rem' }}>{errors.nom_role}</span>}
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '0.4rem' }}>Direction</label>
                <select name="id_direction" value={form.id_direction} onChange={handleChange} style={{ ...fieldStyle(false), background: 'white' }}>
                  <option value="">— Optionnel —</option>
                  {directions.map(d => <option key={d.id_direction} value={d.id_direction}>{d.nom_direction}</option>)}
                </select>
              </div>
            </div>

            <div className="modal-footer-rfc-style">
              <button type="button" className="btn-cancel-rfc-style" onClick={onClose}>Annuler</button>
              <button type="submit" disabled={loading} className="btn-submit-rfc-style">
                {loading ? <><FiLoader size={14} /> Création…</> : <><FiUserPlus size={14} /> Créer le compte</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
//  MODE ÉDITION
// ══════════════════════════════════════════════════════════════
export const EditUserModal = ({ user, roles, directions, onClose, onUpdated }) => {
  const [form, setForm] = useState({
    nom_user: user.nom_user || '',
    prenom_user: user.prenom_user || '',
    email_user: user.email_user || '',
    phone: user.phone || '',
    code_metier: user.code_metier || '',
    id_role: user.roles?.[0] ? roles.find(r => r.nom_role === user.roles[0])?.id_role : '',
    id_direction: user.direction?.id_direction || ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const selectedRole      = roles.find(r => r.id_role === form.id_role);
    const selectedDirection = directions.find(d => String(d.id_direction) === String(form.id_direction));
    const payload = { ...form, nom_role: selectedRole?.nom_role };
    try {
      const res = await api.put(`/users/${user.id_user}`, payload);
      if (res.success) {
        const updatedData = res.user || res.data?.user || res.data;
        updatedData.nom_direction = selectedDirection ? selectedDirection.nom_direction : null;
        onUpdated(updatedData);
        onClose();
      }
    } catch (err) {
      console.error(err);
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-backdrop-cab" onClick={onClose}>
      <div className="modal-box-cab glass-card-cab" style={{ maxWidth: '500px', background: '#f0f9ff', border: '1px solid #003366' }} onClick={e => e.stopPropagation()}>
        <div className="modal-top-rfc-style" style={{ background: '#003366', borderBottom: '1px solid #002855', padding: '1.5rem 2rem' }}>
          <div className="rfc-style-icon-wrapper" style={{ background: 'rgba(255,255,255,0.1)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.2)' }}>
            <FiEdit2 size={20} />
          </div>
          <div className="rfc-style-header-text">
            <h2 style={{ color: '#ffffff' }}>Modifier l'utilisateur</h2>
            <div className="rfc-style-subtitle" style={{ color: 'rgba(255,255,255,0.7)' }}>Mettre à jour les informations du compte</div>
          </div>
          <button className="close-btn-rfc-style" onClick={onClose} style={{ color: '#ffffff' }}><FiX size={24} /></button>
        </div>
        <div className="modal-body-rfc-style">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', marginBottom: '0.4rem', color: '#64748b' }}>Prénom</label>
                <input type="text" value={form.prenom_user} onChange={e => setForm({...form, prenom_user: e.target.value})} style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #e2e8f0' }} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', marginBottom: '0.4rem', color: '#64748b' }}>Nom</label>
                <input type="text" value={form.nom_user} onChange={e => setForm({...form, nom_user: e.target.value})} style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #e2e8f0' }} required />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', marginBottom: '0.4rem', color: '#64748b' }}>Email</label>
              <input type="email" value={form.email_user} onChange={e => setForm({...form, email_user: e.target.value})} style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #e2e8f0' }} required />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', marginBottom: '0.4rem', color: '#64748b' }}>Rôle</label>
              <select value={form.id_role} onChange={e => setForm({...form, id_role: e.target.value})} style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #e2e8f0' }} required>
                <option value="">Sélectionner un rôle</option>
                {roles.map(r => <option key={r.id_role} value={r.id_role}>{r.libelle_role || r.nom_role}</option>)}
              </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', marginBottom: '0.4rem', color: '#64748b' }}>Téléphone</label>
                <input type="text" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', marginBottom: '0.4rem', color: '#64748b' }}>Direction</label>
                <select value={form.id_direction} onChange={e => setForm({...form, id_direction: e.target.value})} style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <option value="">Non assignée</option>
                  {directions.map(d => <option key={d.id_direction} value={d.id_direction}>{d.nom_direction}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer-rfc-style">
              <button type="button" className="btn-cancel-rfc-style" onClick={onClose}>Annuler</button>
              <button type="submit" disabled={loading} className="btn-submit-rfc-style">{loading ? 'Enregistrement...' : 'Enregistrer'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default { CreateUserModal, EditUserModal };
