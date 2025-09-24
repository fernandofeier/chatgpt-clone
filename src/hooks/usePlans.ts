import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Database } from '@/lib/supabase'

type Plan = Database['public']['Tables']['plans']['Row']

export function usePlans() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchPlans = async () => {
      console.log('Iniciando fetch de planos');
      const session = await supabase.auth.getSession();
      console.log('Sessão atual:', session);
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('plans')
          .select('*')
          .eq('active', true)
          .order('id', { ascending: true });
        console.log('Dados retornados do fetch:', data);
        console.log('Erro no fetch:', error);
        if (error) throw error;
        setPlans(data || []);
        console.log('Planos fetched:', data);
      } catch (err) {
        console.error('Erro ao buscar planos:', err);
        setError(err);
      } finally {
        setLoading(false);
        console.log('Fetch de planos concluído');
      }
    };

    fetchPlans();
  }, [])

  const getPlanById = (planId: number | string) => {
    const id = typeof planId === 'string' ? parseInt(planId, 10) : planId
    console.log('Getting plan by ID:', id, 'Available plans:', plans)
    if (plans.length === 0) {
      return null
    }
    return plans.find(plan => plan.id === id)
  }

  const getHighestPlanId = () => {
    return Math.max(...plans.map(plan => plan.id))
  }

  const isHighestPlan = (planId: number) => {
    return planId === getHighestPlanId()
  }

  return {
    plans,
    loading,
    error,
    getPlanById,
    getHighestPlanId,
    isHighestPlan
  }
}