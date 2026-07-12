import { create } from 'zustand';

interface User {
  id: string;
  email: string;
  name: string;
}

interface Project {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  read: number;
  created_at: string;
}

interface AppState {
  token: string | null;
  user: User | null;
  currentProjectId: string | null;
  projects: Project[];
  notifications: Notification[];
  login: (token: string, user: User) => void;
  logout: () => void;
  setUser: (user: User) => void;
  setCurrentProjectId: (id: string | null) => void;
  setProjects: (projects: Project[]) => void;
  setNotifications: (notifications: Notification[]) => void;
}

export const useStore = create<AppState>((set) => ({
  token: localStorage.getItem('neuroverse_token'),
  user: JSON.parse(localStorage.getItem('neuroverse_user') || 'null'),
  currentProjectId: localStorage.getItem('neuroverse_project_id'),
  projects: [],
  notifications: [],
  login: (token, user) => {
    localStorage.setItem('neuroverse_token', token);
    localStorage.setItem('neuroverse_user', JSON.stringify(user));
    set({ token, user });
  },
  logout: () => {
    localStorage.removeItem('neuroverse_token');
    localStorage.removeItem('neuroverse_user');
    localStorage.removeItem('neuroverse_project_id');
    set({ token: null, user: null, currentProjectId: null, projects: [], notifications: [] });
  },
  setUser: (user) => {
    localStorage.setItem('neuroverse_user', JSON.stringify(user));
    set({ user });
  },
  setCurrentProjectId: (id) => {
    if (id) {
      localStorage.setItem('neuroverse_project_id', id);
    } else {
      localStorage.removeItem('neuroverse_project_id');
    }
    set({ currentProjectId: id });
  },
  setProjects: (projects) => set({ projects }),
  setNotifications: (notifications) => set({ notifications }),
}));
