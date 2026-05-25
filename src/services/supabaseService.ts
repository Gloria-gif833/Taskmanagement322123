import { Task } from '../types';

/**
 * Supabase service integration placeholder.
 * This file is prepared for quick database hookup.
 * To enable real Supabase, configure your environment variables:
 * - VITE_SUPABASE_URL
 * - VITE_SUPABASE_ANON_KEY
 */

const SUPABASE_URL = ((import.meta as any).env?.VITE_SUPABASE_URL) || '';
const SUPABASE_ANON_KEY = ((import.meta as any).env?.VITE_SUPABASE_ANON_KEY) || '';

export const isSupabaseConfigured = (): boolean => {
  return !!(SUPABASE_URL && SUPABASE_ANON_KEY);
};

export class SupabaseService {
  private static instance: SupabaseService;
  private isUsingRealDb: boolean = false;

  private constructor() {
    this.isUsingRealDb = isSupabaseConfigured();
    if (this.isUsingRealDb) {
      console.log('Supabase is successfully configured and active.');
    } else {
      console.log('Supabase environment variables missing. Running in local persistence (localStorage) mode.');
    }
  }

  public static getInstance(): SupabaseService {
    if (!SupabaseService.instance) {
      SupabaseService.instance = new SupabaseService();
    }
    return SupabaseService.instance;
  }

  /**
   * Fetch all active & completed tasks
   */
  public async fetchTasks(): Promise<Task[]> {
    if (this.isUsingRealDb) {
      try {
        // Example real implementation:
        // const { data, error } = await supabase.from('tasks').select('*').order('weight', { ascending: false });
        // if (error) throw error;
        // return data;
        const response = await fetch(`${SUPABASE_URL}/rest/v1/tasks?select=*`, {
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
          }
        });
        if (!response.ok) throw new Error('Supabase network error');
        return await response.json();
      } catch (err) {
        console.error('Supabase fetch error, fallback to local:', err);
        return this.getLocalFallback();
      }
    }
    return this.getLocalFallback();
  }

  /**
   * Insert a new task
   */
  public async insertTask(task: Task): Promise<Task> {
    if (this.isUsingRealDb) {
      try {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/tasks`, {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify(task)
        });
        if (!response.ok) throw new Error('Supabase insert failed');
        const data = await response.json();
        return data[0] || task;
      } catch (err) {
        console.error('Supabase write error, fallback to local', err);
        this.saveLocalFallbackItem(task);
        return task;
      }
    }
    this.saveLocalFallbackItem(task);
    return task;
  }

  /**
   * Update task state (title, steps, priority, status etc)
   */
  public async updateTask(task: Task): Promise<Task> {
    if (this.isUsingRealDb) {
      try {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/tasks?id=eq.${task.id}`, {
          method: 'PATCH',
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify(task)
        });
        if (!response.ok) throw new Error('Supabase update failed');
        const data = await response.json();
        return data[0] || task;
      } catch (err) {
        console.error('Supabase update error, fallback to local', err);
        this.saveLocalFallbackItem(task);
        return task;
      }
    }
    this.saveLocalFallbackItem(task);
    return task;
  }

  /**
   * Delete a task
   */
  public async deleteTask(taskId: string): Promise<boolean> {
    if (this.isUsingRealDb) {
      try {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/tasks?id=eq.${taskId}`, {
          method: 'DELETE',
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
          }
        });
        return response.ok;
      } catch (err) {
        console.error('Supabase delete error:', err);
        this.deleteLocalFallbackItem(taskId);
        return true;
      }
    }
    this.deleteLocalFallbackItem(taskId);
    return true;
  }

  // --- Local Fallback and Cache Utility ---
  private getLocalFallback(): Task[] {
    const data = localStorage.getItem('smart_todo_tasks');
    return data ? JSON.parse(data) : [];
  }

  private saveLocalFallbackItem(task: Task) {
    const tasks = this.getLocalFallback();
    const index = tasks.findIndex(t => t.id === task.id);
    if (index >= 0) {
      tasks[index] = task;
    } else {
      tasks.push(task);
    }
    localStorage.setItem('smart_todo_tasks', JSON.stringify(tasks));
  }

  private deleteLocalFallbackItem(taskId: string) {
    const tasks = this.getLocalFallback();
    const filtered = tasks.filter(t => t.id !== taskId);
    localStorage.setItem('smart_todo_tasks', JSON.stringify(filtered));
  }
}
