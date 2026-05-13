// ============================================================
// rfcService.js — Service complet pour les RFC
// ============================================================

import api from '../api/axiosClient';

const extract = (result, key, fallback = []) => {
  if (!result) return fallback;
  if (Array.isArray(result)) return result;
  if (result[key]) return result[key];
  if (result.data && result.data[key]) return result.data[key];
  if (result.data && Array.isArray(result.data)) return result.data;
  if (result.data && typeof result.data === 'object' && result.data[key]) return result.data[key];
  return fallback;
};

// ── RFC CRUD ──────────────────────────────────────────────────

export const getAllRfcs = async (params = {}) => {
  const result = await api.get('/rfc', { params });
  return extract(result, 'rfcs', []);
};

export const getMesRfcs = async () => {
  const result = await api.get('/rfc');
  return extract(result, 'rfcs', []);
};

export const getRfcById = async (id) => {
  const result = await api.get(`/rfc/${id}`);
  return extract(result, 'rfc', null);
};

export const createRfc = async (data) => {
  try {
    const result = await api.post('/rfc', {
      titre_rfc:       data.titre_rfc,
      description:     data.description,
      justification:   data.justification,
      date_souhaitee:  data.date_souhaitee || null,
      urgence:         data.urgence ?? false,
      impacte_estimee: data.impacte_estimee || null,
      ci_ids:          data.ci_ids ?? [],
    });
    return extract(result, 'rfc', null);
  } catch (err) {
    // Resilience: Si le backend renvoie 500 (bug notification) mais que la RFC est créée
    if (err.response?.status === 500 || !err.response) {
      try {
        // Attendre un court instant que la DB soit stable
        await new Promise(r => setTimeout(r, 800));
        const result = await api.get('/rfc');
        const rfcs = extract(result, 'rfcs', []);
        
        // Recherche par titre et description pour être sûr
        const found = rfcs.find(r => 
          r.titre_rfc === data.titre_rfc && 
          (r.description === data.description || rfcs.indexOf(r) === 0)
        );

        if (found) {
          console.warn("[RFC Service] Partial success detected (500 error but RFC created). Redirecting to success.");
          return found;
        }
      } catch (checkErr) {
        console.error("[RFC Service] Verification failed:", checkErr);
      }
    }
    throw err;
  }
};

export const submitRfc = async (id_rfc) => {
  const statutSoumis = await getStatutByCode('SOUMIS', 'RFC');
  if (!statutSoumis) throw new Error("Statut 'SOUMIS' introuvable");
  const result = await api.patch(`/rfc/${id_rfc}/status`, {
    id_statut: statutSoumis.id_statut,
  });
  return result?.data ?? null;
};

export const createAndSubmitRfc = async (data) => {
  // Le backend définit déjà le statut à 'SOUMIS' par défaut lors de la création.
  // Appeler submitRfc après createRfc provoquerait une erreur "SOUMIS -> SOUMIS" interdite.
  return await createRfc(data);
};

export const updateRfc = async (id, data) => {
  const result = await api.put(`/rfc/${id}`, data);
  return extract(result, 'rfc', null);
};

export const updateRfcStatus = async (id, id_statut, extra = {}) => {
  const result = await api.patch(`/rfc/${id}/status`, { id_statut, ...extra });
  return result?.data ?? null;
};

export const cancelRfc = async (id) => {
  const result = await api.delete(`/rfc/${id}`);
  return extract(result, 'rfc', null);
};

// ── Référentiels ──────────────────────────────────────────────

export const getStatuts = async (contexte = 'RFC') => {
  const result = await api.get(`/statuts?contexte=${contexte}`);
  return extract(result, 'statuts', []);
};

export const getStatutByCode = async (code_statut, contexte = 'RFC') => {
  const statuts = await getStatuts(contexte);
  return statuts.find((s) => s.code_statut === code_statut) ?? null;
};

export const getTypesRfc = async () => {
  const result = await api.get('/types-rfc');
  return extract(result, 'types', []);
};

export const getPriorites = async () => {
  const result = await api.get('/priorites');
  return extract(result, 'priorites', []);
};

export const getDirections = async () => {
  const result = await api.get('/directions');
  return extract(result, 'directions', []);
};

export const getEnvironnements = async () => {
  const result = await api.get('/environnements');
  return extract(result, 'environnements', []);
};

export const getConfigurationItems = async (filters = {}) => {
  const result = await api.get('/ci', { params: filters });
  return extract(result, 'cis', []);
};

export const getUsersByRole = async (nom_role) => {
  const result = await api.get('/users', { params: { limit: 1000 } }).catch(() => null);
  const allUsers = result?.data?.data || result?.data?.users || result?.data || (Array.isArray(result) ? result : []);
  
  if (!Array.isArray(allUsers)) return [];

  const hasRole = (u, name) => {
      if (!u) return false;
      const roleList = [];
      if (Array.isArray(u.roles)) {
          u.roles.forEach(r => {
              if (typeof r === 'string') roleList.push(r);
              else if (r && r.nom_role) roleList.push(r.nom_role);
          });
      }
      if (Array.isArray(u.userRoles)) {
          u.userRoles.forEach(ur => {
              if (ur && ur.role && ur.role.nom_role) roleList.push(ur.role.nom_role);
          });
      }
      if (u.role && u.role.nom_role) roleList.push(u.role.nom_role);
      if (u.nom_role) roleList.push(u.nom_role);
      
      const normalizedName = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
      return roleList.some(r => {
          if (!r) return false;
          const normalizedRole = String(r).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
          return normalizedRole.includes(normalizedName) || 
                 (normalizedName === 'IMPLEMENTEUR' && (normalizedRole.includes('IMPLEMENT') || normalizedRole.includes('TECH')));
      });
  };

  return allUsers.filter(u => hasRole(u, nom_role));
};

export const getChangeManagers = async () => getUsersByRole('CHANGE_MANAGER');

// ── Sous-ressources RFC ───────────────────────────────────────

export const getCommentaires = async (id_rfc) => {
  const result = await api.get(`/rfc/${id_rfc}/commentaires`);
  return extract(result, 'commentaires', []);
};

export const addCommentaire = async (id_rfc, contenu) => {
  const result = await api.post(`/rfc/${id_rfc}/commentaires`, { contenu });
  return extract(result, 'commentaire', null);
};

export const getEvaluationRisque = async (id_rfc) => {
  const result = await api.get(`/rfc/${id_rfc}/evaluation-risque`);
  return extract(result, 'evaluation', null);
};

export const upsertEvaluationRisque = async (id_rfc, data) => {
  const result = await api.put(`/rfc/${id_rfc}/evaluation-risque`, data);
  return extract(result, 'evaluation', null);
};

const rfcService = {
  getAllRfcs, getMesRfcs, getRfcById,
  createRfc, submitRfc, createAndSubmitRfc,
  updateRfc, updateRfcStatus, cancelRfc,
  getStatuts, getStatutByCode,
  getTypesRfc, getPriorites, getDirections,
  getEnvironnements, getConfigurationItems,
  getUsersByRole, getChangeManagers,
  getCommentaires, addCommentaire,
  getEvaluationRisque, upsertEvaluationRisque,
};

export default rfcService;
