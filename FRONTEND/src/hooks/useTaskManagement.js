import { useState, useCallback, useEffect } from 'react';
import api from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export const useTaskManagement = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statutsTache, setStatutsTache] = useState([]);

  const fetchStatuts = useCallback(async () => {
    if (!user?.id_user) return;
    try {
      const res = await api.get('/statuts?contexte=TACHE');
      const list = res?.statuts || res?.data?.statuts || res?.data || (Array.isArray(res) ? res : []);
      setStatutsTache(Array.isArray(list) ? list : []);
    } catch (e) { 
      console.error('Fetch Statuts Error:', e); 
    }
  }, [user?.id_user]);

  useEffect(() => {
    if (user?.id_user) {
      fetchStatuts();
    }
  }, [fetchStatuts, user?.id_user]);

  const fetchTasks = useCallback(async () => {
    if (!user?.id_user) return;
    setLoading(true);
    try {
      const res = await api.get('/changements?limit=1000');
      const data = res.data || res;
      const allChanges = data.changements || (Array.isArray(data) ? data : []);
      
      const taskPromises = allChanges.map(async (change) => {
        try {
          if (change._count && change._count.taches === 0) return [];

          const tRes = await api.get(`/changements/${change.id_changement}/taches`);
          const tData = tRes.data || tRes;
          const rawTasks = tData.taches || (Array.isArray(tData) ? tData : []);
          
          const myTasks = rawTasks.filter(t => 
            String(t.id_user) === String(user.id_user) || 
            String(t.implementeur?.id_user) === String(user.id_user)
          );
          
          return myTasks.map(t => {
            const rfcPrio = change.rfc?.priorite?.code_priorite || '';
            const changeType = (change.rfc?.typeRfc?.type || change.type_changement || '').toUpperCase();
            
            return {
              ...t,
              changement: change,
              priorite_code: rfcPrio || 'NORMALE',
              is_change_urgent: (
                changeType === 'URGENCE' || 
                changeType === 'URGENT' || 
                change.rfc?.urgence === true ||
                rfcPrio === 'HAUTE' || 
                rfcPrio === 'CRITIQUE' ||
                rfcPrio === 'P4' || 
                rfcPrio === 'P5'
              )
            };
          });
        } catch (e) {
          return [];
        }
      });

      const results = await Promise.allSettled(taskPromises);
      const userTasks = results
        .filter(r => r.status === 'fulfilled')
        .flatMap(r => r.value || []);
      
      userTasks.sort((a, b) => new Date(b.date_creation) - new Date(a.date_creation));
      setTasks(userTasks);
    } catch (error) {
      console.error('Fetch My Tasks Error:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // fetchStatuts is now defined at the top and called automatically

  const updateTaskStatus = useCallback(async (taskId, nextStatusCode) => {
    const nextStatut = statutsTache.find(s => s.code_statut === nextStatusCode);
    if (!nextStatut) {
      throw new Error(`Erreur : Le statut "${nextStatusCode}" est introuvable.`);
    }
    const res = await api.patch(`/taches/${taskId}/statut`, { id_statut: nextStatut.id_statut });
    await fetchTasks();
    return res;
  }, [statutsTache, fetchTasks]);

  const declareTaskResult = useCallback(async (taskId, pirForm) => {
    // 1. Ajouter le journal d'exécution
    await api.post(`/taches/${taskId}/journaux`, {
      titre_journal: pirForm.isEchec ? 'INCIDENT / ÉCHEC' : 'SUCCÈS D\'EXÉCUTION',
      description: pirForm.description
    });
    
    // 2. Changer le statut de la tâche
    const targetCode = pirForm.isEchec ? 'ANNULEE' : 'TERMINEE';
    await updateTaskStatus(taskId, targetCode);
  }, [updateTaskStatus]);

  return {
    tasks,
    loading,
    statutsTache,
    fetchTasks,
    fetchStatuts,
    updateTaskStatus,
    declareTaskResult
  };
};
